const multer = require("multer");
const path = require("path");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    let folder = "LMS/lessons";

    if (file.fieldname === "video") {
      return {
        folder: "LMS/videos",
        resource_type: "video",
        public_id: `${Date.now()}-${path.parse(file.originalname).name}`,
      };
    }

    if (file.fieldname === "pdf") {
      return {
        folder: "LMS/pdfs",
        resource_type: "raw",
        public_id: `${Date.now()}-${path.parse(file.originalname).name}`,
      };
    }

    return {
      folder,
      resource_type: "image",
      public_id: `${Date.now()}-${path.parse(file.originalname).name}`,
    };
  },
});

module.exports = multer({ storage });