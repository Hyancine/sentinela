
const express = require('express');
const cors = require('cors');

const app = express();

// Configurações
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rota principal para verificar se o servidor está funcionando
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'Sistema Hospitalar funcionando corretamente!'
  });
});

// Verificação de saúde do servidor
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK'
  });
});

// Porta configurada pelo Render
const PORT = process.env.PORT || 3000;

// Inicialização do servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor iniciado na porta ${PORT}`);
});
