// // const express = require('express');
// // const multer = require('multer')
// // const fs = require("fs");
// // const mysql = require('mysql');
// // const app = express();
// // const upload = multer({ dest: "uploads/" });
// // // Crea conexión
// // const connection = mysql.createConnection({
// //   host: 'localhost',   // o la IP de tu servidor MySQL
// //   user: 'root',        // tu usuario
// //   password: '', // la contraseña
// //   database: 'resumed'  // nombre de tu base
// // });

// // require('dotenv').config();


// // connection.connect(err => {
// //   if (err) {
// //     console.error('Error al conectar:', err.stack);
// //     return;
// //   }
// //   console.log('Conectado a MySQL con id ' + connection.threadId);
// // });



// // module.exports = connection;


// // app.use(express.static("public"));

// // app.post("/transcribir", upload.single("audio"), async (req, res) => {
// //   try {
// //     const transcription = await client.audio.transcriptions.create({
// //       file: fs.createReadStream(req.file.path),
// //       model: "whisper-1",
// //       language: "es"
// //     });

// //     fs.unlinkSync(req.file.path); // limpiar archivo temporal
// //     res.json({ texto: transcription.text });
// //   } catch (err) {
// //     console.error(err);
// //     res.status(500).json({ error: "Error en transcripción" });
// //   }
// // });

// // app.listen(3000, () => console.log("Servidor en http://localhost:3000"));

// // server.js}
// const path = require('path');
// const express = require('express');
// const cors = require('cors');
// const mysql = require('mysql2/promise');
// require('dotenv').config();

// const app = express();

// app.use(cors());
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true }));
// app.use(express.static(path.join(__dirname, 'public')));

// // Pool MySQL
// const pool = mysql.createPool({
//   host: process.env.DB_HOST || 'localhost',
//   user: process.env.DB_USER || 'root',
//   password: process.env.DB_PASS || '',
//   database: process.env.DB_NAME || 'resumed',
//   waitForConnections: true,
//   connectionLimit: 10,
// });

// // Health
// app.get('/ping', (_req, res) => res.json({ ok: true }));

// // PACIENTE: upsert por correo
// app.post('/api/pacientes/upsert', async (req, res) => {
//   const { nombre, correo, edad, fecha_nacimiento, sexo } = req.body;
//   if (!correo) return res.status(400).json({ error: 'correo es obligatorio' });

//   const conn = await pool.getConnection();
//   try {
//     await conn.beginTransaction();

//     const [existe] = await conn.execute(
//       'SELECT id_paciente FROM paciente WHERE correo = ? LIMIT 1',
//       [correo]
//     );

//     let id_paciente;
//     if (existe.length > 0) {
//       id_paciente = existe[0].id_paciente;
//       await conn.execute(
//         `UPDATE paciente
//          SET nombre = COALESCE(?, nombre),
//              edad   = COALESCE(?, edad),
//              fecha_nacimiento = COALESCE(?, fecha_nacimiento),
//              sexo   = COALESCE(?, sexo)
//          WHERE id_paciente = ?`,
//         [nombre || null, edad || null, fecha_nacimiento || null, sexo || null, id_paciente]
//       );
//     } else {
//       const [ins] = await conn.execute(
//         `INSERT INTO paciente (nombre, correo, edad, fecha_nacimiento, sexo)
//          VALUES (?,?,?,?,?)`,
//         [nombre || null, correo, edad || null, fecha_nacimiento || null, sexo || null]
//       );
//       id_paciente = ins.insertId;
//     }

//     await conn.commit();
//     res.json({ id_paciente });
//   } catch (err) {
//     await conn.rollback();
//     console.error('upsert paciente error:', err);
//     res.status(500).json({ error: 'Error al upsert de paciente' });
//   } finally {
//     conn.release();
//   }
// });

// // CONSULTA: insertar con transcripción y resumen JSON
// // app.post('/api/consultas', async (req, res) => {
// //   const { id_paciente, id_medico, nombre, transcripcion, resumen } = req.body;
// //   if (!id_paciente || !id_medico) {
// //     return res.status(400).json({ error: 'id_paciente e id_medico son obligatorios' });
// //   }

