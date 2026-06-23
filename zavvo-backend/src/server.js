// src/server.js
const express = require('express');
const cors = require('cors');

const usuariosRoutes = require('./routes/usuarios');
const stockRoutes = require('./routes/stock');
const salesRoutes = require('./routes/sales');
const gastosRoutes = require('./routes/gastos');
const clientesRoutes = require('./routes/clientes');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/usuarios', usuariosRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/gastos', gastosRoutes);
app.use('/api/clientes', clientesRoutes);
app.use('/admin', adminRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', banco: 'SQLite (zavvo.db)' });
});

app.listen(PORT, () => {
  console.log(`Zavvo Menswear API rodando na porta ${PORT}`);
  console.log('Banco de dados: zavvo.db (SQLite)');
});
