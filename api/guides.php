<?php
/**
 * TourGuide ID - Guides API
 * 
 * Endpoint: /api/guides.php
 * Methods: GET, POST
 */

require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        if ($action === 'detail') {
            getGuideDetail();
        } else {
            getGuides();
        }
        break;
    case 'POST':
        if ($action === 'register') {
            registerGuide();
        }
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

function getGuides() {
    $db = getDB();
    
    // Filters
    $kota = $_GET['kota'] ?? '';
    $bahasa = $_GET['bahasa'] ?? '';
    $min_rate = $_GET['min_rate'] ?? 0;
    $max_rate = $_GET['max_rate'] ?? 99999999;
    $search = $_GET['search'] ?? '';
    $page = max(1, intval($_GET['page'] ?? 1));
    $limit = min(20, intval($_GET['limit'] ?? 8));
    $offset = ($page - 1) * $limit;
    
    $where = ["g.status = 'approved'"];
    $params = [];
    
    if ($kota) {
        $where[] = "g.kota = ?";
        $params[] = $kota;
    }
    
    if ($min_rate > 0) {
        $where[] = "g.daily_rate >= ?";
        $params[] = $min_rate;
    }
    
    if ($max_rate < 99999999) {
        $where[] = "g.daily_rate <= ?";
        $params[] = $max_rate;
    }
    
    if ($search) {
        $where[] = "(g.nama_lengkap LIKE ? OR g.bio LIKE ? OR g.kota LIKE ?)";
        $searchTerm = "%{$search}%";
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
    }
    
    $whereSQL = implode(' AND ', $where);
    
    // Count total
    $countStmt = $db->prepare("SELECT COUNT(*) FROM guides g WHERE {$whereSQL}");
    $countStmt->execute($params);
    $total = $countStmt->fetchColumn();
    
    // Get guides with languages and specialties
    $sql = "SELECT g.*, 
            GROUP_CONCAT(DISTINCT gl.language) as languages,
            GROUP_CONCAT(DISTINCT gs.specialty) as specialties
            FROM guides g
            LEFT JOIN guide_languages gl ON g.id = gl.guide_id
            LEFT JOIN guide_specialties gs ON g.id = gs.guide_id
            WHERE {$whereSQL}
            GROUP BY g.id
            ORDER BY g.rating_avg DESC, g.total_reviews DESC
            LIMIT {$limit} OFFSET {$offset}";
    
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $guides = $stmt->fetchAll();
    
    // Filter by language (post-query since it's a JOIN)
    if ($bahasa) {
        $guides = array_filter($guides, function($g) use ($bahasa) {
            return stripos($g['languages'], $bahasa) !== false;
        });
        $guides = array_values($guides);
    }
    
    // Format response
    foreach ($guides as &$g) {
        $g['languages'] = $g['languages'] ? explode(',', $g['languages']) : [];
        $g['specialties'] = $g['specialties'] ? explode(',', $g['specialties']) : [];
        $g['daily_rate'] = floatval($g['daily_rate']);
        $g['daily_rate_display'] = 'Rp ' . number_format($g['daily_rate'], 0, ',', '.');
        $g['rating_avg'] = floatval($g['rating_avg']);
    }
    
    jsonResponse([
        'success' => true,
        'data' => $guides,
        'meta' => [
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'total_pages' => ceil($total / $limit)
        ]
    ]);
}

function getGuideDetail() {
    $id = intval($_GET['id'] ?? 0);
    if (!$id) {
        jsonResponse(['success' => false, 'message' => 'ID guide wajib'], 400);
    }
    
    $db = getDB();
    
    $stmt = $db->prepare("
        SELECT g.*, 
            GROUP_CONCAT(DISTINCT gl.language) as languages,
            GROUP_CONCAT(DISTINCT gs.specialty) as specialties
        FROM guides g
        LEFT JOIN guide_languages gl ON g.id = gl.guide_id
        LEFT JOIN guide_specialties gs ON g.id = gs.guide_id
        WHERE g.id = ?
        GROUP BY g.id
    ");
    $stmt->execute([$id]);
    $guide = $stmt->fetch();
    
    if (!$guide) {
        jsonResponse(['success' => false, 'message' => 'Guide tidak ditemukan'], 404);
    }
    
    $guide['languages'] = $guide['languages'] ? explode(',', $guide['languages']) : [];
    $guide['specialties'] = $guide['specialties'] ? explode(',', $guide['specialties']) : [];
    $guide['daily_rate'] = floatval($guide['daily_rate']);
    $guide['daily_rate_display'] = 'Rp ' . number_format($guide['daily_rate'], 0, ',', '.');
    
    // Get reviews
    $reviewStmt = $db->prepare("
        SELECT r.*, u.nama_lengkap as user_name 
        FROM reviews r
        JOIN users u ON r.user_id = u.id
        WHERE r.guide_id = ?
        ORDER BY r.created_at DESC
        LIMIT 10
    ");
    $reviewStmt->execute([$id]);
    $guide['reviews'] = $reviewStmt->fetchAll();
    
    jsonResponse(['success' => true, 'data' => $guide]);
}

function registerGuide() {
    $data = getRequestBody();
    
    // Validate required fields
    $required = ['nama_lengkap', 'whatsapp', 'alamat', 'destinasi_spesialisasi'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            jsonResponse(['success' => false, 'message' => "Field {$field} wajib diisi"], 400);
        }
    }
    
    $db = getDB();
    
    // Get or create user
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) {
        jsonResponse(['success' => false, 'message' => 'Anda harus login terlebih dahulu'], 401);
    }
    
    // Insert guide
    $stmt = $db->prepare("
        INSERT INTO guides (user_id, nama_lengkap, whatsapp, alamat, kota, daily_rate, bank_nama, bank_rekening, bank_pemilik, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    ");
    $stmt->execute([
        $userId,
        $data['nama_lengkap'],
        $data['whatsapp'],
        $data['alamat'],
        $data['destinasi_spesialisasi'],
        $data['daily_rate'] ?? 500000,
        $data['bank_nama'] ?? '',
        $data['bank_rekening'] ?? '',
        $data['bank_pemilik'] ?? ''
    ]);
    
    $guideId = $db->lastInsertId();
    
    // Insert languages
    if (!empty($data['languages']) && is_array($data['languages'])) {
        $langStmt = $db->prepare("INSERT INTO guide_languages (guide_id, language) VALUES (?, ?)");
        foreach ($data['languages'] as $lang) {
            $langStmt->execute([$guideId, $lang]);
        }
    }
    
    // Insert specialties
    if (!empty($data['specialties']) && is_array($data['specialties'])) {
        $specStmt = $db->prepare("INSERT INTO guide_specialties (guide_id, specialty) VALUES (?, ?)");
        foreach ($data['specialties'] as $spec) {
            $specStmt->execute([$guideId, $spec]);
        }
    }
    
    // Do NOT change user role here — admin will approve and change role later
    
    jsonResponse([
        'success' => true,
        'message' => 'Pendaftaran guide berhasil! Menunggu verifikasi admin.',
        'data' => ['guide_id' => $guideId]
    ], 201);
}