// //   try {
// //     const [result] = await pool.execute(
// //       `INSERT INTO consulta (id_paciente, id_medico, nombre, transcripcion, resumen, fecha)
// //        VALUES (?,?,?,?,?, NOW())`,
// //       [id_paciente, id_medico, nombre || null, transcripcion || null, JSON.stringify(resumen || {})]
// //     );
// //     res.json({ ok: true, id_consulta: result.insertId });
// //   } catch (err) {
// //     console.error('insert consulta error:', err);
// //     res.status(500).json({ error: 'Error al guardar la consulta' });
// //   }
// // });

// app.post('/api/consultas', async (req, res) => {
//   const { id_paciente, id_medico, transcripcion, resumen } = req.body;

//   if (!id_paciente || !id_medico) {
//     return res.status(400).json({ error: 'id_paciente e id_medico son obligatorios' });
//   }

//   try {
//     const [result] = await pool.execute(
//       `INSERT INTO consulta (id_paciente, id_medico, transcripcion, resumenjson, fecha)
//        VALUES (?,?,?,?, NOW())`,
//       [id_paciente, id_medico, transcripcion || null, JSON.stringify(resumen || {})]
//     );
//     res.json({ ok: true, id_consulta: result.insertId });
//   } catch (err) {
//     console.error('[ERROR] insert consulta:', err);
//     res.status(500).json({ error: 'Error al guardar la consulta' });
//   }
// });


// // LISTAR: todas las consultas con nombre de paciente (para el historial)
// app.get('/api/consultas', async (req, res) => {
//   try {
//     const [rows] = await pool.execute(
//       `SELECT c.id_consulta, c.fecha, p.nombre AS paciente_nombre
//        FROM consulta c
//        JOIN paciente p ON p.id_paciente = c.id_paciente
//        ORDER BY c.fecha DESC`
//     );
//     res.json(rows);
//   } catch (err) {
//     console.error('[ERROR] list consultas:', err);
//     res.status(500).json({ error: 'Error al listar consultas' });
//   }
// });

// // DETALLE: una consulta -> devuelve solo resumen (y el JSON)
// app.get('/api/consultas/:id', async (req, res) => {
//   const { id } = req.params;
//   try {
//     const [rows] = await pool.execute(
//       `SELECT c.id_consulta, c.fecha, c.transcripcion, c.resumenjson,
//               p.nombre AS paciente_nombre, p.correo
//        FROM consulta c
//        JOIN paciente p ON p.id_paciente = c.id_paciente
//        WHERE c.id_consulta = ? LIMIT 1`,
//       [id]
//     );
//     if (!rows.length) return res.status(404).json({ error: 'Consulta no encontrada' });

//     const r = rows[0];

//     // Toma el JSON desde 'resumenjson' si existe; si no, desde 'resumen' (LONGTEXT)
//     let resumenObj = {};
//     const raw = r.resumenjson;
//     try { if (raw) resumenObj = JSON.parse(raw); } catch { resumenObj = {}; }

//     res.json({
//       id_consulta: r.id_consulta,
//       fecha: r.fecha,
//       paciente_nombre: r.paciente_nombre,
//       resumen: resumenObj, // <-- solo enviamos el JSON estructurado
//       transcripcion: r.transcripcion || '' // <-- incluir transcripción si es necesario
//     });

//   } catch (err) {
//     console.error('[ERROR] detail consulta:', err);
//     res.status(500).json({ error: 'Error al obtener la consulta' });
//   }
// });


// // Arranque
// const PORT = process.env.PORT || 3000;
// app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));



// server.js (PostgreSQL)
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const multer = require('multer');
require('dotenv').config();

const app = express();
const upload = multer({ limits: { fileSize: 25 * 1024 * 1024 } }); // 25MB

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Pool PG
// Opción A: con variables sueltas
const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: Number(process.env.PG_PORT || 5432),
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASS || '',
  database: process.env.PG_DB || 'resumed',
  max: 10,
});

// Opción B (alternativa): una sola URL
// const pool = new Pool({ connectionString: process.env.PG_URL });

app.get('/ping', (_req, res) => res.json({ ok: true }));

