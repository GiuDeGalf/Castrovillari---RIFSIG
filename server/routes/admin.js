const express = require('express');
const db = require('../db');
const { requireAdmin } = require('../auth');
const { serialize } = require('./reports');

const router = express.Router();

router.use(requireAdmin);

router.patch('/:id/resolve', (req, res) => {
  const id = Number(req.params.id);
  const row = db.update(id, { status: 'risolta', resolvedAt: new Date().toISOString() });
  if (!row) return res.status(404).json({ error: 'Segnalazione non trovata.' });
  res.json(serialize(row));
});

router.patch('/:id/reopen', (req, res) => {
  const id = Number(req.params.id);
  const row = db.update(id, { status: 'aperta', resolvedAt: null });
  if (!row) return res.status(404).json({ error: 'Segnalazione non trovata.' });
  res.json(serialize(row));
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const ok = db.remove(id);
  if (!ok) return res.status(404).json({ error: 'Segnalazione non trovata.' });
  res.json({ ok: true });
});

module.exports = router;
