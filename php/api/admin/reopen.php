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

$stmt = $pdo->prepare("UPDATE reports SET status = 'aperta', resolved_at = NULL WHERE id = ?");
$stmt->execute([$id]);

// Azzera le conferme precedenti: altrimenti il conteggio è già alla soglia e la prossima
// conferma la ririsolverebbe subito, vanificando la riapertura manuale.
$pdo->prepare('DELETE FROM confirmations WHERE report_id = ?')->execute([$id]);

$row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
$row->execute([$id]);
json_response(serialize_report($row->fetch()));
