const router = require("express").Router();
const authGuard = require("../middlewares/authGuard");
const roleGuard = require("../middlewares/roleGuard");
const c = require("../controllers/roadmap.controller");

router.get("/job-paths/:jobId/roadmap", c.listByJobPath);

router.post("/job-paths/:jobId/roadmap", authGuard, roleGuard("advisor"), c.createForJobPath);
router.put("/roadmap-items/:id", authGuard, roleGuard("advisor"), c.updateById);
router.delete("/roadmap-items/:id", authGuard, roleGuard("advisor"), c.deleteById);

module.exports = router;
