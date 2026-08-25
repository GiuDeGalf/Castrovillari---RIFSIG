<?php

require_once __DIR__ . '/helpers.php';

function start_session(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_set_cookie_params([
            'lifetime' => 60 * 60 * 8,
            'path' => '/',
            'samesite' => 'Lax',
            'secure' => !empty($_SERVER['HTTPS']),
            'httponly' => true,
        ]);
        session_start();
    }
}

function require_admin(): void
{
    start_session();
    if (empty($_SESSION['is_admin'])) {
        json_response(['error' => 'Non autenticato.'], 401);
    }
}
