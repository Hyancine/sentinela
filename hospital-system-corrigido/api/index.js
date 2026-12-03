

const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();

// =====================================
// CONFIGURAÇÕES
// =====================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Frontend
app.use(express.static(path.join(__dirname, "../frontend")));

// Banco de dados
const DB_FILE = path.join(__dirname, "db.json");

// =====================================
// BANCO DE DADOS
// =====================================

function readDB() {
    if (!fs.existsSync(DB_FILE)) {
        const bancoInicial = {
            usuarios: [],
            pacientes: [],
            triagens: [],
            consultas: []
        };

        writeDB(bancoInicial);
        return bancoInicial;
    }

    try {
        const dados = JSON.parse(
            fs.readFileSync(DB_FILE, "utf8")
        );

        return {
            usuarios: dados.usuarios || [],
            pacientes: dados.pacientes || [],
            triagens: dados.triagens || [],
            consultas: dados.consultas || []
        };

    } catch (erro) {
        console.error("Erro ao ler banco:", erro);
        throw erro;
    }
}

function writeDB(data) {
    fs.writeFileSync(
        DB_FILE,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

// =====================================
// ROTA PRINCIPAL
// =====================================

app.get("/", (req, res) => {
    res.status(200).json({
        status: "online",
        message: "Sistema Hospitalar Santa Maria funcionando!"
    });
});

// =====================================
// HEALTH CHECK - RENDER
// =====================================

app.get("/health", (req, res) => {
    res.status(200).json({
        status: "OK"
    });
});

// =====================================
// LOGIN
// =====================================

app.post("/login", (req, res) => {
    const db = readDB();

    const { usuario, senha } = req.body;

    const user = db.usuarios.find(u =>
        u.usuario === usuario &&
        u.senha === senha
    );

    if (!user) {
        return res.status(401).json({
            erro: "Login inválido"
        });
    }

    res.json(user);
});

// =====================================
// ATENDIMENTO
// =====================================

app.post("/atendimento", (req, res) => {
    const db = readDB();

    const paciente = {
        id: Date.now(),
        nome: req.body.nome,
        cpf: req.body.cpf,
        tipo: req.body.tipo,
        status: "triagem",
        createdAt: new Date().toISOString()
    };

    db.pacientes.push(paciente);
    writeDB(db);

    res.status(201).json(paciente);
});

// =====================================
// TRIAGEM
// =====================================

app.post("/triagem", (req, res) => {
    const db = readDB();

    let risco = req.body.risco;

    const temperatura = Number(req.body.temperatura);

    if (temperatura >= 39) {
        risco = "vermelho";
    } else if (temperatura >= 38) {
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
        risco: risco,
        status: "aguardando_medico",
        createdAt: new Date().toISOString()
    };

    db.triagens.push(triagem);
    writeDB(db);

    res.status(201).json(triagem);
});

// =====================================
// LISTAR TRIAGENS
// =====================================

app.get("/triagens", (req, res) => {
    const db = readDB();
    res.json(db.triagens);
});

// =====================================
// LISTAR PACIENTES
// =====================================

app.get("/pacientes", (req, res) => {
    const db = readDB();
    res.json(db.pacientes);
});

// =====================================
// LISTA DE MEDICAÇÕES
// =====================================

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

// =====================================
// CONSULTA MÉDICA
// =====================================

app.post("/consulta", (req, res) => {
    const db = readDB();

    const consulta = {
        id: Date.now(),
        paciente: req.body.paciente,
        diagnostico: req.body.diagnostico,
        medicacao: req.body.medicacao,
        obs: req.body.obs,
        createdAt: new Date().toISOString()
    };

    db.consultas.push(consulta);
    writeDB(db);

    res.status(201).json(consulta);
});

// =====================================
// LISTAR CONSULTAS
// =====================================

app.get("/consultas", (req, res) => {
    const db = readDB();
    res.json(db.consultas);
});

// =====================================
// MEDICAÇÕES
// =====================================

app.get("/medicacoes", (req, res) => {
    const db = readDB();
    res.json(db.consultas.map(c => c.medicacao).filter(Boolean));
});

// =====================================
// INICIALIZAÇÃO DO SERVIDOR
// =====================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hospital Santa Maria iniciado na porta ${PORT}`);
});

module.exports = app;
