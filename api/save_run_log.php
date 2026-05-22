<?php
require 'db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['duration_minutes']) || !isset($input['run_type'])) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid payload"]);
    exit();
}

$date = $input['date'] ?? date('Y-m-d');
$duration_minutes = (int)$input['duration_minutes'];
$run_type = $input['run_type'];
$distance_km = isset($input['distance_km']) ? (float)$input['distance_km'] : null;
$notes = $input['notes'] ?? null;

try {
    $insert = $pdo->prepare("INSERT INTO run_logs (date, duration_minutes, run_type, distance_km, notes) VALUES (?, ?, ?, ?, ?)");
    $insert->execute([$date, $duration_minutes, $run_type, $distance_km, $notes]);
    echo json_encode(["status" => "success", "message" => "Run log created", "id" => $pdo->lastInsertId()]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
