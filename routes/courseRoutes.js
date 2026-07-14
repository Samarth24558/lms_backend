const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const upload = require("../middleware/uploadCourse");

const {
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
} = require("../controllers/courseController");

router.get("/", getCourses);

router.get("/:id", getCourse);

router.post(
  "/",
  auth,
  admin,
  upload.single("thumbnail"),
  createCourse
);

router.put(
  "/:id",
  auth,
  admin,
  upload.single("thumbnail"),
  updateCourse
);

router.delete(
  "/:id",
  auth,
  admin,
  deleteCourse
);

module.exports = router;