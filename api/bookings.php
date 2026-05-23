<?php
/**
 * TourGuide ID - Bookings API
 */
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        if ($action === 'detail') getBookingDetail();
        elseif ($action === 'user') getUserBookings();
        else getAllBookings();
        break;
    case 'POST':
        if ($action === 'create') createBooking();
        elseif ($action === 'cancel') cancelBooking();
        elseif ($action === 'update_status') updateBookingStatus();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

function createBooking() {
    $data = getRequestBody();
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) jsonResponse(['success' => false, 'message' => 'Login diperlukan'], 401);

    $required = ['tanggal_mulai', 'tanggal_selesai', 'jumlah_peserta'];
    foreach ($required as $f) {
        if (empty($data[$f])) jsonResponse(['success' => false, 'message' => "{$f} wajib diisi"], 400);
    }

    // Calculate price first
    $priceData = calculatePriceInternal($data);
    $db = getDB();

    $bookingCode = 'TG-' . date('Ymd') . '-' . str_pad(rand(1, 999), 3, '0', STR_PAD_LEFT);

    $stmt = $db->prepare("
        INSERT INTO bookings (booking_code, user_id, guide_id, package_id, tanggal_mulai, tanggal_selesai, jumlah_peserta, 
            harga_dasar, durasi_hari, group_multiplier, subtotal, seasonal_surcharge, diskon_amount, diskon_tipe, platform_fee, total_harga, catatan)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    $stmt->execute([
        $bookingCode, $userId,
        $data['guide_id'] ?? null, $data['package_id'] ?? null,
        $data['tanggal_mulai'], $data['tanggal_selesai'],
        $data['jumlah_peserta'],
        $priceData['harga_dasar'], $priceData['durasi_hari'],
        $priceData['group_multiplier'], $priceData['subtotal'],
        $priceData['seasonal_surcharge'], $priceData['diskon_total'],
        $priceData['diskon_tipe'], $priceData['platform_fee'],
        $priceData['total_harga'],
        $data['catatan'] ?? ''
    ]);

    jsonResponse([
        'success' => true,
        'message' => 'Pemesanan berhasil dibuat!',
        'data' => [
            'booking_id' => $db->lastInsertId(),
            'booking_code' => $bookingCode,
            'total_harga' => $priceData['total_harga'],
            'total_display' => 'Rp ' . number_format($priceData['total_harga'], 0, ',', '.')
        ]
    ], 201);
}

function calculatePriceInternal($data) {
    $db = getDB();
    $harga_dasar = 0;
    $durasi_hari = 1;
    $jumlah = intval($data['jumlah_peserta'] ?? 1);

    if (!empty($data['package_id'])) {
        $stmt = $db->prepare("SELECT harga_dasar, durasi_hari FROM packages WHERE id = ?");
        $stmt->execute([$data['package_id']]);
        $pkg = $stmt->fetch();
        $harga_dasar = floatval($pkg['harga_dasar'] ?? 0);
        $durasi_hari = intval($pkg['durasi_hari'] ?? 1);
        $subtotal = $harga_dasar * $jumlah;
    } elseif (!empty($data['guide_id'])) {
        $stmt = $db->prepare("SELECT daily_rate FROM guides WHERE id = ?");
        $stmt->execute([$data['guide_id']]);
        $guide = $stmt->fetch();
        $harga_dasar = floatval($guide['daily_rate'] ?? 0);
        $start = new DateTime($data['tanggal_mulai']);
        $end = new DateTime($data['tanggal_selesai']);
        $durasi_hari = max(1, $start->diff($end)->days);
        $subtotal = $harga_dasar * $durasi_hari * $jumlah;
    }

    $gm = $jumlah >= 7 ? 0.80 : ($jumlah >= 4 ? 0.90 : 1.00);
    $subtotal *= $gm;

    $month = intval(date('n', strtotime($data['tanggal_mulai'])));
    $seasonal = in_array($month, [6,7,8,12]) ? $subtotal * 0.20 : 0;

    $diskon = 0; $diskonTipe = '';
    $daysAhead = (new DateTime())->diff(new DateTime($data['tanggal_mulai']))->days;
    if ($daysAhead >= 30) { $diskon += ($subtotal + $seasonal) * 0.10; $diskonTipe = 'early_bird'; }

    $afterDiskon = $subtotal + $seasonal - $diskon;
    $fee = $afterDiskon * 0.10;
    $total = $afterDiskon + $fee;

    return [
        'harga_dasar' => $harga_dasar, 'durasi_hari' => $durasi_hari,
        'group_multiplier' => $gm, 'subtotal' => round($subtotal),
        'seasonal_surcharge' => round($seasonal), 'diskon_total' => round($diskon),
        'diskon_tipe' => $diskonTipe, 'platform_fee' => round($fee),
        'total_harga' => round($total)
    ];
}

function getUserBookings() {
    $userId = $_SESSION['user_id'] ?? intval($_GET['user_id'] ?? 0);
    if (!$userId) jsonResponse(['success' => false, 'message' => 'User ID diperlukan'], 400);
    $db = getDB();
    $stmt = $db->prepare("
        SELECT b.*, p.nama as package_name, g.nama_lengkap as guide_name
        FROM bookings b
        LEFT JOIN packages p ON b.package_id = p.id
        LEFT JOIN guides g ON b.guide_id = g.id
        WHERE b.user_id = ?
        ORDER BY b.created_at DESC
    ");
    $stmt->execute([$userId]);
    jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
}

function getAllBookings() {
    $db = getDB();
    $status = $_GET['status'] ?? '';
    $where = "1=1";
    $params = [];
    if ($status) { $where .= " AND b.status = ?"; $params[] = $status; }
    $stmt = $db->prepare("SELECT b.*, u.nama_lengkap as user_name, p.nama as package_name, g.nama_lengkap as guide_name FROM bookings b LEFT JOIN users u ON b.user_id = u.id LEFT JOIN packages p ON b.package_id = p.id LEFT JOIN guides g ON b.guide_id = g.id WHERE {$where} ORDER BY b.created_at DESC LIMIT 50");
    $stmt->execute($params);
    jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
}

function getBookingDetail() {
    $id = intval($_GET['id'] ?? 0);
    $db = getDB();
    $stmt = $db->prepare("SELECT b.*, u.nama_lengkap as user_name, p.nama as package_name, g.nama_lengkap as guide_name FROM bookings b LEFT JOIN users u ON b.user_id = u.id LEFT JOIN packages p ON b.package_id = p.id LEFT JOIN guides g ON b.guide_id = g.id WHERE b.id = ?");
    $stmt->execute([$id]);
    $booking = $stmt->fetch();
    if (!$booking) jsonResponse(['success' => false, 'message' => 'Booking tidak ditemukan'], 404);
    jsonResponse(['success' => true, 'data' => $booking]);
}

function cancelBooking() {
    $data = getRequestBody();
    $id = intval($data['booking_id'] ?? 0);
    $db = getDB();
    $db->prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?")->execute([$id]);
    jsonResponse(['success' => true, 'message' => 'Booking dibatalkan']);
}

function updateBookingStatus() {
    $data = getRequestBody();
    $id = intval($data['booking_id'] ?? 0);
    $status = $data['status'] ?? '';
    if (!in_array($status, ['pending','confirmed','ongoing','completed','cancelled','refund'])) {
        jsonResponse(['success' => false, 'message' => 'Status tidak valid'], 400);
    }
    $db = getDB();
    $db->prepare("UPDATE bookings SET status = ? WHERE id = ?")->execute([$status, $id]);
    jsonResponse(['success' => true, 'message' => 'Status booking diperbarui']);
}
