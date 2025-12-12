const mongoose = require("mongoose");

const EmployeeShiftSchema = new mongoose.Schema({
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: "Shift", required: true },
    date: { type: Date, required: true }
}, { timestamps: true });

module.exports = mongoose.model("EmployeeShift", EmployeeShiftSchema);
