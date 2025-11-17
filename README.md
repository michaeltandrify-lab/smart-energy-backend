
# Smart Energy Backend

Backend du projet **Smart Energy** : collecte et stocke les données de consommation électrique, génère des alertes et fournit des endpoints pour le frontend.

## 🚀 Technologies

- Node.js avec Express.js
- MySQL (via `mysql2`)
- CORS pour autoriser le frontend
- Async/Await pour une gestion asynchrone propre

## 🗂 Structure

```

backend/
│
├── config/           # Configuration (ex: base de données)
├── controllers/      # Logique métier des endpoints
├── models/           # Définition des tables ou requêtes SQL
├── routes/           # Routes API REST
├── .gitignore        # Fichiers ignorés par Git
├── package.json      # Dépendances et scripts Node.js
└── server.js         # Point d'entrée
```

## ⚡ Fonctionnalités

- Collecte des logs de consommation (`/api/logs`)
- Alertes automatiques pour :
  - Dépassement de puissance
  - Dépassement du budget journalier
  - Anomalies de consommation
- Accès aux données historiques et temps réel
- Gestion des paramètres (`/api/settings`)
- Endpoints CRUD pour alertes, appareils et prévisions

## 🔧 Installation

1. Cloner le dépôt :
```bash
git clone https://github.com/michaeltandrify-lab/smart-energy-backend.git
cd smart-energy-backend
````

2. Installer les dépendances :

```bash
npm install
```

3. Configurer MySQL :

```sql
CREATE DATABASE energy_db;

-- Table logs
CREATE TABLE consumption_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  device_id INT,
  timestamp DATETIME,
  consumption_kwh FLOAT,
  power_w FLOAT,
  cost FLOAT,
  is_peak_hour TINYINT,
  vrms FLOAT,
  irms FLOAT,
  real_power FLOAT,
  apparent_power FLOAT,
  power_factor FLOAT
);

-- Table alerts
CREATE TABLE alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alert_type VARCHAR(50),
  severity VARCHAR(20),
  message TEXT,
  value FLOAT,
  threshold FLOAT,
  triggered_at DATETIME,
  is_read TINYINT DEFAULT 0
);

-- Table settings
CREATE TABLE settings (
  id INT PRIMARY KEY,
  peak_hour_rate FLOAT,
  off_peak_rate FLOAT,
  power_threshold FLOAT,
  daily_budget FLOAT,
  weekly_budget FLOAT,
  monthly_budget FLOAT
);

INSERT INTO settings VALUES (1, 0.17, 0.13, 3000, 2.5, 17, 68);
```

4. Lancer le serveur :

```bash
node server.js
```

L’API sera disponible sur [http://localhost:3000](http://localhost:3000).

## 📦 Endpoints principaux

| Méthode | Endpoint                   | Description                               |
| ------- | -------------------------- | ----------------------------------------- |
| POST    | `/api/logs`                | Envoyer un log de consommation            |
| GET     | `/api/logs`                | Récupérer tous les logs ou par intervalle |
| GET     | `/api/realtime`            | Dernières mesures (temps réel)            |
| GET     | `/api/current-power`       | Dernière puissance mesurée                |
| GET     | `/api/alerts`              | Récupérer les alertes                     |
| PUT     | `/api/alerts/:id`          | Mettre à jour une alerte (lu/non lu)      |
| DELETE  | `/api/alerts/:id`          | Supprimer une alerte                      |
| GET     | `/api/devices`             | Liste des appareils                       |
| GET     | `/api/forecasts`           | Liste des prévisions                      |
| GET     | `/api/consumption_targets` | Objectifs de consommation                 |
| GET     | `/api/settings`            | Paramètres                                |
| PUT     | `/api/settings`            | Mettre à jour les paramètres              |

## ✅ Bonnes pratiques

* Utiliser un `.env` pour les informations sensibles (mot de passe MySQL)
* Ne pas pousser `node_modules` ni fichiers sensibles grâce à `.gitignore`
* Sauvegarder régulièrement la base MySQL

## 🔗 Lien GitHub

[Smart Energy Backend](https://github.com/michaeltandrify-lab/smart-energy-backend)

## 📄 License

MIT License


