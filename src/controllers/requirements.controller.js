const pool = require("../db");

const toInt = (x) => {
  const n = Number(x);
  return Number.isInteger(n) && n > 0 ? n : null;
};

async function listByJobPath(req, res) {
  try {
    const jobId = toInt(req.params.jobId);
    if (!jobId) return res.status(400).json({ message: "Invalid jobId" });

    const [rows] = await pool.query(
      `SELECT
         jsr.job_path_id,
         jsr.skill_id,
         s.name AS skill_name,
         s.category AS skill_category,
         jsr.required_level,
         jsr.weight
       FROM job_skill_requirements jsr
       JOIN skills s ON s.id = jsr.skill_id
       WHERE jsr.job_path_id = ?
       ORDER BY jsr.weight DESC, s.name ASC`,
      [jobId]
    );

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function create(req, res) {
  try {
    const jobId = toInt(req.params.jobId);
    if (!jobId) return res.status(400).json({ message: "Invalid jobId" });

    const { skill_id, required_level, weight } = req.body || {};
    const skillId = toInt(skill_id);
    const level = Number(required_level);
    const w = weight === undefined ? 1.0 : Number(weight);

    if (!skillId) return res.status(400).json({ message: "skill_id is required" });
    if (!Number.isInteger(level) || level < 1 || level > 5) {
      return res.status(400).json({ message: "required_level must be 1..5" });
    }
    if (!(w > 0)) return res.status(400).json({ message: "weight must be > 0" });

    await pool.query(
      `INSERT INTO job_skill_requirements (job_path_id, skill_id, required_level, weight)
       VALUES (?, ?, ?, ?)`,
      [jobId, skillId, level, w]
    );

    // trả về record vừa tạo
    const [rows] = await pool.query(
      `SELECT job_path_id, skill_id, required_level, weight
       FROM job_skill_requirements
       WHERE job_path_id = ? AND skill_id = ?`,
      [jobId, skillId]
    );

    res.status(201).json(rows[0]);
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Requirement already exists for this job & skill" });
    }
    if (String(e?.code) === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "job_path_id or skill_id not found" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function update(req, res) {
  try {
    const jobId = toInt(req.params.jobId);
    const skillId = toInt(req.params.skillId);
    if (!jobId || !skillId) return res.status(400).json({ message: "Invalid jobId/skillId" });

    const { required_level, weight } = req.body || {};
    const level = required_level === undefined ? null : Number(required_level);
    const w = weight === undefined ? null : Number(weight);

    if (level !== null && (!Number.isInteger(level) || level < 1 || level > 5)) {
      return res.status(400).json({ message: "required_level must be 1..5" });
    }
    if (w !== null && !(w > 0)) return res.status(400).json({ message: "weight must be > 0" });

    const [r] = await pool.query(
      `UPDATE job_skill_requirements
       SET required_level = COALESCE(?, required_level),
           weight = COALESCE(?, weight)
       WHERE job_path_id = ? AND skill_id = ?`,
      [level, w, jobId, skillId]
    );

    if (r.affectedRows === 0) return res.status(404).json({ message: "Requirement not found" });

    const [rows] = await pool.query(
      `SELECT job_path_id, skill_id, required_level, weight
       FROM job_skill_requirements
       WHERE job_path_id = ? AND skill_id = ?`,
      [jobId, skillId]
    );

    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function remove(req, res) {
  try {
    const jobId = toInt(req.params.jobId);
    const skillId = toInt(req.params.skillId);
    if (!jobId || !skillId) return res.status(400).json({ message: "Invalid jobId/skillId" });

    const [r] = await pool.query(
      `DELETE FROM job_skill_requirements
       WHERE job_path_id = ? AND skill_id = ?`,
      [jobId, skillId]
    );

    if (r.affectedRows === 0) return res.status(404).json({ message: "Requirement not found" });

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

module.exports = { listByJobPath, create, update, remove };
