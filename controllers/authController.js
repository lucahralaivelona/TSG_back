const User = require("../models/user");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Générer un token JWT
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET || "votre_secret_jwt_par_defaut",
    { expiresIn: process.env.JWT_EXPIRES_IN || "24h" }
  );
};

// Générer un refresh token
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET || "votre_refresh_secret_par_defaut",
    { expiresIn: "7d" }
  );
};

exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validation
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Nom d'utilisateur et mot de passe requis",
      });
    }

    // Trouver l'utilisateur
    const user = await User.findOne({
  $or: [{ email: username }, { username }]
}).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Identifiants incorrects",
      });
    }


    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Identifiants incorrects",
      });
    }

    // Générer tokens
    const token = generateToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    // Stocker refresh token
    user.refreshToken = refreshToken;
    await user.save();

    res.json({
      success: true,
      message: "Connexion réussie",
      token,
      refreshToken,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Erreur connexion:", error);
    res.status(500).json({
      success: false,
      message: "Erreur serveur lors de la connexion",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: "Refresh token requis",
      });
    }

    // Vérifier le refresh token
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET || "votre_refresh_secret_par_defaut"
    );

    // Vérifier si l'utilisateur existe toujours
    const user = await User.findById(decoded.userId);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token invalide",
      });
    }

    // Générer nouveau token
    const newToken = generateToken(user._id, user.role);

    res.json({
      success: true,
      token: newToken,
    });
  } catch (error) {
    console.error("Erreur refresh token:", error);
    res.status(401).json({
      success: false,
      message: "Refresh token invalide",
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -refreshToken"
    );

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Erreur récupération profil:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération du profil",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    // Supprimer le refresh token de l'utilisateur
    await User.findByIdAndUpdate(req.user.id, { refreshToken: null });

    res.json({
      success: true,
      message: "Déconnexion réussie",
    });
  } catch (error) {
    console.error("Erreur déconnexion:", error);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la déconnexion",
    });
  }
};

// Vérifier token (pour le frontend)
exports.verifyToken = async (req, res) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Token manquant",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "votre_secret_jwt_par_defaut"
    );

    const user = await User.findById(decoded.userId).select(
      "-password -refreshToken"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Utilisateur non trouvé",
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Token invalide",
    });
  }
};
