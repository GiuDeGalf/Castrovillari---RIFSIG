const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'reports.json');

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

function load() {
  if (!fs.existsSync(dataFile)) return { nextId: 1, reports: [] };
  return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
}

function persist() {
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
}

const state = load();

function all() {
  return state.reports.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function get(id) {
  return state.reports.find((r) => r.id === id);
}

function insert(data) {
  const row = { id: state.nextId++, ...data };
  state.reports.push(row);
  persist();
  return row;
}

function update(id, changes) {
  const row = get(id);
  if (!row) return null;
  Object.assign(row, changes);
  persist();
  return row;
}

function remove(id) {
  const idx = state.reports.findIndex((r) => r.id === id);
  if (idx === -1) return false;
  state.reports.splice(idx, 1);
  persist();
  return true;
}

module.exports = { all, get, insert, update, remove };
