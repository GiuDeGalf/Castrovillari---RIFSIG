<?php

require_once __DIR__ . '/../db.php';
require_once __DIR__ . '/../helpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_response(['error' => 'Metodo non consentito.'], 405);
}

function format_duration_seconds(int $seconds): string
{
    if ($seconds < 3600) {
        $m = max(1, intdiv($seconds, 60));
        return $m . ($m === 1 ? ' minuto' : ' minuti');
    }
    if ($seconds < 86400) {
        $h = intdiv($seconds, 3600);
        return $h . ($h === 1 ? ' ora' : ' ore');
    }
    $d = intdiv($seconds, 86400);
    return $d . ($d === 1 ? ' giorno' : ' giorni');
}

function days_since(string $mysqlDatetime): int
{
    $created = strtotime($mysqlDatetime . ' UTC');
    return max(0, intdiv(time() - $created, 86400));
}

$pdo = get_db();

$oldestOpen = $pdo->query("
    SELECT * FROM reports
    WHERE status = 'aperta'
    ORDER BY created_at ASC
    LIMIT 5
")->fetchAll();

$hotspots = $pdo->query('
    SELECT ROUND(lat, 3) AS glat, ROUND(lng, 3) AS glng,
           COUNT(*) AS total,
           SUM(CASE WHEN status = \'aperta\' THEN 1 ELSE 0 END) AS open_count
    FROM reports
    GROUP BY ROUND(lat, 3), ROUND(lng, 3)
    HAVING total > 1
    ORDER BY total DESC
    LIMIT 5
')->fetchAll();

$fastest = $pdo->query("
    SELECT *, TIMESTAMPDIFF(SECOND, created_at, resolved_at) AS resolution_seconds
    FROM reports
    WHERE status = 'risolta' AND resolved_at IS NOT NULL
    ORDER BY resolution_seconds ASC
    LIMIT 5
")->fetchAll();

json_response([
    'oldestOpen' => array_map(function ($row) {
        $r = serialize_report($row);
        $r['daysOpen'] = days_since($row['created_at']);
        return $r;
    }, $oldestOpen),
    'hotspots' => array_map(function ($row) {
        return [
            'lat' => (float)$row['glat'],
            'lng' => (float)$row['glng'],
            'total' => (int)$row['total'],
            'openCount' => (int)$row['open_count'],
        ];
    }, $hotspots),
    'fastestResolved' => array_map(function ($row) {
        $r = serialize_report($row);
        $r['resolutionLabel'] = format_duration_seconds((int)$row['resolution_seconds']);
        return $r;
    }, $fastest),
]);
