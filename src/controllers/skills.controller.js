const pool = require("../db");

function toInt(x) {
  const n = Number(x);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function listSkills(req, res) {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, category, is_active, created_at, updated_at FROM skills WHERE is_active = 1 ORDER BY category, name"
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function createSkill(req, res) {
  try {
    const { name, category } = req.body || {};
    if (!name || typeof name !== "string") return res.status(400).json({ message: "name is required" });

    const [result] = await pool.query(
      "INSERT INTO skills (name, category, is_active) VALUES (?, ?, 1)",
      [name.trim(), category?.trim() || null]
    );

    const [rows] = await pool.query(
      "SELECT id, name, category, is_active, created_at, updated_at FROM skills WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (e) {
    // duplicate name
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Skill name already exists" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function updateSkill(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid id" });

    const { name, category, is_active } = req.body || {};
    if (name !== undefined && typeof name !== "string") return res.status(400).json({ message: "name must be string" });

    await pool.query(
      `UPDATE skills
       SET name = COALESCE(?, name),
           category = COALESCE(?, category),
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name?.trim() ?? null, category?.trim() ?? null, is_active ?? null, id]
    );

    const [rows] = await pool.query(
      "SELECT id, name, category, is_active, created_at, updated_at FROM skills WHERE id = ?",
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: "Skill not found" });

    res.json(rows[0]);
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Skill name already exists" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function deleteSkill(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid id" });

    // soft delete
    const [r] = await pool.query("UPDATE skills SET is_active = 0 WHERE id = ?", [id]);
    if (r.affectedRows === 0) return res.status(404).json({ message: "Skill not found" });

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

module.exports = { listSkills, createSkill, updateSkill, deleteSkill };
