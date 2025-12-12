const Shift = require("../models/shift");

exports.create = (req, res) => Shift.create(req.body).then(r => res.status(201).json(r));
exports.getAll = (req, res) => Shift.find().then(r => res.json(r));
exports.getOne = (req, res) => Shift.findById(req.params.id).then(r => res.json(r));
exports.update = (req, res) => Shift.findByIdAndUpdate(req.params.id, req.body, { new: true }).then(r => res.json(r));
exports.delete = (req, res) => Shift.findByIdAndDelete(req.params.id).then(() => res.json({ message: "Shift deleted" }));
