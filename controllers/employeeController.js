// controllers/employee.controller.js
const Employee = require("../models/employee");
const upload = require("../middleware/upload")

exports.create = async (req, res) => {
  try {
    const data = req.body;

    if (req.file) {
      data.employeeImage = "/uploads/" + req.file.filename;
    } else {
      console.log('Aucun fichier reçu');
      data.employeeImage = "/uploads/default.png"; // Valeur par défaut si aucun fichier n'est téléchargé
    }

    const emp = await Employee.create(data);
    res.json(emp);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

    
exports.getAll = (req, res) =>
  Employee.find()
    .populate("departmentId", "name") // récupère uniquement le name du département
    .then(r => res.json(r))
    .catch(err => res.status(500).json({ error: err.message }));

exports.getOne = (req, res) =>
  Employee.findById(req.params.id)
    .populate("departmentId", "name")
    .then(r => res.json(r))
    .catch(err => res.status(500).json({ error: err.message }));

exports.update = (req, res) =>
  Employee.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .then(r => res.json(r))
    .catch(err => res.status(500).json({ error: err.message }));

exports.delete = (req, res) =>
  Employee.findByIdAndDelete(req.params.id)
    .then(() => res.json({ message: "Employee deleted" }))
    .catch(err => res.status(500).json({ error: err.message }));

/**
 * Spéciale : Create OR Update selon deviceUserId
 */
exports.createOrUpdate = (req, res) => {
  const { deviceUserId } = req.body;
  if (!deviceUserId)
    return res.status(400).json({ error: "deviceUserId required" });

  Employee.findOneAndUpdate(
    { deviceUserId: String(deviceUserId) },
    { $set: req.body },
    { new: true, upsert: true }
  )
    .then(r => res.json(r))
    .catch(err => res.status(500).json({ error: err.message }));
};
