// src/routes/stock.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// ---------- GET /api/stock ----------
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM stock').all();
  res.json(rows);
});

// ---------- POST /api/stock ----------
// Upsert: se o id já existe, atualiza; senão, insere.
router.post('/', (req, res) => {
  const { id, modelo, cor, tamanho, qtd, custo, preco } = req.body || {};
  if (!id || !modelo || !cor || !tamanho) {
    return res.status(400).json({ erro: 'Campos obrigatórios: id, modelo, cor, tamanho.' });
  }

  const existente = db.prepare('SELECT id FROM stock WHERE id = ?').get(id);
  if (existente) {
    db.prepare(
      'UPDATE stock SET modelo = ?, cor = ?, tamanho = ?, qtd = ?, custo = ?, preco = ? WHERE id = ?'
    ).run(modelo, cor, tamanho, Number(qtd) || 0, Number(custo) || 0, Number(preco) || 0, id);
  } else {
    db.prepare(
      'INSERT INTO stock (id, modelo, cor, tamanho, qtd, custo, preco) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, modelo, cor, tamanho, Number(qtd) || 0, Number(custo) || 0, Number(preco) || 0);
  }

  res.status(200).json({ sucesso: true });
});

// ---------- DELETE /api/stock/:id ----------
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM stock WHERE id = ?').run(req.params.id);
  res.json({ sucesso: true });
});

module.exports = router;
