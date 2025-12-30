const router = require("express").Router();
const { register, login, advisorOnly } = require("../controllers/auth.controller");
const authGuard = require("../middlewares/authGuard");
const roleGuard = require("../middlewares/roleGuard");

router.post("/register", register);
router.post("/login", login);

router.get("/advisor-only", authGuard, roleGuard("advisor"), advisorOnly);

module.exports = router;
