const router = require("express").Router();
const authGuard = require("../middlewares/authGuard");
const roleGuard = require("../middlewares/roleGuard");
const c = require("../controllers/jobPaths.controller");

// public
router.get("/", c.listJobPaths);

// advisor-only
router.post("/", authGuard, roleGuard("advisor"), c.createJobPath);
router.put("/:id", authGuard, roleGuard("advisor"), c.updateJobPath);
router.delete("/:id", authGuard, roleGuard("advisor"), c.deleteJobPath);

module.exports = router;
