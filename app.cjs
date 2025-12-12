const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const path = require("path");

/* const zktecoRoutes = require("./routes/zktecoRoutes"); */
const employeeRoutes = require("./routes/employeeRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const shiftRoutes = require("./routes/shiftRoutes");
const employeeShiftRoutes = require("./routes/employeeShiftRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const salaryPeriodRoutes = require("./routes/salaryRoutes");
const zktecoRoutes = require("./routes/zktecoRoutes");
const scoreRoutes = require("./routes/scoreRoutes");
const upload = require("./middleware/upload");
const checkin = require("./routes/checkin");

// Import des nouvelles routes d'authentification
const authRoutes = require("./routes/authRoutes");

// Middleware d'authentification
const { protect } = require("./middleware/authMiddleware");

// Script d’ingestion
const testIngest = require("./scripts/testIngest");

dotenv.config();

const app = express();

// ============ MIDDLEWARE DE SÉCURITÉ ============
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" } // IMPORTANT pour les images
}));

// Configuration CORS UNE SEULE FOIS
app.use(cors({
  origin: "*",
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  exposedHeaders: ['Content-Length', 'Content-Type', 'Content-Disposition']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============ SERVIR LES FICHIERS STATIQUES ============
// IMPORTANT: Ajoutez ces headers pour toutes les ressources statiques
const staticOptions = {
  setHeaders: (res, path) => {
    res.header('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:8080');
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');
    res.header('Access-Control-Allow-Methods', 'GET');
    
    // Cache pour les images
    if (path.endsWith('.jpg') || path.endsWith('.jpeg') || path.endsWith('.png')) {
      res.header('Cache-Control', 'public, max-age=31536000');
    }
  }
};

// Dossiers statiques AVEC options
app.use("/uploads", express.static(path.join(__dirname, "uploads"), staticOptions));
app.use("/images", express.static(path.join(__dirname, "public/images"), staticOptions));

// ============ ROUTES PUBLIQUES (sans authentification) ============
app.use("/api/auth", authRoutes); // Routes de login/register

// Endpoint de santé publique (accessible sans auth)
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "OK", 
    message: "Serveur fonctionnel",
    timestamp: new Date().toISOString()
  });
});

// ============ ROUTES PROTÉGÉES (avec authentification) ============
// Protéger chaque route individuellement
app.use("/api/employees", protect, employeeRoutes);
app.use("/api/attendance", protect, attendanceRoutes);
app.use("/api/departments", protect, departmentRoutes);
app.use("/api/shifts", protect, shiftRoutes);
app.use("/api/employeeShifts", protect, employeeShiftRoutes);
app.use("/api/notifications", protect, notificationRoutes);
app.use("/api/salaryPeriods", protect, salaryPeriodRoutes);
app.use("/api/zk", zktecoRoutes);
app.use("/api/scores", protect, scoreRoutes);
app.use("/api/checkin", checkin); // Cette route reste publique si nécessaire

// -----------------------------
// Endpoint TEST INGESTION ZKTECO (protégé)
// -----------------------------
app.get("/test-ingest", protect, async (req, res) => {
  try {
    const result = await testIngest(); // utilise la connexion MongoDB existante
    res.json({ status: "ok", inserted: result.inserted });
  } catch (err) {
    console.error("Erreur ingestion:", err);
    res.status(500).json({ error: err.message });
  }
});

// Route spéciale pour accéder aux images d'employés sans auth
app.get("/uploads/:filename", (req, res, next) => {
  // Cette route permet d'accéder aux images sans authentification
  res.header('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:8080');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Cross-Origin-Resource-Policy', 'cross-origin');
  
  // Servir le fichier
  const options = {
    root: path.join(__dirname, 'uploads'),
    dotfiles: 'deny',
    headers: {
      'x-timestamp': Date.now(),
      'x-sent': true
    }
  };
  
  const fileName = req.params.filename;
  res.sendFile(fileName, options, (err) => {
    if (err) {
      next(err);
    }
  });
});

// ============ ROUTE 404 (CORRIGÉE) ============
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route non trouvée: ${req.method} ${req.originalUrl}`
  });
});

// ============ MIDDLEWARE DE GESTION D'ERREURS GLOBAL ============
app.use((err, req, res, next) => {
  console.error("Erreur serveur:", err.stack);
  
  // Erreur JWT
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      success: false,
      message: "Token invalide"
    });
  }
  
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      success: false,
      message: "Token expiré"
    });
  }
  
  // Erreur MongoDB
  if (err.name === "MongoError" || err.name === "MongoServerError") {
    return res.status(500).json({
      success: false,
      message: "Erreur de base de données",
      error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
  }
  
  // Erreur générale
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Erreur serveur interne",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
});

module.exports = app;