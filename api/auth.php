<?php
/**
 * TourGuide ID - Authentication API
 * 
 * Endpoint: /api/auth.php
 * Methods: POST
 * Actions: login, register, logout, check
 */

require_once __DIR__ . '/../config/database.php';

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'register':
        handleRegister();
        break;
    case 'login':
        handleLogin();
        break;
    case 'logout':
        handleLogout();
        break;
    case 'check':
        handleCheck();
        break;
    default:
        jsonResponse(['success' => false, 'message' => 'Action not specified'], 400);
}

function handleRegister() {
    $data = getRequestBody();
    
    $nama = trim($data['nama_lengkap'] ?? '');
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';
    $phone = trim($data['phone'] ?? '');
    
    if (empty($nama) || empty($email) || empty($password)) {
        jsonResponse(['success' => false, 'message' => 'Nama, email, dan password wajib diisi'], 400);
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['success' => false, 'message' => 'Format email tidak valid'], 400);
    }
    
    if (strlen($password) < 6) {
        jsonResponse(['success' => false, 'message' => 'Password minimal 6 karakter'], 400);
    }
    
    $db = getDB();
    
    // Check if email exists
    $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        jsonResponse(['success' => false, 'message' => 'Email sudah terdaftar'], 409);
    }
    
    // Insert new user
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $db->prepare("INSERT INTO users (nama_lengkap, email, password, phone) VALUES (?, ?, ?, ?)");
    $stmt->execute([$nama, $email, $hashedPassword, $phone]);
    
    $userId = $db->lastInsertId();
    
    // Set session
    $_SESSION['user_id'] = $userId;
    $_SESSION['user_role'] = 'user';
    $_SESSION['user_name'] = $nama;
    
    jsonResponse([
        'success' => true,
        'message' => 'Registrasi berhasil',
        'data' => [
            'id' => $userId,
            'nama_lengkap' => $nama,
            'email' => $email,
            'role' => 'user'
        ]
    ], 201);
}

function handleLogin() {
    $data = getRequestBody();
    
    $email = trim($data['email'] ?? '');
    $password = $data['password'] ?? '';
    
    if (empty($email) || empty($password)) {
        jsonResponse(['success' => false, 'message' => 'Email dan password wajib diisi'], 400);
    }
    
    $db = getDB();
    $stmt = $db->prepare("SELECT id, nama_lengkap, email, password, role, membership_level, points, avatar_url FROM users WHERE email = ? AND is_active = 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user || !password_verify($password, $user['password'])) {
        jsonResponse(['success' => false, 'message' => 'Email atau password salah'], 401);
    }
    
    // Set session
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['user_role'] = $user['role'];
    $_SESSION['user_name'] = $user['nama_lengkap'];
    
    unset($user['password']);
    
    jsonResponse([
        'success' => true,
        'message' => 'Login berhasil',
        'data' => $user
    ]);
}

function handleLogout() {
    session_destroy();
    jsonResponse(['success' => true, 'message' => 'Logout berhasil']);
}

function handleCheck() {
    if (isset($_SESSION['user_id'])) {
        $db = getDB();
        $stmt = $db->prepare("SELECT id, nama_lengkap, email, role, membership_level, points, avatar_url FROM users WHERE id = ?");
        $stmt->execute([$_SESSION['user_id']]);
        $user = $stmt->fetch();
        
        jsonResponse(['success' => true, 'logged_in' => true, 'data' => $user]);
    }
    jsonResponse(['success' => true, 'logged_in' => false]);
}
