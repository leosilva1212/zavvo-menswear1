# Zavvo Menswear — Backend (Node.js + Express + SQLite)

Backend para o sistema de gestão de estoque Zavvo Menswear. Substitui o uso de `localStorage` por um banco de dados real em arquivo único (SQLite), incluindo autenticação de usuários com senha protegida por hash no servidor.

> **Sem necessidade de compilador C++:** este backend usa o módulo `node:sqlite`, nativo do próprio Node.js (incluído a partir da versão 22) — diferente de bibliotecas como `better-sqlite3`, que exigem Visual Studio/build tools instalados no Windows. Não é preciso instalar nada além do Node.js.

## Como rodar

1. Abra um terminal nesta pasta (`zavvo-backend`).
2. Instale as dependências:
   ```
   npm install
   ```
3. Inicie o servidor:
   ```
   npm start
   ```
4. Você verá:
   ```
   Zavvo Menswear API rodando em http://localhost:3001
   Banco de dados: zavvo.db (SQLite, criado automaticamente na pasta do backend)
   ```
5. **Deixe esse terminal aberto.** Em outra aba/janela, abra o arquivo `estoque.html` no navegador normalmente.

O arquivo `zavvo.db` é criado automaticamente na primeira execução, na própria pasta do backend. Não é preciso instalar MySQL, PostgreSQL nem nenhum servidor de banco separado — é só um arquivo.

## Usuário padrão

Na primeira execução, um usuário administrador é criado automaticamente:

- **Usuário:** `zavvo`
- **Senha:** `1234@`

Você pode logar direto com isso, ou clicar em "Demo" na tela de login.

## Estrutura

```
zavvo-backend/
├── package.json
├── zavvo.db                 ← criado automaticamente (não precisa criar manualmente)
└── src/
    ├── server.js             ← ponto de entrada (Express + rotas)
    ├── db.js                 ← conexão SQLite e schema das tabelas
    ├── auth.js                ← hashing de senha (PBKDF2) e validações (HU2)
    └── routes/
        ├── usuarios.js        ← cadastro, login, recuperação de senha, edição de perfil
        ├── stock.js           ← CRUD de estoque
        ├── sales.js           ← CRUD de vendas
        ├── gastos.js          ← CRUD de gastos
        └── clientes.js        ← CRUD de clientes
```

## Endpoints principais

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/usuarios/cadastro` | Cadastra novo usuário (valida e checa duplicidade) |
| POST | `/api/usuarios/login` | Autentica usuário e senha |
| POST | `/api/usuarios/recuperar-senha` | Gera senha temporária para o email informado |
| PUT | `/api/usuarios/:id` | Atualiza nome/email do usuário |
| GET/POST/DELETE | `/api/stock` `/api/stock/:id` | Estoque |
| GET/POST/DELETE | `/api/sales` `/api/sales/:id` | Vendas |
| GET/POST/DELETE | `/api/gastos` `/api/gastos/:id` | Gastos |
| GET/POST/DELETE | `/api/clientes` `/api/clientes/:id` | Clientes |
| GET | `/api/health` | Verifica se o servidor está no ar |

## Segurança da senha (HU2)

A senha nunca é armazenada em texto puro. O servidor calcula um hash **PBKDF2-SHA512 com 100.000 iterações e salt único por usuário** (módulo `crypto` nativo do Node — não precisa de bibliotecas externas). O hash e o salt ficam só no banco; o navegador nunca recebe essas informações de volta.

> **Nota sobre HTTPS:** como o backend roda em `localhost` (ambiente de desenvolvimento/entrega acadêmica), a senha trafega em texto puro entre o navegador e o servidor na mesma máquina — o que é seguro nesse cenário. Se este sistema for hospedado em produção (servidor remoto, acessível pela internet), é obrigatório colocar HTTPS na frente da API antes de aceitar logins reais.

## Se o frontend mostrar "Não foi possível conectar ao servidor"

Isso significa que o backend não está rodando. Volte ao passo 3 acima (`npm start`) e deixe o terminal aberto enquanto usa o sistema.
