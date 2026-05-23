<?php
/**
 * TourGuide ID - Reviews API
 */
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

if ($method === 'GET') {
    $guide_id = intval($_GET['guide_id'] ?? 0);
    $package_id = intval($_GET['package_id'] ?? 0);
    $db = getDB();
    
    if ($guide_id) {
        $stmt = $db->prepare("SELECT r.*, u.nama_lengkap as user_name, u.avatar_url FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.guide_id = ? ORDER BY r.created_at DESC");
        $stmt->execute([$guide_id]);
    } elseif ($package_id) {
        $stmt = $db->prepare("SELECT r.*, u.nama_lengkap as user_name, u.avatar_url FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.package_id = ? ORDER BY r.created_at DESC");
        $stmt->execute([$package_id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'guide_id atau package_id diperlukan'], 400);
    }
    jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
} elseif ($method === 'POST') {
    $data = getRequestBody();
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) jsonResponse(['success' => false, 'message' => 'Login diperlukan'], 401);
    
    $rating = intval($data['rating'] ?? 0);
    if ($rating < 1 || $rating > 5) jsonResponse(['success' => false, 'message' => 'Rating 1-5'], 400);
    
    $db = getDB();
    $stmt = $db->prepare("INSERT INTO reviews (booking_id, user_id, guide_id, package_id, rating, komentar) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        $data['booking_id'] ?? null, $userId,
        $data['guide_id'] ?? null, $data['package_id'] ?? null,
        $rating, $data['komentar'] ?? ''
    ]);
    
    // Update guide average rating
    if (!empty($data['guide_id'])) {
        $db->prepare("UPDATE guides SET rating_avg = (SELECT AVG(rating) FROM reviews WHERE guide_id = ?), total_reviews = (SELECT COUNT(*) FROM reviews WHERE guide_id = ?) WHERE id = ?")->execute([$data['guide_id'], $data['guide_id'], $data['guide_id']]);
    }
    
    jsonResponse(['success' => true, 'message' => 'Review berhasil ditambahkan'], 201);
}
