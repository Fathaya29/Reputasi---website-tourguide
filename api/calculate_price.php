<?php
/**
 * TourGuide ID - Price Calculation Engine
 * 
 * Endpoint: /api/calculate_price.php
 * Method: POST
 * 
 * Formula:
 * Total = (Base Rate × Duration × Group Multiplier) + Seasonal Surcharge - Discount + Platform Fee (10%)
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['success' => false, 'message' => 'Method not allowed'], 405);
}

$data = getRequestBody();

// Required parameters
$guide_id       = $data['guide_id'] ?? null;
$package_id     = $data['package_id'] ?? null;
$tanggal_mulai  = $data['tanggal_mulai'] ?? null;
$tanggal_selesai = $data['tanggal_selesai'] ?? null;
$jumlah_peserta = intval($data['jumlah_peserta'] ?? 1);
$is_returning   = boolval($data['is_returning_customer'] ?? false);

// Validation
if (!$tanggal_mulai || !$tanggal_selesai) {
    jsonResponse(['success' => false, 'message' => 'Tanggal mulai dan selesai wajib diisi'], 400);
}

if ($jumlah_peserta < 1) {
    jsonResponse(['success' => false, 'message' => 'Jumlah peserta minimal 1'], 400);
}

$db = getDB();

// ============================================================
// 1. Tentukan Base Rate (dari Guide atau Package)
// ============================================================
$harga_dasar = 0;
$durasi_hari = 1;

if ($package_id) {
    // Ambil harga dari package
    $stmt = $db->prepare("SELECT harga_dasar, durasi_hari FROM packages WHERE id = ? AND is_active = 1");
    $stmt->execute([$package_id]);
    $package = $stmt->fetch();
    
    if (!$package) {
        jsonResponse(['success' => false, 'message' => 'Paket tidak ditemukan'], 404);
    }
    
    $harga_dasar = floatval($package['harga_dasar']);
    $durasi_hari = intval($package['durasi_hari']);
} elseif ($guide_id) {
    // Ambil daily rate dari guide
    $stmt = $db->prepare("SELECT daily_rate FROM guides WHERE id = ? AND status = 'approved'");
    $stmt->execute([$guide_id]);
    $guide = $stmt->fetch();
    
    if (!$guide) {
        jsonResponse(['success' => false, 'message' => 'Guide tidak ditemukan'], 404);
    }
    
    $harga_dasar = floatval($guide['daily_rate']);
    
    // Hitung durasi dari tanggal
    $start = new DateTime($tanggal_mulai);
    $end = new DateTime($tanggal_selesai);
    $diff = $start->diff($end);
    $durasi_hari = max(1, $diff->days);
} else {
    jsonResponse(['success' => false, 'message' => 'guide_id atau package_id wajib diisi'], 400);
}

// ============================================================
// 2. Group Multiplier (Diskon grup per orang)
// ============================================================
$group_multiplier = 1.00;
if ($jumlah_peserta >= 7) {
    $group_multiplier = 0.80; // Diskon 20% per orang untuk grup besar
} elseif ($jumlah_peserta >= 4) {
    $group_multiplier = 0.90; // Diskon 10% per orang untuk grup sedang
}

// ============================================================
// 3. Subtotal = Base Rate × Duration × Peserta × Group Multiplier
// ============================================================
if ($package_id) {
    // Package: harga sudah per-paket, dikalikan peserta saja
    $subtotal = $harga_dasar * $jumlah_peserta * $group_multiplier;
} else {
    // Guide: harga harian × durasi × peserta
    $subtotal = $harga_dasar * $durasi_hari * $jumlah_peserta * $group_multiplier;
}

// ============================================================
// 4. Seasonal Surcharge (Musim Puncak: Jun-Aug, Dec = +20%)
// ============================================================
$seasonal_surcharge = 0;
$is_peak_season = false;
$start_month = intval(date('n', strtotime($tanggal_mulai)));

if (in_array($start_month, [6, 7, 8, 12])) {
    $is_peak_season = true;
    $seasonal_surcharge = $subtotal * 0.20;
}

// ============================================================
// 5. Discounts
// ============================================================
$diskon_amount = 0;
$diskon_tipe = '';
$diskon_details = [];

// a. Early Bird Discount (-10% jika booking 30+ hari sebelumnya)
$today = new DateTime();
$trip_start = new DateTime($tanggal_mulai);
$days_ahead = $today->diff($trip_start)->days;

if ($days_ahead >= 30) {
    $early_bird = ($subtotal + $seasonal_surcharge) * 0.10;
    $diskon_amount += $early_bird;
    $diskon_details[] = [
        'tipe' => 'early_bird',
        'label' => 'Early Bird (30+ hari)',
        'persentase' => '10%',
        'amount' => $early_bird
    ];
}

// b. Returning Customer Discount (-5%)
if ($is_returning) {
    $returning_discount = ($subtotal + $seasonal_surcharge) * 0.05;
    $diskon_amount += $returning_discount;
    $diskon_details[] = [
        'tipe' => 'returning_customer',
        'label' => 'Pelanggan Setia',
        'persentase' => '5%',
        'amount' => $returning_discount
    ];
}

$diskon_tipe = implode(',', array_column($diskon_details, 'tipe'));

// ============================================================
// 6. Platform Fee (10% dari subtotal setelah surcharge dan diskon)
// ============================================================
$amount_after_discount = $subtotal + $seasonal_surcharge - $diskon_amount;
$platform_fee = $amount_after_discount * 0.10;

// ============================================================
// 7. Total Harga
// ============================================================
$total_harga = $amount_after_discount + $platform_fee;

// ============================================================
// Response
// ============================================================
jsonResponse([
    'success' => true,
    'data' => [
        'perhitungan' => [
            'harga_dasar' => $harga_dasar,
            'durasi_hari' => $durasi_hari,
            'jumlah_peserta' => $jumlah_peserta,
            'group_multiplier' => $group_multiplier,
            'subtotal' => round($subtotal),
            'is_peak_season' => $is_peak_season,
            'seasonal_surcharge' => round($seasonal_surcharge),
            'diskon_details' => $diskon_details,
            'diskon_total' => round($diskon_amount),
            'diskon_tipe' => $diskon_tipe,
            'platform_fee' => round($platform_fee),
            'platform_fee_persen' => '10%',
            'total_harga' => round($total_harga)
        ],
        'ringkasan' => [
            'subtotal_display' => 'Rp ' . number_format(round($subtotal), 0, ',', '.'),
            'surcharge_display' => 'Rp ' . number_format(round($seasonal_surcharge), 0, ',', '.'),
            'diskon_display' => '- Rp ' . number_format(round($diskon_amount), 0, ',', '.'),
            'fee_display' => 'Rp ' . number_format(round($platform_fee), 0, ',', '.'),
            'total_display' => 'Rp ' . number_format(round($total_harga), 0, ',', '.')
        ],
        'formula' => 'Total = (Base Rate × Duration × Peserta × GroupMultiplier) + Seasonal(20%) - Discounts + PlatformFee(10%)'
    ]
]);
