const Lesson = require("../models/Lesson");
const Course = require("../models/Course");
const Section = require("../models/Section");
const mongoose = require("mongoose");
const cloudinary = require("../config/cloudinary");

const getUploadedUrl = (file) => {
  if (!file) return "";

  console.log("File upload object:", file);
  let url = file.path || file.secure_url || file.url || file.src || "";
  
  // Remove duplicate extensions (e.g., .mp4.mp4 -> .mp4)
  if (url) {
    // Match patterns like .mp4.mp4, .pdf.pdf, etc.
    url = url.replace(/(\.\w+)\1+(?=\?|$)/g, "$1");
    console.log("Cleaned URL:", url);
  }
  
  return url;
};

// Create Lesson
exports.createLesson = async (req, res) => {
  try {
    const {
      courseId,
      sectionId,
      title,
      description,
      duration,
      order,
      isPreview,
    } = req.body;

    // Validate ObjectIds
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Course ID",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(sectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID",
      });
    }

    // Check Course
    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    // Check Section
    const section = await Section.findById(sectionId);

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found",
      });
    }

    // Verify section belongs to course
    if (section.courseId.toString() !== courseId) {
      return res.status(400).json({
        success: false,
        message: "Section does not belong to this course",
      });
    }

    const videoFile = req.files?.video?.[0];
    const pdfFile = req.files?.pdf?.[0];
    const videoUrl = getUploadedUrl(videoFile) || "";
    const pdfUrl = getUploadedUrl(pdfFile) || "";
    const videoPublicId = videoFile?.filename || "";
    const pdfPublicId = pdfFile?.filename || "";

    const lesson = await Lesson.create({
      courseId,
      sectionId,
      title,
      description,
      duration,
      order,
      isPreview,
      videoUrl,
      videoPublicId,
      pdfUrl,
      pdfPublicId,
    });

    console.log("Lesson created:", lesson);
    res.status(201).json({
      success: true,
      message: "Lesson created successfully",
      lesson,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// Get all lessons
exports.getAllLessons = async (req, res) => {
  try {
    const lessons = await Lesson.find().select("title");

    res.json({
      success: true,
      count: lessons.length,
      lessons,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Lessons of a Section
exports.getLessons = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.sectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID",
      });
    }

    const lessons = await Lesson.find({
      sectionId: req.params.sectionId,
    }).sort({ order: 1 });

    res.json({
      success: true,
      count: lessons.length,
      lessons,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// Update Lesson
exports.updateLesson = async (req, res) => {
  try {
    const updateData = { ...req.body };

    if (req.body.courseId && !mongoose.Types.ObjectId.isValid(req.body.courseId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Course ID",
      });
    }

    if (req.body.sectionId && !mongoose.Types.ObjectId.isValid(req.body.sectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Section ID",
      });
    }

    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    if (req.body.courseId) {
      const course = await Course.findById(req.body.courseId);

      if (!course) {
        return res.status(404).json({
          success: false,
          message: "Course not found",
        });
      }
    }

    if (req.body.sectionId) {
      const section = await Section.findById(req.body.sectionId);

      if (!section) {
        return res.status(404).json({
          success: false,
          message: "Section not found",
        });
      }

      const effectiveCourseId = req.body.courseId
        ? req.body.courseId
        : lesson.courseId.toString();

      if (section.courseId.toString() !== effectiveCourseId) {
        return res.status(400).json({
          success: false,
          message: "Section does not belong to this course",
        });
      }
    }

    if (req.files?.video?.length > 0) {
      const videoFile = req.files.video[0];
      updateData.videoUrl = getUploadedUrl(videoFile);
      updateData.videoPublicId = videoFile.filename || "";
    }

    if (req.files?.pdf?.length > 0) {
      const pdfFile = req.files.pdf[0];
      updateData.pdfUrl = getUploadedUrl(pdfFile);
      updateData.pdfPublicId = pdfFile.filename || "";
    }

    const updatedLesson = await Lesson.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        new: true,
      }
    );

    res.json({
      success: true,
      message: "Lesson updated",
      lesson: updatedLesson,
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// Delete Lesson
exports.deleteLesson = async (req, res) => {
  try {

    const lesson = await Lesson.findById(req.params.id);
    if (!lesson) {
      return res.status(404).json({ success: false, message: "Lesson not found" });
    }

    // Helper to extract Cloudinary public_id from a url
    const getPublicIdFromUrl = (url) => {
      if (!url) return null;
      const cleaned = url.split("?")[0];
      // match /upload/(v1234/)?<public_id>.<ext>
      const m = cleaned.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
      return m ? m[1] : null;
    };

    const deleteFromCloudinary = async (url, publicId, resourceType) => {
      const targetId = publicId || getPublicIdFromUrl(url);
      if (!targetId) return;
      try {
        await cloudinary.uploader.destroy(targetId, { resource_type: resourceType });
      } catch (err) {
        // log and continue; don't block deletion if Cloudinary fails
        console.error(`Cloudinary delete failed for ${targetId}:`, err.message || err);
      }
    };

    // Delete associated files from Cloudinary if present
    if (lesson.videoUrl || lesson.videoPublicId) {
      await deleteFromCloudinary(lesson.videoUrl, lesson.videoPublicId, "video");
    }

    if (lesson.pdfUrl || lesson.pdfPublicId) {
      await deleteFromCloudinary(lesson.pdfUrl, lesson.pdfPublicId, "raw");
    }

    await Lesson.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: "Lesson deleted successfully" });

  } catch (error) {

    res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};