const Section = require("../models/Section");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");

// Create Section
exports.createSection = async (req, res) => {
  try {
    const { courseId, title, description, order } = req.body;

    const course = await Course.findById(courseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const section = await Section.create({
      courseId,
      title,
      description,
      order,
    });

    res.status(201).json({
      success: true,
      message: "Section created successfully",
      section,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Sections by Course
exports.getSections = async (req, res) => {
  try {
    const sections = await Section.find({
      courseId: req.params.courseId,
    }).sort({ order: 1 });

    const result = await Promise.all(
      sections.map(async (section) => {
        const lessons = await Lesson.find({
          sectionId: section._id,
        }).sort({ order: 1 });

        return {
          ...section.toObject(),
          lessons,
        };
      })
    );

    res.json({
      success: true,
      count: result.length,
      sections: result,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Section
exports.updateSection = async (req, res) => {
  try {
    const section = await Section.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
      }
    );

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found",
      });
    }

    res.json({
      success: true,
      message: "Section updated successfully",
      section,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete Section
exports.deleteSection = async (req, res) => {
  try {
    const section = await Section.findByIdAndDelete(req.params.id);

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found",
      });
    }

    res.json({
      success: true,
      message: "Section deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};