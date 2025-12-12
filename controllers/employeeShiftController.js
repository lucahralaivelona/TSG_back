const EmployeeShift = require("../models/employeeShift");

exports.create = (req, res) => EmployeeShift.create(req.body).then(r => res.status(201).json(r));
exports.getAll = (req, res) => EmployeeShift.find().populate("employeeId shiftId").then(r => res.json(r));
exports.getOne = (req, res) => EmployeeShift.findById(req.params.id).then(r => res.json(r));
exports.update = (req, res) => EmployeeShift.findByIdAndUpdate(req.params.id, req.body, { new: true }).then(r => res.json(r));
exports.delete = (req, res) => EmployeeShift.findByIdAndDelete(req.params.id).then(() => res.json({ message: "EmployeeShift deleted" }));
