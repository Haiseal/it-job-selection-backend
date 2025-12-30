const router = require("express").Router();
const authGuard = require("../middlewares/authGuard");
const roleGuard = require("../middlewares/roleGuard");
const c = require("../controllers/requirements.controller");

// public
router.get("/job-paths/:jobId/requirements", c.listByJobPath);

// advisor
router.post("/job-paths/:jobId/requirements", authGuard, roleGuard("advisor"), c.create);
router.put("/job-paths/:jobId/requirements/:skillId", authGuard, roleGuard("advisor"), c.update);
router.delete("/job-paths/:jobId/requirements/:skillId", authGuard, roleGuard("advisor"), c.remove);

module.exports = router;
