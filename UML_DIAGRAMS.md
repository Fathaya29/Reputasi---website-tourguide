# UML Documentation - TourGuide ID Marketplace Platform

## 1. USE CASE DIAGRAM

```mermaid
graph TB
    User["👤 User/Tourist"]
    Guide["🧑‍🏫 Tour Guide"]
    Admin["⚙️ Admin"]
    System["🏢 TourGuide System"]
    
    User -->|Register/Login| System
    User -->|Browse Destinations| System
    User -->|Search Guides| System
    User -->|Book Tour| System
    User -->|View Profile| System
    User -->|Write Review| System
    
    Guide -->|Register/Login| System
    Guide -->|View Profile| System
    Guide -->|Manage Packages| System
    Guide -->|View Bookings| System
    Guide -->|Receive Reviews| System
    
    Admin -->|Manage Users| System
    Admin -->|Manage Guides| System
    Admin -->|Manage Destinations| System
    Admin -->|View Analytics| System
    Admin -->|Moderate Reviews| System
    Admin -->|Process Payments| System
```

### Use Case Details:

**User Actions:**
- Register & Login: Membuat akun dan masuk ke sistem
- Browse Destinations: Melihat daftar destinasi wisata
- Search Guides: Mencari tour guide berdasarkan kriteria
- Book Tour: Melakukan pemesanan paket tour
- View Profile: Melihat profil pribadi dan history
- Write Review: Memberikan rating dan review untuk guide/destinasi

**Guide Actions:**
- Register & Login: Mendaftar sebagai tour guide
- View Profile: Lihat profil dan rating
- Manage Packages: Buat/edit paket tour yang ditawarkan
- View Bookings: Lihat daftar pemesanan dari tourist
- Receive Reviews: Terima rating dan feedback dari tourist

**Admin Actions:**
- Manage Users: CRUD user accounts
- Manage Guides: Verifikasi dan kelola guide
- Manage Destinations: Tambah/edit destinasi wisata
- View Analytics: Lihat statistik sistem
- Moderate Reviews: Filter konten review yang tidak pantas
- Process Payments: Kelola transaksi pembayaran

---

## 2. ACTIVITY DIAGRAM - BOOKING FLOW

```mermaid
graph TD
    A["🟢 Start: User Membuka App"] --> B["Browse Destinasi"]
    B --> C{"User Tertarik?"}
    C -->|Tidak| B
    C -->|Ya| D["View Detail Destinasi"]
    D --> E["Lihat Daftar Guide"]
    E --> F{"Pilih Guide?"}
    F -->|Tidak| E
    F -->|Ya| G["Lihat Package & Harga"]
    G --> H{"Setuju Harga?"}
    H -->|Tidak| E
    H -->|Ya| I["Mulai Booking Process"]
    I --> J["Login/Register jika belum"]
    J --> K["Input Detail Pemesanan"]
    K --> L["Pilih Tanggal & Durasi"]
    L --> M["Hitung Total Harga"]
    M --> N["Review Booking Summary"]
    N --> O{"Confirm?"}
    O -->|Tidak| K
    O -->|Ya| P["Proses Pembayaran"]
    P --> Q{"Payment Success?"}
    Q -->|Gagal| R["Tampil Error Message"]
    R --> P
    Q -->|Berhasil| S["Create Booking Record"]
    S --> T["Send Confirmation Email"]
    T --> U["Update Guide Status"]
    U --> V["🟢 End: Booking Confirmed"]
```

### Flow Steps:
1. **Browse Phase**: User explore destinasi
2. **Selection Phase**: User pilih guide dan package
3. **Review Phase**: User review detail pemesanan
4. **Payment Phase**: User bayar via sistem
5. **Confirmation Phase**: Sistem konfirmasi ke guide
6. **Completion**: Booking selesai dan tersimpan

---

## 3. ACTIVITY DIAGRAM - REVIEW PROCESS

```mermaid
graph TD
    A["🟢 Start: Tour Selesai"] --> B["User Dapat Notifikasi Review"]
    B --> C["User Buka Form Review"]
    C --> D["Input Rating 1-5 Star"]
    D --> E["Tulis Comment/Review"]
    E --> F["Attach Photo Optional"]
    F --> G["Preview Review"]
    G --> H{"Submit?"}
    H -->|Edit| E
    H -->|Cancel| I["Cancel Review"]
    I --> J["🔴 End: Dibatalkan"]
    H -->|Submit| K["Send to Moderation"]
    K --> L["Admin Review Content"]
    L --> M{"Konten Valid?"}
    M -->|Tidak OK| N["Reject & Notify User"]
    N --> J
    M -->|OK| O["Publish Review"]
    O --> P["Update Guide Rating"]
    P --> Q["Notify Guide"]
    Q --> R["🟢 End: Review Published"]
```

### Review Validation:
- Check spam/inappropriate content
- Verify user sudah melakukan tour
- Validate rating range (1-5)
- Moderate photo content

---

## 4. ACTIVITY DIAGRAM - GUIDE REGISTRATION

