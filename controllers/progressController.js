const Progress = require("../models/Progress");
const Lesson = require("../models/Lesson");
const Course = require("../models/Course");

exports.completeLesson = async (req, res) => {

  try {

    const { courseId, lessonId } = req.body;

    const lesson = await Lesson.findById(lessonId);
    const course = await Course.findById(courseId);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }
    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const progress = await Progress.findOneAndUpdate(
      {
        student: req.user.id,
        lesson: lessonId,
      },
      {
        student: req.user.id,
        course: courseId,
        lesson: lessonId,
        completed: true,
        completedAt: new Date(),
      },
      {
        upsert: true,
        new: true,
      }
    );

    res.json({
      success: true,
      message: "Lesson completed",
      progress,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

exports.getCourseProgress = async (req, res) => {

  try {

    const courseId = req.params.courseId;

    const [progress, totalLessons] = await Promise.all([
      Progress.find({
        student: req.user.id,
        course: courseId,
      }).populate("lesson"),
      Lesson.countDocuments({ courseId }),
    ]);

    const completedLessons = progress.length;
    const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);

    res.json({
      success: true,
      count: completedLessons,
      totalLessons,
      percent,
      progress,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};
