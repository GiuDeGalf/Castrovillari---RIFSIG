<?php

require_once __DIR__ . '/../../auth.php';

start_session();
$config = require __DIR__ . '/../../config.php';
$body = read_json_body();
$password = (string)($body['password'] ?? '');

if (hash_equals((string)$config['admin_password'], $password)) {
    $_SESSION['is_admin'] = true;
    json_response(['ok' => true]);
}

json_response(['error' => 'Password errata.'], 401);
