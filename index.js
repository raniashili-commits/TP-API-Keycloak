const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const Keycloak = require('keycloak-connect');
const session = require('express-session');
const db = require('./database.js'); // Import de ta base SQLite

const app = express();

// --- CONFIGURATION SÉCURITÉ ---

// 1. Activation de CORS (TP 4.5)
app.use(cors());

// 2. Activation du Rate Limiting (TP 4.5)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limite à 100 requêtes
    message: "Trop de requêtes effectuées depuis cette IP, réessayez après 15 minutes."
});
app.use(limiter);

// 3. Configuration de la session pour Keycloak
const memoryStore = new session.MemoryStore();
app.use(session({
    secret: 'some_secret',
    resave: false,
    saveUninitialized: true,
    store: memoryStore
}));

// 4. Initialisation de Keycloak
// Assure-toi d'avoir le fichier keycloak-config.json dans le même dossier
const keycloak = new Keycloak({ store: memoryStore });
app.use(keycloak.middleware());

app.use(express.json());

// --- ROUTES API ---

// Route publique (pour tester si le serveur marche)
app.get('/', (req, res) => {
    res.send("Bienvenue sur l'API de gestion des personnes !");
});

// Route PROTÉGÉE par Keycloak (TP 4.5)
// Seuls les utilisateurs avec un Token valide peuvent accéder ici
app.get('/personnes', keycloak.protect(), (req, res) => {
    const sql = "SELECT * FROM personnes";
    db.all(sql, [], (err, rows) => {
        if (err) {
            res.status(400).json({ "error": err.message });
            return;
        }
        res.json({
            "message": "success",
            "data": rows
        });
    });
});

// Lancement du serveur
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});