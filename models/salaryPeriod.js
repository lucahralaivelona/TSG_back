const mongoose = require("mongoose");

const SalaryPeriodSchema = new mongoose.Schema({
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: { type: String, default: "open" }
}, { timestamps: true });

module.exports = mongoose.model("SalaryPeriod", SalaryPeriodSchema);
