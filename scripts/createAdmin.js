const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/user");
require("dotenv").config();

async function createAdmin() {
  try {
    // Utilisez MONGO_URI au lieu de MONGODB_URI
    const mongoURI = process.env.MONGO_URI || "mongodb://localhost:27017/TSG";
    
    console.log(`Connexion à: ${mongoURI}`);
    await mongoose.connect(mongoURI);
    console.log("✅ Connecté à MongoDB");
    
    // Vérifier si l'admin existe déjà
    const existingAdmin = await User.findOne({ email: "lucahralaivelona@gmail.com" });
    
    if (existingAdmin) {
      console.log("L'administrateur existe déjà");
      await mongoose.disconnect();
      return;
    }

    // Créer l'admin
    const adminData = {
      username: "lucah",
      email: "lucahralaivelona@gmail.com",
      password: "incorrect", // À changer après la première connexion !
      role: "admin"
    };

    const admin = new User(adminData);
    await admin.save();

    console.log("✅ Administrateur créé avec succès !");
    console.log("Email: admin@example.com");
    console.log("Mot de passe: admin123");
    console.log("⚠️ IMPORTANT: Changez le mot de passe après la première connexion !");

  } catch (error) {
    console.error("❌ Erreur:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("Déconnecté de MongoDB");
  }
}

// Exécuter le script
createAdmin();