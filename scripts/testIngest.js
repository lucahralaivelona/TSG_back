// scripts/testIngest.js
const fs = require("fs");
const { ingestRawLogs } = require("../services/zkteco.service");

async function testIngest() {
  // Lire le fichier JSON
  const data = fs.readFileSync("./zkteco_logs_4months_format.json", "utf-8");
  const logs = JSON.parse(data);

  console.log(`⚡ Lecture terminée : ${logs.length} logs`);

  // Insertion via le service
  const result = await ingestRawLogs(logs);

  console.log(`🎉 Logs insérés : ${result.inserted}`);
  return result;
}

module.exports = testIngest;
