<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

define('DB_HOST', 'localhost');
define('DB_NAME', '');
define('DB_USER', '');
define('DB_PASS', '');

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4", DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Auto-seed exercises if table is empty
    $count = $pdo->query("SELECT COUNT(*) FROM exercises")->fetchColumn();
    if ($count == 0) {
        $exercises_seed = [
            ['Monday', 'Backup', 'Band Push-Up', 'Resistance Band', 3, '12', 60],
            ['Monday', 'Backup', 'Band Resistance Shoulder Press', 'Resistance Band', 3, '12', 60],
            ['Monday', 'Backup', 'Band Tricep Overhead Extension', 'Resistance Band', 3, '15', 45],
            ['Tuesday', 'Main', 'Wide / Neutral Pull-Up', 'Pull-up Bar', 3, 'Max', 90],
            ['Tuesday', 'Main', 'Band Chest Press', 'Resistance Band', 3, '15', 60],
            ['Tuesday', 'Main', 'Band Face Pulls', 'Resistance Band', 3, '15', 45],
            ['Tuesday', 'Main', 'Band Bicep Curls', 'Resistance Band', 2, '15', 45],
            ['Wednesday', 'Optional', 'Hanging Knee Raises', 'Pull-up Bar', 3, '10', 60],
            ['Wednesday', 'Optional', 'Plank', 'Bodyweight', 3, '45s', 45],
            ['Wednesday', 'Optional', 'Full Body Band Stretching', 'Resistance Band', 1, '10m', 15],
            ['Thursday', 'Main', 'Punching Bag Workout', 'Punching Bag', 4, '3m', 60],
            ['Thursday', 'Main', 'Hanging Knee Raises', 'Pull-up Bar', 3, '10', 60],
            ['Thursday', 'Main', 'Plank', 'Bodyweight', 3, '45s', 45],
            ['Friday', 'Backup', 'Punching Bag Workout', 'Punching Bag', 3, '3m', 60],
            ['Friday', 'Backup', 'Band Monster Walk', 'Resistance Band', 3, '20', 60],
            ['Friday', 'Backup', 'Bodyweight Squat', 'Bodyweight', 3, '15', 60],
            ['Saturday', 'Main', 'Tyre Goblet Squat', 'Heavy Tyre', 4, '15', 90],
            ['Saturday', 'Main', 'Band Resistance Deadlift', 'Resistance Band', 4, '15', 60],
            ['Saturday', 'Main', 'Tyre Lunges', 'Heavy Tyre', 3, '10', 60],
            ['Saturday', 'Main', 'Tyre Overhead Thruster', 'Heavy Tyre', 3, '12', 60],
            ['Saturday', 'Main', 'Calf Raises', 'Bodyweight', 4, '20', 45],
            ['Sunday', 'Main', 'Band Push-Up', 'Resistance Band', 3, '12', 60],
            ['Sunday', 'Main', 'Close Grip Chin-Up', 'Pull-up Bar', 3, '8', 90]
        ];
        $stmt_seed = $pdo->prepare("INSERT INTO exercises (day_name, plan_type, exercise_name, equipment, target_sets, target_reps, rest_time) VALUES (?, ?, ?, ?, ?, ?, ?)");
        foreach ($exercises_seed as $ex) {
            $stmt_seed->execute($ex);
        }
    }
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database connection failed: " . $e->getMessage()]);
    exit();
}

