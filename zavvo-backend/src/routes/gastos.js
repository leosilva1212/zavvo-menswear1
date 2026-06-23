// src/routes/gastos.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// ---------- GET /api/gastos ----------
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM gastos').all();
  res.json(rows);
});

// ---------- POST /api/gastos ----------
router.post('/', (req, res) => {
  const g = req.body || {};
  if (!g.id || !g.date || !g.desc) {
    return res.status(400).json({ erro: 'Campos obrigatórios: id, date, desc.' });
  }

  const existente = db.prepare('SELECT id FROM gastos WHERE id = ?').get(g.id);
  if (existente) {
    db.prepare(
      'UPDATE gastos SET date=?, desc=?, valor=?, formaPagamento=?, observacao=? WHERE id=?'
    ).run(g.date, g.desc, Number(g.valor) || 0, g.formaPagamento || null, g.observacao || null, g.id);
  } else {
    db.prepare(
      'INSERT INTO gastos (id, date, desc, valor, formaPagamento, observacao) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(g.id, g.date, g.desc, Number(g.valor) || 0, g.formaPagamento || null, g.observacao || null);
  }

  res.status(200).json({ sucesso: true });
});

// ---------- DELETE /api/gastos/:id ----------
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM gastos WHERE id = ?').run(req.params.id);
  res.json({ sucesso: true });
});

module.exports = router;
