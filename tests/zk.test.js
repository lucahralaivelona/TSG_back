import pkg from "node-zklib";
const ZKLib = pkg;

const ZK_IP = "192.168.88.13";  // IP du terminal
const ZK_PORT = 4370;            // Port TCP par défaut
const TIMEOUT = 10000;           // Timeout 10s

async function testZK() {
  const zk = new ZKLib(ZK_IP, ZK_PORT, TIMEOUT); // <-- juste un nombre, pas un objet

  try {
    console.log("Connexion au terminal ZKTeco...");
    await zk.createSocket();

    console.log("Récupération des utilisateurs...");
    const users = await zk.getAttendances();

    console.log(`Nombre d'utilisateurs récupérés: ${users.data.length}`);
    console.log(users.data);

    console.log("Déconnexion...");
    zk.disconnect();
    console.log("Test terminé avec succès ✅");

  } catch (err) {
    console.error("Erreur lors de la connexion ou récupération des utilisateurs :");
    console.error(err);
    try { zk.disconnect(); } catch(e){};
  }
}

testZK();
