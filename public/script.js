const btn = document.getElementById('btn');
const textoEl = document.getElementById('texto');

let reconocimiento;
let escuchando = false; // Estado del micrófono

if ('webkitSpeechRecognition' in window) {
    reconocimiento = new webkitSpeechRecognition();
    reconocimiento.lang = 'es-ES';
    reconocimiento.continuous = true;
    reconocimiento.interimResults = true;

    reconocimiento.onresult = (event) => {
        let texto = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            texto += event.results[i][0].transcript;
        }
        textoEl.textContent = texto;

        // Enviar al servidor
        fetch('/transcripcion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ texto })
        });
    };

    reconocimiento.onend = () => {
        if (escuchando) {
            reconocimiento.start(); // Reinicia si está en modo escucha
        }
    };
}

btn.addEventListener('click', () => {
    if (!reconocimiento) {
        alert('Tu navegador no soporta reconocimiento de voz.');
        return;
    }

    if (!escuchando) {
        reconocimiento.start();
        escuchando = true;
        btn.textContent = 'Pausar';
    } else {
        reconocimiento.stop();
        escuchando = false;
        btn.textContent = 'Reanudar';
    }
});

// Cuando inicias escucha:
document.body.classList.add('listening');

// Cuando pausas o se detiene:
document.body.classList.remove('listening');
