const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const mysql = require('mysql');
const app = express();

// 1) Archivos estáticos
app.use(express.static('public'));

// 2) Parseo de JSON (sustituye body-parser.json())
app.use(express.json());

// 3) Ruta del archivo de salida
const archivo = path.join(__dirname, 'transcripciones.txt');


const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'resumed'
});



db.connect((err) => {
    if (err) throw err;
    console.log('Conectado a la base de datos MySQL');
});

// 4) Endpoint para guardar transcripciones
app.post('/transcripcion', async (req, res) => {
  try {
    const texto = (req.body?.texto ?? '').toString();
    const limpio = texto.replace(/[\r\n]+/g, ' ').trim();

    if (!limpio) {
      return res.json({ mensaje: 'No se recibió texto para guardar' });
    }

    const fecha = new Date().toLocaleString(); // usa la locale del SO
    const linea = `[${fecha}] ${limpio}\n`;

    await fs.appendFile(archivo, linea, { encoding: 'utf8' });

    return res.json({ mensaje: 'Texto guardado correctamente' });
  } catch (err) {
    console.error('Error al guardar:', err);
    return res.status(500).json({ mensaje: 'Error al guardar' });
  }
});

// 5) Arranque del servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  console.log(`Las transcripciones se guardarán en: ${archivo}`);
});
