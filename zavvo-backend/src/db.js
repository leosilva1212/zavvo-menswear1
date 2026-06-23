// src/db.js
// Conexão única com o SQLite e definição do schema.
//
// Usa node:sqlite — o módulo de SQLite NATIVO do Node.js (incluído desde
// o Node 22, sem precisar instalar nada extra nem compilar código C++).
// Isso evita o erro comum no Windows de "Visual Studio not found" que
// acontece com pacotes como better-sqlite3, que dependem de um compilador
// C++ instalado na máquina.

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'zavvo.db');
const dbRaw = new DatabaseSync(DB_PATH);

// Camada de compatibilidade: expõe prepare().run/get/all e exec,
// no mesmo formato usado pelo resto do código (rotas em src/routes/*.js).
const db = {
  pragma: (sql) => dbRaw.exec(`PRAGMA ${sql}`),
  exec: (sql) => dbRaw.exec(sql),
  prepare: (sql) => {
    const stmt = dbRaw.prepare(sql);
    return {
      run: (...params) => stmt.run(...params),
      get: (...params) => stmt.get(...params),
      all: (...params) => stmt.all(...params),
    };
  },
};

// Recomendado para melhor performance/concorrência
db.pragma('journal_mode = WAL');

// ===================== SCHEMA =====================
db.exec(`
  CREATE TABLE IF NOT EXISTS usuarios (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    usuario TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    tipo TEXT NOT NULL DEFAULT 'comum',
    criado_em TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS stock (
    id TEXT PRIMARY KEY,
    modelo TEXT NOT NULL,
    cor TEXT NOT NULL,
    tamanho TEXT NOT NULL,
    qtd INTEGER NOT NULL DEFAULT 0,
    custo REAL NOT NULL DEFAULT 0,
    preco REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    nome TEXT NOT NULL,
    qtd INTEGER NOT NULL,
    valorTotal REAL NOT NULL,
    lucro REAL NOT NULL,
    productId TEXT,
    custoUnit REAL,
    custoTotal REAL,
    valorUnit REAL,
    estornado INTEGER NOT NULL DEFAULT 0,
    cliente TEXT,
    formaPagamento TEXT
  );

  CREATE TABLE IF NOT EXISTS gastos (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    desc TEXT NOT NULL,
    valor REAL NOT NULL,
    formaPagamento TEXT,
    observacao TEXT
  );

  CREATE TABLE IF NOT EXISTS clientes (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    telefone TEXT,
    observacoes TEXT,
    totalGasto REAL NOT NULL DEFAULT 0,
    ultimaCompra TEXT,
    compras TEXT NOT NULL DEFAULT '[]'
  );
`);

module.exports = db;
