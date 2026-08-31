-- Schema delle tabelle. Non è obbligatorio eseguirlo a mano:
-- db.php le crea automaticamente al primo utilizzo (CREATE TABLE IF NOT EXISTS).
-- Utile solo se preferisci crearle manualmente da phpMyAdmin.

CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lat DOUBLE NOT NULL,
    lng DOUBLE NOT NULL,
    type VARCHAR(100) NOT NULL,
    urgency VARCHAR(10) NOT NULL DEFAULT 'Media',
    description TEXT NULL,
    -- Percorso relativo (dentro uploads/reports/) della foto allegata all'apertura e/o alla
    -- risoluzione della segnalazione. NULL = nessuna foto caricata per quello slot.
    photo_open VARCHAR(255) NULL,
    photo_close VARCHAR(255) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'aperta',
    created_at DATETIME NOT NULL,
    resolved_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Se la tabella "reports" esiste già senza la colonna "urgency" (installazioni precedenti a
-- questa funzionalità), aggiungila così, senza perdere le righe esistenti:
-- ALTER TABLE reports ADD COLUMN urgency VARCHAR(10) NOT NULL DEFAULT 'Media' AFTER type;
-- (db.php lo fa già automaticamente ad ogni richiesta, se la colonna manca — non è necessario
-- eseguirlo a mano, resta qui solo come riferimento.)

-- Stesso discorso per "photo_open" / "photo_close" (installazioni precedenti alla funzionalità
-- "foto sulle segnalazioni"): db.php le aggiunge da sé se mancanti, questo resta come riferimento.
-- ALTER TABLE reports ADD COLUMN photo_open VARCHAR(255) NULL AFTER description;
-- ALTER TABLE reports ADD COLUMN photo_close VARCHAR(255) NULL AFTER photo_open;

-- Conferme della community: una riga per (segnalazione, persona che ha confermato).
-- Il vincolo UNIQUE impedisce che la stessa persona conti più di una volta.
CREATE TABLE IF NOT EXISTS confirmations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    voter_id VARCHAR(64) NOT NULL,
    ip VARCHAR(45) NULL,
    created_at DATETIME NOT NULL,
    UNIQUE KEY uniq_report_voter (report_id, voter_id),
    CONSTRAINT fk_confirmations_report FOREIGN KEY (report_id)
        REFERENCES reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
