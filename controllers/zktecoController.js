require("dotenv").config();
const zkModule = require("node-zklib");

// Gestion flexible selon la version de node-zklib
const ZKLib = zkModule.ZKLib || zkModule;

const zkConfig = {
  ip: process.env.ZKTECO_IP,
  port: parseInt(process.env.ZKTECO_PORT) || 4370,
  timeout: 5000,
  inport: 5200,
};

exports.getUsers = async (req, res) => {
  let zkInstance;
  try {
    zkInstance = new ZKLib(zkConfig.ip, zkConfig.port, zkConfig.timeout, zkConfig.inport);

    // 1️⃣ Connexion TCP
    await zkInstance.createSocket();

    // 2️⃣ Activer le device (important pour certaines versions)
    if (typeof zkInstance.enableDevice === "function") {
      await zkInstance.enableDevice();
    }

    // 3️⃣ Récupération des utilisateurs selon méthode disponible
    let users = [];
    if (typeof zkInstance.getUsers === "function") {
      users = await zkInstance.getUsers();
    } else if (typeof zkInstance.getUser === "function") {
      users = await zkInstance.getUser();
    } else {
      throw new Error("Aucune méthode de récupération des utilisateurs disponible dans node-zklib");
    }

    // 4️⃣ Réponse JSON
    res.json(users);

  } catch (err) {
    console.error("Erreur récupération utilisateurs ZKTeco :", err);
    res.status(500).json({ error: "Impossible de récupérer les utilisateurs", details: err.message });
  } finally {
    // 5️⃣ Déconnexion propre
    if (zkInstance && typeof zkInstance.disconnect === "function") {
      try {
        await zkInstance.disconnect();
      } catch (_) { }
    }
  }
};
