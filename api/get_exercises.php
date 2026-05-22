<?php
require 'db.php';

try {
    $stmt = $pdo->query("SELECT * FROM exercises");
    $exercises = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Cast types consistently
    foreach ($exercises as &$ex) {
        $ex['id'] = (int)$ex['id'];
        $ex['target_sets'] = (int)$ex['target_sets'];
        $ex['rest_time'] = (int)$ex['rest_time'];
    }

    echo json_encode([
        "status" => "success",
        "exercises" => $exercises
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
