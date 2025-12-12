const SalaryPeriod = require("../models/salaryPeriod");

exports.create = (req, res) => SalaryPeriod.create(req.body).then(r => res.status(201).json(r));
exports.getAll = (req, res) => SalaryPeriod.find().then(r => res.json(r));
exports.getOne = (req, res) => SalaryPeriod.findById(req.params.id).then(r => res.json(r));
exports.update = (req, res) => SalaryPeriod.findByIdAndUpdate(req.params.id, req.body, { new: true }).then(r => res.json(r));
exports.delete = (req, res) => SalaryPeriod.findByIdAndDelete(req.params.id).then(() => res.json({ message: "SalaryPeriod deleted" }));
