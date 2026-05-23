<?php
/**
 * TourGuide ID - Profile API
 */
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

$userId = $_SESSION['user_id'] ?? null;

if ($method === 'GET') {
    if (!$userId) jsonResponse(['success' => false, 'message' => 'Login diperlukan'], 401);
    $db = getDB();
    $stmt = $db->prepare("SELECT id, nama_lengkap, email, phone, avatar_url, cover_url, bahasa_preferensi, membership_level, points, role FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    // Get bookings count
    $bookingCount = $db->prepare("SELECT COUNT(*) FROM bookings WHERE user_id = ?");
    $bookingCount->execute([$userId]);
    $user['total_bookings'] = $bookingCount->fetchColumn();
    
    // Get wishlist count
    $wishCount = $db->prepare("SELECT COUNT(*) FROM wishlists WHERE user_id = ?");
    $wishCount->execute([$userId]);
    $user['total_wishlist'] = $wishCount->fetchColumn();
    
    jsonResponse(['success' => true, 'data' => $user]);
    
} elseif ($method === 'POST') {
    if (!$userId) jsonResponse(['success' => false, 'message' => 'Login diperlukan'], 401);
    
    if ($action === 'update') {
        $data = getRequestBody();
        $db = getDB();
        $stmt = $db->prepare("UPDATE users SET nama_lengkap = ?, phone = ?, bahasa_preferensi = ? WHERE id = ?");
        $stmt->execute([
            $data['nama_lengkap'] ?? '', $data['phone'] ?? '',
            $data['bahasa_preferensi'] ?? 'id', $userId
        ]);
        jsonResponse(['success' => true, 'message' => 'Profil berhasil diperbarui']);
    } elseif ($action === 'wishlist_add') {
        $data = getRequestBody();
        $db = getDB();
        $stmt = $db->prepare("INSERT INTO wishlists (user_id, package_id, destination_id) VALUES (?, ?, ?)");
        $stmt->execute([$userId, $data['package_id'] ?? null, $data['destination_id'] ?? null]);
        jsonResponse(['success' => true, 'message' => 'Ditambahkan ke wishlist'], 201);
    } elseif ($action === 'wishlist_remove') {
        $data = getRequestBody();
        $db = getDB();
        $db->prepare("DELETE FROM wishlists WHERE id = ? AND user_id = ?")->execute([$data['wishlist_id'], $userId]);
        jsonResponse(['success' => true, 'message' => 'Dihapus dari wishlist']);
    } elseif ($action === 'wishlist_list') {
        $db = getDB();
        $stmt = $db->prepare("SELECT w.*, p.nama as package_name, p.harga_dasar, d.nama as destination_name FROM wishlists w LEFT JOIN packages p ON w.package_id = p.id LEFT JOIN destinations d ON w.destination_id = d.id WHERE w.user_id = ? ORDER BY w.created_at DESC");
        $stmt->execute([$userId]);
        jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
    }
}
