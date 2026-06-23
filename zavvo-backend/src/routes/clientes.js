// src/routes/clientes.js
const express = require('express');
const router = express.Router();
const db = require('../db');

function parseCliente(row) {
  let compras = [];
  try {
    compras = JSON.parse(row.compras || '[]');
  } catch (_) {
    compras = [];
  }
  return { ...row, compras };
}

// ---------- GET /api/clientes ----------
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM clientes').all();
  res.json(rows.map(parseCliente));
});

// ---------- POST /api/clientes ----------
router.post('/', (req, res) => {
  const c = req.body || {};
  if (!c.id || !c.nome) {
    return res.status(400).json({ erro: 'Campos obrigatórios: id, nome.' });
  }

  const comprasJson = JSON.stringify(c.compras || []);
  const existente = db.prepare('SELECT id FROM clientes WHERE id = ?').get(c.id);

  if (existente) {
    db.prepare(
      `UPDATE clientes SET nome=?, telefone=?, observacoes=?, totalGasto=?, ultimaCompra=?, compras=?
       WHERE id=?`
    ).run(
      c.nome,
      c.telefone || null,
      c.observacoes || null,
      Number(c.totalGasto) || 0,
      c.ultimaCompra || null,
      comprasJson,
      c.id
    );
  } else {
    db.prepare(
      `INSERT INTO clientes (id, nome, telefone, observacoes, totalGasto, ultimaCompra, compras)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      c.id,
      c.nome,
      c.telefone || null,
      c.observacoes || null,
      Number(c.totalGasto) || 0,
      c.ultimaCompra || null,
      comprasJson
    );
  }

  res.status(200).json({ sucesso: true });
});

// ---------- DELETE /api/clientes/:id ----------
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM clientes WHERE id = ?').run(req.params.id);
  res.json({ sucesso: true });
});

module.exports = router;
