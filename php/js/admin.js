document.title = `${APP_CONFIG.brandName} ${APP_CONFIG.cityName} — Gestore`;
document.getElementById('page-title').innerHTML =
  `${APP_CONFIG.brandName} <span class="brand-city">${APP_CONFIG.cityName}</span> · Gestore`;

const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout');
const reportList = document.getElementById('report-list');
const filterStatus = document.getElementById('filter-status');
const filterType = document.getElementById('filter-type');
const filterUrgency = document.getElementById('filter-urgency');

let map;
const markersById = new Map();
let allReports = [];

APP_CONFIG.categories.forEach((cat) => {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  filterType.appendChild(opt);
});

APP_CONFIG.urgencyLevels.forEach((level) => {
  const opt = document.createElement('option');
  opt.value = level;
  opt.textContent = level;
  filterUrgency.appendChild(opt);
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

function initMap() {
  if (map) return;
  const cityBounds = L.latLngBounds(APP_CONFIG.mapBounds);
  map = L.map('map', {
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
}

function renderMarker(report) {
  const existing = markersById.get(report.id);
  if (existing) map.removeLayer(existing);
  const marker = L.marker([report.lat, report.lng], { icon: makeIcon(report) }).addTo(map);
  marker.on('click', () => focusReport(report.id));
  markersById.set(report.id, marker);
}

function focusReport(id) {
  const report = allReports.find((r) => r.id === id);
  if (report) map.setView([report.lat, report.lng], Math.max(map.getZoom(), 16));
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function reportPhotosHtml(report) {
  const thumbs = [
    report.photoOpen ? { src: report.photoOpen, label: 'Foto apertura' } : null,
    report.photoClose ? { src: report.photoClose, label: 'Foto risoluzione' } : null,
  ].filter(Boolean);
  if (!thumbs.length) return '';
  return `<div class="report-photos">${thumbs
    .map((p) => `<a href="${p.src}" target="_blank" rel="noopener"><img class="photo-thumb" src="${p.src}" alt="${p.label}" title="${p.label}"></a>`)
    .join('')}</div>`;
}

function reportRowHtml(report) {
  const date = new Date(report.createdAt).toLocaleString('it-IT');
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
      ${reportPhotosHtml(report)}
      ${
        report.status === 'aperta'
          ? `<p class="confirm-progress">${report.confirmations}/${APP_CONFIG.confirmationThreshold} conferme dalla community</p>`
          : ''
      }
      <div class="report-item-actions">
        ${
          report.status === 'aperta'
            ? '<button class="btn btn-primary btn-sm" data-action="resolve">Forza risolta</button>'
            : '<button class="btn btn-secondary btn-sm" data-action="reopen">Riapri</button>'
        }
        <button class="btn btn-danger btn-sm" data-action="delete">Elimina</button>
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

async function loadReports() {
  const res = await fetch('api/reports.php');
  allReports = await res.json();
  allReports.forEach(renderMarker);
  renderList();
}

async function handleAction(id, action) {
  const res = await fetch(`api/admin/${action}.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    alert('Operazione non riuscita.');
    return;
  }
  if (action === 'delete') {
    const marker = markersById.get(id);
    if (marker) {
      map.removeLayer(marker);
      markersById.delete(id);
    }
    allReports = allReports.filter((r) => r.id !== id);
  } else {
    const updated = await res.json();
    allReports = allReports.map((r) => (r.id === id ? updated : r));
    renderMarker(updated);
  }
  renderList();
}

reportList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const li = e.target.closest('.report-item');
  const id = Number(li.dataset.id);
  if (btn.dataset.action === 'delete' && !confirm('Eliminare questa segnalazione?')) return;
  handleAction(id, btn.dataset.action);
});

filterStatus.addEventListener('change', renderList);
filterType.addEventListener('change', renderList);
filterUrgency.addEventListener('change', renderList);

logoutBtn.addEventListener('click', async () => {
  await fetch('api/admin/logout.php', { method: 'POST' });
  showLogin();
});

function showDashboard() {
  loginView.hidden = true;
  dashboardView.hidden = false;
  initMap();
  loadReports();
}

function showLogin() {
  dashboardView.hidden = true;
  loginView.hidden = false;
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.hidden = true;
  const password = document.getElementById('password').value;
  const res = await fetch('api/admin/login.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  if (res.ok) {
    showDashboard();
  } else {
    loginError.textContent = 'Password errata.';
    loginError.hidden = false;
  }
});

(async function checkSession() {
  const res = await fetch('api/admin/session.php');
  const data = await res.json();
  if (data.isAdmin) showDashboard();
  else showLogin();
})();
