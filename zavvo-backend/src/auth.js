// src/auth.js
// Hashing de senha no SERVIDOR (lugar correto para isso — diferente da
// versão anterior em localStorage, aqui a senha nunca é exposta ao
// cliente e o hash usa PBKDF2 com salt único + muitas iterações,
// o que torna ataques de força bruta caros mesmo se o banco for vazado.

const crypto = require('crypto');

const ITERACOES = 100000;
const TAMANHO_HASH = 64; // bytes
const DIGESTO = 'sha512';

function gerarSalt() {
  return crypto.randomBytes(16).toString('hex');
}

function hashSenha(senha, salt) {
  return crypto
    .pbkdf2Sync(senha, salt, ITERACOES, TAMANHO_HASH, DIGESTO)
    .toString('hex');
}

function verificarSenha(senhaDigitada, salt, hashArmazenado) {
  const hashCalculado = hashSenha(senhaDigitada, salt);
  // Comparação em tempo constante evita timing attacks
  const bufA = Buffer.from(hashCalculado, 'hex');
  const bufB = Buffer.from(hashArmazenado, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// ===================== VALIDAÇÕES (HU2) =====================
function validarNome(nome) {
  if (!nome || nome.trim().length < 3) return 'Nome deve ter ao menos 3 caracteres.';
  if (!/^[A-Za-zÀ-ÿ\s]+$/.test(nome.trim())) return 'Nome deve conter apenas letras e espaços.';
  return null;
}

function validarEmail(email) {
  if (!email) return 'Email é obrigatório.';
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!regex.test(email.trim())) return 'Formato de email inválido.';
  return null;
}

function validarUsuario(usuario) {
  if (!usuario || usuario.trim().length < 4) return 'Usuário deve ter ao menos 4 caracteres.';
  if (/\s/.test(usuario)) return 'Usuário não pode conter espaços.';
  if (!/^[A-Za-z0-9_.]+$/.test(usuario.trim())) return 'Usuário só pode conter letras, números, "_" e ".".';
  return null;
}

function validarSenha(senha) {
  if (!senha || senha.length < 8) return 'Senha deve ter ao menos 8 caracteres.';
  if (!/[A-Z]/.test(senha)) return 'Senha deve ter ao menos 1 letra maiúscula.';
  if (!/[0-9]/.test(senha)) return 'Senha deve ter ao menos 1 número.';
  return null;
}

module.exports = {
  gerarSalt,
  hashSenha,
  verificarSenha,
  validarNome,
  validarEmail,
  validarUsuario,
  validarSenha,
};
