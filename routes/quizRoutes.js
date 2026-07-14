const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const {
  createQuiz,
  getQuizzes,
  getQuiz,
  submitQuiz,
  deleteQuiz,
  getMyAttempts,
  bulkUpload,
  getStudentQuizzes
} = require("../controllers/quizController");

router.get("/", auth, admin, getQuizzes);

router.post("/", auth, admin, createQuiz);

router.post("/bulk", auth, admin, bulkUpload);

router.get("/student", auth, getStudentQuizzes);

router.get("/attempts/me", auth, getMyAttempts);

router.get("/:id", auth, getQuiz);

router.post("/:id/submit", auth, submitQuiz);

router.delete("/:id", auth, admin, deleteQuiz);

module.exports = router;