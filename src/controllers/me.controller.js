const pool = require("../db");

function isInt(n) {
  return Number.isInteger(n);
}

async function getMySkills(req, res) {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(
      `SELECT 
         us.skill_id,
         s.name AS skill_name,
         s.category AS skill_category,
         us.level,
         us.updated_at
       FROM user_skills us
       JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ?
       ORDER BY s.category, s.name`,
      [userId]
    );

    return res.status(200).json(rows);
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
}

async function upsertMySkill(req, res) {
  try {
    const userId = req.user.id;
    const { skill_id, level } = req.body || {};

    const sid = Number(skill_id);
    const lv = Number(level);

    if (!isInt(sid) || sid <= 0) {
      return res.status(400).json({ message: "skill_id must be a positive integer" });
    }
    if (!isInt(lv) || lv < 0 || lv > 3) {
      return res.status(400).json({ message: "level must be integer 0–3" });
    }

    // skill tồn tại?
    const [skillRows] = await pool.query(
      `SELECT id FROM skills WHERE id = ? AND is_active = 1`,
      [sid]
    );
    if (skillRows.length === 0) {
      return res.status(404).json({ message: "Skill not found" });
    }

    // upsert theo PK (user_id, skill_id)
    await pool.query(
      `INSERT INTO user_skills (user_id, skill_id, level)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE level = VALUES(level), updated_at = CURRENT_TIMESTAMP`,
      [userId, sid, lv]
    );

    // trả về record vừa upsert
    const [rows] = await pool.query(
      `SELECT 
         us.skill_id,
         s.name AS skill_name,
         s.category AS skill_category,
         us.level,
         us.updated_at
       FROM user_skills us
       JOIN skills s ON s.id = us.skill_id
       WHERE us.user_id = ? AND us.skill_id = ?`,
      [userId, sid]
    );

    return res.status(201).json(rows[0]);
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
}

module.exports = { getMySkills, upsertMySkill };
