const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");
const admin = require("../middleware/admin");
const upload = require("../middleware/upload");

const {
  getUsers,
  updateProfile,
  deleteUser,
} = require("../controllers/userController");

const { createUser } = require("../controllers/userController");

router.get("/", auth, admin, getUsers);

router.post("/", auth, admin, createUser);

router.put(
  "/profile",
  auth,
  upload.single("avatar"),
  updateProfile
);

router.delete("/:id", auth, admin, deleteUser);

module.exports = router;