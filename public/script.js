// // Compatibilidad
// const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
// const statusEl   = document.getElementById('status');

// const btnStart  = document.getElementById('btnStart');
// const btnPause  = document.getElementById('btnPause');
// const btnSave   = document.getElementById('btnSave');
// const btnResume = document.getElementById('btnResume');
// const historial  = document.getElementById('historial');



// let recognition = null;
// let isRecording = false;
// let collected   = ""; // texto confirmado
// let interim     = ""; // texto parcial (opcional, ya no se muestra)

// // Controlar visibilidad de botones
// function setUI(state){
//   if(state === 'idle'){
//     btnStart.style.display   = '';
//     btnPause.style.display   = 'none';
//     btnSave.style.display    = 'none';
//     btnResume.style.display  = 'none';
//     btnNew.style.display     = 'none';
//     statusEl.textContent     = '';
//   }
//   if(state === 'recording'){
//     btnStart.style.display   = 'none';
//     btnPause.style.display   = '';
//     btnSave.style.display    = '';
//     btnResume.style.display  = 'none';
//     btnNew.style.display     = 'none';
//     statusEl.textContent     = 'Grabando… habla con claridad';
//   }
//   if(state === 'paused'){
//     btnStart.style.display   = 'none';
//     btnPause.style.display   = 'none';
//     btnSave.style.display    = '';
//     btnResume.style.display  = '';
//     btnNew.style.display     = '';
//     statusEl.textContent     = '⏸ Grabación en pausa';
//   }
// }


// // Inicializar reconocimiento
// function initRecognition(){
//   if(!SpeechRecognition){
//     alert("Tu navegador no soporta la Web Speech API. Usa Google Chrome/Edge.");
//     return null;
//   }
//   const rec = new SpeechRecognition();
//   rec.lang = 'es-ES';
//   rec.continuous = true;
//   rec.interimResults = true;

//   rec.onresult = (e)=>{
//     for(let i=e.resultIndex; i<e.results.length; i++){
//       const res = e.results[i];
//       if(res.isFinal){
//         collected += res[0].transcript + ' ';
//       }else{
//         interim += res[0].transcript;
//       }
//     }
//   };

//   rec.onerror = (e)=>{
//     console.error('Reconocimiento error:', e.error);
//     statusEl.textContent = 'Error: ' + e.error;
//   };

//   rec.onend = ()=>{
//     if(isRecording){
//       try{ rec.start(); }catch(_){}
//     }
//   };

//   return rec;
// }

// // Iniciar grabación
// btnStart.addEventListener('click', ()=>{
//   recognition = initRecognition();
//   if(!recognition) return;
//   try{
//     recognition.start();
//     isRecording = true;
//     setUI('recording');
//   }catch(err){
//     console.error(err);
//     statusEl.textContent = 'No se pudo iniciar el micrófono.';
//   }
// });

// // Pausar grabación
// btnPause.addEventListener('click', ()=>{
//   if(recognition){
//     isRecording = false;
//     try{ recognition.stop(); }catch(_){}
//     setUI('paused');
//   }
// });

// // Reanudar grabación
// btnResume.addEventListener('click', ()=>{
//   if(!recognition){
//     recognition = initRecognition();
//     if(!recognition) return;
//   }
//   try{
//     recognition.start();
//     isRecording = true;
//     setUI('recording');
//   }catch(err){
//     console.error(err);
//     statusEl.textContent = 'No se pudo reanudar el micrófono.';
//   }
// });

// // Guardar transcripción en JSON y agregar al historial
// btnSave.addEventListener('click', ()=>{
//   const texto = (collected || '').trim();
//   if(!texto){
//     alert('No hay texto para guardar.');
//     return;
//   }
//   const item = {
//     fecha: new Date().toLocaleString(),
//     texto
//   };

//   // Descargar JSON
//   const blob = new Blob([JSON.stringify(item, null, 2)], {type:'application/json'});
//   const url  = URL.createObjectURL(blob);
//   const a    = document.createElement('a');
//   a.href = url; a.download = `resumen-${Date.now()}.json`; a.click();
//   URL.revokeObjectURL(url);

//   // Añadir al historial visual
//   const card = document.createElement('div');
//   card.className = 'historial-item';
//   card.innerHTML = `
//     <div class="item-fecha">${item.fecha}</div>
//     <div class="item-texto">${escapeHTML(item.texto)}</div>
//   `;
//   historial.prepend(card);

//   // Reiniciar todo y volver a estado inicial
//   if(recognition){
//     try{ recognition.stop(); }catch(_){}
//     recognition = null;
//   }
//   collected = '';
//   interim   = '';
//   isRecording = false;

