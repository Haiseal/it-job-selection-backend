const express = require("express");
const router = express.Router();

const authGuard = require("../middlewares/authGuard");
const { listMyRuns, getRunResults } = require("../controllers/recommendHistory.controller");

router.get("/recommend/runs", authGuard, listMyRuns);
router.get("/recommend/runs/:runId/results", authGuard, getRunResults);

module.exports = router;
// src/controllers/recommend.controller.js