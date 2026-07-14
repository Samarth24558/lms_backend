const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const {
  register,
  login,
  profile,
  logout,
} = require("../controllers/authController");

router.post("/register", register);

router.post("/login", login);

router.post("/logout", auth, logout);

router.get("/profile", auth, profile);

module.exports = router;