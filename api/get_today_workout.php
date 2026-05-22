<?php
require 'db.php';

$day = $_GET['day'] ?? date('l');
$date = $_GET['date'] ?? date('Y-m-d');
$optional = isset($_GET['optional']) && $_GET['optional'] === 'true';

try {
    // Determine which plans to fetch based on day and optional flags
    $plan_types = ['Main'];
    if ($day === 'Monday' || $day === 'Friday') {
        $plan_types[] = 'Backup';
    }
    if ($day === 'Wednesday' && $optional) {
        $plan_types[] = 'Optional';
    }

    $placeholders = implode(',', array_fill(0, count($plan_types), '?'));

    $stmt = $pdo->prepare("SELECT * FROM exercises WHERE day_name = ? AND plan_type IN ($placeholders)");
    $params = array_merge([$day], $plan_types);
    $stmt->execute($params);
    $exercises = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fetch existing logs for today
    $logStmt = $pdo->prepare("SELECT exercise_id, actual_sets, actual_reps, status, notes FROM workout_logs WHERE date = ?");
    $logStmt->execute([$date]);
    $logs = [];
    while ($row = $logStmt->fetch(PDO::FETCH_ASSOC)) {
        if ($row['exercise_id']) {
            $logs[$row['exercise_id']] = $row;
        } else {
            // General daily log (like Overtime_Skipped or Skipped)
            if (strpos($row['notes'], 'AI Generated:') === false) {
                $logs['daily'] = $row;
            }
        }
    }

    // Merge logs into exercises
    foreach ($exercises as &$ex) {
        if (isset($logs[$ex['id']])) {
            $ex['completed'] = true;
            $ex['actual_sets'] = $logs[$ex['id']]['actual_sets'];
            $ex['actual_reps'] = $logs[$ex['id']]['actual_reps'];
        } else {
            $ex['completed'] = false;
        }
        // ensure types are consistent for frontend
        $ex['id'] = (int)$ex['id'];
        $ex['target_sets'] = (int)$ex['target_sets'];
        $ex['rest_time'] = (int)$ex['rest_time'];
    }

    // Reconstruct AI Generated Exercises from logs
    $ai_exercises = [];
    $aiLogStmt = $pdo->prepare("SELECT id, actual_sets, actual_reps, notes FROM workout_logs WHERE date = ? AND exercise_id IS NULL AND notes LIKE 'AI Generated:%'");
    $aiLogStmt->execute([$date]);
    while ($row = $aiLogStmt->fetch(PDO::FETCH_ASSOC)) {
        // Extract exercise name from notes (format: "AI Generated: {name}")
        $exercise_name = str_replace('AI Generated: ', '', $row['notes']);
        $ai_exercises[] = [
            'id' => 'ai_gen_db_' . $row['id'],
            'day_name' => $day,
            'plan_type' => 'AI Generated',
            'exercise_name' => $exercise_name,
            'equipment' => 'AI', // Default since we don't save equipment in logs
            'target_sets' => (int)$row['actual_sets'],
            'target_reps' => $row['actual_reps'],
            'rest_time' => 60, // Default fallback
            'completed' => true // Since it's in workout_logs, it implies it was completed
        ];
    }

    echo json_encode([
        "status" => "success",
        "day" => $day,
        "date" => $date,
        "daily_status" => $logs['daily'] ?? null,
        "exercises" => $exercises,
        "ai_exercises" => $ai_exercises
    ]);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
