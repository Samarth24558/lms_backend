const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  createSection,
  getSections,
  updateSection,
  deleteSection,
} = require("../controllers/sectionController");

router.post("/", auth, admin, createSection);

router.get("/:courseId", getSections);  

router.put("/:id", auth, admin, updateSection);

router.delete("/:id", auth, admin, deleteSection);

module.exports = router;