//   setUI('idle');
//   statusEl.textContent = 'Transcripción guardada. Lista para una nueva grabación.';
// });


// // Sanitizar texto para HTML
// function escapeHTML(s){
//   return s.replace(/[&<>"']/g, m => ({
//     '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
//   }[m]));
// }

// // Estado inicial
// setUI('idle');


// public/script.js  — Web Speech API (Chrome)

let recognition;
let escuchando = false;
let pausado = false;

let transcripcionActual = '';
let resumenActual = {};
let idPacienteActual = null;

// En producción, obtén id_medico al hacer login (localStorage)
const idMedico = Number(localStorage.getItem('id_medico') || '1');

const $ = (s) => document.querySelector(s);

const btnStart  = $('#btnStart');
const btnPause  = $('#btnPause');
const btnResume = $('#btnResume');
const btnSave   = $('#btnSave');
const btnNew    = $('#btnNew');
const statusEl  = $('#status');
const historial = $('#historial');
const formPac   = $('#form-paciente');

btnStart?.addEventListener('click', iniciar);
btnPause?.addEventListener('click', pausar);
btnResume?.addEventListener('click', reanudar);
btnSave?.addEventListener('click', guardar);
btnNew?.addEventListener('click', nuevaGrabacion);

function soportado() {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

function crearRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SR();
  rec.lang = 'es-MX';           // puedes cambiar a 'es-ES'
  rec.interimResults = true;    // resultados intermedios
  rec.continuous = true;        // modo continuo
  return rec;
}

function iniciar() {
  if (!soportado()) {
    statusEl.textContent = 'Tu navegador no soporta reconocimiento de voz. Usa Chrome de escritorio.';
    return;
  }
  if (escuchando) return;

  recognition = crearRecognition();

  let parcial = '';

  recognition.onstart = () => {
    escuchando = true;
    pausado = false;
    statusEl.textContent = 'Escuchando...';
    toggleBotones({ start:false, pause:true, resume:false, save:true });
  };

  recognition.onresult = (e) => {
    let final_capturado = '';
    parcial = '';

    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) final_capturado += r[0].transcript + ' ';
      else parcial += r[0].transcript;
    }

    if (final_capturado) {
      transcripcionActual += final_capturado;
      // Actualiza JSON con cada final
      resumenActual = parsearResumen(transcripcionActual);
      pintarHistorial(transcripcionActual, resumenActual);
    }
    statusEl.textContent = 'Escuchando...';
  };

  recognition.onerror = (e) => {
    console.error(e);
    statusEl.textContent = 'Error de reconocimiento: ' + (e.error || '');
  };

  recognition.onend = () => {
    escuchando = false;
    if (pausado) {
      statusEl.textContent = 'Pausado';
      toggleBotones({ start:false, pause:false, resume:true, save:true });
    } else {
      statusEl.textContent = 'Finalizado';
      toggleBotones({ start:true, pause:false, resume:false, save:true });
    }
  };

  recognition.start();
}

function pausar() {
  if (!recognition || !escuchando) return;
  pausado = true;
  recognition.stop(); // onend disparará y quedará en "pausado"
}

function reanudar() {
  if (!soportado()) return;
  if (escuchando) return;
  pausado = false;
  iniciar(); // volvemos a iniciar reconocimiento
}

function nuevaGrabacion() {
  if (escuchando && recognition) recognition.stop();
  transcripcionActual = '';
  resumenActual = {};
  statusEl.textContent = 'Listo para nueva grabación';
  toggleBotones({ start:true, pause:false, resume:false, save:false });
}

function toggleBotones({ start, pause, resume, save }) {
  btnStart.style.display  = start  ? 'inline-block' : 'none';
  btnPause.style.display  = pause  ? 'inline-block' : 'none';
  btnResume.style.display = resume ? 'inline-block' : 'none';
  btnSave.style.display   = save   ? 'inline-block' : 'none';
}

// Parseo simple por secciones
function parsearResumen(texto) {
  const secciones = {
    sintomas: /s[ií]ntomas?\s*:\s*(.*)/i,
    diagnostico: /diagn[oó]stico\s*:\s*(.*)/i,
    medicamentos: /medicamentos?\s*:\s*(.*)/i,
    indicaciones: /indicaciones?\s*:\s*(.*)/i,
    alergias: /alergias?\s*:\s*(.*)/i
  };
  const out = { sintomas: [], diagnostico: '', medicamentos: [], indicaciones: '', alergias: '' };
  for (const [k, rx] of Object.entries(secciones)) {
    const m = texto.match(rx);
    if (m && m[1]) {
      if (k === 'medicamentos' || k === 'sintomas') {
        out[k] = m[1].split(/[;,•\-]/).map(s => s.trim()).filter(Boolean);
      } else {
        out[k] = m[1].trim();
      }
    }
  }
  return out;
}

