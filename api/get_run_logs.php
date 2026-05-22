<?php
require 'db.php';

try {
    $stmt = $pdo->query("SELECT * FROM run_logs ORDER BY date DESC, id DESC");
    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Cast types consistently
    foreach ($logs as &$log) {
        $log['id'] = (int)$log['id'];
        $log['duration_minutes'] = (int)$log['duration_minutes'];
        $log['distance_km'] = (float)$log['distance_km'];
    }

    echo json_encode([
        "status" => "success",
        "logs" => $logs
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
