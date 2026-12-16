const descriptions = {
  a: '<strong>Propuesta A — Bento Modular Compacto:</strong> Todo visible en 1280×720 sin scroll. Bloques simétricos para URL, Preview, Configuración y Estado Activo.',
  b: '<strong>Propuesta B — Bento Studio Sidebar:</strong> Barra lateral fija para alternar entre Descargador, Cola de Playlist, Historial y Motores sin modales.',
  c: '<strong>Propuesta C — Bento Command Grid (3 Columnas):</strong> Preview, Configuración Rápida y Telemetría en Vivo lado a lado en pantallas anchas.',
  d: '<strong>Propuesta D — Bento + Tarjetas Técnicas Rescatadas:</strong> Recupera las 3 fichas informativas (Aislamiento Temp, Multihilo, HLS 4K) en formato Bento compacto bajo el workspace.'
};

function selectProposal(id, btn) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
  document.querySelectorAll('.frame').forEach((f) => f.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('frame-' + id).classList.add('active');
  document.getElementById('desc').innerHTML = descriptions[id];
}

function selectState(stateName, btn) {
  document.querySelectorAll('.state-btn').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.state-block').forEach((el) => {
    el.classList.toggle('visible', el.dataset.state === stateName);
  });
}

window.selectProposal = selectProposal;
window.selectState = selectState;
