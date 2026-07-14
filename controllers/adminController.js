const mongoose = require("mongoose");
const User = require("../models/User");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const Quiz = require("../models/Quiz");
const Enrollment = require("../models/Enrollment");
const Certificate = require("../models/Certificate");

exports.dashboard = async (req, res) => {
  try {

    const totalUsers = await User.countDocuments();

    const totalStudents = await User.countDocuments({
      role: "student",
    });

    const totalAdmins = await User.countDocuments({
      role: "admin",
    });

    const totalCourses = await Course.countDocuments();

    const totalLessons = await Lesson.countDocuments();

    const totalQuizzes = await Quiz.countDocuments();

    const totalEnrollments = await Enrollment.countDocuments();

    const totalCertificates = await Certificate.countDocuments();

    res.json({
      success: true,
      dashboard: {
        totalUsers,
        totalStudents,
        totalAdmins,
        totalCourses,
        totalLessons,
        totalQuizzes,
        totalEnrollments,
        totalCertificates,
      },
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

exports.latestUsers = async (req, res) => {

  try {

    const users = await User.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select("-password");

    res.json({
      success: true,
      users,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.recentEnrollments = async (req, res) => {

  try {

    const enrollments = await Enrollment.find()
      .populate("student", "name email")
      .populate("course", "title")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      success: true,
      enrollments,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.popularCourses = async (req, res) => {

  try {

    const courses = await Enrollment.aggregate([
      {
        $group: {
          _id: "$course",
          totalStudents: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          totalStudents: -1,
        },
      },
      {
        $limit: 5,
      },
    ]);

    const result = [];

    for (const item of courses) {

      const course = await Course.findById(item._id);

      if (course) {
        result.push({
          course,
          totalStudents: item.totalStudents,
        });
      }

    }

    res.json({
      success: true,
      courses: result,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.monthlyEnrollments = async (req, res) => {

  try {

    const data = await Enrollment.aggregate([
      {
        $group: {
          _id: {
            month: {
              $month: "$createdAt",
            },
          },
          total: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.month": 1,
        },
      },
    ]);

    res.json({
      success: true,
      data,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }

};

exports.courseStudentProgress = async (req, res) => {
  try {
    const { courseId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid courseId",
      });
    }

    const courseObjectId = new mongoose.Types.ObjectId(courseId);
    const totalLessons = await Lesson.countDocuments({ courseId: courseObjectId });

    const students = await Enrollment.aggregate([
      { $match: { course: courseObjectId } },
      {
        $lookup: {
          from: "users",
          localField: "student",
          foreignField: "_id",
          as: "student",
        },
      },
      { $unwind: "$student" },
      {
        $lookup: {
          from: "progresses",
          let: { studentId: "$student._id", courseId: "$course" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$student", "$$studentId"] },
                    { $eq: ["$course", "$$courseId"] },
                    { $eq: ["$completed", true] },
                  ],
                },
              },
            },
          ],
          as: "completedProgress",
        },
      },
      {
        $addFields: {
          completedLessons: { $size: "$completedProgress" },
        },
      },
      {
        $project: {
          _id: 0,
          student: {
            _id: "$student._id",
            name: "$student.name",
            email: "$student.email",
          },
          completedLessons: 1,
        },
      },
    ]);

    const result = students.map((item) => ({
      student: item.student,
      completedLessons: item.completedLessons,
      percent: totalLessons === 0 ? 0 : Math.round((item.completedLessons / totalLessons) * 100),
    }));

    res.json({
      success: true,
      courseId,
      totalLessons,
      students: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.fixDuplicateExtensions = async (req, res) => {
  try {
    const lessons = await Lesson.find();
    let fixed = 0;

    for (const lesson of lessons) {
      let videoUrlChanged = false;
      let pdfUrlChanged = false;

      // Fix videoUrl
      if (lesson.videoUrl && lesson.videoUrl.includes(".mp4.mp4")) {
        lesson.videoUrl = lesson.videoUrl.replace(/(\.\w+)\1+(?=\?|$)/g, "$1");
        videoUrlChanged = true;
      }

      // Fix pdfUrl
      if (lesson.pdfUrl && lesson.pdfUrl.includes(".pdf.pdf")) {
        lesson.pdfUrl = lesson.pdfUrl.replace(/(\.\w+)\1+(?=\?|$)/g, "$1");
        pdfUrlChanged = true;
      }

      if (videoUrlChanged || pdfUrlChanged) {
        await lesson.save();
        fixed++;
        console.log(`Fixed lesson: ${lesson._id}`);
      }
    }

    res.json({
      success: true,
      message: `Fixed ${fixed} lessons with duplicate extensions`,
      fixed,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};