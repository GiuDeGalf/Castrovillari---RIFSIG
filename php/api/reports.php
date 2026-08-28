<?php

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers.php';

// Deve corrispondere esattamente (stessi valori) a "categories" in js/config.js.
const VALID_TYPES = [
    'Rifiuti abbandonati',
    'Ingombranti',
    'Rifiuti speciali/pericolosi',
    'Discarica abusiva',
    'Guasto rete idrica',
    'Illuminazione pubblica',
    'Buca stradale',
    'Erba alta / verde pubblico',
    'Segnaletica danneggiata',
    'Altro',
];

// Deve corrispondere esattamente (stessi valori) a "urgencyLevels" in js/config.js.
const VALID_URGENCY = ['Bassa', 'Media', 'Alta'];

$method = $_SERVER['REQUEST_METHOD'];
$pdo = get_db();

if ($method === 'GET') {
    $stmt = $pdo->query('
        SELECT r.*, COUNT(c.id) AS confirmations
        FROM reports r
        LEFT JOIN confirmations c ON c.report_id = r.id
        GROUP BY r.id
        ORDER BY r.created_at DESC
    ');
    json_response(array_map('serialize_report', $stmt->fetchAll()));
}

if ($method === 'POST') {
    $body = read_json_body();
    $lat = $body['lat'] ?? null;
    $lng = $body['lng'] ?? null;
    $type = $body['type'] ?? null;
    // Fallback a "Media" se assente: evita di rompere l'invio per chi ha in cache una versione
    // precedente della pagina, senza il selettore di urgenza.
    $urgency = $body['urgency'] ?? 'Media';
    $description = trim((string)($body['description'] ?? ''));

    if (!is_numeric($lat) || !is_numeric($lng)) {
        json_response(['error' => 'Posizione non valida.'], 400);
    }
    if (!in_array($type, VALID_TYPES, true)) {
        json_response(['error' => 'Categoria non valida.'], 400);
    }
    if (!in_array($urgency, VALID_URGENCY, true)) {
        json_response(['error' => 'Livello di urgenza non valido.'], 400);
    }
    if (mb_strlen($description) > 500) {
        json_response(['error' => 'Descrizione troppo lunga (max 500 caratteri).'], 400);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO reports (lat, lng, type, urgency, description, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        (float)$lat,
        (float)$lng,
        $type,
        $urgency,
        $description !== '' ? $description : null,
        'aperta',
        gmdate('Y-m-d H:i:s'),
    ]);
    $id = (int)$pdo->lastInsertId();

    $row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
    $row->execute([$id]);
    json_response(serialize_report($row->fetch()), 201);
}

json_response(['error' => 'Metodo non consentito.'], 405);