function pintarHistorial(transcripcion, resumenJson) {
  const item = document.createElement('div');
  item.className = 'historial-item';
  const fecha = new Date().toLocaleString();
  item.innerHTML = `
    <div class="item-fecha">${fecha}</div>
    <div class="item-texto"><strong>Resumen (JSON):</strong></div>
    <div class="transcripcion">${escapeHtml(JSON.stringify(resumenJson, null, 2))}</div>
    <div class="item-texto" style="margin-top:8px;"><strong>Transcripción:</strong></div>
    <div class="transcripcion">${escapeHtml(transcripcion)}</div>
  `;
  historial.prepend(item);
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// Guardado BD
async function guardar() {
  try {
    const fd = new FormData(formPac);
    const datosPaciente = {
      nombre: fd.get('nombre') || '',
      correo: fd.get('correo') || '',
      edad:   fd.get('edad')   ? Number(fd.get('edad')) : null,
      fecha_nacimiento: fd.get('fecha_nacimiento') || null,
      sexo: fd.get('sexo') || null
    };
    if (!datosPaciente.correo) {
      statusEl.textContent = 'Falta el correo del paciente';
      return;
    }

    // Upsert paciente
    const r1 = await fetch('/api/pacientes/upsert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosPaciente)
    });
    const p1 = await r1.json();
    if (p1.error) throw new Error(p1.error);
    idPacienteActual = p1.id_paciente;

    // Insert consulta
    const payloadConsulta = {
      id_paciente: idPacienteActual,
      id_medico: idMedico,
      nombre: `Consulta de ${datosPaciente.nombre || datosPaciente.correo}`,
      transcripcion: transcripcionActual || '',
      resumen: resumenActual || {}
    };
    const r2 = await fetch('/api/consultas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payloadConsulta)
    });
    const p2 = await r2.json();
    if (p2.error) throw new Error(p2.error);

    statusEl.textContent = `Consulta guardada (id ${p2.id_consulta})`;
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Error al guardar la consulta';
  }
 
  cargarHistorial(); // <--- refresca la lista

}



document.addEventListener('DOMContentLoaded', () => {
  cargarHistorial();
});

// Carga lista: Paciente — Fecha
async function cargarHistorial() {
  try {
    const r = await fetch('/api/consultas');
    const lista = await r.json();

    historial.innerHTML = '';
    for (const it of lista) {
      const item = document.createElement('button');
      item.className = 'historial-item';
      item.style.textAlign = 'left';
      item.style.cursor = 'pointer';
      item.style.width = '100%';
      item.dataset.id = it.id_consulta;

      const fecha = formatearFecha(it.fecha);
      item.innerHTML = `
        <div class="item-fecha">${fecha}</div>
        <div class="item-texto"><strong>${escapeHtml(it.paciente_nombre || '(Sin nombre)')}</strong></div>
      `;

      item.addEventListener('click', () => mostrarDetalleConsulta(it.id_consulta));
      historial.appendChild(item);
    }
  } catch (e) {
    console.error('Error cargando historial:', e);
    historial.innerHTML = '<div class="muted">No se pudo cargar el historial.</div>';
  }
}

function formatearFecha(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch { return iso; }
}

async function mostrarDetalleConsulta(id) {
  try {
    const r = await fetch(`/api/consultas/${id}`);
    const data = await r.json();
    if (data.error) throw new Error(data.error);

    historial.innerHTML = '';

    const cont = document.createElement('div');
    cont.className = 'historial-item';

    const fecha = formatearFecha(data.fecha);
    cont.innerHTML = `
      <div class="item-fecha">${fecha}</div>
      <div class="item-texto"><strong>${escapeHtml(data.paciente_nombre || '(Sin nombre)')}</strong></div>

      <div class="item-texto" style="margin-top:8px;"><strong>Resumen (JSON):</strong></div>
      <div class="transcripcion">${escapeHtml(JSON.stringify(data.resumen || {}, null, 2))}</div>

      <div class="item-texto" style="margin-top:8px;"><strong>Transcripción:</strong></div>
      <div class="transcripcion">${escapeHtml(data.transcripcion || '')}</div>

      <div style="margin-top:10px;">
        <button id="btnVolverHist" class="btnVolver">Volver al historial</button>
      </div>
    `;
    historial.appendChild(cont);

    document.getElementById('btnVolverHist').addEventListener('click', cargarHistorial);
  } catch (e) {
    console.error('Error detalle consulta:', e);
  }
}
