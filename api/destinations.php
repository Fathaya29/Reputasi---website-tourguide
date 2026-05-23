<?php
/**
 * TourGuide ID - Destinations API
 * 
 * Endpoint: /api/destinations.php
 * Methods: GET
 */

require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        if ($action === 'detail') {
            getDestinationDetail();
        } elseif ($action === 'featured') {
            getFeaturedDestinations();
        } else {
            getDestinations();
        }
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

function getDestinations() {
    $db = getDB();
    
    $wilayah = $_GET['wilayah'] ?? '';
    $kategori = $_GET['kategori'] ?? '';
    $search = $_GET['search'] ?? '';
    $sort = $_GET['sort'] ?? 'rating';
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = min(20, intval($_GET['limit'] ?? 12));
    $offset = ($page - 1) * $limit;
    
    $where = ["d.is_active = 1"];
    $params = [];
    
    if ($wilayah) {
        $where[] = "d.wilayah = ?";
        $params[] = $wilayah;
    }
    
    if ($kategori) {
        $where[] = "d.kategori = ?";
        $params[] = $kategori;
    }
    
    if ($search) {
        $where[] = "(d.nama LIKE ? OR d.lokasi LIKE ? OR d.deskripsi LIKE ?)";
        $s = "%{$search}%";
        $params[] = $s;
        $params[] = $s;
        $params[] = $s;
    }
    
    $whereSQL = implode(' AND ', $where);
    
    $orderBy = match($sort) {
        'price_asc' => 'd.harga_mulai ASC',
        'price_desc' => 'd.harga_mulai DESC',
        'name' => 'd.nama ASC',
        default => 'd.rating_avg DESC'
    };
    
    $countStmt = $db->prepare("SELECT COUNT(*) FROM destinations d WHERE {$whereSQL}");
    $countStmt->execute($params);
    $total = $countStmt->fetchColumn();
    
    $stmt = $db->prepare("
        SELECT d.* FROM destinations d
        WHERE {$whereSQL}
        ORDER BY {$orderBy}
        LIMIT {$limit} OFFSET {$offset}
    ");
    $stmt->execute($params);
    $destinations = $stmt->fetchAll();
    
    foreach ($destinations as &$d) {
        $d['harga_mulai'] = floatval($d['harga_mulai']);
        $d['harga_display'] = 'Rp ' . number_format($d['harga_mulai'], 0, ',', '.');
        $d['rating_avg'] = floatval($d['rating_avg']);
    }
    
    jsonResponse([
        'success' => true,
        'data' => $destinations,
        'meta' => [
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

function getFeaturedDestinations() {
    $db = getDB();
    $stmt = $db->query("SELECT * FROM destinations WHERE is_featured = 1 AND is_active = 1 ORDER BY rating_avg DESC LIMIT 6");
    $destinations = $stmt->fetchAll();
    
    foreach ($destinations as &$d) {
        $d['harga_mulai'] = floatval($d['harga_mulai']);
        $d['harga_display'] = 'Rp ' . number_format($d['harga_mulai'], 0, ',', '.');
    }
    
    jsonResponse(['success' => true, 'data' => $destinations]);
}

function getDestinationDetail() {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) {
        jsonResponse(['success' => false, 'message' => 'ID destinasi wajib'], 400);
    }
    
    $db = getDB();
    $stmt = $db->prepare("SELECT * FROM destinations WHERE id = ?");
    $stmt->execute([$id]);
    $dest = $stmt->fetch();
    
    if (!$dest) {
        jsonResponse(['success' => false, 'message' => 'Destinasi tidak ditemukan'], 404);
    }
    
    // Get related packages
    $pkgStmt = $db->prepare("SELECT p.*, g.nama_lengkap as guide_name FROM packages p LEFT JOIN guides g ON p.guide_id = g.id WHERE p.destination_id = ? AND p.is_active = 1");
    $pkgStmt->execute([$id]);
    $dest['packages'] = $pkgStmt->fetchAll();
    
    jsonResponse(['success' => true, 'data' => $dest]);
}
