<?php

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers.php';

// Endpoint pubblico (come confirm.php): chiunque può allegare una foto a una segnalazione, sia
// all'apertura, sia alla risoluzione, sia in un secondo momento (es. per segnalazioni già aperte
// prima dell'introduzione di questa funzionalità, che ne sono ancora prive). Non richiede login:
// è coerente con il modello "community" del progetto, non con quello "gestore unico".
//
// Richiesta attesa: POST multipart/form-data con i campi:
//   id    (int)            id della segnalazione
//   kind  ('open'|'close') a quale slot appartiene la foto
//   photo (file)           l'immagine

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_response(['error' => 'Metodo non consentito.'], 405);
}

const ALLOWED_KINDS = ['open', 'close'];
// Mappa mime-type reale (rilevato dal contenuto del file, non dall'estensione dichiarata dal
// browser) -> estensione da usare sul disco.
const ALLOWED_MIME_EXT = [
    'image/jpeg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    'image/gif' => 'gif',
];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

$id = (int)($_POST['id'] ?? 0);
$kind = (string)($_POST['kind'] ?? '');

if ($id <= 0) {
    json_response(['error' => 'Segnalazione non valida.'], 400);
}
if (!in_array($kind, ALLOWED_KINDS, true)) {
    json_response(['error' => 'Tipo di foto non valido.'], 400);
}
if (!isset($_FILES['photo']) || $_FILES['photo']['error'] === UPLOAD_ERR_NO_FILE) {
    json_response(['error' => 'Nessuna immagine ricevuta.'], 400);
}

$file = $_FILES['photo'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    $tooBig = in_array($file['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
    json_response(['error' => $tooBig ? 'Immagine troppo grande.' : 'Errore durante il caricamento del file.'], 400);
}
if ($file['size'] > MAX_BYTES) {
    json_response(['error' => 'Immagine troppo grande (massimo 5 MB).'], 400);
}

// Non ci si fida dell'estensione o del Content-Type dichiarati dal client: si ispeziona il
// contenuto reale del file per verificare che sia davvero un'immagine di un formato consentito.
$imageInfo = @getimagesize($file['tmp_name']);
if ($imageInfo === false || !isset(ALLOWED_MIME_EXT[$imageInfo['mime']])) {
    json_response(['error' => 'Formato immagine non valido (usa JPG, PNG, WEBP o GIF).'], 400);
}
$ext = ALLOWED_MIME_EXT[$imageInfo['mime']];

$pdo = get_db();

$row = $pdo->prepare('SELECT * FROM reports WHERE id = ?');
$row->execute([$id]);
$report = $row->fetch();
if (!$report) {
    json_response(['error' => 'Segnalazione non trovata.'], 404);
}

$uploadsDir = __DIR__ . '/../uploads/reports';
if (!is_dir($uploadsDir) && !mkdir($uploadsDir, 0755, true) && !is_dir($uploadsDir)) {
    json_response(['error' => 'Impossibile preparare la cartella di upload sul server.'], 500);
}

// Nome file non indovinabile/duplicabile: id + slot + stringa casuale.
$filename = sprintf('%d-%s-%s.%s', $id, $kind, bin2hex(random_bytes(6)), $ext);
$destination = $uploadsDir . '/' . $filename;
if (!move_uploaded_file($file['tmp_name'], $destination)) {
    json_response(['error' => "Impossibile salvare l'immagine sul server."], 500);
}

$column = $kind === 'open' ? 'photo_open' : 'photo_close';

// Se lo slot aveva già una foto (es. la si sta sostituendo), elimina il file precedente dal disco
// per non accumulare immagini orfane.
$previousPath = $report[$column] ?? null;
if ($previousPath) {
    $previousFile = __DIR__ . '/../' . $previousPath;
    if (is_file($previousFile)) {
        @unlink($previousFile);
    }
}

$relativePath = 'uploads/reports/' . $filename;
$pdo->prepare("UPDATE reports SET {$column} = ? WHERE id = ?")->execute([$relativePath, $id]);

$row->execute([$id]);
$updated = $row->fetch();
$countStmt = $pdo->prepare('SELECT COUNT(*) FROM confirmations WHERE report_id = ?');
$countStmt->execute([$id]);
$updated['confirmations'] = (int)$countStmt->fetchColumn();

json_response(serialize_report($updated));
