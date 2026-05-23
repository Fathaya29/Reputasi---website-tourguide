/**
 * TourGuide ID - Global Application JavaScript
 * 
 * Handles: Navigation, Authentication, API calls, Notifications
 */

// Set reliable relative path to the API folder
const API_BASE = './api';

// ============================================================
// API Helper
// ============================================================
const api = {
    async get(endpoint) {
        try {
            const res = await fetch(`${API_BASE}/${endpoint}`, {
                credentials: 'same-origin'
            });
            return await res.json();
        } catch (e) {
            console.error('API Error:', e);
            return { success: false, message: 'Gagal menghubungi server' };
        }
    },
    async post(endpoint, data) {
        try {
            const res = await fetch(`${API_BASE}/${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(data)
            });
            return await res.json();
        } catch (e) {
            console.error('API Error:', e);
            return { success: false, message: 'Gagal menghubungi server' };
        }
    }
};

window.api = api;

// ============================================================
// Navigation - Link all pages together
// ============================================================
function initNavigation() {
    const navLinks = {
        'Beranda': 'beranda.html',
        'Destinasi': 'destinasi.html',
        'Paket Trip': 'paket-trip.html',
        'Tour Guide': 'cari-guide.html',
        'Profile': 'profil.html'
    };

    document.querySelectorAll('nav a, nav button').forEach(link => {
        const text = link.textContent.trim();
        if (navLinks[text]) {
            link.href = navLinks[text];
            link.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = navLinks[text];
            });
        }
    });

    // Footer navigation links
    const footerLinks = {
        'Destinasi': 'destinasi.html',
        'Paket Trip': 'paket-trip.html',
        'Tour Guide': 'cari-guide.html',
        'Panduan': '#',
        'Tentang Kami': '#',
        'Syarat & Ketentuan': '#',
        'Kebijakan Privasi': '#',
        'Hubungi Kami': '#'
    };

    document.querySelectorAll('footer a').forEach(link => {
        const text = link.textContent.trim();
        if (footerLinks[text]) {
            link.href = footerLinks[text];
        }
    });
}

// ============================================================
// Authentication State
// ============================================================
let currentUser = null;

async function checkAuth() {
    const result = await api.get('auth.php?action=check');
    if (result.success && result.logged_in) {
        currentUser = result.data;
        updateAuthUI(true);
    } else {
        currentUser = null;
        updateAuthUI(false);
    }
}

function updateAuthUI(isLoggedIn) {
    const profileBtns = document.querySelectorAll('[data-auth-profile]');
    const loginBtns = document.querySelectorAll('[data-auth-login]');
    
    profileBtns.forEach(btn => btn.style.display = isLoggedIn ? '' : 'none');
    loginBtns.forEach(btn => btn.style.display = isLoggedIn ? 'none' : '');
    updateLoginPageState();
}

function initLoginPage() {
    const loginForm = document.getElementById('landing-login-form');
    const registerForm = document.getElementById('landing-register-form');
    const loginTab = document.getElementById('landing-tab-login');
    const registerTab = document.getElementById('landing-tab-register');
    const loginPanel = document.getElementById('landing-login-panel');
    const registerPanel = document.getElementById('landing-register-panel');
    const switchRegister = document.getElementById('landing-switch-register');
    const switchLogin = document.getElementById('landing-switch-login');

    function setActiveTab(tab) {
        if (!loginTab || !registerTab || !loginPanel || !registerPanel) return;
        if (tab === 'register') {
            loginTab.classList.remove('bg-white', 'text-slate-900');
            loginTab.classList.add('text-slate-600');
            registerTab.classList.add('bg-white', 'text-slate-900');
            registerTab.classList.remove('text-slate-600');
            loginPanel.classList.add('hidden');
            registerPanel.classList.remove('hidden');
        } else {
            registerTab.classList.remove('bg-white', 'text-slate-900');
            registerTab.classList.add('text-slate-600');
            loginTab.classList.add('bg-white', 'text-slate-900');
            loginTab.classList.remove('text-slate-600');
            registerPanel.classList.add('hidden');
            loginPanel.classList.remove('hidden');
        }
    }

    loginTab?.addEventListener('click', (e) => { e.preventDefault(); setActiveTab('login'); });
    registerTab?.addEventListener('click', (e) => { e.preventDefault(); setActiveTab('register'); });
    switchRegister?.addEventListener('click', (e) => { e.preventDefault(); setActiveTab('register'); });
    switchLogin?.addEventListener('click', (e) => { e.preventDefault(); setActiveTab('login'); });

    if (window.location.hash === '#register') {
        setActiveTab('register');
    } else {
        setActiveTab('login');
    }

    const loginError = document.getElementById('landing-login-error');
    const registerError = document.getElementById('landing-register-error');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (loginError) {
                loginError.textContent = '';
                loginError.classList.add('hidden');
            }
            const formData = new FormData(loginForm);
            const result = await api.post('auth.php?action=login', {
                email: formData.get('email'),
                password: formData.get('password')
            });
            if (result.success) {
                currentUser = result.data;
                updateAuthUI(true);
                showNotification('Login berhasil! Selamat datang.', 'success');
                window.location.href = 'beranda.html';
            } else if (loginError) {
                loginError.textContent = result.message || 'Login gagal, silakan coba lagi.';
                loginError.classList.remove('hidden');
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (registerError) {
                registerError.textContent = '';
                registerError.classList.add('hidden');
            }
            const formData = new FormData(registerForm);
            const result = await api.post('auth.php?action=register', {
                nama_lengkap: formData.get('nama_lengkap'),
                email: formData.get('email'),
                password: formData.get('password'),
                phone: formData.get('phone')
            });
            if (result.success) {
                showNotification('Registrasi berhasil! Silakan login sekarang.', 'success');
                window.location.href = 'login.html';
            } else if (registerError) {
                registerError.textContent = result.message || 'Registrasi gagal, silakan coba lagi.';
                registerError.classList.remove('hidden');
            }
        });
    }
}

function updateLoginPageState() {
    // If user is logged in and on a pure login/register page, redirect to beranda
    const loginPages = ['login.html', 'register.html'];
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (currentUser && loginPages.includes(currentPage)) {
        window.location.href = 'beranda.html';
    }
}

// ============================================================
// Login Modal
// ============================================================
function showLoginModal() {
    const modal = document.createElement('div');
    modal.id = 'login-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl mx-4 animate-in">
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-bold text-[#006591]">Masuk</h2>
                <button onclick="closeModal('login-modal')" class="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form id="login-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">Email</label>
                    <input type="email" name="email" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent" placeholder="email@contoh.com">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">Password</label>
                    <input type="password" name="password" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent" placeholder="Masukkan password">
                </div>
                <div id="login-error" class="text-red-500 text-sm hidden"></div>
                <button type="submit" class="w-full bg-[#006591] text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity">Masuk</button>
            </form>
            <p class="text-center text-sm text-gray-500 mt-4">Belum punya akun? <a href="#" onclick="showRegisterModal()" class="text-[#006591] font-bold">Daftar</a></p>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal('login-modal'); });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = new FormData(e.target);
        const result = await api.post('auth.php?action=login', {
            email: form.get('email'),
            password: form.get('password')
        });
        if (result.success) {
            currentUser = result.data;
            closeModal('login-modal');
            updateAuthUI(true);
            updateLoginPageState();
            showNotification('Login berhasil!', 'success');
        } else {
            const err = document.getElementById('login-error');
            err.textContent = result.message;
            err.classList.remove('hidden');
        }
    });
}

function showRegisterModal() {
    closeModal('login-modal');
    const modal = document.createElement('div');
    modal.id = 'register-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl mx-4">
            <div class="flex justify-between items-center mb-6">
                <h2 class="text-2xl font-bold text-[#006591]">Daftar Akun</h2>
                <button onclick="closeModal('register-modal')" class="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            <form id="register-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">Nama Lengkap</label>
                    <input type="text" name="nama_lengkap" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591]" placeholder="Nama Anda">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">Email</label>
                    <input type="email" name="email" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591]" placeholder="email@contoh.com">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">Password</label>
                    <input type="password" name="password" required minlength="6" class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591]" placeholder="Min. 6 karakter">
                </div>
                <div>
                    <label class="block text-sm font-semibold text-gray-600 mb-1">No. Telepon</label>
                    <input type="tel" name="phone" class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-[#006591]" placeholder="+62 8xx xxxx xxxx">
                </div>
                <div id="register-error" class="text-red-500 text-sm hidden"></div>
                <button type="submit" class="w-full bg-[#006591] text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity">Daftar</button>
            </form>
        </div>
    `;
    document.body.appendChild(modal);

    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = new FormData(e.target);
        const result = await api.post('auth.php?action=register', {
            nama_lengkap: form.get('nama_lengkap'),
            email: form.get('email'),
            password: form.get('password'),
            phone: form.get('phone')
        });
        if (result.success) {
            currentUser = result.data;
            closeModal('register-modal');
            updateAuthUI(true);
            updateLoginPageState();
            showNotification('Registrasi berhasil! Selamat datang.', 'success');
        } else {
            const err = document.getElementById('register-error');
            err.textContent = result.message;
            err.classList.remove('hidden');
        }
    });
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.remove();
}

// ============================================================
// Notifications
// ============================================================
function showNotification(message, type = 'info') {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        info: 'bg-blue-500',
        warning: 'bg-yellow-500'
    };
    const toast = document.createElement('div');
    toast.className = `fixed top-24 right-4 z-[200] ${colors[type]} text-white px-6 py-3 rounded-xl shadow-lg font-medium text-sm transition-all transform translate-x-full`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    requestAnimationFrame(() => {
        toast.classList.remove('translate-x-full');
        toast.classList.add('translate-x-0');
    });
    
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================================
// Utility: Format Currency
// ============================================================
function formatRupiah(amount) {
    return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

// ============================================================
// Mobile Menu Toggle
// ============================================================
function initMobileMenu() {
    const nav = document.querySelector('nav');
    if (!nav) return;
    
    // Create mobile hamburger button if not exists
    const existingBurger = nav.querySelector('.mobile-menu-btn');
    if (existingBurger) return;
    
    const desktopLinks = nav.querySelector('.hidden.md\\:flex');
    if (!desktopLinks) return;
    
    const burger = document.createElement('button');
    burger.className = 'mobile-menu-btn md:hidden material-symbols-outlined text-[#3e4850] p-2';
    burger.textContent = 'menu';
    burger.addEventListener('click', () => {
        const mobileMenu = document.getElementById('mobile-nav');
        if (mobileMenu) {
            mobileMenu.classList.toggle('hidden');
        } else {
            const menu = document.createElement('div');
            menu.id = 'mobile-nav';
            menu.className = 'fixed top-20 left-0 w-full bg-white shadow-lg z-40 p-6 space-y-4 md:hidden';
            menu.innerHTML = `
                <a href="beranda.html" class="block py-2 text-[#3e4850] hover:text-[#006591] font-medium">Beranda</a>
                <a href="destinasi.html" class="block py-2 text-[#3e4850] hover:text-[#006591] font-medium">Destinasi</a>
                <a href="paket-trip.html" class="block py-2 text-[#3e4850] hover:text-[#006591] font-medium">Paket Trip</a>
                <a href="cari-guide.html" class="block py-2 text-[#3e4850] hover:text-[#006591] font-medium">Tour Guide</a>
                <a href="profil.html" class="block py-2 text-[#006591] font-bold">Profil Saya</a>
            `;
            document.body.appendChild(menu);
        }
    });
    
    const navContainer = nav.querySelector('div');
    if (navContainer) navContainer.insertBefore(burger, navContainer.children[1]);
}

// ============================================================
// Booking Modal (shared across pages) - with billing view
// ============================================================
function showBookingModal(options = {}) {
    const { guideId, packageId, guideName, packageName, basePrice } = options;
    
    const modal = document.createElement('div');
    modal.id = 'booking-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl w-full max-w-lg shadow-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <!-- Header -->
            <div class="bg-gradient-to-r from-[#006591] to-[#0ea5e9] p-6 rounded-t-2xl text-white">
                <div class="flex justify-between items-start">
                    <div>
                        <h2 class="text-xl font-bold">Formulir Pemesanan</h2>
                        ${packageName ? `<p class="text-sm opacity-90 mt-1">📦 ${packageName}</p>` : ''}
                        ${guideName ? `<p class="text-sm opacity-90 mt-1">👤 ${guideName}</p>` : ''}
                    </div>
                    <button onclick="closeModal('booking-modal')" class="text-white/80 hover:text-white text-2xl leading-none">&times;</button>
                </div>
            </div>
            <form id="booking-form" class="p-6 space-y-4">
                <input type="hidden" name="guide_id" value="${guideId || ''}">
                <input type="hidden" name="package_id" value="${packageId || ''}">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Tanggal Mulai</label>
                        <input type="date" name="tanggal_mulai" required class="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Tanggal Selesai</label>
                        <input type="date" name="tanggal_selesai" required class="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent text-sm">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Jumlah Peserta</label>
                    <input type="number" name="jumlah_peserta" value="1" min="1" max="20" required class="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Catatan (opsional)</label>
                    <textarea name="catatan" rows="2" class="w-full border border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-[#006591] focus:border-transparent text-sm" placeholder="Permintaan khusus..."></textarea>
                </div>
                
                <!-- Billing Section -->
                <div id="billing-section" class="hidden">
                    <div class="bg-gradient-to-b from-gray-50 to-white rounded-xl border border-gray-200 overflow-hidden">
                        <div class="bg-[#006591]/5 px-5 py-3 border-b border-gray-200">
                            <h4 class="font-bold text-[#006591] flex items-center gap-2">
                                <span class="material-symbols-outlined text-lg">receipt_long</span>
                                Rincian Tagihan
                            </h4>
                        </div>
                        <div id="billing-details" class="px-5 py-4 space-y-2 text-sm"></div>
                    </div>
                </div>
                
                <button type="button" id="calc-price-btn" class="w-full border-2 border-[#006591] text-[#006591] py-3 rounded-xl font-semibold hover:bg-[#006591] hover:text-white transition-all flex items-center justify-center gap-2">
                    <span class="material-symbols-outlined text-lg">calculate</span>
                    Hitung Harga
                </button>
                <button type="submit" id="confirm-booking-btn" class="w-full bg-[#855300] text-white py-3.5 rounded-xl font-bold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 hidden">
                    <span class="material-symbols-outlined text-lg">check_circle</span>
                    Konfirmasi & Bayar
                </button>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal('booking-modal'); });

    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    modal.querySelectorAll('input[type="date"]').forEach(input => input.min = today);

    // Calculate price button
    document.getElementById('calc-price-btn').addEventListener('click', () => calculateBookingPrice());

    // Auto-calc when dates/peserta change
    modal.querySelectorAll('input[name="tanggal_mulai"], input[name="tanggal_selesai"], input[name="jumlah_peserta"]').forEach(input => {
        input.addEventListener('change', () => {
            const fd = new FormData(document.getElementById('booking-form'));
            if (fd.get('tanggal_mulai') && fd.get('tanggal_selesai')) {
                calculateBookingPrice();
            }
        });
    });

    document.getElementById('booking-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!currentUser) {
            closeModal('booking-modal');
            showLoginModal();
            return;
        }
        
        const submitBtn = document.getElementById('confirm-booking-btn');
        submitBtn.innerHTML = '<span class="animate-pulse">Memproses...</span>';
        submitBtn.disabled = true;
        
        const form = new FormData(e.target);
        const result = await api.post('bookings.php?action=create', {
            guide_id: form.get('guide_id') || null,
            package_id: form.get('package_id') || null,
            tanggal_mulai: form.get('tanggal_mulai'),
            tanggal_selesai: form.get('tanggal_selesai'),
            jumlah_peserta: form.get('jumlah_peserta'),
            catatan: form.get('catatan')
        });
        if (result.success) {
            closeModal('booking-modal');
            showBookingSuccess(result.data);
        } else {
            submitBtn.innerHTML = '<span class="material-symbols-outlined text-lg">check_circle</span> Konfirmasi & Bayar';
            submitBtn.disabled = false;
            showNotification(result.message, 'error');
        }
    });
}

