const bcrypt = require("bcrypt");
const pool = require("../db");
const { signToken } = require("../utils/jwt");

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS || 10);

function isValidEmail(email) {
  return typeof email === "string" && email.includes("@") && email.length <= 255;
}
function isValidPassword(pw) {
  return typeof pw === "string" && pw.length >= 8 && pw.length <= 72;
}

async function register(req, res) {
  try {
    const { email, password, role } = req.body;

    if (!isValidEmail(email)) return res.status(400).json({ message: "Invalid email" });
    if (!isValidPassword(password)) return res.status(400).json({ message: "Password must be 8-72 chars" });

    const safeRole = ["student", "advisor"].includes(role) ? role : "student";

    const [exists] = await pool.query("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (exists.length) return res.status(409).json({ message: "Email already exists" });

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await pool.query(
      "INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)",
      [email, passwordHash, safeRole]
    );

    const userId = result.insertId;
    const token = signToken({ id: userId, email, role: safeRole });

    return res.status(201).json({ user: { id: userId, email, role: safeRole }, token });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!isValidEmail(email)) return res.status(400).json({ message: "Invalid email" });
    if (typeof password !== "string") return res.status(400).json({ message: "Invalid password" });

    const [rows] = await pool.query(
      "SELECT id, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (!rows.length) return res.status(401).json({ message: "Invalid credentials" });

    const user = rows[0];
    if (user.is_active === 0) return res.status(403).json({ message: "Account disabled" });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: "Invalid credentials" });

    const token = signToken({ id: user.id, email: user.email, role: user.role });

    return res.json({ user: { id: user.id, email: user.email, role: user.role }, token });
  } catch (err) {
    return res.status(500).json({ message: "Server error", error: String(err?.message || err) });
  }
}

function advisorOnly(req, res) {
  return res.json({ ok: true, message: "Advisor access granted", user: req.user });
}

module.exports = { register, login, advisorOnly };
