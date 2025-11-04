import express from "express";
import cors from "cors";
import multer from "multer";
import { google } from "googleapis";
import fs from "fs";

const app = express();

// ✅ CORS CONFIG CORRETTA
app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://patronatoconnect-gestionale.web.app"
  ],
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  credentials: true,
}));
app.options("*", cors()); // <-- importante per le richieste preflight

// Configurazione upload temporaneo
const upload = multer({ dest: "uploads/" });

// === CONFIGURA QUI ===
const FOLDER_ID = "1wnOfURcLLI0_X6736X_KYjWkwUEKZ1n7"; // tua cartella Drive
const SERVICE_ACCOUNT_FILE = "./service-account.json";
const SCOPES = ["https://www.googleapis.com/auth/drive.file"];
// ======================

async function getDriveService() {
  const auth = new google.auth.GoogleAuth({
    keyFile: SERVICE_ACCOUNT_FILE,
    scopes: SCOPES,
  });
  const drive = google.drive({ version: "v3", auth });
  return drive;
}

// Endpoint principale per upload
app.post("/upload", upload.array("file"), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "Nessun file ricevuto" });
    }

    const drive = await getDriveService();
    const uploadedUrls = [];

    for (const file of req.files) {
      const response = await drive.files.create({
        requestBody: {
          name: file.originalname,
          parents: [FOLDER_ID],
        },
        media: {
          mimeType: file.mimetype,
          body: fs.createReadStream(file.path),
        },
        fields: "id, webViewLink",
      });

      uploadedUrls.push(response.data.webViewLink);
      fs.unlinkSync(file.path); // rimuove il file temporaneo
    }

    res.status(200).json({ urls: uploadedUrls });
  } catch (err) {
    console.error("Errore upload:", err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server pronto sulla porta ${PORT}`));
