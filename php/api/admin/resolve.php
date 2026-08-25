<?php

require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../db.php';

require_admin();

$body = read_json_body();
$id = (int)($body['id'] ?? 0);
$pdo = get_db();

$row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
$row->execute([$id]);
if (!$row->fetch()) {
    json_response(['error' => 'Segnalazione non trovata.'], 404);
}

$stmt = $pdo->prepare("UPDATE reports SET status = 'risolta', resolved_at = ? WHERE id = ?");
$stmt->execute([gmdate('Y-m-d H:i:s'), $id]);

$row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
$row->execute([$id]);
json_response(serialize_report($row->fetch()));
