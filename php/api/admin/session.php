<?php

require_once __DIR__ . '/../../auth.php';

start_session();
json_response(['isAdmin' => !empty($_SESSION['is_admin'])]);
