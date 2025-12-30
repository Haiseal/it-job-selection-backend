const pool = require("../db");
function toInt(x) { const n = Number(x); return Number.isInteger(n) && n > 0 ? n : null; }

async function listJobPaths(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, description, difficulty, created_at, updated_at FROM job_paths ORDER BY id"
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function createJobPath(req, res) {
  try {
    const { name, description, difficulty } = req.body || {};
    if (!name || typeof name !== "string") return res.status(400).json({ message: "name is required" });

    const safeDifficulty = ["beginner","intermediate","advanced"].includes(difficulty) ? difficulty : "beginner";

    const [result] = await pool.query(
      "INSERT INTO job_paths (name, description, difficulty) VALUES (?, ?, ?)",
      [name.trim(), description ?? null, safeDifficulty]
    );

    const [rows] = await pool.query(
      "SELECT id, name, description, difficulty, created_at, updated_at FROM job_paths WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Job path name already exists" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function updateJobPath(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid id" });

    const { name, description, difficulty } = req.body || {};
    const safeDifficulty = difficulty === undefined
      ? undefined
      : (["beginner","intermediate","advanced"].includes(difficulty) ? difficulty : null);

    if (difficulty !== undefined && safeDifficulty === null) {
      return res.status(400).json({ message: "difficulty must be beginner|intermediate|advanced" });
    }

    await pool.query(
      `UPDATE job_paths
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           difficulty = COALESCE(?, difficulty)
       WHERE id = ?`,
      [name?.trim() ?? null, description ?? null, safeDifficulty ?? null, id]
    );

    const [rows] = await pool.query(
      "SELECT id, name, description, difficulty, created_at, updated_at FROM job_paths WHERE id = ?",
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: "Job path not found" });
    res.json(rows[0]);
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Job path name already exists" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function deleteJobPath(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid id" });

    const [r] = await pool.query("DELETE FROM job_paths WHERE id = ?", [id]);
    if (r.affectedRows === 0) return res.status(404).json({ message: "Job path not found" });

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

module.exports = { listJobPaths, createJobPath, updateJobPath, deleteJobPath };
