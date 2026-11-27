const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());

// Servir a pasta frontend (onde está seu CSS, HTML, etc.)
app.use(express.static(path.join(__dirname, "../frontend")));

// Mapeia a pasta css que está dentro de frontend
app.use("/css", express.static(path.join(__dirname, "../frontend/css")));

// Serve a pasta de imagens
app.use("/img", express.static(path.join(__dirname, "img")));

const DB_FILE = path.join(__dirname, "db.json");

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    return {
      usuarios: [],
      pacientes: [],
      triagens: [],
      consultas: [],
      estoque: []
    };
  }

  const db = JSON.parse(fs.readFileSync(DB_FILE));
  db.estoque = db.estoque || [];
  return db;
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// LOGIN
app.post("/login", (req, res) => {
  const db = readDB();

  const user = db.usuarios.find(u =>
    u.usuario === req.body.usuario &&
    u.senha === req.body.senha
  );

  if (!user) {
    return res.status(401).json({
      erro: "Login inválido"
    });
  }

  res.json(user);
});

// USUÁRIOS
app.get("/usuarios", (req, res) => {
  const db = readDB();
  res.json(db.usuarios);
});

app.post("/usuarios", (req, res) => {
  const db = readDB();

  const novoUsuario = {
    id: Date.now(),
    usuario: req.body.usuario,
    senha: req.body.senha,
    tipo: req.body.tipo
  };

  db.usuarios.push(novoUsuario);
  writeDB(db);

  res.json(novoUsuario);
});

// ATENDIMENTO
app.post("/atendimento", (req, res) => {
  const db = readDB();

  const paciente = {
    id: Date.now(),
    nome: req.body.nome,
    cpf: req.body.cpf,
    tipo: req.body.tipo,
    status: "triagem",
    createdAt: new Date()
  };

  db.pacientes.push(paciente);
  writeDB(db);

  res.json(paciente);
});

// LISTAR PACIENTES NA FILA DA TRIAGEM
app.get("/pacientes", (req, res) => {
  const db = readDB();
  res.json(db.pacientes || []);
});

// MEMÓRIA DA TV (Guarda a chamada atual e o histórico)
let chamadaAtual = null;
let historicoChamadas = [];

// ROTA QUE A TV USA PARA LER A CHAMADA ATUAL
app.get("/tv/chamada", (req, res) => {
  res.json({
    chamada: chamadaAtual,
    historico: historicoChamadas
  });
});

// ROTA PARA REGISTRAR UMA NOVA CHAMADA NA TV
app.post("/tv/chamada", (req, res) => {
  const novaChamada = {
    id: Date.now(),
    paciente: req.body.paciente,
    localTipo: req.body.localTipo || "GUICHÊ",
    localNumero: req.body.localNumero || "01"
  };

  if (chamadaAtual) {
    historicoChamadas.unshift(chamadaAtual);
  }

  chamadaAtual = novaChamada;
  res.json({ chamada: chamadaAtual, historico: historicoChamadas });
});

// A TRIAGEM CHAMA O PACIENTE NA TV POR ESTA ROTA
app.post("/tv/chamar", (req, res) => {
  const novaChamada = {
    id: Date.now(),
    paciente: req.body.paciente,
    risco: req.body.risco,
    localTipo: req.body.localTipo || "GUICHÊ",
    localNumero: req.body.localNumero || "01"
  };

  if (chamadaAtual) {
    historicoChamadas.unshift(chamadaAtual);
    historicoChamadas = historicoChamadas.slice(0, 20);
  }

  chamadaAtual = novaChamada;
  res.json({ chamada: chamadaAtual, historico: historicoChamadas });
});

// ESTOQUE (ALMOXARIFADO)
app.get("/estoque", (req, res) => {
  res.json(readDB().estoque);
});

app.post("/estoque", (req, res) => {
  const db = readDB();
  const nome = (req.body.nome || "").trim();
  const quantidade = parseInt(req.body.quantidade);

  if (!nome || !quantidade || quantidade <= 0) {
    return res.status(400).json({ erro: "Dados inválidos." });
  }

  let med = db.estoque.find(m => m.nome.toLowerCase() === nome.toLowerCase());

  if (med) {
    med.quantidade += quantidade;
  } else {
    med = {
      id: Date.now(),
      nome,
      quantidade,
      unidade: req.body.unidade || "unidades",
      categoria: req.body.categoria || ""
    };
    db.estoque.push(med);
  }

  writeDB(db);
  res.json({ mensagem: `${nome} registrado no estoque.`, medicamento: med });
});

app.patch("/estoque/:id", (req, res) => {
  const db = readDB();
  const med = db.estoque.find(m => m.id == req.params.id);

  if (!med) {
    return res.status(404).json({ erro: "Medicamento não encontrado." });
  }

  med.quantidade = Math.max(0, med.quantidade + (parseInt(req.body.quantidade) || 0));
  writeDB(db);
  res.json({ mensagem: "Estoque atualizado.", medicamento: med });
});

app.delete("/estoque/:id", (req, res) => {
  const db = readDB();
  db.estoque = db.estoque.filter(m => m.id != req.params.id);
  writeDB(db);
  res.json({ mensagem: "Removido." });
});

// TRIAGEM
app.post("/triagem", (req, res) => {
  const db = readDB();

  let risco = req.body.risco;

  if (req.body.temperatura >= 39) {
    risco = "vermelho";
  } else if (req.body.temperatura >= 38) {
    risco = "amarelo";
  } else if (!risco) {
    risco = "verde";
  }

  const triagem = {
    id: Date.now(),
    nome: req.body.nome,
    sintoma: req.body.sintoma,
    temperatura: req.body.temperatura,
    alergia: req.body.alergia,
    observacao: req.body.observacao,
    risco,
    status: "aguardando_medico",
    createdAt: new Date()
  };

  db.triagens.push(triagem);
  writeDB(db);

  res.json(triagem);
});

// LISTAR TRIAGENS
app.get("/triagens", (req, res) => {
  const db = readDB();
  res.json(db.triagens);
});

// IMPLEMENTADO: rota com lista fixa de medicações
app.get("/lista-medicacoes", (req, res) => {
  res.json([
    "Dipirona",
    "Paracetamol",
    "Ibuprofeno",
    "Amoxicilina",
    "Azitromicina",
    "Loratadina",
    "Omeprazol",
    "Buscopan",
    "Dramin",
    "Soro fisiológico"
  ]);
});

// CONSULTA
app.post("/consulta", (req, res) => {
  const db = readDB();

  const consulta = {
    id: Date.now(),
    paciente: req.body.paciente,
    diagnostico: req.body.diagnostico,
    medicacao: req.body.medicacao,
    obs: req.body.obs,
    createdAt: new Date()
  };

  db.consultas.push(consulta);
  writeDB(db);

  res.json(consulta);
});

// MEDICAÇÕES
app.get("/medicacoes", (req, res) => {
  const db = readDB();
  res.json(db.consultas);
});

// START
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🏥 Hospital Aura rodando na porta ${PORT}`);
});


