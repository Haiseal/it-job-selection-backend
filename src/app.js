const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/auth.routes");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);

const devRoutes = require("./routes/dev.routes");
app.use("/dev", devRoutes);


module.exports = app;

// New route imports
const skillsRoutes = require("./routes/skills.routes");
const jobPathsRoutes = require("./routes/jobPaths.routes");

app.use("/skills", skillsRoutes);
app.use("/job-paths", jobPathsRoutes);

//requirements and roadmap routes
const requirementsRoutes = require("./routes/requirements.routes");
const roadmapRoutes = require("./routes/roadmap.routes");

app.use("/", requirementsRoutes);
app.use("/", roadmapRoutes);

//me routes
const meRoutes = require("./routes/me.routes");
app.use(meRoutes);

//recommend routes
const recommendRoutes = require("./routes/recommend.routes");
app.use(recommendRoutes);

//recommend history routes
const recommendHistoryRoutes = require("./routes/recommendHistory.routes");
app.use(recommendHistoryRoutes);
