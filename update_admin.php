<?php
$hash = password_hash('admin123', PASSWORD_DEFAULT);
$pdo = new PDO('mysql:host=localhost;dbname=tourguide', 'root', '');
$stmt = $pdo->prepare("UPDATE users SET password = :hash WHERE email = 'admin_baru@tourguide.id'");
$stmt->execute(['hash' => $hash]);
echo "Password updated successfully.";
