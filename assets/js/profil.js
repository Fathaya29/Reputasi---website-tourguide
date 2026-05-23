/**
 * TourGuide ID - Profil Saya Page Functions
 * Dynamically renders profile based on user role
 */
document.addEventListener('DOMContentLoaded', () => {
    loadProfileData();
});

async function loadProfileData() {
    const result = await api.get('profile.php');
    if (result.success && result.data) {
        const user = result.data;
        renderProfile(user);
        initProfileForm(user);
        initLogout();
    } else {
        window.location.href = 'index.html';
    }
}

function renderProfile(user) {
    const main = document.querySelector('main');
    if (!main) return;

    // Clear hardcoded content
    main.innerHTML = '';

    const isGuide = user.role === 'guide';
    const isAdmin = user.role === 'admin';
    const memberLabel = (user.membership_level || 'basic').charAt(0).toUpperCase() + (user.membership_level || 'basic').slice(1);

    main.innerHTML = `
    <!-- User Header -->
    <div class="relative mb-12">
        <div class="h-48 md:h-64 w-full rounded-xl overflow-hidden shadow-sm bg-gradient-to-r from-[#006591] to-[#0ea5e9]"></div>
        <div class="absolute -bottom-16 left-margin-mobile md:left-margin-desktop flex items-end gap-6">
            <div class="relative">
                <div class="w-32 h-32 rounded-full border-4 border-white shadow-lg bg-surface-container flex items-center justify-center text-5xl font-bold text-primary">
                    ${user.nama_lengkap ? user.nama_lengkap.charAt(0).toUpperCase() : '?'}
                </div>
            </div>
            <div class="mb-4">
                <h1 class="text-headline-lg font-headline-lg text-on-surface" id="profile-name">${user.nama_lengkap || 'User'}</h1>
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="bg-primary-container/20 text-primary px-3 py-1 rounded-full text-label-md font-label-md flex items-center gap-1">
                        <span class="material-symbols-outlined text-sm" style="font-variation-settings: 'FILL' 1;">person</span>
                        ${isAdmin ? 'Administrator' : isGuide ? 'Tour Guide' : memberLabel + ' Member'}
                    </span>
                    <span class="text-on-surface-variant text-body-sm">${user.email || ''}</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Dashboard Layout -->
    <div class="grid grid-cols-1 md:grid-cols-12 gap-gutter-desktop mt-24">
        <!-- Left Column -->
        <div class="md:col-span-4 space-y-gutter-desktop">
            <!-- Navigation -->
            <div class="bg-white rounded-xl p-6 shadow-sm border border-outline-variant/30">
                <h3 class="text-label-md font-label-md text-on-surface-variant mb-4 uppercase tracking-wider">Navigasi Akun</h3>
                <div class="space-y-2">
                    <button class="w-full flex items-center justify-between p-3 rounded-lg bg-surface-container-low text-primary font-bold transition-all" data-section="dashboard">
                        <div class="flex items-center gap-3"><span class="material-symbols-outlined">dashboard</span><span class="font-body-md">Dashboard</span></div>
                        <span class="material-symbols-outlined">chevron_right</span>
                    </button>
                    <button class="w-full flex items-center justify-between p-3 rounded-lg text-on-surface-variant hover:bg-surface-container-low transition-all" data-section="settings">
                        <div class="flex items-center gap-3"><span class="material-symbols-outlined">settings</span><span class="font-body-md">Pengaturan Profil</span></div>
                        <span class="material-symbols-outlined">chevron_right</span>
                    </button>
                    ${!isGuide && !isAdmin ? `
                    <button class="w-full flex items-center justify-between p-3 rounded-lg text-on-surface-variant hover:bg-surface-container-low transition-all" data-section="apply-guide">
                        <div class="flex items-center gap-3"><span class="material-symbols-outlined">badge</span><span class="font-body-md">Daftar Jadi Guide</span></div>
                        <span class="material-symbols-outlined">chevron_right</span>
                    </button>` : ''}
                    ${isAdmin ? `
                    <button class="w-full flex items-center justify-between p-3 rounded-lg text-on-surface-variant hover:bg-surface-container-low transition-all" onclick="window.location.href='admin.html'">
                        <div class="flex items-center gap-3"><span class="material-symbols-outlined">admin_panel_settings</span><span class="font-body-md">Panel Admin</span></div>
                        <span class="material-symbols-outlined">chevron_right</span>
                    </button>` : ''}
                    <button id="logout-btn" class="w-full flex items-center justify-between p-3 rounded-lg text-error hover:bg-error-container/20 transition-all">
                        <div class="flex items-center gap-3"><span class="material-symbols-outlined">logout</span><span class="font-body-md">Keluar</span></div>
                        <span class="material-symbols-outlined">chevron_right</span>
                    </button>
                </div>
            </div>

            <!-- Points Card -->
            <div class="bg-primary text-on-primary rounded-xl p-6 shadow-md relative overflow-hidden">
                <div class="relative z-10">
                    <h3 class="text-headline-md font-headline-md mb-2">Points: ${user.points || 0}</h3>
                    <p class="text-body-sm opacity-90 mb-4">${memberLabel} Member</p>
                    <div class="w-full bg-white/20 h-2 rounded-full mb-6">
                        <div class="bg-secondary-container h-2 rounded-full" style="width: ${Math.min(100, (user.points || 0) / 30)}%"></div>
                    </div>
                </div>
                <span class="material-symbols-outlined absolute -right-8 -bottom-8 text-[120px] opacity-10">rocket_launch</span>
            </div>
        </div>

        <!-- Right Column -->
        <div class="md:col-span-8 space-y-gutter-desktop">
            <!-- Dashboard Section -->
            <div id="section-dashboard">
                <section>
                    <div class="flex justify-between items-end mb-6">
                        <div>
                            <h2 class="text-headline-md font-headline-md text-on-surface">Ringkasan</h2>
                            <p class="text-body-sm text-on-surface-variant">Informasi akun Anda</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                        <div class="bg-white rounded-xl p-6 shadow-sm border border-outline-variant/30 text-center">
                            <span class="material-symbols-outlined text-primary text-3xl mb-2">confirmation_number</span>
                            <p class="text-headline-md font-bold text-primary">${user.total_bookings || 0}</p>
                            <p class="text-body-sm text-on-surface-variant">Total Pesanan</p>
                        </div>
                        <div class="bg-white rounded-xl p-6 shadow-sm border border-outline-variant/30 text-center">
                            <span class="material-symbols-outlined text-error text-3xl mb-2">favorite</span>
                            <p class="text-headline-md font-bold text-error">${user.total_wishlist || 0}</p>
                            <p class="text-body-sm text-on-surface-variant">Wishlist</p>
                        </div>
                        <div class="bg-white rounded-xl p-6 shadow-sm border border-outline-variant/30 text-center">
                            <span class="material-symbols-outlined text-secondary text-3xl mb-2">star</span>
                            <p class="text-headline-md font-bold text-secondary">${user.points || 0}</p>
                            <p class="text-body-sm text-on-surface-variant">Poin</p>
                        </div>
                    </div>
                    <div id="user-bookings" class="bg-white rounded-xl p-6 shadow-sm border border-outline-variant/30">
                        <h3 class="text-headline-md font-headline-md mb-4">Riwayat Pesanan</h3>
                        <p class="text-on-surface-variant text-body-sm">Memuat...</p>
                    </div>
                </section>
            </div>

            <!-- Settings Section (hidden initially) -->
            <div id="section-settings" class="hidden">
                <section class="bg-white rounded-xl p-8 shadow-sm border border-outline-variant/30">
                    <h2 class="text-headline-md font-headline-md text-on-surface mb-8">Informasi Personal</h2>
                    <form id="profile-form" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Nama Lengkap</label>
                            <input name="nama_lengkap" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary focus:border-primary transition-all outline-none" type="text" value="${user.nama_lengkap || ''}">
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Alamat Email</label>
                            <input class="w-full bg-surface-container border border-outline-variant rounded-lg p-3 outline-none text-on-surface-variant cursor-not-allowed" type="email" value="${user.email || ''}" disabled>
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Nomor Telepon</label>
                            <input name="phone" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary focus:border-primary transition-all outline-none" type="tel" value="${user.phone || ''}">
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Bahasa Preferensi</label>
                            <select name="bahasa_preferensi" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary focus:border-primary transition-all outline-none">
                                <option value="id" ${user.bahasa_preferensi === 'id' ? 'selected' : ''}>Bahasa Indonesia</option>
                                <option value="en" ${user.bahasa_preferensi === 'en' ? 'selected' : ''}>English</option>
                            </select>
                        </div>
                        <div class="md:col-span-2 flex justify-end gap-4 mt-4">
                            <button class="px-6 py-2 border border-outline text-on-surface-variant rounded-lg font-label-md hover:bg-surface-container-low" type="button">Batal</button>
                            <button class="px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md hover:bg-primary/90" type="submit">Simpan Perubahan</button>
                        </div>
                    </form>
                </section>
            </div>

            <!-- Apply Guide Section (hidden initially) -->
            ${!isGuide && !isAdmin ? `
            <div id="section-apply-guide" class="hidden">
                <section class="bg-white rounded-xl p-8 shadow-sm border border-outline-variant/30">
                    <h2 class="text-headline-md font-headline-md text-on-surface mb-2">Daftar Sebagai Tour Guide</h2>
                    <p class="text-body-sm text-on-surface-variant mb-8">Isi formulir di bawah untuk mendaftar sebagai tour guide profesional. Pendaftaran akan diverifikasi oleh admin.</p>
                    <form id="guide-apply-form" class="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Nama Lengkap</label>
                            <input name="nama_lengkap" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary outline-none" type="text" value="${user.nama_lengkap || ''}" required>
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">WhatsApp</label>
                            <input name="whatsapp" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary outline-none" type="tel" placeholder="+62 812 xxxx xxxx" required>
                        </div>
                        <div class="space-y-2 md:col-span-2">
                            <label class="text-label-md text-on-surface-variant">Alamat</label>
                            <input name="alamat" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary outline-none" type="text" placeholder="Alamat lengkap" required>
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Kota / Destinasi Spesialisasi</label>
                            <input name="destinasi_spesialisasi" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary outline-none" type="text" placeholder="e.g. Bali, Yogyakarta" required>
                        </div>
                        <div class="space-y-2">
                            <label class="text-label-md text-on-surface-variant">Tarif Harian (Rp)</label>
                            <input name="daily_rate" class="w-full bg-white border border-outline-variant rounded-lg p-3 focus:ring-2 focus:ring-primary outline-none" type="number" value="500000" min="100000">
                        </div>
                        <div class="md:col-span-2 flex justify-end gap-4 mt-4">
                            <button class="px-8 py-3 bg-primary text-on-primary rounded-xl font-label-md hover:bg-primary/90 transition-all" type="submit">Kirim Pendaftaran</button>
                        </div>
                    </form>
                </section>
            </div>` : ''}
        </div>
    </div>
    `;

    // Load bookings
    loadUserBookings();

    // Section navigation
    document.querySelectorAll('[data-section]').forEach(btn => {
        btn.addEventListener('click', () => {
            const section = btn.dataset.section;
            document.querySelectorAll('[id^="section-"]').forEach(s => s.classList.add('hidden'));
            const target = document.getElementById('section-' + section);
            if (target) target.classList.remove('hidden');

            document.querySelectorAll('[data-section]').forEach(b => {
                b.classList.remove('bg-surface-container-low', 'text-primary', 'font-bold');
                b.classList.add('text-on-surface-variant');
            });
            btn.classList.add('bg-surface-container-low', 'text-primary', 'font-bold');
            btn.classList.remove('text-on-surface-variant');
        });
    });

    // Guide apply form
    const guideForm = document.getElementById('guide-apply-form');
    if (guideForm) {
        guideForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(guideForm);
            const result = await api.post('guides.php?action=register', {
                nama_lengkap: fd.get('nama_lengkap'),
                whatsapp: fd.get('whatsapp'),
                alamat: fd.get('alamat'),
                destinasi_spesialisasi: fd.get('destinasi_spesialisasi'),
                daily_rate: fd.get('daily_rate')
            });
            if (result.success) {
                showNotification('Pendaftaran berhasil! Menunggu verifikasi admin.', 'success');
                guideForm.reset();
            } else {
                showNotification(result.message || 'Gagal mendaftar', 'error');
            }
        });
    }
}

