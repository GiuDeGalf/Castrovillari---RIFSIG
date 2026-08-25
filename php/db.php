<?php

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
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS reports (
                id INT AUTO_INCREMENT PRIMARY KEY,
                lat DOUBLE NOT NULL,
                lng DOUBLE NOT NULL,
                type VARCHAR(100) NOT NULL,
                description TEXT NULL,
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
    }
    return $pdo;
}
