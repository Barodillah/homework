<?php
require 'db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid JSON payload"]);
    exit();
}

$date = $input['date'] ?? date('Y-m-d');
$exercise_id = $input['exercise_id'] ?? null;
$actual_sets = $input['actual_sets'] ?? 0;
$actual_reps = $input['actual_reps'] ?? null;
$status = $input['status'] ?? 'Completed';
$notes = $input['notes'] ?? null;

// If exercise_id is a non-numeric string (e.g. AI-generated "ai_gen_xxx"), treat as null
// and preserve exercise identity in notes field
if ($exercise_id !== null && !is_numeric($exercise_id)) {
    $exercise_id = null;
}

try {
    // Determine lookup strategy based on context
    if ($exercise_id === null && $notes !== null && strpos($notes, 'AI Generated:') !== false) {
        // AI-generated exercise: unique by date + notes content
        $stmt = $pdo->prepare("SELECT id FROM workout_logs WHERE date = ? AND exercise_id IS NULL AND notes = ?");
        $stmt->execute([$date, $notes]);
    } elseif ($exercise_id === null) {
        // General daily status like 'Overtime_Skipped'
        $stmt = $pdo->prepare("SELECT id FROM workout_logs WHERE date = ? AND exercise_id IS NULL AND (notes IS NULL OR notes NOT LIKE 'AI Generated:%')");
        $stmt->execute([$date]);
    } else {
        // Standard exercise with numeric ID
        $stmt = $pdo->prepare("SELECT id FROM workout_logs WHERE date = ? AND exercise_id = ?");
        $stmt->execute([$date, $exercise_id]);
    }
    
    $existing = $stmt->fetchColumn();

    if ($existing) {
        // Update
        $update = $pdo->prepare("UPDATE workout_logs SET actual_sets=?, actual_reps=?, status=?, notes=? WHERE id=?");
        $update->execute([$actual_sets, $actual_reps, $status, $notes, $existing]);
        echo json_encode(["status" => "success", "message" => "Workout log updated", "id" => $existing]);
    } else {
        // Insert
        $insert = $pdo->prepare("INSERT INTO workout_logs (date, exercise_id, actual_sets, actual_reps, status, notes) VALUES (?, ?, ?, ?, ?, ?)");
        $insert->execute([$date, $exercise_id, $actual_sets, $actual_reps, $status, $notes]);
        echo json_encode(["status" => "success", "message" => "Workout log created", "id" => $pdo->lastInsertId()]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
