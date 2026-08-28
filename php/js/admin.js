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
        <span class="badges">
          <span class="urgency urgency-${report.urgency.toLowerCase()}">${report.urgency}</span>
          <span class="status status-${report.status}">${report.status === 'risolta' ? 'Risolta' : 'Aperta'}</span>
        </span>
      </div>
      ${report.description ? `<p>${escapeHtml(report.description)}</p>` : ''}
      <small>${report.code} · ${date}</small>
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
