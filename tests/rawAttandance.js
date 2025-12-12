const axios = require("axios");
const dayjs = require("dayjs");

// Fonction pour envoyer une requête POST pour un jour donné
async function postDailyScore(date) {
  try {
    const response = await axios.post("http://localhost:5000/api/attendance/compute-daily", {
      date: date
    });
    console.log(`Daily score pour le ${date} posté avec succès!`);
    console.log("Réponse: ", response.data);
  } catch (error) {
    console.error(`Erreur lors du posting pour ${date}:`, error.response ? error.response.data : error.message);
  }
}

// Fonction pour générer toutes les dates entre startDate et endDate (inclus)
function generateDateRange(startDate, endDate) {
  let dates = [];
  let currentDate = dayjs(startDate);

  while (currentDate.isBefore(dayjs(endDate).add(1, 'day'))) {
    dates.push(currentDate.format('YYYY-MM-DD'));
    currentDate = currentDate.add(1, 'day');
  }

  return dates;
}

// Fonction principale pour exécuter le script
async function automateDailyScores(startDate, endDate) {
  const dateRange = generateDateRange(startDate, endDate);
  for (let date of dateRange) {
    await postDailyScore(date);
  }
}

// Paramètres de plage de dates (ajuste ces valeurs)
const startDate = "2025-08-11"; // Date de début
const endDate = "2025-12-05";   // Date de fin

automateDailyScores(startDate, endDate);
