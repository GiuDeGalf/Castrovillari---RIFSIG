<?php

set_exception_handler(function (Throwable $e) {
    error_log('[segrif] ' . $e->getMessage());
    json_response(['error' => 'Errore del server: ' . $e->getMessage()], 500);
});

function format_code(int $id): string
{
    return 'RC-' . str_pad((string)$id, 6, '0', STR_PAD_LEFT);
}

function to_iso8601(?string $mysqlDatetime): ?string
{
    if ($mysqlDatetime === null) return null;
    return str_replace(' ', 'T', $mysqlDatetime) . 'Z';
}

function serialize_report(array $row): array
{
    return [
        'id' => (int)$row['id'],
        'code' => format_code((int)$row['id']),
        'lat' => (float)$row['lat'],
        'lng' => (float)$row['lng'],
        'type' => $row['type'],
        'urgency' => $row['urgency'] ?? 'Media',
        'description' => $row['description'],
        'photoOpen' => $row['photo_open'] ?? null,
        'photoClose' => $row['photo_close'] ?? null,
        'status' => $row['status'],
        'createdAt' => to_iso8601($row['created_at']),
        'resolvedAt' => to_iso8601($row['resolved_at']),
        'confirmations' => (int)($row['confirmations'] ?? 0),
    ];
}

function json_response($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}
