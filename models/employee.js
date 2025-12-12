const mongoose = require("mongoose");

const EmployeeSchema = new mongoose.Schema({
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    phone: String,
    deviceUserId: { type: String, unique: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department" },
    position: String,
    hireDate: Date,
    employeeImage: { type: String },
    status: { type: String, default: "active" }
}, { timestamps: true });

module.exports = mongoose.model("Employee", EmployeeSchema);
