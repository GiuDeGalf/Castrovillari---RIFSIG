document.title = `${APP_CONFIG.brandName} ${APP_CONFIG.cityName}`;
document.getElementById('page-title').innerHTML =
  `${APP_CONFIG.brandName} <span class="brand-city">${APP_CONFIG.cityName}</span>`;
document.getElementById('threshold-label').textContent = `${APP_CONFIG.confirmationThreshold}`;

function getVoterId() {
  let id = localStorage.getItem('voterId');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
    localStorage.setItem('voterId', id);
  }
  return id;
}

function getConfirmedIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem('confirmedReports') || '[]'));
  } catch {
    return new Set();
  }
}

function rememberConfirmed(id) {
  const ids = getConfirmedIds();
  ids.add(id);
  localStorage.setItem('confirmedReports', JSON.stringify([...ids]));
}

const voterId = getVoterId();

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

document.getElementById('legend-categories').innerHTML = Object.entries(APP_CONFIG.categoryColors)
  .map(([name, color]) => `<div class="legend-item"><span class="legend-swatch" style="background:${color}"></span>${name}</div>`)
  .join('');
document.getElementById('legend-urgency').innerHTML = Object.entries(APP_CONFIG.urgencyBorder)
  .map(
    ([name, b]) =>
      `<div class="legend-item"><span class="legend-ring" style="border:${b.width}px solid ${b.color}"></span>${name}</div>`
  )
  .join('');
document.getElementById('legend-toggle').addEventListener('click', () => {
  const legendPanel = document.getElementById('legend-panel');
  legendPanel.hidden = !legendPanel.hidden;
});

const typeSelect = document.getElementById('type');
const filterType = document.getElementById('filter-type');
APP_CONFIG.categories.forEach((cat) => {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  typeSelect.appendChild(opt);

  const filterOpt = opt.cloneNode(true);
  filterType.appendChild(filterOpt);
});

const urgencySelect = document.getElementById('urgency');
const filterUrgency = document.getElementById('filter-urgency');
APP_CONFIG.urgencyLevels.forEach((level) => {
  const opt = document.createElement('option');
  opt.value = level;
  opt.textContent = level;
  urgencySelect.appendChild(opt);

  const filterOpt = opt.cloneNode(true);
  filterUrgency.appendChild(filterOpt);
});
// Impostato dopo l'inserimento nel <select>: assegnare .selected prima non è affidabile in
// tutti i browser (l'opzione non è ancora "vista" dal select come una delle sue opzioni).
urgencySelect.value = 'Media';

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

const listPanel = document.getElementById('list-panel');
const showListBtn = document.getElementById('show-list');
const listPanelCloseBtn = document.getElementById('list-panel-close');
const reportList = document.getElementById('report-list');
const filterStatus = document.getElementById('filter-status');

const tabButtons = document.querySelectorAll('.tab-btn');
const tabList = document.getElementById('tab-list');
const tabStats = document.getElementById('tab-stats');

let picking = false;
let pendingMarker = null;
let pendingLatLng = null;
const markersById = new Map();
let allReports = [];

function showStep(step) {
  [stepPick, stepForm, stepDone].forEach((el) => {
    el.hidden = el !== step;
  });
}

function openPanel(step) {
  closeList();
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
  urgencySelect.value = 'Media';
  formError.hidden = true;
}

function switchTab(name) {
  tabButtons.forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
  tabList.hidden = name !== 'list';
  tabStats.hidden = name !== 'stats';
  if (name === 'stats') loadStats();
}

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function openList() {
  closePanel();
  listPanel.hidden = false;
  switchTab('list');
  renderList();
}

function closeList() {
  listPanel.hidden = true;
}

newReportBtn.addEventListener('click', () => {
  picking = true;
  mapEl.style.cursor = 'crosshair';
  openPanel(stepPick);
});

cancelPickBtn.addEventListener('click', closePanel);
panelCloseBtn.addEventListener('click', closePanel);
doneCloseBtn.addEventListener('click', closePanel);
showListBtn.addEventListener('click', openList);
listPanelCloseBtn.addEventListener('click', closeList);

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

function makeIcon(report) {
  const fill = APP_CONFIG.categoryColors[report.type] || '#6b7280';
  const border = APP_CONFIG.urgencyBorder[report.urgency] || APP_CONFIG.urgencyBorder.Media;
  const opacity = report.status === 'risolta' ? 0.45 : 1;
  return L.divIcon({
    className: 'report-marker',
    html: `<span style="background:${fill};border:${border.width}px solid ${border.color};opacity:${opacity}"></span>`,
    iconSize: [18, 18],
  });
}

function popupHtml(report) {
  const date = new Date(report.createdAt).toLocaleString('it-IT');
  const progress =
    report.status === 'aperta' ? `<br><small>Conferme: ${report.confirmations}/${APP_CONFIG.confirmationThreshold}</small>` : '';
  return `
    <strong>${report.type}</strong><br>
    <small>Urgenza: ${report.urgency}</small><br>
    ${report.description ? `${report.description}<br>` : ''}
    <small>Codice: ${report.code}</small><br>
    <small>Stato: ${report.status === 'risolta' ? 'Risolta' : 'Aperta'}</small>${progress}<br>
    <small>${date}</small>
  `;
}

