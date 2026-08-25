<?php

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Metodo non consentito.'], 405);
}

$config = require __DIR__ . '/../config.php';
$threshold = (int)($config['confirmation_threshold'] ?? 3);

$body = read_json_body();
$id = (int)($body['id'] ?? 0);
$voterId = trim((string)($body['voterId'] ?? ''));

if ($id <= 0) {
    json_response(['error' => 'Segnalazione non valida.'], 400);
}
if ($voterId === '' || mb_strlen($voterId) > 64) {
    json_response(['error' => 'Identificativo non valido.'], 400);
}

$pdo = get_db();

$row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
$row->execute([$id]);
$report = $row->fetch();
if (!$report) {
    json_response(['error' => 'Segnalazione non trovata.'], 404);
}

$countStmt = $pdo->prepare('SELECT COUNT(*) FROM confirmations WHERE report_id = ?');

if ($report['status'] === 'aperta') {
    // INSERT IGNORE: se questo voterId ha già confermato questa segnalazione, non succede nulla
    // (idempotente — evita che ricaricare la pagina o un doppio click contino due volte).
    $pdo->prepare('INSERT IGNORE INTO confirmations (report_id, voter_id, ip, created_at) VALUES (?, ?, ?, ?)')
        ->execute([$id, $voterId, $_SERVER['REMOTE_ADDR'] ?? null, gmdate('Y-m-d H:i:s')]);

    $countStmt->execute([$id]);
    if ((int)$countStmt->fetchColumn() >= $threshold) {
        $pdo->prepare("UPDATE reports SET status = 'risolta', resolved_at = ? WHERE id = ?")
            ->execute([gmdate('Y-m-d H:i:s'), $id]);
    }
}

$row->execute([$id]);
$updated = $row->fetch();
$countStmt->execute([$id]);
$updated['confirmations'] = (int)$countStmt->fetchColumn();

json_response(serialize_report($updated));
