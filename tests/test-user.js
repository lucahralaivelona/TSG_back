// test-users.js
const ZKLib = require('node-zklib');

(async () => {
    const ip = "192.168.88.13";   // <<< 🔥 CHANGE L'IP ICI
    const port = 4370;

    const zk = new ZKLib(ip, port, 10000, 4000);

    try {
        console.log("🔌 Connexion au terminal...");
        await zk.createSocket();

        console.log("📥 Récupération des utilisateurs...");
        const users = await zk.getUsers();

        console.log("---- UTILISATEURS DU TERMINAL ----");
        console.log(users.data);

        console.log(`\n✔ Nombre d'utilisateurs trouvés : ${users.data.length}`);

        await zk.disconnect();
        console.log("🔌 Déconnexion OK");

    } catch (error) {
        console.error("❌ Erreur :", error);
    }
})();
