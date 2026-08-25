const loginView = document.getElementById('login-view');
const dashboardView = document.getElementById('dashboard-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout');
const reportList = document.getElementById('report-list');
const filterStatus = document.getElementById('filter-status');
const filterType = document.getElementById('filter-type');

let map;
const markersById = new Map();
let allReports = [];

APP_CONFIG.categories.forEach((cat) => {
  const opt = document.createElement('option');
  opt.value = cat;
  opt.textContent = cat;
  filterType.appendChild(opt);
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
}

function renderMarker(report) {
  const existing = markersById.get(report.id);
  if (existing) map.removeLayer(existing);
  const marker = L.marker([report.lat, report.lng], { icon: makeIcon(report.status) }).addTo(map);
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

function reportRowHtml(report) {
  const date = new Date(report.createdAt).toLocaleString('it-IT');
  return `
    <li class="report-item" data-id="${report.id}">
      <div class="report-item-main">
        <strong>${escapeHtml(report.type)}</strong>
        <span class="status status-${report.status}">${report.status === 'risolta' ? 'Risolta' : 'Aperta'}</span>
      </div>
      ${report.description ? `<p>${escapeHtml(report.description)}</p>` : ''}
      <small>${report.code} · ${date}</small>
      <div class="report-item-actions">
        ${
          report.status === 'aperta'
            ? '<button class="btn btn-primary btn-sm" data-action="resolve">Segna risolta</button>'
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
  return allReports.filter((r) => (!status || r.status === status) && (!type || r.type === type));
}

function renderList() {
  const filtered = applyFilters();
  reportList.innerHTML = filtered.map(reportRowHtml).join('') || '<li class="empty">Nessuna segnalazione.</li>';
}

async function loadReports() {
  const res = await fetch('/api/reports');
  allReports = await res.json();
  allReports.forEach(renderMarker);
  renderList();
}

async function handleAction(id, action) {
  const endpoint = action === 'delete' ? `/api/admin/reports/${id}` : `/api/admin/reports/${id}/${action}`;
  const method = action === 'delete' ? 'DELETE' : 'PATCH';
  const res = await fetch(endpoint, { method });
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

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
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
  const res = await fetch('/api/admin/login', {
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
  const res = await fetch('/api/admin/session');
  const data = await res.json();
  if (data.isAdmin) showDashboard();
  else showLogin();
})();
