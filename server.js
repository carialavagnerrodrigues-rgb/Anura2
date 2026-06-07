require('dotenv').config();
const express      = require('express');
const cookieParser = require('cookie-parser');
const cors         = require('cors');
const path         = require('path');
const mongoose     = require('mongoose');

const app = express();

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGODB_URI não definida no .env');
    const conn = await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log(`✅ MongoDB conectado: ${conn.connection.host}`);
    const { processarJurosMora, reconciliacaoTransacoes } = require('./src/utils/cron');
    processarJurosMora.start();
    reconciliacaoTransacoes.start();
    console.log('⏰ Crons iniciados');
  } catch (error) {
    console.error('❌ Falha na conexão MongoDB:', error.message);
    process.exit(1);
  }
};

connectDB();

// CORS aberto em dev – aceita qualquer origin (inclui file://, Live Server, etc.)
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Servir o frontend da pasta public/
app.use(express.static(path.join(__dirname, 'public')));

// Rotas API
app.use('/api/auth',          require('./src/routes/auth'));
app.use('/api/user',          require('./src/routes/user'));
app.use('/api/depositos',     require('./src/routes/depositos'));
app.use('/api/emprestimos',   require('./src/routes/emprestimos'));
app.use('/api/levantamentos', require('./src/routes/levantamentos'));
app.use('/api/admin',         require('./src/routes/admin'));

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🐸 ANURA a correr → http://localhost:${PORT}`);
  console.log(`   Abra http://localhost:${PORT} no browser`);
});
