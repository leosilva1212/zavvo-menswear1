// src/routes/sales.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// ---------- GET /api/sales ----------
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM sales').all();
  // SQLite guarda boolean como 0/1 — converte de volta para boolean no JSON
  const parsed = rows.map((r) => ({ ...r, estornado: !!r.estornado }));
  res.json(parsed);
});

// ---------- POST /api/sales ----------
router.post('/', (req, res) => {
  const s = req.body || {};
  if (!s.id || !s.date || !s.nome) {
    return res.status(400).json({ erro: 'Campos obrigatórios: id, date, nome.' });
  }

  const existente = db.prepare('SELECT id FROM sales WHERE id = ?').get(s.id);
  const params = [
    s.date,
    s.nome,
    Number(s.qtd) || 0,
    Number(s.valorTotal) || 0,
    Number(s.lucro) || 0,
    s.productId || null,
    Number(s.custoUnit) || 0,
    Number(s.custoTotal) || 0,
    Number(s.valorUnit) || 0,
    s.estornado ? 1 : 0,
    s.cliente || null,
    s.formaPagamento || null,
  ];

  if (existente) {
    db.prepare(
      `UPDATE sales SET date=?, nome=?, qtd=?, valorTotal=?, lucro=?, productId=?,
       custoUnit=?, custoTotal=?, valorUnit=?, estornado=?, cliente=?, formaPagamento=?
       WHERE id=?`
    ).run(...params, s.id);
  } else {
    db.prepare(
      `INSERT INTO sales (id, date, nome, qtd, valorTotal, lucro, productId, custoUnit, custoTotal, valorUnit, estornado, cliente, formaPagamento)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(s.id, ...params);
  }

  res.status(200).json({ sucesso: true });
});

// ---------- DELETE /api/sales/:id ----------
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM sales WHERE id = ?').run(req.params.id);
  res.json({ sucesso: true });
});

module.exports = router;
