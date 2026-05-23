<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);
require_once __DIR__ . '/../config/database.php';
try {
    $db = getDB();
    echo json_encode(["success" => true, "message" => "Connected successfully to " . DB_NAME]);
} catch (Exception $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
