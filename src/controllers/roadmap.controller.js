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
         id, job_path_id, step_order, title,
         description, resource_url, estimated_hours, created_at
       FROM roadmap_items
       WHERE job_path_id = ?
       ORDER BY step_order ASC`,
      [jobId]
    );

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function createForJobPath(req, res) {
  try {
    const jobId = toInt(req.params.jobId);
    if (!jobId) return res.status(400).json({ message: "Invalid jobId" });

    const { step_order, title, description, resource_url, estimated_hours } = req.body || {};

    const step = Number(step_order);
    if (!Number.isInteger(step) || step < 1) {
      return res.status(400).json({ message: "step_order must be a positive integer" });
    }
    if (!title || typeof title !== "string") {
      return res.status(400).json({ message: "title is required" });
    }

    const est = estimated_hours === undefined || estimated_hours === null
      ? null
      : Number(estimated_hours);

    if (est !== null && !(est >= 0)) {
      return res.status(400).json({ message: "estimated_hours must be >= 0" });
    }

    const [r] = await pool.query(
      `INSERT INTO roadmap_items
       (job_path_id, step_order, title, description, resource_url, estimated_hours)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        jobId,
        step,
        title.trim(),
        description ?? null,
        resource_url ?? null,
        est,
      ]
    );

    const [rows] = await pool.query(
      `SELECT
         id, job_path_id, step_order, title,
         description, resource_url, estimated_hours, created_at
       FROM roadmap_items
       WHERE id = ?`,
      [r.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (e) {
    // unique uq_roadmap_order (job_path_id, step_order)
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "step_order already exists for this job path" });
    }
    if (String(e?.code) === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ message: "job_path_id not found" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function updateById(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid roadmap item id" });

    const { step_order, title, description, resource_url, estimated_hours } = req.body || {};

    let step = null;
    if (step_order !== undefined) {
      step = Number(step_order);
      if (!Number.isInteger(step) || step < 1) {
        return res.status(400).json({ message: "step_order must be a positive integer" });
      }
    }

    if (title !== undefined && typeof title !== "string") {
      return res.status(400).json({ message: "title must be string" });
    }

    let est = null;
    if (estimated_hours !== undefined) {
      est = estimated_hours === null ? null : Number(estimated_hours);
      if (est !== null && !(est >= 0)) {
        return res.status(400).json({ message: "estimated_hours must be >= 0" });
      }
    }

    const [r] = await pool.query(
      `UPDATE roadmap_items
       SET step_order = COALESCE(?, step_order),
           title = COALESCE(?, title),
           description = COALESCE(?, description),
           resource_url = COALESCE(?, resource_url),
           estimated_hours = COALESCE(?, estimated_hours)
       WHERE id = ?`,
      [
        step,
        title?.trim() ?? null,
        description ?? null,
        resource_url ?? null,
        est,
        id,
      ]
    );

    if (r.affectedRows === 0) return res.status(404).json({ message: "Roadmap item not found" });

    const [rows] = await pool.query(
      `SELECT
         id, job_path_id, step_order, title,
         description, resource_url, estimated_hours, created_at
       FROM roadmap_items
       WHERE id = ?`,
      [id]
    );

    res.json(rows[0]);
  } catch (e) {
    if (String(e?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "step_order already exists for this job path" });
    }
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

async function deleteById(req, res) {
  try {
    const id = toInt(req.params.id);
    if (!id) return res.status(400).json({ message: "Invalid roadmap item id" });

    const [r] = await pool.query("DELETE FROM roadmap_items WHERE id = ?", [id]);
    if (r.affectedRows === 0) return res.status(404).json({ message: "Roadmap item not found" });

    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: "Server error", error: String(e?.message || e) });
  }
}

module.exports = {
  listByJobPath,
  createForJobPath,
  updateById,
  deleteById,
};
