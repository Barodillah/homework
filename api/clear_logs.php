<?php
require 'db.php';

try {
    // Truncate workout_logs and run_logs or delete all records
    $pdo->exec("DELETE FROM workout_logs");
    $pdo->exec("DELETE FROM run_logs");

    echo json_encode([
        "status" => "success",
        "message" => "All database workout and run logs cleared successfully."
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
