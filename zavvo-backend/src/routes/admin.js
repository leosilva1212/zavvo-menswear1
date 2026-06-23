// src/routes/admin.js
// Painel simples de visualização do banco, em HTML puro — sem precisar
// instalar ferramenta nenhuma, só abrir a URL no navegador.
//
// Protegido por uma chave simples (?chave=...) porque esse backend está
// público na internet (Render) e essa rota expõe dados de todos os
// usuários, vendas, etc. Não é uma autenticação robusta — é o suficiente
// para impedir acesso casual de quem não conhece a chave.
//
// IMPORTANTE: troque ADMIN_VIEW_KEY por um valor só seu antes do deploy,
// e nunca compartilhe esse valor publicamente (ex: não cole a URL com a
// chave em redes sociais ou em um repositório público).

const express = require('express');
const router = express.Router();
const db = require('../db');

const ADMIN_VIEW_KEY = process.env.ADMIN_VIEW_KEY || '38f48d115de67fc0c1cbfcac';

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function tabela(titulo, linhas, colunas) {
  if (!linhas || linhas.length === 0) {
    return `<h2>${titulo} <span class="contagem">(0)</span></h2><p class="vazio">Nenhum registro.</p>`;
  }
  const head = colunas.map((c) => `<th>${escapeHtml(c)}</th>`).join('');
  const body = linhas
    .map((linha) => `<tr>${colunas.map((c) => `<td>${escapeHtml(linha[c])}</td>`).join('')}</tr>`)
    .join('');
  return `
    <h2>${titulo} <span class="contagem">(${linhas.length})</span></h2>
    <table>
      <thead><tr>${head}</tr></thead>
      <tbody>${body}</tbody>
    </table>
  `;
}

router.get('/dados', (req, res) => {
  if (req.query.chave !== ADMIN_VIEW_KEY) {
    return res
      .status(403)
      .send('<h1>Acesso negado</h1><p>Adicione <code>?chave=SUA_CHAVE</code> no final da URL.</p>');
  }

  const usuarios = db.prepare('SELECT id, nome, email, usuario, tipo, criado_em FROM usuarios').all();
  const stock = db.prepare('SELECT * FROM stock').all();
  const sales = db.prepare('SELECT * FROM sales').all().map((s) => ({ ...s, estornado: s.estornado ? 'Sim' : 'Não' }));
  const gastos = db.prepare('SELECT * FROM gastos').all();
  const clientes = db.prepare('SELECT id, nome, telefone, totalGasto, ultimaCompra FROM clientes').all();

  const html = `
  <!doctype html>
  <html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Zavvo Menswear — Visualização do Banco</title>
    <style>
      body { font-family: system-ui, sans-serif; background:#0f0c29; color:#fdfbf7; padding: 32px; }
      h1 { color:#d4af37; }
      h2 { color:#d4af37; margin-top:40px; border-bottom: 1px solid rgba(212,175,55,0.3); padding-bottom:6px; }
      .contagem { color:#a8a4b8; font-size: 14px; font-weight: normal; }
      .vazio { color:#a8a4b8; font-style: italic; }
      table { width:100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
      th, td { padding: 8px 10px; text-align:left; border-bottom: 1px solid rgba(212,175,55,0.15); }
      th { color:#d4af37; text-transform: uppercase; font-size: 11px; background: rgba(212,175,55,0.05); }
      tr:hover { background: rgba(212,175,55,0.05); }
      .aviso { background: rgba(212,175,55,0.08); border:1px solid rgba(212,175,55,0.25); padding:12px 16px; border-radius:8px; margin-bottom:24px; font-size:14px; }
    </style>
  </head>
  <body>
    <h1>📦 Zavvo Menswear — Visualização do Banco</h1>
    <div class="aviso">Esta página lê diretamente o arquivo <code>zavvo.db</code> no servidor. Atualize a página (F5) para ver dados novos.</div>
    ${tabela('👤 Usuários', usuarios, ['id', 'nome', 'email', 'usuario', 'tipo', 'criado_em'])}
    ${tabela('📦 Estoque', stock, ['id', 'modelo', 'cor', 'tamanho', 'qtd', 'custo', 'preco'])}
    ${tabela('💰 Vendas', sales, ['id', 'date', 'nome', 'qtd', 'valorTotal', 'lucro', 'formaPagamento', 'cliente', 'estornado'])}
    ${tabela('💸 Gastos', gastos, ['id', 'date', 'desc', 'valor', 'formaPagamento', 'observacao'])}
    ${tabela('👥 Clientes', clientes, ['id', 'nome', 'telefone', 'totalGasto', 'ultimaCompra'])}
  </body>
  </html>
  `;

  res.send(html);
});

module.exports = router;