async function loadUserBookings() {
    const container = document.getElementById('user-bookings');
    if (!container) return;

    const result = await api.get('bookings.php?action=user');
    if (result.success && result.data && result.data.length > 0) {
        let html = '<h3 class="text-headline-md font-headline-md mb-4">Riwayat Pesanan</h3>';
        result.data.forEach(b => {
            const statusColors = {
                pending: 'bg-yellow-100 text-yellow-800',
                confirmed: 'bg-blue-100 text-blue-800',
                ongoing: 'bg-green-100 text-green-800',
                completed: 'bg-green-200 text-green-900',
                cancelled: 'bg-red-100 text-red-800'
            };
            const statusClass = statusColors[b.status] || 'bg-gray-100 text-gray-800';
            html += `
            <div class="flex items-center justify-between py-4 border-b border-outline-variant/30 last:border-0">
                <div>
                    <p class="font-label-md text-on-surface">${b.package_name || b.guide_name || 'Custom Trip'}</p>
                    <p class="text-body-sm text-on-surface-variant">${b.booking_code} • ${b.tanggal_mulai}</p>
                </div>
                <div class="text-right">
                    <span class="px-2 py-1 rounded-full text-label-sm ${statusClass}">${b.status}</span>
                    <p class="text-label-md text-primary mt-1">Rp ${parseInt(b.total_harga).toLocaleString('id-ID')}</p>
                </div>
            </div>`;
        });
        container.innerHTML = html;
    } else {
        container.innerHTML = `
            <h3 class="text-headline-md font-headline-md mb-4">Riwayat Pesanan</h3>
            <div class="text-center py-8 text-on-surface-variant">
                <span class="material-symbols-outlined text-5xl mb-2 opacity-30">receipt_long</span>
                <p>Belum ada pesanan. Mulai petualangan Anda!</p>
                <a href="paket-trip.html" class="inline-block mt-4 px-6 py-2 bg-primary text-on-primary rounded-lg font-label-md hover:bg-primary/90">Jelajahi Paket Trip</a>
            </div>`;
    }
}

function initProfileForm(user) {
    // Wait for form to render
    setTimeout(() => {
        const form = document.getElementById('profile-form');
        if (!form) return;

        const cancelBtn = form.querySelector('button[type="button"]');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                form.reset();
                showNotification('Perubahan dibatalkan', 'info');
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const result = await api.post('profile.php?action=update', {
                nama_lengkap: fd.get('nama_lengkap'),
                phone: fd.get('phone'),
                bahasa_preferensi: fd.get('bahasa_preferensi')
            });
            if (result.success) {
                showNotification('Profil berhasil diperbarui!', 'success');
                const nameEl = document.getElementById('profile-name');
                if (nameEl) nameEl.textContent = fd.get('nama_lengkap');
            } else {
                showNotification('Gagal menyimpan', 'error');
            }
        });
    }, 100);
}

function initLogout() {
    setTimeout(() => {
        const btn = document.getElementById('logout-btn');
        if (btn) {
            btn.addEventListener('click', async () => {
                await api.get('auth.php?action=logout');
                currentUser = null;
                showNotification('Berhasil keluar', 'success');
                setTimeout(() => window.location.href = 'index.html', 500);
            });
        }
    }, 100);
}
