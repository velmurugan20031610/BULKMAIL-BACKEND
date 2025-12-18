require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());

/* ===============================
   🔗 MongoDB Atlas Connection
================================ */
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Atlas Connected ✅"))
  .catch(err => console.log("MongoDB Error ❌", err));

/* ===============================
   📦 Mongoose Schema & Model
================================ */
const mailSchema = new mongoose.Schema({
  message: String,
  emailList: [String],
  status: String,
  date: {
    type: Date,
    default: Date.now
  }
});

const Mail = mongoose.model("Mail", mailSchema);

/* ===============================
   📧 Nodemailer Setup
================================ */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "velmurugan20031610@gmail.com",   // 🔴 your gmail
    pass: "yxdwmrfnxlzrrbgr"                 // 🔴 app password
  }
});

/* ===============================
   🚀 Send Bulk Email API
================================ */
app.post("/sendemail", async (req, res) => {
  const { msg, emailList } = req.body;

  try {
    for (let email of emailList) {
      await transporter.sendMail({
        from: "velmurugan20031610@gmail.com",
        to: email,
        subject: "Bulk Mail",
        text: msg
      });
    }

    // ✅ Save success history
    await Mail.create({
      message: msg,
      emailList: emailList,
      status: "Sent"
    });

    res.send(true);
  } catch (error) {
    console.log("Mail Error ❌", error);

    // ❌ Save failure history
    await Mail.create({
      message: msg,
      emailList: emailList,
      status: "Failed"
    });

    res.send(false);
  }
});

/* ===============================
   📜 Email History API
================================ */
app.get("/history", async (req, res) => {
  try {
    const history = await Mail.find().sort({ date: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch history" });
  }
});

/* ===============================
   🟢 Start Server
================================ */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT} 🚀`);
});
