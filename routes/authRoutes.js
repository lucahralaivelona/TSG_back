const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const { login } = require("../controllers/authController");
// Route de login
router.post("/login", login);
// Vérifier token
router.get("/verify", (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token manquant"
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "votre_secret_jwt_par_defaut"
    );

    res.json({
      success: true,
      user: {
        id: decoded.userId,
        username: decoded.username,
        role: decoded.role
      }
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Token invalide"
    });
  }
});

// Route de test
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Auth routes fonctionnent"
  });
});

module.exports = router;