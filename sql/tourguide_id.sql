-- =============================================
-- TourGuide ID - Database Schema
-- Platform: MySQL (XAMPP)
-- =============================================

CREATE DATABASE IF NOT EXISTS tourguide 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE tourguide;

-- =============================================
-- 1. USERS TABLE (Wisatawan / Tourists)
-- =============================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama_lengkap VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    cover_url VARCHAR(500),
    bahasa_preferensi ENUM('id', 'en') DEFAULT 'id',
    membership_level ENUM('basic', 'silver', 'gold', 'platinum', 'diamond') DEFAULT 'basic',
    points INT DEFAULT 0,
    role ENUM('user', 'guide', 'admin') DEFAULT 'user',
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================
-- 2. GUIDES TABLE (Tour Guides)
-- =============================================
CREATE TABLE guides (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    whatsapp VARCHAR(20),
    alamat TEXT,
    kota VARCHAR(100),
    provinsi VARCHAR(100),
    bio TEXT,
    avatar_url VARCHAR(500),
    cover_url VARCHAR(500),
    daily_rate DECIMAL(12,2) NOT NULL DEFAULT 0,
    rating_avg DECIMAL(3,2) DEFAULT 0,
    total_reviews INT DEFAULT 0,
    total_bookings INT DEFAULT 0,
    is_verified TINYINT(1) DEFAULT 0,
    is_certified TINYINT(1) DEFAULT 0,
    ktp_url VARCHAR(500),
    sertifikat_url VARCHAR(500),
    bank_nama VARCHAR(100),
    bank_rekening VARCHAR(50),
    bank_pemilik VARCHAR(100),
    status ENUM('pending', 'approved', 'rejected', 'suspended') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- 3. GUIDE LANGUAGES (Bahasa yang dikuasai)
-- =============================================
CREATE TABLE guide_languages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guide_id INT NOT NULL,
    language VARCHAR(50) NOT NULL,
    FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- 4. GUIDE SPECIALTIES (Spesialisasi)
-- =============================================
CREATE TABLE guide_specialties (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guide_id INT NOT NULL,
    specialty VARCHAR(100) NOT NULL,
    FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- 5. DESTINATIONS TABLE (Destinasi)
-- =============================================
CREATE TABLE destinations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(150) NOT NULL,
    lokasi VARCHAR(200),
    wilayah ENUM('jawa', 'sumatra', 'kalimantan', 'sulawesi', 'bali_nusa_tenggara', 'maluku_papua') NOT NULL,
    kategori ENUM('alam', 'budaya', 'kuliner', 'petualangan') NOT NULL,
    deskripsi TEXT,
    image_url VARCHAR(500),
    rating_avg DECIMAL(3,2) DEFAULT 0,
    harga_mulai DECIMAL(12,2) DEFAULT 0,
    is_featured TINYINT(1) DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- =============================================
-- 6. PACKAGES TABLE (Paket Trip)
-- =============================================
CREATE TABLE packages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    guide_id INT,
    destination_id INT,
    nama VARCHAR(200) NOT NULL,
    deskripsi TEXT,
    image_url VARCHAR(500),
    durasi_hari INT NOT NULL DEFAULT 1,
    harga_dasar DECIMAL(12,2) NOT NULL,
    kategori ENUM('alam', 'budaya', 'kuliner', 'petualangan') DEFAULT 'alam',
    include_makan TINYINT(1) DEFAULT 0,
    include_hotel TINYINT(1) DEFAULT 0,
    include_transport TINYINT(1) DEFAULT 0,
    include_guide TINYINT(1) DEFAULT 1,
    max_peserta INT DEFAULT 10,
    rating_avg DECIMAL(3,2) DEFAULT 0,
    total_reviews INT DEFAULT 0,
    is_deal_of_month TINYINT(1) DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE SET NULL,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =============================================
-- 7. BOOKINGS TABLE (Pemesanan)
-- =============================================
CREATE TABLE bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(20) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    guide_id INT,
    package_id INT,
    tanggal_mulai DATE NOT NULL,
    tanggal_selesai DATE NOT NULL,
    jumlah_peserta INT NOT NULL DEFAULT 1,
    
    -- Perhitungan Harga
    harga_dasar DECIMAL(12,2) NOT NULL,
    durasi_hari INT NOT NULL,
    group_multiplier DECIMAL(4,2) DEFAULT 1.00,
    subtotal DECIMAL(12,2) NOT NULL,
    seasonal_surcharge DECIMAL(12,2) DEFAULT 0,
    diskon_amount DECIMAL(12,2) DEFAULT 0,
    diskon_tipe VARCHAR(50),
    platform_fee DECIMAL(12,2) DEFAULT 0,
    total_harga DECIMAL(12,2) NOT NULL,
    
    catatan TEXT,
    status ENUM('pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'refund') DEFAULT 'pending',
    payment_status ENUM('unpaid', 'paid', 'refunded') DEFAULT 'unpaid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE SET NULL,
    FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =============================================
-- 8. REVIEWS TABLE (Ulasan)
-- =============================================
CREATE TABLE reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT,
    user_id INT NOT NULL,
    guide_id INT,
    package_id INT,
    rating TINYINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    komentar TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE SET NULL,
    FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =============================================
-- 9. WISHLIST TABLE
-- =============================================
CREATE TABLE wishlists (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    package_id INT,
    destination_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE,
    FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- 10. PAYMENT METHODS TABLE
-- =============================================
CREATE TABLE payment_methods (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    tipe ENUM('visa', 'mastercard', 'bca', 'mandiri', 'bri', 'bni', 'gopay', 'ovo', 'dana') NOT NULL,
    nomor_akhir VARCHAR(4),
    is_primary TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =============================================
-- SAMPLE DATA / SEED
-- =============================================

-- Admin User
INSERT INTO users (nama_lengkap, email, password, role, membership_level, points) VALUES
('Admin Utama', 'admin@tourguide.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'diamond', 9999),
('Aditya Wijaya', 'aditya.wijaya@email.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 'platinum', 2450);

-- Sample Guides
INSERT INTO guides (user_id, nama_lengkap, whatsapp, kota, provinsi, bio, avatar_url, daily_rate, rating_avg, total_reviews, is_verified, is_certified, status) VALUES
(1, 'Andi Pratama', '+6281234567890', 'Ubud', 'Bali', 'Spesialis Hiking & Budaya dengan 8 tahun pengalaman', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150', 450000, 4.9, 128, 1, 1, 'approved'),
(1, 'Siti Rahma', '+6281234567891', 'Yogyakarta', 'Jawa Tengah', 'Spesialis Kuliner & Sejarah', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150', 600000, 5.0, 95, 1, 1, 'approved'),
(1, 'Budi Wijaya', '+6281234567892', 'Labuan Bajo', 'NTT', 'Spesialis Fotografi Alam', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150', 850000, 4.8, 210, 1, 1, 'approved'),
(1, 'Maya Sari', '+6281234567893', 'Raja Ampat', 'Papua Barat', 'Spesialis Diving & Snorkel', 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=150', 1200000, 4.9, 75, 1, 1, 'approved');

-- Guide Languages
INSERT INTO guide_languages (guide_id, language) VALUES
(1, 'Indonesia'), (1, 'English'),
(2, 'Indonesia'), (2, 'Mandarin'),
(3, 'Indonesia'), (3, 'English'),
(4, 'Indonesia'), (4, 'German');

-- Guide Specialties
INSERT INTO guide_specialties (guide_id, specialty) VALUES
(1, 'Hiking'), (1, 'Budaya'),
(2, 'Kuliner'), (2, 'Sejarah'),
(3, 'Fotografi'), (3, 'Alam'),
(4, 'Diving'), (4, 'Snorkeling');

-- Sample Destinations
INSERT INTO destinations (nama, lokasi, wilayah, kategori, deskripsi, image_url, rating_avg, harga_mulai, is_featured) VALUES
('Terasering Tegalalang', 'Ubud, Bali', 'bali_nusa_tenggara', 'budaya', 'Keindahan sawah berundak yang ikonik dengan udara pegunungan yang segar dan tenang.', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600', 4.9, 450000, 1),
('Gunung Bromo', 'Probolinggo, Jawa Timur', 'jawa', 'alam', 'Saksikan matahari terbit yang spektakuler di atas kawah vulkanik yang masih aktif.', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&q=80&w=600', 4.8, 850000, 1),
('Kepulauan Raja Ampat', 'Papua Barat', 'maluku_papua', 'petualangan', 'Surga bawah laut terbaik dunia dengan keanekaragaman hayati laut yang tak tertandingi.', 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&q=80&w=600', 5.0, 2500000, 1),
('Pulau Komodo', 'Labuan Bajo, NTT', 'bali_nusa_tenggara', 'alam', 'Bertemu langsung dengan kadal purba terbesar di dunia di habitat aslinya.', 'https://images.unsplash.com/photo-1504681869696-d977e3a0efb8?auto=format&fit=crop&q=80&w=600', 4.7, 1200000, 1);

-- Sample Packages
INSERT INTO packages (guide_id, destination_id, nama, deskripsi, image_url, durasi_hari, harga_dasar, kategori, include_makan, include_hotel, include_transport, include_guide, rating_avg, total_reviews, is_deal_of_month) VALUES
(4, 3, 'Ekspedisi Eksklusif Raja Ampat: Surga Bawah Laut', 'Jelajahi keajaiban maritim dunia selama 5 hari 4 malam.', 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?auto=format&fit=crop&q=80&w=600', 5, 12500000, 'petualangan', 1, 1, 1, 1, 4.9, 120, 1),
(3, 2, 'Matahari Terbit Bromo & Kawah Ijen', 'Saksikan fenomena api biru di Ijen dan keindahan matahari terbit yang ikonik di Gunung Bromo.', 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&q=80&w=600', 3, 3200000, 'alam', 1, 1, 0, 1, 4.8, 89, 0),
(1, 1, 'Warisan Budaya Yogyakarta', 'Kunjungi Borobudur, Prambanan, dan rasakan keramahan khas Kota Gudeg.', 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600', 2, 1850000, 'budaya', 1, 1, 0, 1, 4.7, 156, 0),
(3, 4, 'Sailing Trip Komodo & Padar', 'Petualangan berlayar di atas kapal Phinisi tradisional mengunjungi habitat naga terakhir di dunia.', 'https://images.unsplash.com/photo-1504681869696-d977e3a0efb8?auto=format&fit=crop&q=80&w=600', 4, 6450000, 'petualangan', 1, 0, 1, 1, 5.0, 67, 0);

-- Sample Booking
INSERT INTO bookings (booking_code, user_id, guide_id, package_id, tanggal_mulai, tanggal_selesai, jumlah_peserta, harga_dasar, durasi_hari, group_multiplier, subtotal, seasonal_surcharge, diskon_amount, diskon_tipe, platform_fee, total_harga, status, payment_status) VALUES
('TG-20240515-001', 2, 1, 3, '2024-05-15', '2024-05-18', 2, 1850000, 2, 1.00, 3700000, 0, 370000, 'early_bird', 333000, 3663000, 'confirmed', 'paid');

    