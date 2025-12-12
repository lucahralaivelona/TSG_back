const Department = require("../models/department");

exports.create = (req, res) => Department.create(req.body).then(r=>res.status(201).json(r));
exports.getAll = (req, res) => Department.find().then(r=>res.json(r));
exports.getOne = (req, res) => Department.findById(req.params.id).then(r=>res.json(r));
exports.update = (req, res) => Department.findByIdAndUpdate(req.params.id, req.body, {new:true}).then(r=>res.json(r));
exports.delete = (req, res) => Department.findByIdAndDelete(req.params.id).then(()=>res.json({message:"Department deleted"}));
