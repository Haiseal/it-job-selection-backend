const router = require("express").Router();
const authGuard = require("../middlewares/authGuard");
const roleGuard = require("../middlewares/roleGuard");
const c = require("../controllers/skills.controller");

// public
router.get("/", c.listSkills);

// advisor-only
router.post("/", authGuard, roleGuard("advisor"), c.createSkill);
router.put("/:id", authGuard, roleGuard("advisor"), c.updateSkill);
router.delete("/:id", authGuard, roleGuard("advisor"), c.deleteSkill);

module.exports = router;
