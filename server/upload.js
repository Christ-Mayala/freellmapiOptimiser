// Simple Express server for file uploads
const express = require('express');
const multer = require('multer');
const path = require('path');
const cors = require('cors');

const app = express();
// Restreindre CORS au domaine du site en production (ici exemple avec le hostname render.com)
// En développement, on conserve l'accès localhost
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? ['https://votre-domaine-production.com']
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];
app.use(cors({ origin: allowedOrigins }));

// Limiter la taille des fichiers à 10 Mo maximum
const upload = multer({ dest: path.join(__dirname, 'uploads'), limits: { fileSize: 10 * 1024 * 1024 } });

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  // Vérifier le type MIME autorisé (images et documents texte)
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain'];
  if (!allowedTypes.includes(req.file.mimetype)) {
    return res.status(400).json({ error: 'Type de fichier non autorisé' });
  }
  // Respond with basic file info
  res.json({
    id: req.file.filename,
    name: req.file.originalname,
    size: req.file.size,
    mimeType: req.file.mimetype,
    path: req.file.path,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Upload server listening on port ${PORT}`);
});
