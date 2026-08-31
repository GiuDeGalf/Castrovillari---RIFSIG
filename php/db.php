<?php

function column_exists(PDO $pdo, string $table, string $column): bool
{
    $stmt = $pdo->prepare('
        SELECT COUNT(*) FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
    ');
    $stmt->execute([$table, $column]);
    return (bool)$stmt->fetchColumn();
}

function get_db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $config = require __DIR__ . '/config.php';
        $dsn = "mysql:host={$config['db_host']};dbname={$config['db_name']};charset=utf8mb4";
        $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 5,
        ]);
        // CREATE TABLE IF NOT EXISTS non tocca mai una tabella già esistente (e i suoi dati):
        // sulla tua installazione, con centinaia di segnalazioni già raccolte, questa riga non fa
        // nulla — la tabella esiste già e viene lasciata intatta.
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS reports (
                id INT AUTO_INCREMENT PRIMARY KEY,
                lat DOUBLE NOT NULL,
                lng DOUBLE NOT NULL,
                type VARCHAR(100) NOT NULL,
                urgency VARCHAR(10) NOT NULL DEFAULT 'Media',
                description TEXT NULL,
                photo_open VARCHAR(255) NULL,
                photo_close VARCHAR(255) NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'aperta',
                created_at DATETIME NOT NULL,
                resolved_at DATETIME NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS confirmations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                report_id INT NOT NULL,
                voter_id VARCHAR(64) NOT NULL,
                ip VARCHAR(45) NULL,
                created_at DATETIME NOT NULL,
                UNIQUE KEY uniq_report_voter (report_id, voter_id),
                CONSTRAINT fk_confirmations_report FOREIGN KEY (report_id)
                    REFERENCES reports(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");

        // Migrazione per database creati prima dell'introduzione di "urgency": aggiunge solo la
        // colonna mancante, con un valore di default per le righe già esistenti. Nessuna riga
        // viene toccata, modificata o eliminata: le segnalazioni già raccolte restano intatte,
        // semplicemente guadagnano il nuovo campo con urgenza "Media" di default.
        if (!column_exists($pdo, 'reports', 'urgency')) {
            $pdo->exec("ALTER TABLE reports ADD COLUMN urgency VARCHAR(10) NOT NULL DEFAULT 'Media' AFTER type");
        }

        // Migrazione per database creati prima della funzionalità "foto": aggiunge solo le colonne
        // mancanti (percorso relativo del file, es. "uploads/reports/12-open-abcdef.jpg"). Nessuna
        // riga esistente viene toccata: le segnalazioni già raccolte restano intatte, semplicemente
        // guadagnano i nuovi campi vuoti (NULL = nessuna foto caricata per quello slot).
        if (!column_exists($pdo, 'reports', 'photo_open')) {
            $pdo->exec("ALTER TABLE reports ADD COLUMN photo_open VARCHAR(255) NULL AFTER description");
        }
        if (!column_exists($pdo, 'reports', 'photo_close')) {
            $pdo->exec("ALTER TABLE reports ADD COLUMN photo_close VARCHAR(255) NULL AFTER photo_open");
        }
    }
    return $pdo;
}
