require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

/* ===============================
   MongoDB
================================ */
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Atlas Connected ✅"))
  .catch(err => console.error("MongoDB Error ❌", err));

/* ===============================
   Schema
================================ */
const mailSchema = new mongoose.Schema({
  message: String,
  emailList: [String],
  status: String,
  date: { type: Date, default: Date.now }
});

const Mail = mongoose.model("Mail", mailSchema);

/* ===============================
   Brevo SMTP (RENDER FIXED)
================================ */
const transporter = nodemailer.createTransport({
  host: "smtp-relay.brevo.com",
  port: 587,
  secure: false,
  requireTLS: true,
  auth: {
    user: process.env.BREVO_USER, // example: 9e8657001@smtp-brevo.com
    pass: process.env.BREVO_PASS  // SMTP KEY (not API key)
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000
});

/* 🔥 VERY IMPORTANT — VERIFY SMTP */
transporter.verify((err, success) => {
  if (err) {
    console.error("SMTP NOT READY ❌", err.message);
  } else {
    console.log("SMTP READY ✅ Brevo connected");
  }
});

/* ===============================
   Send Email API
================================ */
app.post("/sendemail", async (req, res) => {
  const { msg, emailList } = req.body;

  if (!msg || !emailList || emailList.length === 0) {
    return res.status(400).send(false);
  }

  try {
    for (const email of emailList) {
      await transporter.sendMail({
        from: '"BulkMail" <velmurugan20031610@gmail.com>', // VERIFIED sender
        to: email,
        subject: "Bulk Mail",
        text: msg
      });
    }

    await Mail.create({
      message: msg,
      emailList,
      status: "Sent"
    });

    res.send(true);
  } catch (error) {
    console.error("MAIL SEND ERROR ❌", error.message);

    await Mail.create({
      message: msg,
      emailList,
      status: "Failed"
    });

    res.send(false);
  }
});

/* ===============================
   History API
================================ */
app.get("/history", async (req, res) => {
  try {
    const history = await Mail.find().sort({ date: -1 });
    res.json(history);
  } catch {
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

/* ===============================
   Server
================================ */
const PORT = process.env.PORT || 10000;
app.listen(PORT, () =>
  console.log(`Backend running on port ${PORT} 🚀`)
);
