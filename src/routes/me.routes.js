const router = require("express").Router();
const authGuard = require("../middlewares/authGuard");
const meCtrl = require("../controllers/me.controller");

router.get("/me/skills", authGuard, meCtrl.getMySkills);
router.post("/me/skills", authGuard, meCtrl.upsertMySkill);

module.exports = router;
