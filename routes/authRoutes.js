const express = require("express");
const router = express.Router();
const {
  register,
  login,
  logout,
  getMe,
  updateMe,
} = require("../controller/authcontroller");
const { protect } = require("../middleware/authMiddleware");

router.post("/register", register);
router.post("/login", login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);

module.exports = router;
