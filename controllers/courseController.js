const Course = require("../models/Course");
const cloudinary = require("../config/cloudinary");

const extractPublicId = (imageUrl) => {
  if (!imageUrl) return null;

  try {
    const cleanUrl = imageUrl.split("?")[0];
    const parts = cleanUrl.split("/upload/");
    if (parts.length < 2) return null;

    const suffix = parts[1].replace(/^v\d+\//, "");
    return suffix.replace(/\.[^/.]+$/, "");
  } catch (error) {
    return null;
  }
};

// Create Course
exports.createCourse = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      level,    
      language,
      duration,
      isFree,
    } = req.body;

    const course = await Course.create({
      title,
      description,
      category,
      level,
      language,
      duration,
      isFree,
      instructor: req.user.id,
      thumbnail: req.file ? req.file.path : "",
      thumbnailPublicId: req.file ? req.file.filename || "" : "",
    });

    res.status(201).json({
      success: true,
      message: "Course created successfully",
      course,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Courses
exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate("instructor", "name email");

    res.json({
      success: true,
      count: courses.length,
      courses,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Single Course
exports.getCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("instructor", "name email");

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    res.json({
      success: true,
      course,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Course
exports.updateCourse = async (req, res) => {
  try {
    const updateData = { ...req.body };

    if (req.file) {
      updateData.thumbnail = req.file.path;
      updateData.thumbnailPublicId = req.file.filename || "";
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    res.json({
      success: true,
      message: "Course updated successfully",
      course,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Course
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const publicId = course.thumbnailPublicId || extractPublicId(course.thumbnail);

    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
      } catch (cloudinaryError) {
        console.error("Cloudinary delete failed:", cloudinaryError.message);
      }
    }

    await Course.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: "Course deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};