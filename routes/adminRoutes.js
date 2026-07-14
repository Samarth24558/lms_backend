const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  dashboard,
  latestUsers,
  recentEnrollments,
  popularCourses,
  monthlyEnrollments,
  courseStudentProgress,
  fixDuplicateExtensions,
} = require("../controllers/adminController");

router.get("/dashboard", auth, admin, dashboard);

router.get("/users/latest", auth, admin, latestUsers);

router.get("/enrollments/recent", auth, admin, recentEnrollments);

router.get("/courses/popular", auth, admin, popularCourses);

router.get("/courses/:courseId/progress", auth, admin, courseStudentProgress);

router.get("/analytics/monthly-enrollments", auth, admin, monthlyEnrollments);

router.post("/fix-duplicate-extensions", auth, admin, fixDuplicateExtensions);

module.exports = router;