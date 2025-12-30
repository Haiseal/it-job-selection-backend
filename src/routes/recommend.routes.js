const express = require("express");
const router = express.Router();

const authGuard = require("../middlewares/authGuard");
const { recommend } = require("../controllers/recommend.controller");

router.post("/recommend", authGuard, recommend);

module.exports = router;
