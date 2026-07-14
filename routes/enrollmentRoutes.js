const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const {
  enrollCourse,
  getMyCourses,
  checkEnrollment,
} = require("../controllers/enrollmentController");

router.post("/", auth, enrollCourse);
  
router.get("/my-courses", auth, getMyCourses);

router.get("/check/:courseId", auth, checkEnrollment);

module.exports = router;