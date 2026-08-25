const cityBounds = L.latLngBounds(APP_CONFIG.mapBounds);
const map = L.map('map', {
  minZoom: APP_CONFIG.minZoom,
  maxZoom: APP_CONFIG.maxZoom,
  maxBounds: cityBounds,
  maxBoundsViscosity: 1.0,
}).fitBounds(cityBounds);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: APP_CONFIG.maxZoom,
}).addTo(map);

const typeSelect = document.getElementById('type');
APP_CONFIG.categories.forEach((cat) => {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  typeSelect.appendChild(opt);
});

const mapEl = document.getElementById('map');
const panel = document.getElementById('panel');
const stepPick = document.getElementById('step-pick');
const stepForm = document.getElementById('step-form');
const stepDone = document.getElementById('step-done');
const newReportBtn = document.getElementById('new-report');
const cancelPickBtn = document.getElementById('cancel-pick');
const backToPickBtn = document.getElementById('back-to-pick');
const panelCloseBtn = document.getElementById('panel-close');
const doneCloseBtn = document.getElementById('done-close');
const formEl = document.getElementById('step-form');
const formError = document.getElementById('form-error');
const descriptionInput = document.getElementById('description');

let picking = false;
let pendingMarker = null;
let pendingLatLng = null;
const markersById = new Map();

function showStep(step) {
  [stepPick, stepForm, stepDone].forEach((el) => {
    el.hidden = el !== step;
  });
}

function openPanel(step) {
  panel.hidden = false;
  showStep(step);
}

function closePanel() {
  panel.hidden = true;
  picking = false;
  mapEl.style.cursor = '';
  if (pendingMarker) {
    map.removeLayer(pendingMarker);
    pendingMarker = null;
  }
  pendingLatLng = null;
  formEl.reset();
  formError.hidden = true;
}

newReportBtn.addEventListener('click', () => {
  picking = true;
  mapEl.style.cursor = 'crosshair';
  openPanel(stepPick);
});

cancelPickBtn.addEventListener('click', closePanel);
panelCloseBtn.addEventListener('click', closePanel);
doneCloseBtn.addEventListener('click', closePanel);

backToPickBtn.addEventListener('click', () => {
  picking = true;
  mapEl.style.cursor = 'crosshair';
  if (pendingMarker) {
    map.removeLayer(pendingMarker);
    pendingMarker = null;
  }
  showStep(stepPick);
});

map.on('click', (e) => {
  if (!picking) return;
  picking = false;
  mapEl.style.cursor = '';
  pendingLatLng = e.latlng;
  if (pendingMarker) map.removeLayer(pendingMarker);
  pendingMarker = L.marker(e.latlng).addTo(map);
  showStep(stepForm);
});

function markerColor(status) {
  return status === 'risolta' ? '#2e7d32' : '#c62828';
}

function makeIcon(status) {
  return L.divIcon({
    className: 'report-marker',
    html: `<span style="background:${markerColor(status)}"></span>`,
    iconSize: [18, 18],
  });
}

function popupHtml(report) {
  const date = new Date(report.createdAt).toLocaleString('it-IT');
  return `
    <strong>${report.type}</strong><br>
    ${report.description ? `${report.description}<br>` : ''}
    <small>Codice: ${report.code}</small><br>
    <small>Stato: ${report.status === 'risolta' ? 'Risolta' : 'Aperta'}</small><br>
    <small>${date}</small>
  `;
}

function renderReport(report) {
  const existing = markersById.get(report.id);
  if (existing) map.removeLayer(existing);
  const marker = L.marker([report.lat, report.lng], { icon: makeIcon(report.status) })
    .addTo(map)
    .bindPopup(popupHtml(report));
  markersById.set(report.id, marker);
}

async function loadReports() {
  const res = await fetch('/api/reports');
  const reports = await res.json();
  reports.forEach(renderReport);
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.hidden = true;
  if (!pendingLatLng) return;

  const type = typeSelect.value;
  const description = descriptionInput.value.trim();

  try {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: pendingLatLng.lat, lng: pendingLatLng.lng, type, description }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Errore imprevisto.');

    if (pendingMarker) {
      map.removeLayer(pendingMarker);
      pendingMarker = null;
    }
    pendingLatLng = null;
    renderReport(data);

    document.getElementById('report-code').textContent = data.code;
    const waText = encodeURIComponent(`Codice segnalazione: ${data.code}`);
    const waNumber = APP_CONFIG.whatsappNumber.replace(/[^\d]/g, '');
    document.getElementById('whatsapp-link').href = `https://wa.me/${waNumber}?text=${waText}`;
    showStep(stepDone);
  } catch (err) {
    formError.textContent = err.message;
    formError.hidden = false;
  }
});

loadReports();
