const Quiz = require("../models/Quiz");
const QuizAttempt = require("../models/QuizAttempt");
const Lesson = require("../models/Lesson");
const Enrollment = require("../models/Enrollment");
const Progress = require("../models/Progress");

exports.createQuiz = async (req, res) => {
  try {
    const {
      lessonId,
      title,
      description,
      passingMarks,
      questions,
    } = req.body;

    const lesson = await Lesson.findById(lessonId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    const existingQuiz = await Quiz.findOne({ lessonId });

    if (existingQuiz) {
      return res.status(400).json({
        success: false,
        message: "Quiz already exists for this lesson",
      });
    }

    const quiz = await Quiz.create({
      lessonId,
      title,
      description,
      passingMarks,
      questions,
    });

    res.status(201).json({
      success: true,
      message: "Quiz created successfully",
      quiz,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.submitQuiz = async (req, res) => {

  try {

    const quiz = await Quiz.findById(req.params.id).populate({
      path: "lessonId",
      select: "courseId",
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user.id,
      course: quiz.lessonId.courseId,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You must be enrolled in the course to submit this quiz.",
      });
    }

    const [completedLessons, totalLessons] = await Promise.all([
      Progress.countDocuments({
        student: req.user.id,
        course: quiz.lessonId.courseId,
        completed: true,
      }),
      Lesson.countDocuments({ courseId: quiz.lessonId.courseId }),
    ]);

    const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
    if (totalLessons === 0 || percent < 100) {
      return res.status(403).json({
        success: false,
        message: "Complete the full course before attempting the quiz.",
      });
    }

    const answers = req.body.answers;

    let score = 0;
    let totalMarks = 0;

    quiz.questions.forEach((question, index) => {

      totalMarks += question.marks;

      if (answers[index] === question.correctAnswer) {
        score += question.marks;
      }

    });

    const percentage = (score / totalMarks) * 100;

    const passed = percentage >= quiz.passingMarks;

    const attempt = await QuizAttempt.create({

      quizId: quiz._id,
      studentId: req.user.id,
      answers,
      score,
      totalMarks,
      percentage,
      passed,

    });

    res.json({

      success: true,
      score,
      totalMarks,
      percentage,
      passed,
      attempt,

    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    await Quiz.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Quiz deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getMyAttempts = async (req, res) => {

  try {

    const attempts = await QuizAttempt.find({
      studentId: req.user.id,
    }).populate("quizId");

    res.json({
      success: true,
      count: attempts.length,
      attempts,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.getQuizzes = async (req, res) => {
  try {
    const quizzes = await Quiz.find().populate({
      path: "lessonId",
      populate: { path: "courseId", select: "title" },
    });

    res.json({
      success: true,
      count: quizzes.length,
      quizzes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).populate("lessonId");

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found",
      });
    }

    const courseId = quiz.lessonId?.courseId;
    const [completedLessons, totalLessons] = await Promise.all([
      Progress.countDocuments({
        student: req.user.id,
        course: courseId,
        completed: true,
      }),
      Lesson.countDocuments({ courseId }),
    ]);

    const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
    const eligible = totalLessons > 0 && percent === 100;

    res.json({
      success: true,
      quiz,
      eligible,
      completedLessons,
      totalLessons,
      percent,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getStudentQuizzes = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user.id }).select("course");
    const courseIds = enrollments.map((enrollment) => enrollment.course);

    const lessons = await Lesson.find({ courseId: { $in: courseIds } }).select("_id");
    const lessonIds = lessons.map((lesson) => lesson._id);

    const quizzes = await Quiz.find({ lessonId: { $in: lessonIds } }).populate("lessonId");

    res.json({
      success: true,
      count: quizzes.length,
      quizzes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Bulk upload with diagnostics: validate rows, group by lesson/title, resolve lesson by id or title, create quizzes
exports.bulkUpload = async (req, res) => {
  try {
    const rows = req.body.rows;

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, message: "No rows provided" });
    }

    const grouped = new Map();
    const skippedRows = [];

    rows.forEach((r, idx) => {
      const lessonIdRaw = (r.lessonId || "").trim();
      const title = (r.title || "").trim();
      const description = (r.description || "").trim();
      const passingMarks = Number(r.passingMarks) || 60;
      const question = (r.question || "").trim();
      const options = (r.options || "").split("||").map((s) => s.trim()).filter(Boolean);
      const correctAnswer = Number(r.correctAnswer);
      const marks = Number(r.marks) || 1;

      if (!title) {
        skippedRows.push({ idx, reason: "Missing title" });
        return;
      }

      if (!question || options.length < 2 || Number.isNaN(correctAnswer)) {
        skippedRows.push({ idx, reason: "Invalid question/options/correctAnswer" });
        return;
      }

      const lessonKey = lessonIdRaw || title;
      const key = lessonKey + "::" + title;

      if (!grouped.has(key)) {
        grouped.set(key, { lessonIdRaw, title, description, passingMarks, questions: [], originalRows: [] });
      }

      grouped.get(key).questions.push({ question, options, correctAnswer, marks });
      grouped.get(key).originalRows.push({ idx, raw: r });
    });

    const results = { created: 0, skipped: skippedRows.length, errors: [], details: [] };

    for (const [key, quizData] of grouped.entries()) {
      let lesson = null;
      if (quizData.lessonIdRaw) {
        try {
          lesson = await Lesson.findById(quizData.lessonIdRaw);
        } catch (e) {
          lesson = null;
        }
      }
      if (!lesson) {
        lesson = await Lesson.findOne({ title: quizData.lessonIdRaw || quizData.title });
      }
      if (!lesson) {
        results.errors.push({ key, message: "Lesson not found for rows", rows: quizData.originalRows });
        continue;
      }
      const existing = await Quiz.findOne({ lessonId: lesson._id });
      if (existing) {
        results.details.push({ key, message: "Quiz already exists for lesson", lessonId: lesson._id });
        continue;
      }
      try {
        await Quiz.create({
          lessonId: lesson._id,
          title: quizData.title,
          description: quizData.description,
          passingMarks: quizData.passingMarks,
          questions: quizData.questions,
        });
        results.created++;
        results.details.push({ key, message: "Quiz created", lessonId: lesson._id });
      } catch (e) {
        results.errors.push({ key, message: e.message });
      }
    }

    res.json({ success: true, message: "Bulk upload completed", results, skippedRows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};