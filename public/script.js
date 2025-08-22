// Compatibilidad
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const statusEl   = document.getElementById('status');

const btnStart  = document.getElementById('btnStart');
const btnPause  = document.getElementById('btnPause');
const btnSave   = document.getElementById('btnSave');
const btnResume = document.getElementById('btnResume');
const historial  = document.getElementById('historial');

let recognition = null;
let isRecording = false;
let collected   = ""; // texto confirmado
let interim     = ""; // texto parcial (opcional, ya no se muestra)

// Controlar visibilidad de botones
function setUI(state){
  if(state === 'idle'){
    btnStart.style.display   = '';
    btnPause.style.display   = 'none';
    btnSave.style.display    = 'none';
    btnResume.style.display  = 'none';
    btnNew.style.display     = 'none';
    statusEl.textContent     = '';
  }
  if(state === 'recording'){
    btnStart.style.display   = 'none';
    btnPause.style.display   = '';
    btnSave.style.display    = '';
    btnResume.style.display  = 'none';
    btnNew.style.display     = 'none';
    statusEl.textContent     = '🎙️ Grabando… habla con claridad';
  }
  if(state === 'paused'){
    btnStart.style.display   = 'none';
    btnPause.style.display   = 'none';
    btnSave.style.display    = '';
    btnResume.style.display  = '';
    btnNew.style.display     = '';
    statusEl.textContent     = '⏸️ Grabación en pausa';
  }
}


// Inicializar reconocimiento
function initRecognition(){
  if(!SpeechRecognition){
    alert("Tu navegador no soporta la Web Speech API. Usa Google Chrome/Edge.");
    return null;
  }
  const rec = new SpeechRecognition();
  rec.lang = 'es-ES';
  rec.continuous = true;
  rec.interimResults = true;

  rec.onresult = (e)=>{
    for(let i=e.resultIndex; i<e.results.length; i++){
      const res = e.results[i];
      if(res.isFinal){
        collected += res[0].transcript + ' ';
      }else{
        interim += res[0].transcript;
      }
    }
  };

  rec.onerror = (e)=>{
    console.error('Reconocimiento error:', e.error);
    statusEl.textContent = '⚠️ Error: ' + e.error;
  };

  rec.onend = ()=>{
    if(isRecording){
      try{ rec.start(); }catch(_){}
    }
  };

  return rec;
}

// Iniciar grabación
btnStart.addEventListener('click', ()=>{
  recognition = initRecognition();
  if(!recognition) return;
  try{
    recognition.start();
    isRecording = true;
    setUI('recording');
  }catch(err){
    console.error(err);
    statusEl.textContent = 'No se pudo iniciar el micrófono.';
  }
});

// Pausar grabación
btnPause.addEventListener('click', ()=>{
  if(recognition){
    isRecording = false;
    try{ recognition.stop(); }catch(_){}
    setUI('paused');
  }
});

// Reanudar grabación
btnResume.addEventListener('click', ()=>{
  if(!recognition){
    recognition = initRecognition();
    if(!recognition) return;
  }
  try{
    recognition.start();
    isRecording = true;
    setUI('recording');
  }catch(err){
    console.error(err);
    statusEl.textContent = 'No se pudo reanudar el micrófono.';
  }
});

// Guardar transcripción en JSON y agregar al historial
btnSave.addEventListener('click', ()=>{
  const texto = (collected || '').trim();
  if(!texto){
    alert('No hay texto para guardar.');
    return;
  }
  const item = {
    fecha: new Date().toLocaleString(),
    texto
  };

  // Descargar JSON
  const blob = new Blob([JSON.stringify(item, null, 2)], {type:'application/json'});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `resumen-${Date.now()}.json`; a.click();
  URL.revokeObjectURL(url);

  // Añadir al historial visual
  const card = document.createElement('div');
  card.className = 'historial-item';
  card.innerHTML = `
    <div class="item-fecha">${item.fecha}</div>
    <div class="item-texto">${escapeHTML(item.texto)}</div>
  `;
  historial.prepend(card);

  // 🔹 Reiniciar todo y volver a estado inicial
  if(recognition){
    try{ recognition.stop(); }catch(_){}
    recognition = null;
  }
  collected = '';
  interim   = '';
  isRecording = false;

  setUI('idle');
  statusEl.textContent = '✅ Transcripción guardada. Lista para una nueva grabación.';
});


// Sanitizar texto para HTML
function escapeHTML(s){
  return s.replace(/[&<>"']/g, m => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[m]));
}

// Estado inicial
setUI('idle');