function showBookingSuccess(data) {
    const modal = document.createElement('div');
    modal.id = 'booking-success-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl mx-4 text-center">
            <div class="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <span class="material-symbols-outlined text-green-600 text-4xl" style="font-variation-settings: 'FILL' 1;">check_circle</span>
            </div>
            <h2 class="text-2xl font-bold text-gray-900 mb-2">Pemesanan Berhasil!</h2>
            <p class="text-gray-500 mb-6">Kode booking Anda:</p>
            <div class="bg-[#006591]/10 rounded-xl px-6 py-4 mb-6">
                <span class="text-2xl font-bold text-[#006591] tracking-widest">${data.booking_code}</span>
            </div>
            <p class="text-sm text-gray-500 mb-2">Total: <strong class="text-[#006591]">${data.total_display}</strong></p>
            <p class="text-xs text-gray-400 mb-6">Simpan kode ini untuk referensi pembayaran</p>
            <button onclick="closeModal('booking-success-modal')" class="w-full bg-[#006591] text-white py-3 rounded-xl font-semibold hover:opacity-90">Tutup</button>
        </div>
    `;
    document.body.appendChild(modal);
}

async function calculateBookingPrice() {
    const form = document.getElementById('booking-form');
    if (!form) return;
    const fd = new FormData(form);
    
    if (!fd.get('tanggal_mulai') || !fd.get('tanggal_selesai')) {
        showNotification('Pilih tanggal mulai dan selesai terlebih dahulu', 'warning');
        return;
    }
    
    const calcBtn = document.getElementById('calc-price-btn');
    if (calcBtn) calcBtn.innerHTML = '<span class="animate-pulse">Menghitung...</span>';
    
    const result = await api.post('calculate_price.php', {
        guide_id: fd.get('guide_id') || null,
        package_id: fd.get('package_id') || null,
        tanggal_mulai: fd.get('tanggal_mulai'),
        tanggal_selesai: fd.get('tanggal_selesai'),
        jumlah_peserta: fd.get('jumlah_peserta')
    });
    
    if (result.success) {
        const billing = document.getElementById('billing-section');
        const details = document.getElementById('billing-details');
        const r = result.data.ringkasan;
        const p = result.data.perhitungan;
        
        details.innerHTML = `
            <div class="flex justify-between text-gray-600"><span>Harga Dasar</span><span>Rp ${parseInt(p.harga_dasar).toLocaleString('id-ID')}</span></div>
            <div class="flex justify-between text-gray-600"><span>Durasi</span><span>${p.durasi_hari} hari</span></div>
            <div class="flex justify-between text-gray-600"><span>Peserta</span><span>${p.jumlah_peserta} orang</span></div>
            ${p.group_multiplier < 1 ? `<div class="flex justify-between text-green-600"><span>🎉 Diskon Grup</span><span>-${Math.round((1 - p.group_multiplier) * 100)}%</span></div>` : ''}
            <div class="border-t border-dashed border-gray-200 my-2"></div>
            <div class="flex justify-between"><span>Subtotal</span><span>${r.subtotal_display}</span></div>
            ${p.seasonal_surcharge > 0 ? `<div class="flex justify-between text-orange-600"><span>🌴 Musim Puncak (+20%)</span><span>+${r.surcharge_display}</span></div>` : ''}
            ${p.diskon_total > 0 ? `<div class="flex justify-between text-green-600"><span>🏷️ Diskon</span><span>${r.diskon_display}</span></div>` : ''}
            <div class="flex justify-between text-gray-500"><span>Platform Fee (10%)</span><span>${r.fee_display}</span></div>
            <div class="border-t-2 border-[#006591]/20 my-2"></div>
            <div class="flex justify-between font-bold text-lg"><span>Total Bayar</span><span class="text-[#006591]">${r.total_display}</span></div>
        `;
        billing.classList.remove('hidden');
        
        // Show confirm button, hide calc button
        if (calcBtn) calcBtn.classList.add('hidden');
        document.getElementById('confirm-booking-btn')?.classList.remove('hidden');
    } else {
        showNotification(result.message || 'Gagal menghitung harga', 'error');
        if (calcBtn) calcBtn.innerHTML = '<span class="material-symbols-outlined text-lg">calculate</span> Hitung Harga';
    }
}

// ============================================================
// Init on DOM Ready
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initMobileMenu();
    initLoginPage();
    checkAuth();
    
    // Profile button click → login or profile page
    document.querySelectorAll('nav .flex.items-center.gap-2').forEach(btn => {
        if (btn.textContent.includes('Profile') || btn.textContent.includes('Masuk')) {
            btn.style.cursor = 'pointer';
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                if (currentUser) {
                    window.location.href = 'profil.html';
                } else {
                    showLoginModal();
                }
            });
        }
    });
});
