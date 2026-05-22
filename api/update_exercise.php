<?php
require 'db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['id'])) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid payload, missing ID"]);
    exit();
}

$id = (int)$input['id'];
$day_name = $input['day_name'] ?? '';
$plan_type = $input['plan_type'] ?? 'Main';
$exercise_name = $input['exercise_name'] ?? '';
$equipment = $input['equipment'] ?? 'Bodyweight';
$target_sets = (int)($input['target_sets'] ?? 3);
$target_reps = $input['target_reps'] ?? '10';
$rest_time = (int)($input['rest_time'] ?? 60);

try {
    $update = $pdo->prepare("UPDATE exercises SET day_name = ?, plan_type = ?, exercise_name = ?, equipment = ?, target_sets = ?, target_reps = ?, rest_time = ? WHERE id = ?");
    $update->execute([$day_name, $plan_type, $exercise_name, $equipment, $target_sets, $target_reps, $rest_time, $id]);
    
    echo json_encode(["status" => "success", "message" => "Exercise updated successfully"]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
