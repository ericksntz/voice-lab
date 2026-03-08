
require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Voice Lab rodando");
});

// 🔥 ROTA PARA GERAR ÁUDIO
app.post("/generate", async (req, res) => {
  try {

    const text = req.body.text;

    const voice_id = req.body.voice_id || req.body.voiceId;

    const settings = req.body.settings || {
      stability: req.body.stability ?? 0.5,
      similarity_boost: req.body.similarity_boost ?? 0.7,
      style: req.body.style ?? 0.3,
      use_speaker_boost: req.body.use_speaker_boost ?? true
    };

    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`,
      {
        text,
        voice_settings: settings
      },
      {
        headers: {
          "xi-api-key": process.env.ELEVEN_API_KEY,
          "Content-Type": "application/json"
        },
        responseType: "arraybuffer"
      }
    );

    res.set({
      "Content-Type": "audio/mpeg",
      "Content-Disposition": "attachment; filename=voice.mp3"
    });

    const base64Audio = Buffer.from(response.data).toString("base64");

    res.json({
      audio: base64Audio
    });

  } catch (error) {

    console.error("ERRO:", error.response?.data || error.message);

    res.status(500).json({
      error: "Erro ao gerar áudio",
      details: error.response?.data || error.message
    });

  }
});

app.get("/test", async (req, res) => {
  try {

    const text = "Teste de voz";
    const voice_id = "21m00Tcm4TlvDq8ikWAM";

    const settings = {
      stability: 0.5,
      similarity_boost: 0.7,
      style: 0.3,
      use_speaker_boost: true
    };

    const response = await axios.post(
      `https://api.elevenlabs.io/v1/text-to-speech/${voice_id}`,
      {
        text,
        voice_settings: settings
      },
      {
        headers: {
          "xi-api-key": process.env.ELEVEN_API_KEY,
          "Content-Type": "application/json"
        },
        responseType: "arraybuffer"
      }
    );

    res.set({
      "Content-Type": "audio/mpeg"
    });

    res.send(response.data);

  } catch (error) {

    let errorMessage = error.message;

    if (error.response?.data) {
      try {
        errorMessage = Buffer.from(error.response.data).toString();
      } catch {}
    }

    console.error("ERRO REAL:", errorMessage);

    res.status(500).json({
      error: "Erro no teste",
      details: errorMessage
    });

  }
});

app.listen(3001, () => {
  console.log("Servidor rodando na porta 3001");
});

app.post("/presets", async (req, res) => {
  try {
    const { name, voice_id, stability, similarity_boost, style, use_speaker_boost } = req.body;

    const { data, error } = await supabase
      .from("presets")
      .insert([
        { name, voice_id, stability, similarity_boost, style, use_speaker_boost }
      ]);

    if (error) throw error;

    res.json({ message: "Preset salvo com sucesso", data });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao salvar preset" });
  }
});

app.get("/presets", async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("presets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json(data);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar presets" });
  }
});