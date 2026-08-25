const express = require('express');
const db = require('../db');

const VALID_TYPES = [
  'Rifiuti abbandonati',
  'Ingombranti',
  'Rifiuti speciali/pericolosi',
  'Discarica abusiva',
  'Altro',
];

function formatCode(id) {
  return `RC-${String(id).padStart(6, '0')}`;
}

function serialize(row) {
  return {
    id: row.id,
    code: formatCode(row.id),
    lat: row.lat,
    lng: row.lng,
    type: row.type,
    description: row.description,
    status: row.status,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  };
}

const router = express.Router();

router.get('/', (req, res) => {
  res.json(db.all().map(serialize));
});

router.post('/', (req, res) => {
  const { lat, lng, type, description } = req.body || {};

  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return res.status(400).json({ error: 'Posizione non valida.' });
  }
  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Categoria non valida.' });
  }
  if (description && description.length > 500) {
    return res.status(400).json({ error: 'Descrizione troppo lunga (max 500 caratteri).' });
  }

  const row = db.insert({
    lat,
    lng,
    type,
    description: description || null,
    status: 'aperta',
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  });

  res.status(201).json(serialize(row));
});

module.exports = { router, serialize, VALID_TYPES };
