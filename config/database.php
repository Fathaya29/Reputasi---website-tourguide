<?php
/**
 * Session initialization
 */
if (session_status() === PHP_SESSION_NONE && (!defined('PHP_SAPI') || PHP_SAPI !== 'cli')) {
    session_start();
}

/**
 * TourGuide ID - Database Configuration
 * 
 * Konfigurasi koneksi ke MySQL via XAMPP
 * Pastikan XAMPP Apache & MySQL sudah berjalan
 */

define('DB_HOST', 'localhost');
define('DB_NAME', 'tourguide');
define('DB_USER', 'root');
define('DB_PASS', ''); // Default XAMPP password kosong

// CORS Headers untuk API
if ((!defined('PHP_SAPI') || PHP_SAPI !== 'cli') && !headers_sent()) {
    header('Content-Type: application/json; charset=UTF-8');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');

    // Handle preflight requests
    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit();
    }
}

/**
 * Get PDO Database Connection
 */
function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Database connection failed: ' . $e->getMessage()
            ]);
            exit();
        }
    }
    return $pdo;
}

/**
 * JSON Response Helper
 */
function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit();
}

/**
 * Get JSON Request Body
 */
function getRequestBody() {
    return json_decode(file_get_contents('php://input'), true) ?? [];
}
