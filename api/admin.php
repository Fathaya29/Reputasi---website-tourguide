<?php
/**
 * TourGuide ID - Admin API
 */
require_once __DIR__ . '/../config/database.php';

$action = $_GET['action'] ?? '';

// Check admin role
$userRole = $_SESSION['user_role'] ?? '';
// For dev, allow access. In production, uncomment:
// if ($userRole !== 'admin') jsonResponse(['success' => false, 'message' => 'Akses ditolak'], 403);

$db = getDB();

switch ($action) {
    case 'stats':
        $guides = $db->query("SELECT COUNT(*) FROM guides")->fetchColumn();
        $users = $db->query("SELECT COUNT(*) FROM users")->fetchColumn();
        $bookings = $db->query("SELECT COUNT(*) FROM bookings WHERE status IN ('pending','confirmed','ongoing')")->fetchColumn();
        $revenue = $db->query("SELECT COALESCE(SUM(total_harga), 0) FROM bookings WHERE payment_status = 'paid' AND MONTH(created_at) = MONTH(CURRENT_DATE())")->fetchColumn();
        
        jsonResponse(['success' => true, 'data' => [
            'total_guides' => $guides,
            'total_users' => $users,
            'active_bookings' => $bookings,
            'monthly_revenue' => floatval($revenue),
            'monthly_revenue_display' => 'Rp ' . number_format($revenue, 0, ',', '.')
        ]]);
        break;
    
    case 'pending_guides':
        $stmt = $db->query("SELECT g.*, GROUP_CONCAT(DISTINCT gl.language) as languages FROM guides g LEFT JOIN guide_languages gl ON g.id = gl.guide_id WHERE g.status = 'pending' GROUP BY g.id ORDER BY g.created_at DESC");
        jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
        break;
    
    case 'approve_guide':
        $data = getRequestBody();
        $guideId = intval($data['guide_id']);
        $db->prepare("UPDATE guides SET status = 'approved', is_verified = 1 WHERE id = ?")->execute([$guideId]);
        $stmt = $db->prepare("SELECT user_id FROM guides WHERE id = ?");
        $stmt->execute([$guideId]);
        $guide = $stmt->fetch();
        if ($guide && $guide['user_id']) {
            $db->prepare("UPDATE users SET role = 'guide' WHERE id = ?")->execute([$guide['user_id']]);
        }
        jsonResponse(['success' => true, 'message' => 'Guide disetujui']);
        break;
    
    case 'reject_guide':
        $data = getRequestBody();
        $db->prepare("UPDATE guides SET status = 'rejected' WHERE id = ?")->execute([$data['guide_id']]);
        jsonResponse(['success' => true, 'message' => 'Guide ditolak']);
        break;
    
    case 'add_package':
        $data = getRequestBody();
        $stmt = $db->prepare("INSERT INTO packages (nama, deskripsi, kategori, harga_dasar, durasi_hari, image_url, destination_id, guide_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)");
        $stmt->execute([
            $data['nama'] ?? '', $data['deskripsi'] ?? '', $data['kategori'] ?? 'alam',
            $data['harga_dasar'] ?? 0, $data['durasi_hari'] ?? 1,
            $data['image_url'] ?? '', $data['destination_id'] ?? null, $data['guide_id'] ?? null
        ]);
        jsonResponse(['success' => true, 'message' => 'Paket berhasil ditambahkan', 'data' => ['id' => $db->lastInsertId()]], 201);
        break;
    
    case 'update_package':
        $data = getRequestBody();
        $stmt = $db->prepare("UPDATE packages SET nama = ?, deskripsi = ?, kategori = ?, harga_dasar = ?, durasi_hari = ?, image_url = ? WHERE id = ?");
        $stmt->execute([
            $data['nama'] ?? '', $data['deskripsi'] ?? '', $data['kategori'] ?? 'alam',
            $data['harga_dasar'] ?? 0, $data['durasi_hari'] ?? 1,
            $data['image_url'] ?? '', $data['id'] ?? 0
        ]);
        jsonResponse(['success' => true, 'message' => 'Paket berhasil diperbarui']);
        break;
    
    case 'delete_package':
        $data = getRequestBody();
        $db->prepare("UPDATE packages SET is_active = 0 WHERE id = ?")->execute([$data['id']]);
        jsonResponse(['success' => true, 'message' => 'Paket dihapus']);
        break;
    
    case 'ticket_sales':
        $tanggal = $_GET['tanggal'] ?? date('Y-m-d');
        $stmt = $db->prepare("
            SELECT b.id, b.booking_code, b.tanggal_mulai, b.jumlah_peserta, b.total_harga, b.status, b.payment_status,
                   u.nama_lengkap as user_name, COALESCE(p.nama, 'Custom Guide') as package_name
            FROM bookings b
            LEFT JOIN users u ON b.user_id = u.id
            LEFT JOIN packages p ON b.package_id = p.id
            WHERE DATE(b.created_at) = ?
            ORDER BY b.created_at DESC
        ");
        $stmt->execute([$tanggal]);
        $sales = $stmt->fetchAll();
        
        $totalTickets = count($sales);
        $totalRevenue = array_sum(array_column($sales, 'total_harga'));
        $totalPeserta = array_sum(array_column($sales, 'jumlah_peserta'));
        
        jsonResponse(['success' => true, 'data' => [
            'tanggal' => $tanggal,
            'total_tiket' => $totalTickets,
            'total_peserta' => $totalPeserta,
            'total_revenue' => $totalRevenue,
            'total_revenue_display' => 'Rp ' . number_format($totalRevenue, 0, ',', '.'),
            'bookings' => $sales
        ]]);
        break;
    
    case 'recent_activities':
        $stmt = $db->query("
            (SELECT 'booking' as type, b.booking_code as entity, CONCAT('Pemesanan: ', COALESCE(p.nama, 'Custom')) as activity, b.total_harga as amount, b.status, b.created_at FROM bookings b LEFT JOIN packages p ON b.package_id = p.id ORDER BY b.created_at DESC LIMIT 5)
            UNION ALL
            (SELECT 'guide_register' as type, g.nama_lengkap as entity, 'Pendaftaran Guide Baru' as activity, 0 as amount, g.status, g.created_at FROM guides g ORDER BY g.created_at DESC LIMIT 5)
            ORDER BY created_at DESC LIMIT 10
        ");
        jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
        break;
    
    case 'revenue_report':
        $stmt = $db->query("
            SELECT MONTH(created_at) as bulan, YEAR(created_at) as tahun,
                COUNT(*) as total_transaksi,
                SUM(total_harga) as total_revenue
            FROM bookings WHERE payment_status = 'paid'
            GROUP BY YEAR(created_at), MONTH(created_at)
            ORDER BY tahun DESC, bulan DESC
            LIMIT 12
        ");
        jsonResponse(['success' => true, 'data' => $stmt->fetchAll()]);
        break;
    
    default:
        jsonResponse(['success' => false, 'message' => 'Action tidak ditemukan'], 400);
}
