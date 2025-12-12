const express = require('express');
const router = express.Router();
const axios = require('axios');
const Employee = require('../models/employee'); // ton modèle Mongoose

router.get('/checkin-available', async (req, res) => {
  try {
    const zkRes = await axios.get('http://localhost:5000/api/zk/users');

    console.log('zkRes.data =', zkRes.data);

    // Tous les users depuis ZKTeco
    const allUsers = zkRes.data.data; // tableau d'objets { userId, name, ... }

    // IDs déjà assignés dans Employee
    const assigned = await Employee.find({}, 'deviceUserId').lean();
    const assignedIds = assigned.map(e => e.deviceUserId);

    console.log('assignedIds =', assignedIds);

    // Filtrer ceux qui ne sont pas encore assignés
    const availableUsers = allUsers
      .filter(u => !assignedIds.includes(u.userId))
      .map(u => ({ userId: u.userId, name: u.name }));

    console.log('availableUsers =', availableUsers);

    res.json({ availableUsers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erreur lors de la récupération des ID disponibles' });
  }
});

module.exports = router;
