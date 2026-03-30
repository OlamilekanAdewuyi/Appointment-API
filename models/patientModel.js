const mongoose = require ("mongoose");

const { Schema, model } = mongoose;

const appointmentSchema = new Schema({
    patientName:  { type: String, required: true },
    patientEmail: { type: String, required: true },
    doctorName:   { type: String, required: true },
    date:         { type: String, required: true },
    startTime:    { type: String, required: true },
    reason:       { type: String, required: true },
    status:       { type: String, default: "pending" },
}, { timestamps: true });


const patientModel = model("Appointment", appointmentSchema);

module.exports = patientModel;