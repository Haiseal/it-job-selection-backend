const { verifyToken } = require("../utils/jwt");

function authGuard(req, res, next) {
  const header = req.headers.authorization || "";
  const [type, token] = header.split(" ");

  if (type !== "Bearer" || !token) {
    return res.status(401).json({ message: "Missing/invalid Authorization header" });
  }

  try {
    req.user = verifyToken(token); // { id, email, role }
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

module.exports = authGuard;
