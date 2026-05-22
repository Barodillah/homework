<?php
require 'db.php';

try {
    $stmt = $pdo->query("SELECT * FROM workout_logs ORDER BY date DESC, id DESC");
    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Cast types consistently
    foreach ($logs as &$log) {
        $log['id'] = (int)$log['id'];
        $log['exercise_id'] = $log['exercise_id'] !== null ? (int)$log['exercise_id'] : null;
        $log['actual_sets'] = $log['actual_sets'] !== null ? (int)$log['actual_sets'] : null;
    }

    echo json_encode([
        "status" => "success",
        "logs" => $logs
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
