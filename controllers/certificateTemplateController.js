const CertificateTemplate = require("../models/CertificateTemplate");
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

exports.createTemplate = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Certificate template image is required.",
      });
    }

    const imageUrl = req.file?.path || req.file?.url || "";
    const imagePublicId = req.file?.filename || req.file?.public_id || "";

    const existing = await CertificateTemplate.findOne({ active: true });

    if (existing) {
      if (existing.imagePublicId) {
        await cloudinary.uploader.destroy(existing.imagePublicId, {
          resource_type: "image",
        });
      }

      existing.imageUrl = imageUrl;
      existing.imagePublicId = imagePublicId;
      await existing.save();

      return res.json({
        success: true,
        message: "Certificate template updated successfully.",
        template: existing,
      });
    }

    const template = await CertificateTemplate.create({
      imageUrl,
      imagePublicId,
      active: true,
    });

    res.status(201).json({
      success: true,
      message: "Certificate template uploaded successfully.",
      template,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getActiveTemplate = async (req, res) => {
  try {
    const template = await CertificateTemplate.findOne({ active: true });

    if (!template) {
      return res.status(404).json({
        success: false,
        message: "No active certificate template found.",
      });
    }

    res.json({
      success: true,
      template,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