```mermaid
graph TD
    A["🟢 Start: Guide Ingin Daftar"] --> B["Buka Form Registrasi Guide"]
    B --> C["Input Data Personal"]
    C --> D["Input Alamat & Kota"]
    D --> E["Pilih Bahasa yang Dimengerti"]
    E --> F["Input Keahlian & Experience"]
    F --> G["Set Daily Rate"]
    G --> H["Upload Foto Profil"]
    H --> I["Upload KTP/Identitas"]
    I --> J["Review & Accept Terms"]
    J --> K["Submit Application"]
    K --> L["Send to Admin Review"]
    L --> M{"Document Valid?"}
    M -->|Tidak| N["Reject & Notify"]
    N --> O["Guide Bisa Resubmit"]
    O --> K
    M -->|Ya| P{"Approval Passed?"}
    P -->|Tidak| N
    P -->|Ya| Q["Activate Guide Account"]
    Q --> R["Send Welcome Email"]
    R --> S["Guide Bisa Create Package"]
    S --> T["🟢 End: Guide Active"]
```

---

## 5. ENTITY RELATIONSHIP - DATA MODEL

```mermaid
graph LR
    Users["👤 Users<br/>- id, email, password<br/>- nama_lengkap, telepon<br/>- alamat, kota, provinsi"]
    
    Guides["🧑‍🏫 Guides<br/>- id, user_id<br/>- daily_rate, verified<br/>- avatar_url, rating"]
    
    Destinations["🏞️ Destinations<br/>- id, nama, lokasi<br/>- kategori, image_url<br/>- harga_mulai, rating"]
    
    Packages["📦 Packages<br/>- id, guide_id<br/>- nama, durasi<br/>- harga, deskripsi"]
    
    Bookings["📋 Bookings<br/>- id, user_id, guide_id<br/>- tgl_mulai, durasi<br/>- total_harga, status"]
    
    Reviews["⭐ Reviews<br/>- id, user_id, guide_id<br/>- rating, komentar<br/>- created_at, status"]
    
    Users -->|has many| Guides
    Users -->|has many| Bookings
    Guides -->|has many| Packages
    Guides -->|has many| Reviews
    Guides -->|has many| Bookings
    Bookings -->|references| Destinations
    Reviews -->|references| Guides
    Bookings -->|has many| Reviews
```

---

## 6. API ENDPOINTS ACTIVITY

```mermaid
graph TD
    Client["📱 Client/Browser"]
    API["🔌 API Endpoints"]
    DB["💾 Database"]
    
    Client -->|GET /api/destinations.php| API
    API -->|Query destinations| DB
    DB -->|Return data| API
    API -->|JSON Response| Client
    
    Client -->|GET /api/guides.php| API
    API -->|Query guides| DB
    DB -->|Return guides| API
    API -->|JSON Response| Client
    
    Client -->|POST /api/bookings.php| API
    API -->|Validate & Insert| DB
    DB -->|Save booking| API
    API -->|Confirm Response| Client
    
    Client -->|GET /api/profile.php| API
    API -->|Query user profile| DB
    DB -->|Return profile| API
    API -->|JSON Response| Client
    
    Client -->|POST /api/reviews.php| API
    API -->|Insert review| DB
    DB -->|Save & return| API
    API -->|JSON Response| Client
```

---

## 7. SYSTEM ARCHITECTURE

```mermaid
graph LR
    subgraph Frontend
        HTML["📄 HTML Files"]
        CSS["🎨 CSS/Tailwind"]
        JS["⚡ JavaScript"]
    end
    
    subgraph API_Layer
        Auth["🔐 Auth API"]
        Dest["📍 Destinations API"]
        Guide["🧑‍🏫 Guides API"]
        Book["📋 Bookings API"]
        Rev["⭐ Reviews API"]
        Prof["👤 Profile API"]
    end
    
    subgraph Database
        MySQL["🗄️ MySQL<br/>- Users, Guides<br/>- Destinations, Packages<br/>- Bookings, Reviews"]
    end
    
    Frontend -->|AJAX Requests| API_Layer
    API_Layer -->|Query/Update| Database
    Database -->|Results| API_Layer
    API_Layer -->|JSON Response| Frontend
```

---

## Summary

**Komponen Utama:**
- 👤 **Users**: Tourist yang mencari dan booking tour
- 🧑‍🏫 **Guides**: Tour guide yang menawarkan paket
- 🏞️ **Destinations**: Lokasi wisata di Indonesia
- 📦 **Packages**: Paket tour dari setiap guide
- 📋 **Bookings**: Pemesanan tour dari user
- ⭐ **Reviews**: Rating dan feedback untuk guide

**Main Flows:**
1. Booking Flow: Browse → Select → Pay → Confirm
2. Review Flow: Complete tour → Rate → Moderate → Publish
3. Guide Registration: Register → Documents → Verify → Activate

**Tech Stack:**
- Frontend: HTML5, CSS (Tailwind), JavaScript (Vanilla)
- Backend: PHP (REST API)
- Database: MySQL
- Server: Apache (XAMPP)
