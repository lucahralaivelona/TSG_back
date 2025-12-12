// test-checkin.js
const ZKLib = require('node-zklib');

(async () => {
    const ip = "192.168.88.13";   // <<< 🔥 MET L'IP DE TON TERMINAL ICI
    const port = 4370;

    const zk = new ZKLib(ip, port, 10000, 4000);

    try {
        console.log("🔌 Connexion au terminal...");
        await zk.createSocket();

        console.log("📥 Récupération des logs de présence...");
        const attendances = await zk.getAttendances();

        console.log("---- LOGS DE PRÉSENCE ----");
        console.log(attendances.data);

        console.log(`\n✔ Nombre total de check-in/check-out : ${attendances.data.length}`);

        console.log("📌 Format d'un log ZKTeco :");
        console.log(`{
    uid: Identifiant user,
    id: Id de la pointe,
    state: 0,
    timestamp: "2025-01-10T08:30:45"
}`);

        await zk.disconnect();
        console.log("🔌 Déconnexion OK");

    } catch (error) {
        console.error("❌ Erreur :", error);
    }
})();
