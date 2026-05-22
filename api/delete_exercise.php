<?php
require 'db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['id'])) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid payload, missing ID"]);
    exit();
}

$id = (int)$input['id'];

try {
    $delete = $pdo->prepare("DELETE FROM exercises WHERE id = ?");
    $delete->execute([$id]);
    
    echo json_encode(["status" => "success", "message" => "Exercise deleted successfully"]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
