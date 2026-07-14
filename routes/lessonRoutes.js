const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const upload = require("../middleware/uploadLesson");

const {
  createLesson,
  getAllLessons,
  getLessons,
  updateLesson,
  deleteLesson,
} = require("../controllers/lessonController");

router.post(
  "/",
  auth,
  admin,
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "pdf", maxCount: 1 },
  ]),
  createLesson
);

router.get("/", auth, admin, getAllLessons);

router.get("/:sectionId", getLessons);

router.put(
  "/:id",
  auth,
  admin,
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "pdf", maxCount: 1 },
  ]),
  updateLesson
);

router.delete("/:id", auth, admin, deleteLesson);

module.exports = router;