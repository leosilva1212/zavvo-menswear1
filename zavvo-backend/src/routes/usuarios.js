// src/routes/usuarios.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const {
  gerarSalt,
  hashSenha,
  verificarSenha,
  validarNome,
  validarEmail,
  validarUsuario,
  validarSenha,
} = require('../auth');

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// Garante que existe um admin padrão na primeira execução
function garantirAdminPadrao() {
  const existe = db.prepare('SELECT id FROM usuarios WHERE usuario = ?').get('zavvo');
  if (existe) return;
  const salt = gerarSalt();
  const senhaHash = hashSenha('1234@', salt);
  db.prepare(
    `INSERT INTO usuarios (id, nome, email, usuario, senha_hash, salt, tipo)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(uid(), 'Administrador', 'admin@zavvo.com', 'zavvo', senhaHash, salt, 'admin');
}
garantirAdminPadrao();

// ---------- POST /api/usuarios/cadastro ----------
router.post('/cadastro', (req, res) => {
  const { nome, email, usuario, senha, tipo } = req.body || {};
  const tipoFinal = tipo === 'admin' ? 'admin' : 'comum';

  const erros = {};
  const erroNome = validarNome(nome); if (erroNome) erros.nome = erroNome;
  const erroEmail = validarEmail(email); if (erroEmail) erros.email = erroEmail;
  const erroUsuario = validarUsuario(usuario); if (erroUsuario) erros.usuario = erroUsuario;
  const erroSenha = validarSenha(senha); if (erroSenha) erros.senha = erroSenha;

  if (Object.keys(erros).length > 0) {
    return res.status(400).json({ sucesso: false, erros });
  }

  // Checagem de duplicidade — usuário OU email
  const existente = db
    .prepare('SELECT usuario, email FROM usuarios WHERE LOWER(usuario) = LOWER(?) OR LOWER(email) = LOWER(?)')
    .get(usuario.trim(), email.trim());

  if (existente) {
    const campo = existente.usuario.toLowerCase() === usuario.trim().toLowerCase() ? 'usuario' : 'email';
    return res.status(409).json({
      sucesso: false,
      erros: {
        [campo]: campo === 'usuario' ? 'Este nome de usuário já está em uso.' : 'Este email já está cadastrado.',
      },
    });
  }

  const salt = gerarSalt();
  const senhaHash = hashSenha(senha, salt);
  const novoId = uid();

  db.prepare(
    `INSERT INTO usuarios (id, nome, email, usuario, senha_hash, salt, tipo)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(novoId, nome.trim(), email.trim().toLowerCase(), usuario.trim(), senhaHash, salt, tipoFinal);

  return res.status(201).json({ sucesso: true, id: novoId, tipo: tipoFinal });
});

// ---------- POST /api/usuarios/login ----------
router.post('/login', (req, res) => {
  const { usuario, senha } = req.body || {};
  if (!usuario || !senha) {
    return res.status(400).json({ sucesso: false, erro: 'Informe usuário e senha.' });
  }

  const user = db.prepare('SELECT * FROM usuarios WHERE LOWER(usuario) = LOWER(?)').get(usuario.trim());
  if (!user) {
    return res.status(401).json({ sucesso: false, erro: 'Usuário ou senha incorretos.' });
  }

  const ok = verificarSenha(senha, user.salt, user.senha_hash);
  if (!ok) {
    return res.status(401).json({ sucesso: false, erro: 'Usuário ou senha incorretos.' });
  }

  // Nunca devolve senha_hash/salt ao cliente
  return res.json({
    sucesso: true,
    usuario: { id: user.id, nome: user.nome, email: user.email, usuario: user.usuario, tipo: user.tipo },
  });
});

// ---------- POST /api/usuarios/recuperar-senha ----------
// Gera senha temporária em vez de revelar a original (mesma lógica de
// segurança já adotada na versão frontend, agora correta no servidor).
router.post('/recuperar-senha', (req, res) => {
  const { email } = req.body || {};
  const user = db.prepare('SELECT * FROM usuarios WHERE LOWER(email) = LOWER(?)').get((email || '').trim());

  // Resposta genérica mesmo se o email não existir, para não revelar quais emails estão cadastrados
  if (!user) {
    return res.json({ sucesso: true, mensagem: 'Se este email existir em nossa base, uma nova senha temporária seria enviada a ele.' });
  }

  const senhaTemp = 'Temp' + Math.floor(1000 + Math.random() * 9000) + '!';
  const novoSalt = gerarSalt();
  const novoHash = hashSenha(senhaTemp, novoSalt);

  db.prepare('UPDATE usuarios SET senha_hash = ?, salt = ? WHERE id = ?').run(novoHash, novoSalt, user.id);

  // Em produção real: enviar por email, nunca retornar na resposta HTTP.
  // Aqui devolvemos para fins de teste local do projeto acadêmico.
  return res.json({ sucesso: true, senhaTemporaria: senhaTemp });
});

// ---------- PUT /api/usuarios/:id (editar perfil) ----------
router.put('/:id', (req, res) => {
  const { id } = req.params;
  const { nome, email } = req.body || {};

  const user = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ sucesso: false, erro: 'Usuário não encontrado.' });

  let novoNome = user.nome;
  let novoEmail = user.email;

  if (nome !== undefined) {
    const erro = validarNome(nome);
    if (erro) return res.status(400).json({ sucesso: false, erros: { nome: erro } });
    novoNome = nome.trim();
  }

  if (email !== undefined) {
    const erro = validarEmail(email);
    if (erro) return res.status(400).json({ sucesso: false, erros: { email: erro } });
    const duplicado = db
      .prepare('SELECT id FROM usuarios WHERE LOWER(email) = LOWER(?) AND id != ?')
      .get(email.trim(), id);
    if (duplicado) return res.status(409).json({ sucesso: false, erros: { email: 'Este email já está em uso por outro usuário.' } });
    novoEmail = email.trim().toLowerCase();
  }

  db.prepare('UPDATE usuarios SET nome = ?, email = ? WHERE id = ?').run(novoNome, novoEmail, id);
  return res.json({ sucesso: true, usuario: { id, nome: novoNome, email: novoEmail } });
});

// ---------- GET /api/usuarios/buscar/:usuario ----------
// Usado pelo fluxo de "promover usuário a admin". Nunca devolve senha_hash/salt.
router.get('/buscar/:usuario', (req, res) => {
  const user = db.prepare('SELECT id, nome, email, usuario, tipo FROM usuarios WHERE LOWER(usuario) = LOWER(?)').get(req.params.usuario);
  if (!user) return res.status(404).json({ sucesso: false, erro: 'Usuário não encontrado.' });
  return res.json({ sucesso: true, usuario: user });
});

// ---------- PUT /api/usuarios/:id/tipo (promover/rebaixar usuário) ----------
router.put('/:id/tipo', (req, res) => {
  const { id } = req.params;
  const { tipo } = req.body || {};

  if (tipo !== 'admin' && tipo !== 'comum') {
    return res.status(400).json({ sucesso: false, erro: 'Tipo deve ser "admin" ou "comum".' });
  }

  const user = db.prepare('SELECT id FROM usuarios WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ sucesso: false, erro: 'Usuário não encontrado.' });

  db.prepare('UPDATE usuarios SET tipo = ? WHERE id = ?').run(tipo, id);
  return res.json({ sucesso: true, tipo });
});

module.exports = router;