// PACIENTE: upsert por correo (ON CONFLICT en Postgres)
app.post('/api/pacientes/upsert', async (req, res) => {
  const { nombre, correo, edad, fecha_nacimiento, sexo } = req.body;
  if (!correo) return res.status(400).json({ error: 'correo es obligatorio' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const upsert = `
      INSERT INTO paciente (nombre, correo, edad, fecha_nacimiento, sexo)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (correo)
      DO UPDATE SET
        nombre = COALESCE(EXCLUDED.nombre, paciente.nombre),
        edad = COALESCE(EXCLUDED.edad, paciente.edad),
        fecha_nacimiento = COALESCE(EXCLUDED.fecha_nacimiento, paciente.fecha_nacimiento),
        sexo = COALESCE(EXCLUDED.sexo, paciente.sexo)
      RETURNING id_paciente;
    `;
    const vals = [
      nombre || null,
      correo,
      Number.isFinite(+edad) ? +edad : null,
      fecha_nacimiento || null,
      sexo || null,
    ];

    const { rows } = await client.query(upsert, vals);
    await client.query('COMMIT');
    return res.json({ id_paciente: rows[0].id_paciente });
  } catch (err) {
    await pool.query('ROLLBACK');
    console.error('upsert paciente error:', err);
    return res.status(500).json({ error: 'Error al upsert de paciente' });
  } finally {
    client.release();
  }
});

// CONSULTA: insertar con transcripción y resumen JSON
app.post('/api/consultas', async (req, res) => {
  const { id_paciente, id_medico, transcripcion, resumen } = req.body;
  if (!id_paciente || !id_medico) {
    return res.status(400).json({ error: 'id_paciente e id_medico son obligatorios' });
  }

  try {
    const insert = `
      INSERT INTO consulta (id_paciente, id_medico, transcripcion, resumenjson, fecha)
      VALUES ($1, $2, $3, $4::jsonb, NOW())
      RETURNING id_consulta;
    `;
    const vals = [
      +id_paciente,
      +id_medico,
      transcripcion || null,
      JSON.stringify(resumen || {}),
    ];
    const { rows } = await pool.query(insert, vals);
    return res.json({ ok: true, id_consulta: rows[0].id_consulta });
  } catch (err) {
    console.error('[ERROR] insert consulta:', err);
    return res.status(500).json({ error: 'Error al guardar la consulta' });
  }
});

// LISTAR: todas las consultas con nombre de paciente
app.get('/api/consultas', async (_req, res) => {
  try {
    const q = `
      SELECT c.id_consulta, c.fecha, p.nombre AS paciente_nombre
      FROM consulta c
      JOIN paciente p ON p.id_paciente = c.id_paciente
      ORDER BY c.fecha DESC;
    `;
    const { rows } = await pool.query(q);
    return res.json(rows);
  } catch (err) {
    console.error('[ERROR] list consultas:', err);
    return res.status(500).json({ error: 'Error al listar consultas' });
  }
});

// DETALLE: una consulta
app.get('/api/consultas/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const q = `
      SELECT c.id_consulta, c.fecha, c.transcripcion, c.resumenjson,
             p.nombre AS paciente_nombre, p.correo
      FROM consulta c
      JOIN paciente p ON p.id_paciente = c.id_paciente
      WHERE c.id_consulta = $1
      LIMIT 1;
    `;
    const { rows } = await pool.query(q, [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Consulta no encontrada' });

    const r = rows[0];
    // resumenjson ya viene como objeto si el driver lo parsea; si no, parseamos
    let resumenObj = {};
    try { resumenObj = typeof r.resumenjson === 'string' ? JSON.parse(r.resumenjson) : (r.resumenjson || {}); } catch {}
    return res.json({
      id_consulta: r.id_consulta,
      fecha: r.fecha,
      paciente_nombre: r.paciente_nombre,
      resumen: resumenObj,
      transcripcion: r.transcripcion || '',
    });
  } catch (err) {
    console.error('[ERROR] detail consulta:', err);
    return res.status(500).json({ error: 'Error al obtener la consulta' });
  }
});

// (Opcional) stub de /api/transcribir si ya no usas OpenAI
app.post('/api/transcribir', upload.single('audio'), async (req, res) => {
  return res.status(501).json({ error: 'No implementado. Usa Web Speech en el frontend.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor PG en http://localhost:${PORT}`));
