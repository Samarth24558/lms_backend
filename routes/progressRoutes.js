const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const {
  completeLesson,
  getCourseProgress,
} = require("../controllers/progressController");

router.post("/complete", auth, completeLesson);

router.get("/:courseId", auth, getCourseProgress);

module.exports = router;