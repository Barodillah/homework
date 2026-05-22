<?php
require 'db.php';

try {
    $stats = [];

    // Total Completed Exercises
    $stmt = $pdo->query("SELECT COUNT(*) FROM workout_logs WHERE status = 'Completed'");
    $stats['total_completed_exercises'] = $stmt->fetchColumn();

    // Total Overtime Skipped
    $stmt = $pdo->query("SELECT COUNT(*) FROM workout_logs WHERE status = 'Overtime_Skipped'");
    $stats['total_overtime_skipped'] = $stmt->fetchColumn();

    // Total Run Distance
    $stmt = $pdo->query("SELECT SUM(distance_km) FROM run_logs");
    $stats['total_run_distance_km'] = (float)$stmt->fetchColumn();

    echo json_encode([
        "status" => "success",
        "data" => $stats
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
