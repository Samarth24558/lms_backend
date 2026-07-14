const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const upload = require("../middleware/uploadCertificateTemplate");

const {
  createTemplate,
  getActiveTemplate,
} = require("../controllers/certificateTemplateController");

router.post(
  "/",
  auth,
  admin,
  upload.single("template"),
  createTemplate
);

router.get("/active", getActiveTemplate);

module.exports = router;
