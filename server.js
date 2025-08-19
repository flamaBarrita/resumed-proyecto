const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.static('public'));
app.use(bodyParser.json());

const archivo = path.join(__dirname, 'transcripciones.txt');

app.post('/transcripcion', (req, res) => {
    const texto = req.body.texto || '';
    const fecha = new Date().toLocaleString();

    console.log("📩 Texto recibido del cliente:", texto);

    // Si no llega texto, no guardamos
    if (!texto.trim()) {
        return res.json({ mensaje: "No se recibió texto para guardar" });
    }

    // Guardar en archivo
    fs.appendFile(archivo, `[${fecha}] ${texto}\n`, (err) => {
        if (err) {
            console.error(" Error al guardar:", err);
            return res.status(500).json({ mensaje: "Error al guardar" });
        }
        console.log(`Texto guardado en: ${archivo}`);
        res.json({ mensaje: "Texto guardado correctamente" });
    });
});

app.listen(3000, () => {
    console.log('🚀 Servidor corriendo en http://localhost:3000');
    console.log(`📝 Las transcripciones se guardarán en: ${archivo}`);
});
