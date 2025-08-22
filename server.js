const express = require('express');
const multer = require('multer')
const fs = require("fs");
const OpenAI = require ('openai')
require('dotenv').config();



const app = express();
const upload = multer({ dest: "uploads/" });

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.use(express.static("public"));

app.post("/transcribir", upload.single("audio"), async (req, res) => {
  try {
    const transcription = await client.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: "whisper-1",
      language: "es"
    });

    fs.unlinkSync(req.file.path); // limpiar archivo temporal
    res.json({ texto: transcription.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error en transcripción" });
  }
});

app.listen(3000, () => console.log("🚀 Servidor en http://localhost:3000"));
