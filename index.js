require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const axios = require("axios");

const app = express();
app.use(cors());
app.use(express.json());

/* ===============================
   MongoDB
================================ */
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch(err => console.log("MongoDB Error ❌", err));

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
   SEND EMAIL (BREVO API)
================================ */
app.post("/sendemail", async (req, res) => {
  const { msg, emailList } = req.body;

  try {
    for (let email of emailList) {
      await axios.post(
        "https://api.brevo.com/v3/smtp/email",
        {
          sender: {
            name: "BulkMail",
            email: "velmurugan20031610@gmail.com" // verified sender
          },
          to: [{ email }],
          subject: "Bulk Mail",
          textContent: msg
        },
        {
          headers: {
            "api-key": process.env.BREVO_API_KEY,
            "Content-Type": "application/json"
          }
        }
      );
    }

    await Mail.create({
      message: msg,
      emailList,
      status: "Sent"
    });

    res.send(true);
  } catch (err) {
    console.error("MAIL ERROR ❌", err.response?.data || err.message);

    await Mail.create({
      message: msg,
      emailList,
      status: "Failed"
    });

    res.send(false);
  }
});

/* ===============================
   HISTORY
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
   SERVER
================================ */
const PORT = process.env.PORT || 10000;
app.listen(PORT, () =>
  console.log(`Backend running on port ${PORT} 🚀`)
);
