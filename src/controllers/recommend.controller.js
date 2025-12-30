const pool = require("../db");
const { get } = require("../routes/recommend.routes");

const ALGO_VERSION = "v1";

// user level: 0..3 -> 0..5 (để so với required_level 1..5 của job requirements)
function level3to5(lv3) {
  const n = Number(lv3);
  if (!Number.isFinite(n)) return 0;
  return Math.round((n * 5) / 3); // 0->0, 3->5
}

async function recommend(req, res) {
  const userId = req.user.id;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // 1) load user skills
    const [userSkills] = await conn.query(
      `SELECT skill_id, level FROM user_skills WHERE user_id = ?`,
      [userId]
    );

    const userMap = new Map(); // skill_id -> level(0..3)
    for (const r of userSkills) userMap.set(r.skill_id, r.level);

    // snapshot input
    const inputSnapshot = {
      user_id: userId,
      skills: userSkills.map((x) => ({
        skill_id: x.skill_id,
        level_0_3: x.level,
        level_0_5: level3to5(x.level),
      })),
      at: new Date().toISOString(),
    };

    // 2) create recommendation_run
    const [runIns] = await conn.query(
      `INSERT INTO recommendation_runs (user_id, algo_version, input_snapshot_json)
       VALUES (?, ?, ?)`,
      [userId, ALGO_VERSION, JSON.stringify(inputSnapshot)]
    );
    const runId = runIns.insertId;

    // 3) load requirements for all jobs
    const [reqRows] = await conn.query(
      `SELECT
         jsr.job_path_id,
         jsr.skill_id,
         jsr.required_level,
         jsr.weight,
         s.name AS skill_name,
         s.category AS skill_category,
         jp.name AS job_name,
         jp.difficulty
       FROM job_skill_requirements jsr
       JOIN skills s ON s.id = jsr.skill_id
       JOIN job_paths jp ON jp.id = jsr.job_path_id`
    );

    // group by job
    const byJob = new Map();
    for (const r of reqRows) {
      if (!byJob.has(r.job_path_id)) {
        byJob.set(r.job_path_id, {
          job_path_id: r.job_path_id,
          job_name: r.job_name,
          difficulty: r.difficulty,
          reqs: [],
        });
      }
      byJob.get(r.job_path_id).reqs.push(r);
    }

    // 4) compute score + gaps
    const results = [];
    for (const job of byJob.values()) {
      let sumW = 0;
      let sum = 0;

      const gaps = [];
      const details = [];

      for (const r of job.reqs) {
        const u3 = userMap.get(r.skill_id) ?? 0;
        const u5 = level3to5(u3);

        const required = Number(r.required_level) || 1;
        const w = Number(r.weight) || 1;

        // ratio in [0,1]
        const ratio = Math.min(u5 / required, 1);

        sumW += w;
        sum += ratio * w;

        if (u5 < required) {
          gaps.push({
            skill_id: r.skill_id,
            skill_name: r.skill_name,
            required_level: required,
            user_level_0_5: u5,
            missing: required - u5,
            weight: w,
          });
        }

        details.push({
          skill_id: r.skill_id,
          skill_name: r.skill_name,
          category: r.skill_category,
          required_level: required,
          user_level_0_3: u3,
          user_level_0_5: u5,
          weight: w,
          ratio: Number(ratio.toFixed(3)),
        });
      }

      const score01 = sumW > 0 ? sum / sumW : 0; // avoid divide by 0
      const score100 = Math.round(score01 * 1000) / 10; // 1 decimal (0..100)

      results.push({
        job_path_id: job.job_path_id,
        job_name: job.job_name,
        difficulty: job.difficulty,
        score: score100,
        gaps,
        details,
      });
    }

    // Nếu có job nào chưa có requirements -> byJob không có. (Tùy bạn có muốn show score=0)
    // Mình giữ đơn giản: chỉ rank các job có requirements.

    results.sort((a, b) => b.score - a.score);

    // 5) load roadmap for top 3 jobs
    const top = results.slice(0, 3);
    const topIds = top.map((x) => x.job_path_id);

    const roadmapMap = new Map();
    if (topIds.length) {
      const [roadRows] = await conn.query(
        `SELECT id, job_path_id, step_order, title, description, resource_url, estimated_hours
         FROM roadmap_items
         WHERE job_path_id IN (${topIds.map(() => "?").join(",")})
         ORDER BY job_path_id, step_order`,
        topIds
      );

      for (const r of roadRows) {
        if (!roadmapMap.has(r.job_path_id)) roadmapMap.set(r.job_path_id, []);
        roadmapMap.get(r.job_path_id).push(r);
      }
    }

    // 6) save recommendation_results for ALL ranked jobs
    for (const r of results) {
      const explanation = {
        score: r.score,
        gaps: r.gaps,
        details: r.details,
        roadmap: roadmapMap.get(r.job_path_id) ?? [],
      };

      await conn.query(
        `INSERT INTO recommendation_results (run_id, job_path_id, score, explanation_json)
         VALUES (?, ?, ?, ?)`,
        [runId, r.job_path_id, r.score, JSON.stringify(explanation)]
      );
    }

    await conn.commit();

    return res.status(201).json({
      run_id: runId,
      algo_version: ALGO_VERSION,
      top: top.map((x) => ({
        job_path_id: x.job_path_id,
        job_name: x.job_name,
        difficulty: x.difficulty,
        score: x.score,
        gaps: x.gaps.slice(0, 5),
        roadmap: roadmapMap.get(x.job_path_id) ?? [],
      })),
      ranked: results.map((x) => ({
        job_path_id: x.job_path_id,
        job_name: x.job_name,
        difficulty: x.difficulty,
        score: x.score,
        gaps_count: x.gaps.length,
      })),
    });
  } catch (e) {
    await conn.rollback();
    return res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  } finally {
    conn.release();
  }
}

module.exports = { recommend };
