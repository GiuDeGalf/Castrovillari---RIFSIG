<?php
// Copia questo file in "config.php" e inserisci i dati reali.
// config.php NON va condiviso/committato pubblicamente: contiene credenziali.
return [
    'db_host' => 'localhost',
    'db_name' => 'nome_del_database',
    'db_user' => 'utente_database',
    'db_pass' => 'password_database',
    // Password del pannello "gestore": serve solo per moderazione (eliminare spam/duplicati,
    // forzare una correzione). La risoluzione normale delle segnalazioni è gestita dalla
    // conferma della community, non richiede login.
    'admin_password' => 'cambia-questa-password',
    // Numero di conferme indipendenti (persone diverse) necessarie perché una segnalazione
    // passi automaticamente da "aperta" a "risolta".
    'confirmation_threshold' => 3,
];
