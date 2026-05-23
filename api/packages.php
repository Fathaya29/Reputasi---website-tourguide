<?php
/**
 * TourGuide ID - Packages API
 */
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        if ($action === 'detail') getPackageDetail();
        elseif ($action === 'deal') getDealOfMonth();
        else getPackages();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

function getPackages() {
    $db = getDB();
    $kategori = $_GET['kategori'] ?? '';
    $sort = $_GET['sort'] ?? 'popular';
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = min(20, intval($_GET['limit'] ?? 9));
    $offset = ($page - 1) * $limit;

    $where = ["p.is_active = 1"];
    $params = [];

    if ($kategori) { $where[] = "p.kategori = ?"; $params[] = $kategori; }

    $whereSQL = implode(' AND ', $where);
    $orderBy = match($sort) {
        'price_asc' => 'p.harga_dasar ASC',
        'price_desc' => 'p.harga_dasar DESC',
        'duration' => 'p.durasi_hari ASC',
        default => 'p.total_reviews DESC'
    };

    $countStmt = $db->prepare("SELECT COUNT(*) FROM packages p WHERE {$whereSQL}");
    $countStmt->execute($params);
    $total = $countStmt->fetchColumn();

    $stmt = $db->prepare("
        SELECT p.*, g.nama_lengkap as guide_name, d.nama as destination_name
        FROM packages p
        LEFT JOIN guides g ON p.guide_id = g.id
        LEFT JOIN destinations d ON p.destination_id = d.id
        WHERE {$whereSQL}
        ORDER BY {$orderBy}
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute($params);
    $packages = $stmt->fetchAll();

    foreach ($packages as &$p) {
        $p['harga_dasar'] = floatval($p['harga_dasar']);
        $p['harga_display'] = 'Rp ' . number_format($p['harga_dasar'], 0, ',', '.');
    }

    jsonResponse(['success' => true, 'data' => $packages, 'meta' => ['total' => $total, 'page' => $page, 'limit' => $limit, 'total_pages' => ceil($total / $limit)]]);
}

function getDealOfMonth() {
    $db = getDB();
    $stmt = $db->query("SELECT p.*, g.nama_lengkap as guide_name FROM packages p LEFT JOIN guides g ON p.guide_id = g.id WHERE p.is_deal_of_month = 1 AND p.is_active = 1 LIMIT 1");
    $deal = $stmt->fetch();
    if ($deal) { $deal['harga_dasar'] = floatval($deal['harga_dasar']); $deal['harga_display'] = 'Rp ' . number_format($deal['harga_dasar'], 0, ',', '.'); }
    jsonResponse(['success' => true, 'data' => $deal]);
}

function getPackageDetail() {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonResponse(['success' => false, 'message' => 'ID paket wajib'], 400);
    $db = getDB();
    $stmt = $db->prepare("SELECT p.*, g.nama_lengkap as guide_name, g.rating_avg as guide_rating, d.nama as destination_name FROM packages p LEFT JOIN guides g ON p.guide_id = g.id LEFT JOIN destinations d ON p.destination_id = d.id WHERE p.id = ?");
    $stmt->execute([$id]);
    $pkg = $stmt->fetch();
    if (!$pkg) jsonResponse(['success' => false, 'message' => 'Paket tidak ditemukan'], 404);
    $reviewStmt = $db->prepare("SELECT r.*, u.nama_lengkap as user_name FROM reviews r JOIN users u ON r.user_id = u.id WHERE r.package_id = ? ORDER BY r.created_at DESC LIMIT 10");
    $reviewStmt->execute([$id]);
    $pkg['reviews'] = $reviewStmt->fetchAll();
    jsonResponse(['success' => true, 'data' => $pkg]);
}
