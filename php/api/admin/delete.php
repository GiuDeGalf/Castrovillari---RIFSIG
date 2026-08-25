<?php

require_once __DIR__ . '/../../auth.php';
require_once __DIR__ . '/../../db.php';

require_admin();

$body = read_json_body();
$id = (int)($body['id'] ?? 0);
$pdo = get_db();

$stmt = $pdo->prepare('DELETE FROM reports WHERE id = ?');
$stmt->execute([$id]);
if ($stmt->rowCount() === 0) {
    json_response(['error' => 'Segnalazione non trovata.'], 404);
}

json_response(['ok' => true]);
