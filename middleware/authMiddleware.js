const jwt = require("jsonwebtoken");
const User = require("../models/user");

exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1) Vérifier si le token est dans les headers
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }
    // 2) Vérifier si le token est dans les cookies
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    // 3) Si pas de token
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Vous n'êtes pas connecté. Veuillez vous connecter pour accéder à cette ressource."
      });
    }

    // 4) Vérifier le token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "votre_secret_jwt_par_defaut"
    );

    // 5) Vérifier si l'utilisateur existe toujours
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "L'utilisateur associé à ce token n'existe plus."
      });
    }

    // 6) Ajouter l'utilisateur à la requête
    req.user = user;
    next();
  } catch (error) {
    console.error("Erreur middleware auth:", error);

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Token invalide. Veuillez vous reconnecter."
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Votre session a expiré. Veuillez vous reconnecter."
      });
    }

    res.status(500).json({
      success: false,
      message: "Erreur d'authentification"
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Utilisateur non authentifié"
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Vous n'avez pas les permissions nécessaires. Rôle requis: ${roles.join(", ")}`
      });
    }

    next();
  };
};

// Middleware optionnel pour les routes publiques/privées mixtes
exports.optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (token) {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || "votre_secret_jwt_par_defaut"
      );
      req.user = await User.findById(decoded.userId);
    }

    next();
  } catch (error) {
    // En mode optionnel, on ignore les erreurs de token
    next();
  }
};