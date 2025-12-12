const Notification = require("../models/notification");

exports.create = (req, res) => Notification.create(req.body).then(r => res.status(201).json(r));
exports.getAll = (req, res) => Notification.find().populate("employeeId").then(r => res.json(r));
exports.getOne = (req, res) => Notification.findById(req.params.id).then(r => res.json(r));
exports.update = (req, res) => Notification.findByIdAndUpdate(req.params.id, req.body, { new: true }).then(r => res.json(r));
exports.delete = (req, res) => Notification.findByIdAndDelete(req.params.id).then(() => res.json({ message: "Notification deleted" }));