function renderMarker(report) {
  const existing = markersById.get(report.id);
  if (existing) map.removeLayer(existing);
  const marker = L.marker([report.lat, report.lng], { icon: makeIcon(report) })
    .addTo(map)
    .bindPopup(popupHtml(report));
  markersById.set(report.id, marker);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function reportRowHtml(report) {
  const date = new Date(report.createdAt).toLocaleString('it-IT');
  const alreadyConfirmed = getConfirmedIds().has(report.id);

  let actionHtml = '';
  if (report.status === 'aperta') {
    actionHtml = alreadyConfirmed
      ? `<p class="confirm-progress">✔ Hai confermato — ${report.confirmations}/${APP_CONFIG.confirmationThreshold}</p>`
      : `<button class="btn btn-primary btn-sm" data-action="confirm">Confermo che è risolta</button>
         <p class="confirm-progress">${report.confirmations}/${APP_CONFIG.confirmationThreshold} conferme</p>`;
  } else {
    actionHtml = '<p class="confirm-progress confirm-done">Risolta dalla community</p>';
  }

  return `
    <li class="report-item" data-id="${report.id}">
      <div class="report-item-main">
        <strong>${escapeHtml(report.type)}</strong>
        <span class="badges">
          <span class="urgency urgency-${report.urgency.toLowerCase()}">${report.urgency}</span>
          <span class="status status-${report.status}">${report.status === 'risolta' ? 'Risolta' : 'Aperta'}</span>
        </span>
      </div>
      ${report.description ? `<p>${escapeHtml(report.description)}</p>` : ''}
      <small>${report.code} · ${date}</small>
      <div class="report-item-actions">
        ${actionHtml}
      </div>
    </li>
  `;
}

function applyFilters() {
  const status = filterStatus.value;
  const type = filterType.value;
  const urgency = filterUrgency.value;
  return allReports.filter(
    (r) => (!status || r.status === status) && (!type || r.type === type) && (!urgency || r.urgency === urgency)
  );
}

function renderList() {
  const filtered = applyFilters();
  reportList.innerHTML = filtered.map(reportRowHtml).join('') || '<li class="empty">Nessuna segnalazione.</li>';
}

filterStatus.addEventListener('change', renderList);
filterType.addEventListener('change', renderList);
filterUrgency.addEventListener('change', renderList);

function statsItemHtml(rank, title, meta, lat, lng) {
  return `
    <li class="stats-item" data-lat="${lat}" data-lng="${lng}">
      <span class="stats-rank">${rank}</span>
      <span class="stats-item-body">
        <div class="stats-item-title">${title}</div>
        <div class="stats-item-meta">${meta}</div>
      </span>
    </li>
  `;
}

async function loadStats() {
  const oldestEl = document.getElementById('stats-oldest');
  const hotspotsEl = document.getElementById('stats-hotspots');
  const fastestEl = document.getElementById('stats-fastest');
  oldestEl.innerHTML = '<li class="empty">Caricamento…</li>';
  hotspotsEl.innerHTML = '';
  fastestEl.innerHTML = '';

  const res = await fetch('api/stats.php');
  const data = await res.json();

  oldestEl.innerHTML = data.oldestOpen.length
    ? data.oldestOpen
        .map((r, i) =>
          statsItemHtml(
            i + 1,
            escapeHtml(r.type),
            `${r.code} · aperta da ${r.daysOpen} ${r.daysOpen === 1 ? 'giorno' : 'giorni'}`,
            r.lat,
            r.lng
          )
        )
        .join('')
    : '<li class="empty">Nessuna segnalazione aperta.</li>';

  hotspotsEl.innerHTML = data.hotspots.length
    ? data.hotspots
        .map((h, i) => statsItemHtml(i + 1, `${h.total} segnalazioni`, `${h.openCount} ancora aperte`, h.lat, h.lng))
        .join('')
    : '<li class="empty">Nessuna zona con più di una segnalazione.</li>';

  fastestEl.innerHTML = data.fastestResolved.length
    ? data.fastestResolved
        .map((r, i) => statsItemHtml(i + 1, escapeHtml(r.type), `${r.code} · risolta in ${r.resolutionLabel}`, r.lat, r.lng))
        .join('')
    : '<li class="empty">Nessuna segnalazione risolta finora.</li>';
}

tabStats.addEventListener('click', (e) => {
  const item = e.target.closest('.stats-item');
  if (!item) return;
  closeList();
  map.setView([Number(item.dataset.lat), Number(item.dataset.lng)], Math.max(map.getZoom(), 17));
});

reportList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action="confirm"]');
  if (!btn) return;
  const li = e.target.closest('.report-item');
  const id = Number(li.dataset.id);

  btn.disabled = true;
  try {
    const res = await fetch('api/confirm.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, voterId }),
    });
    const updated = await res.json();
    if (!res.ok) throw new Error(updated.error || 'Errore imprevisto.');

    rememberConfirmed(id);
    allReports = allReports.map((r) => (r.id === id ? updated : r));
    renderMarker(updated);
    renderList();
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
});

async function loadReports() {
  const res = await fetch('api/reports.php');
  allReports = await res.json();
  allReports.forEach(renderMarker);
  if (!listPanel.hidden) renderList();
}

formEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.hidden = true;
  if (!pendingLatLng) return;

  const type = typeSelect.value;
  const urgency = urgencySelect.value;
  const description = descriptionInput.value.trim();

  try {
    const res = await fetch('api/reports.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat: pendingLatLng.lat, lng: pendingLatLng.lng, type, urgency, description }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Errore imprevisto.');

    if (pendingMarker) {
      map.removeLayer(pendingMarker);
      pendingMarker = null;
    }
    pendingLatLng = null;
    allReports.push(data);
    renderMarker(data);

    document.getElementById('report-code').textContent = data.code;
    showStep(stepDone);
  } catch (err) {
    formError.textContent = err.message;
    formError.hidden = false;
  }
});

loadReports();
