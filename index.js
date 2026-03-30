const express = require("express");
const app = express();
require("dotenv").config();
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const patientModel = require("./models/patientModel");

const port      = process.env.PORT;
const MONGO_URI = process.env.URI;

app.use(express.urlencoded({ extended: true }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


mongoose.connect(MONGO_URI)
    .then(() => {
        console.log("Connected to MongoDB");
    })
    .catch((err) => {
        console.log("Error connecting to MongoDB", err);
    });


const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: "olamilekanadewuyi90@gmail.com",
        pass: process.env.GOOGLE_APP_PASSWORD,
    },
});



app.post("/bookAppointment", (req, res) => {
    const { patientName, patientEmail, doctorName, date, startTime, reason } = req.body;

    if (!patientName || !patientEmail || !doctorName || !date || !startTime || !reason) {
        return res.status(400).json({ message: "All fields are required." });
    }

    const newAppointment = new patientModel({
        patientName,
        patientEmail,
        doctorName,
        date,
        startTime,
        reason,
    });

    newAppointment.save()
        .then((appointment) => {
            console.log("Appointment booked:", appointment._id);

            (async () => {
                const info = await transporter.sendMail({
                    from: `"HealthApp" <"olamilekanadewuyi90@gmail.com">`,
                    to: patientEmail,
                    subject: "Appointment Confirmed",
                    text: `Hi ${patientName}, your appointment with Dr. ${doctorName} on ${date} at ${startTime} has been booked successfully.`,
                });
                console.log("Confirmation email sent: %s", info.messageId);
            })();

            res.status(201).json({ message: "Appointment booked successfully.", appointment });
        })
        .catch((err) => {
            console.log("Error booking appointment", err);
            res.status(500).json({ message: "Error booking appointment", error: err.message });
        });
});

app.get("/allAppointments", (req, res) => {
    patientModel.find()
        .then((appointments) => {
            console.log(`Found ${appointments.length} appointment(s)`);
            res.json({ total: appointments.length, appointments });
        })
        .catch((err) => {
            console.log("Error fetching appointments", err);
            res.status(500).json({ message: "Error fetching appointments", error: err.message });
        });
});

app.get("/appointment/:id", (req, res) => {
    patientModel.findById(req.params.id)
        .then((appointment) => {
            if (!appointment) {
                return res.status(404).json({ message: "Appointment not found." });
            }
            res.json({ appointment });
        })
        .catch((err) => {
            console.log("Error fetching appointment", err);
            res.status(500).json({ message: "Error fetching appointment", error: err.message });
        });
});

app.patch("/cancelAppointment/:id", (req, res) => {
    patientModel.findById(req.params.id)
        .then((appointment) => {
            if (!appointment) {
                return res.status(404).json({ message: "Appointment not found." });
            }

            if (appointment.status === "cancelled") {
                return res.status(400).json({ message: "Appointment is already cancelled." });
            }

            appointment.status = "cancelled";
            appointment.save()
                .then((updated) => {
                    console.log("Appointment cancelled:", updated._id);

                    (async () => {
                        const info = await transporter.sendMail({
                            from: `"HealthApp" <${process.env.EMAIL_USER}>`,
                            to: updated.patientEmail,
                            subject: "Appointment Cancelled",
                            text: `Hi ${updated.patientName}, your appointment with Dr. ${updated.doctorName} on ${updated.date} at ${updated.startTime} has been cancelled.`,
                        });
                        console.log("Cancellation email sent: %s", info.messageId);
                    })();

                    res.json({ message: "Appointment cancelled successfully.", appointment: updated });
                })
                .catch((err) => {
                    console.log("Error cancelling appointment", err);
                    res.status(500).json({ message: "Error cancelling appointment", error: err.message });
                });
        })
        .catch((err) => {
            console.log("Error finding appointment", err);
            res.status(500).json({ message: "Error finding appointment", error: err.message });
        });
});


app.get("/", (req, res) => {
    res.send("Appointment API is running");
});

app.listen(port, () => {
    console.log(`server running on port ${port}`);
});