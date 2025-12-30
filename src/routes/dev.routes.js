const router = require("express").Router();
const bcrypt = require("bcrypt");
const db = require("../db");

router.post("/reset-password", async (req, res) => {
  const { email, newPassword } = req.body;
  if (!email || !newPassword) return res.status(400).json({ message: "email and newPassword required" });

  const hash = await bcrypt.hash(newPassword, 10);
  const [result] = await db.query(
    "UPDATE users SET password_hash = ? WHERE email = ?",
    [hash, email]
  );

  if (result.affectedRows === 0) return res.status(404).json({ message: "User not found" });
  res.json({ ok: true });
});

module.exports = router;
