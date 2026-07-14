const Enrollment = require("../models/Enrollment");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const Progress = require("../models/Progress");

exports.enrollCourse = async (req, res) => {
  try {
    const { courseId } = req.body;

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const exists = await Enrollment.findOne({
      student: req.user.id,
      course: courseId,
    });

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "You Already enrolled this course",
      });
    }

    const enrollment = await Enrollment.create({
      student: req.user.id,
      course: courseId,
    });

    res.status(201).json({
      success: true,
      message: "Enrollment successful",
      enrollment,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

exports.getMyCourses = async (req, res) => {

  try {

    const enrollments = await Enrollment.find({
      student: req.user.id,
    }).populate({
      path: "course",
      populate: {
        path: "instructor"
      }
    });

    // Calculate progress for each course
    const coursesWithProgress = await Promise.all(
      enrollments.map(async (enrollment) => {
        const courseId = enrollment.course._id;
        
        // Get total lessons in this course
        const totalLessons = await Lesson.countDocuments({ courseId });
        
        // Get completed lessons for this student
        const completedLessons = await Progress.countDocuments({
          student: req.user.id,
          course: courseId,
          completed: true,
        });
        
        // Calculate progress percentage
        const progress = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
        
        return {
          ...enrollment.course.toObject(),
          progress,
          enrolledAt: enrollment.enrolledAt,
        };
      })
    );

    res.json({
      success: true,
      count: coursesWithProgress.length,
      courses: coursesWithProgress,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

exports.checkEnrollment = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        success: true,
        enrolled: false,
      });
    }

    const enrollment = await Enrollment.findOne({
      student: userId,
      course: courseId,
    });

    res.json({
      success: true,
      enrolled: !!enrollment,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};