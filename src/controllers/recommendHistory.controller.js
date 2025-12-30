const db = require("../db"); // tùy bạn export pool/connection kiểu gì

// GET /recommend/runs  (list runs của user hiện tại)
const listMyRuns = async (req, res) => {
  try {
    const userId = req.user.id;

    const [runs] = await db.query(
      `SELECT id, algo_version, created_at
       FROM recommendation_runs
       WHERE user_id = ?
       ORDER BY id DESC
       LIMIT 50`,
      [userId]
    );

    res.json({ ok: true, runs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET /recommend/runs/:runId/results  (xem results của run)
const getRunResults = async (req, res) => {
  try {
    const userId = req.user.id;
    const runId = Number(req.params.runId);

    // 1) check run có thuộc user không
    const [runRows] = await db.query(
      `SELECT id, user_id, algo_version, created_at
       FROM recommendation_runs
       WHERE id = ?`,
      [runId]
    );

    if (runRows.length === 0) {
      return res.status(404).json({ message: "Run not found" });
    }

    const run = runRows[0];
    if (run.user_id !== userId) {
      // ✅ quan trọng nhất: security
      return res.status(403).json({ message: "Forbidden" });
    }

    // 2) lấy results
    const [results] = await db.query(
      `SELECT rr.id, rr.run_id, rr.job_path_id, jp.name AS job_name,
              rr.score, rr.explanation_json, rr.created_at
       FROM recommendation_results rr
       JOIN job_paths jp ON jp.id = rr.job_path_id
       WHERE rr.run_id = ?
       ORDER BY rr.score DESC`,
      [runId]
    );

    res.json({ ok: true, run, results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = { listMyRuns, getRunResults };
