/**
 * TourGuide ID - Admin Dashboard Functions
 */

document.addEventListener('DOMContentLoaded', async () => {
    // Explicitly check auth status before initializing
    const result = await api.get('auth.php?action=check');
    if (!result.success || !result.logged_in || result.data.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }
    
    // Set global currentUser for other functions
    window.currentUser = result.data;

    initAdminNav();
    loadDashboardStats();
    initLogout();

    // Init Sales Date
    const today = new Date().toISOString().split('T')[0];
    const salesDateInput = document.getElementById('sales-date');
    if (salesDateInput) {
        salesDateInput.value = today;
        salesDateInput.addEventListener('change', () => loadSalesData(salesDateInput.value));
    }
});

function initAdminNav() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.admin-section');
    const headerTitle = document.getElementById('header-title');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = link.dataset.target;
            
            // Update active state
            navLinks.forEach(l => {
                l.classList.remove('bg-primary-container', 'text-on-primary-container', 'font-bold');
                l.classList.add('text-on-surface-variant', 'hover:bg-surface-container-high', 'font-medium');
                const icon = l.querySelector('.material-symbols-outlined');
                if (icon) icon.style.fontVariationSettings = "'FILL' 0";
            });
            
            link.classList.add('bg-primary-container', 'text-on-primary-container', 'font-bold');
            link.classList.remove('text-on-surface-variant', 'hover:bg-surface-container-high', 'font-medium');
            const icon = link.querySelector('.material-symbols-outlined');
            if (icon) icon.style.fontVariationSettings = "'FILL' 1";
            
            // Update header title
            const label = link.querySelector('span:not(.material-symbols-outlined)')?.textContent.trim();
            if (headerTitle) headerTitle.textContent = label;

            // Show section
            sections.forEach(s => s.classList.add('hidden'));
            document.getElementById(`section-${target}`)?.classList.remove('hidden');

            // Load specific data based on section
            if (target === 'dashboard') loadDashboardStats();
            if (target === 'guides') loadPendingGuides();
            if (target === 'packages') loadAdminPackages();
            if (target === 'sales') {
                const dateVal = document.getElementById('sales-date').value;
                loadSalesData(dateVal);
            }
        });
    });
}

// --- DASHBOARD ---

async function loadDashboardStats() {
    const result = await api.get('admin.php?action=stats');
    if (result.success && result.data) {
        const d = result.data;
        const grid = document.getElementById('stats-grid');
        if (grid) {
            grid.innerHTML = `
                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                    <div><p class="text-gray-500 text-sm font-semibold uppercase tracking-wider mb-1">Total Users</p><p class="text-3xl font-bold text-gray-800">${d.total_users}</p></div>
                    <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined text-3xl">groups</span></div>
                </div>
                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                    <div><p class="text-gray-500 text-sm font-semibold uppercase tracking-wider mb-1">Total Guides</p><p class="text-3xl font-bold text-gray-800">${d.total_guides}</p></div>
                    <div class="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined text-3xl">badge</span></div>
                </div>
                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                    <div><p class="text-gray-500 text-sm font-semibold uppercase tracking-wider mb-1">Active Bookings</p><p class="text-3xl font-bold text-gray-800">${d.active_bookings}</p></div>
                    <div class="w-12 h-12 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined text-3xl">airplane_ticket</span></div>
                </div>
                <div class="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
                    <div><p class="text-gray-500 text-sm font-semibold uppercase tracking-wider mb-1">Pendapatan Bulan Ini</p><p class="text-xl font-bold text-[#006591]">${d.monthly_revenue_display}</p></div>
                    <div class="w-12 h-12 bg-[#006591]/10 text-[#006591] rounded-xl flex items-center justify-center"><span class="material-symbols-outlined text-3xl">payments</span></div>
                </div>
            `;
        }
        loadRecentActivities();
    }
}

async function loadRecentActivities() {
    const result = await api.get('admin.php?action=recent_activities');
    const tbody = document.querySelector('#recent-activities tbody');
    if (!tbody) return;

    if (result.success && result.data.length > 0) {
        let html = '';
        result.data.forEach(a => {
            const date = new Date(a.created_at).toLocaleString('id-ID');
            html += `
                <tr class="hover:bg-gray-50 transition-colors">
                    <td class="p-4 flex items-center gap-3">
                        <div class="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-600 font-bold uppercase">${a.entity.substring(0, 2)}</div>
                        <span class="font-semibold text-gray-800">${a.entity}</span>
                    </td>
                    <td class="p-4 text-gray-600">${a.activity}</td>
                    <td class="p-4 text-gray-500 text-xs">${date}</td>
                    <td class="p-4 text-gray-600">${a.amount > 0 ? 'Rp ' + parseInt(a.amount).toLocaleString('id-ID') : '-'}</td>
                    <td class="p-4"><span class="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700 uppercase font-semibold">${a.status}</span></td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    } else {
        tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center text-gray-500">Tidak ada aktivitas terbaru.</td></tr>';
    }
}

// --- GUIDES VERIFICATION ---

async function loadPendingGuides() {
    const container = document.getElementById('pending-guides-list');
    if (!container) return;
    
    container.innerHTML = '<div class="text-center text-gray-500 py-8">Memuat data...</div>';
    const result = await api.get('admin.php?action=pending_guides');
    
    if (result.success && result.data.length > 0) {
        let html = '';
        result.data.forEach(g => {
            html += `
                <div class="bg-white border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div class="flex items-center gap-4">
                        <div class="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-2xl font-bold uppercase shadow-inner">${g.nama_lengkap.charAt(0)}</div>
                        <div>
                            <h4 class="font-bold text-gray-800 text-lg">${g.nama_lengkap}</h4>
                            <div class="text-sm text-gray-500 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                                <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">call</span>${g.whatsapp || '-'}</span>
                                <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">location_on</span>${g.alamat || '-'}</span>
                                <span class="flex items-center gap-1 text-[#006591] font-semibold"><span class="material-symbols-outlined text-[16px]">payments</span>Rp ${parseInt(g.daily_rate).toLocaleString('id-ID')}/hari</span>
                            </div>
                        </div>
                    </div>
                    <div class="flex gap-2 w-full md:w-auto">
                        <button onclick="verifyGuide(${g.id}, 'approve')" class="flex-1 md:flex-none px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors shadow-sm flex items-center justify-center gap-1">
                            <span class="material-symbols-outlined text-[18px]">check_circle</span> Setujui
                        </button>
                        <button onclick="verifyGuide(${g.id}, 'reject')" class="flex-1 md:flex-none px-4 py-2 bg-red-100 text-red-700 rounded-lg font-semibold hover:bg-red-200 transition-colors flex items-center justify-center gap-1">
                            <span class="material-symbols-outlined text-[18px]">cancel</span> Tolak
                        </button>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    } else {
        container.innerHTML = `
            <div class="text-center text-gray-500 py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                <span class="material-symbols-outlined text-5xl mb-2 opacity-30">check_circle</span>
                <p>Tidak ada pendaftaran guide yang menunggu verifikasi.</p>
            </div>`;
    }
}

async function verifyGuide(guideId, action) {
    if (!confirm(`Apakah Anda yakin ingin ${action === 'approve' ? 'MENYETUJUI' : 'MENOLAK'} guide ini?`)) return;
    
    const endpoint = action === 'approve' ? 'approve_guide' : 'reject_guide';
    const result = await api.post(`admin.php?action=${endpoint}`, { guide_id: guideId });
    
    if (result.success) {
        showNotification(result.message, 'success');
        loadPendingGuides();
    } else {
        showNotification(result.message, 'error');
    }
}

// --- PACKAGE MANAGEMENT ---

async function loadAdminPackages() {
    const container = document.getElementById('admin-packages-list');
    if (!container) return;
    
    container.innerHTML = '<div class="col-span-full text-center text-gray-500 py-8">Memuat paket...</div>';
    const result = await api.get('packages.php');
    
    if (result.success && result.data.length > 0) {
        let html = '';
        result.data.forEach(p => {
            html += `
                <div class="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
                    <div class="h-40 bg-gray-200 relative">
                        <img src="${p.image_url || 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&q=80&w=400'}" class="w-full h-full object-cover">
                        <div class="absolute top-2 left-2 bg-black/50 backdrop-blur-sm text-white px-2 py-1 rounded text-xs font-bold uppercase">${p.kategori}</div>
                        <div class="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-[#006591] px-2 py-1 rounded text-xs font-bold">${p.durasi_hari} Hari</div>
                    </div>
                    <div class="p-4 flex-1 flex flex-col">
                        <h4 class="font-bold text-gray-800 text-lg mb-1 leading-tight line-clamp-1">${p.nama}</h4>
                        <p class="text-[#006591] font-bold text-lg mb-3">Rp ${parseInt(p.harga_dasar).toLocaleString('id-ID')}</p>
                        <p class="text-gray-500 text-xs mb-4 line-clamp-2 flex-1">${p.deskripsi}</p>
                        <div class="flex gap-2 pt-3 border-t border-gray-100 mt-auto">
                            <button onclick='editPackage(${JSON.stringify(p).replace(/'/g, "&#39;")})' class="flex-1 bg-blue-50 text-blue-700 py-2 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-colors">Edit</button>
                            <button onclick="deletePackage(${p.id})" class="bg-red-50 text-red-700 px-3 py-2 rounded-lg hover:bg-red-100 transition-colors" title="Hapus"><span class="material-symbols-outlined text-[20px]">delete</span></button>
                        </div>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    } else {
        container.innerHTML = '<div class="col-span-full text-center text-gray-500 py-12">Belum ada paket trip.</div>';
    }
}

function showPackageModal(pkg = null) {
    const isEdit = !!pkg;
    const modalId = 'package-modal';
    const existing = document.getElementById(modalId);
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm';
    
    // We fetch destinations and guides for select options
    Promise.all([
        api.get('destinations.php'),
        api.get('guides.php')
    ]).then(([destRes, guideRes]) => {
        let destOptions = '<option value="">Pilih Destinasi</option>';
        if (destRes.success && destRes.data) {
            destRes.data.forEach(d => {
                const selected = pkg && pkg.destination_id == d.id ? 'selected' : '';
                destOptions += `<option value="${d.id}" ${selected}>${d.nama}</option>`;
            });
        }
        
        let guideOptions = '<option value="">Pilih Guide</option>';
        if (guideRes.success && guideRes.data) {
            guideRes.data.forEach(g => {
                const selected = pkg && pkg.guide_id == g.id ? 'selected' : '';
                guideOptions += `<option value="${g.id}" ${selected}>${g.nama_lengkap}</option>`;
            });
        }

        modal.innerHTML = `
            <div class="bg-white rounded-2xl w-full max-w-2xl shadow-2xl mx-4 max-h-[90vh] overflow-y-auto">
                <div class="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 sticky top-0 z-10">
                    <h2 class="text-xl font-bold text-[#006591] flex items-center gap-2"><span class="material-symbols-outlined">luggage</span> ${isEdit ? 'Edit Paket Trip' : 'Tambah Paket Trip Baru'}</h2>
                    <button onclick="closeModal('${modalId}')" class="text-gray-400 hover:text-gray-600"><span class="material-symbols-outlined text-2xl">close</span></button>
                </div>
                <form id="package-form" class="p-6 space-y-4">
                    ${isEdit ? `<input type="hidden" name="id" value="${pkg.id}">` : ''}
                    <div>
                        <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Nama Paket</label>
                        <input type="text" name="nama" value="${pkg ? pkg.nama : ''}" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary focus:border-transparent">
                    </div>
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Harga Dasar (Rp)</label>
                            <input type="number" name="harga_dasar" value="${pkg ? parseInt(pkg.harga_dasar) : ''}" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Durasi (Hari)</label>
                            <input type="number" name="durasi_hari" value="${pkg ? pkg.durasi_hari : '1'}" min="1" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">
                        </div>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Kategori</label>
                            <select name="kategori" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">
                                <option value="alam" ${pkg && pkg.kategori === 'alam' ? 'selected' : ''}>Alam</option>
                                <option value="budaya" ${pkg && pkg.kategori === 'budaya' ? 'selected' : ''}>Budaya</option>
                                <option value="kuliner" ${pkg && pkg.kategori === 'kuliner' ? 'selected' : ''}>Kuliner</option>
                                <option value="petualangan" ${pkg && pkg.kategori === 'petualangan' ? 'selected' : ''}>Petualangan</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Destinasi Terkait</label>
                            <select name="destination_id" class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">
                                ${destOptions}
                            </select>
                        </div>
                        <div>
                            <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Guide Tetap (Opsional)</label>
                            <select name="guide_id" class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">
                                ${guideOptions}
                            </select>
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">URL Gambar</label>
                        <input type="text" name="image_url" value="${pkg ? pkg.image_url : ''}" class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary" placeholder="https://...">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-gray-500 mb-1 uppercase">Deskripsi</label>
                        <textarea name="deskripsi" rows="3" required class="w-full border border-gray-300 rounded-xl p-3 focus:ring-2 focus:ring-primary">${pkg ? pkg.deskripsi : ''}</textarea>
                    </div>
                    <div class="pt-4 border-t border-gray-100 flex justify-end gap-3">
                        <button type="button" onclick="closeModal('${modalId}')" class="px-5 py-2.5 text-gray-600 font-semibold hover:bg-gray-100 rounded-xl transition-colors">Batal</button>
                        <button type="submit" class="px-6 py-2.5 bg-[#006591] text-white font-bold rounded-xl hover:opacity-90 transition-opacity flex items-center gap-2">
                            <span class="material-symbols-outlined text-[18px]">save</span> ${isEdit ? 'Simpan Perubahan' : 'Tambah Paket'}
                        </button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);

        document.getElementById('package-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = e.target.querySelector('button[type="submit"]');
            btn.innerHTML = 'Menyimpan...';
            btn.disabled = true;

            const fd = new FormData(e.target);
            const data = Object.fromEntries(fd.entries());
            
            const endpoint = isEdit ? 'admin.php?action=update_package' : 'admin.php?action=add_package';
            const result = await api.post(endpoint, data);
            
            if (result.success) {
                showNotification(result.message, 'success');
                closeModal(modalId);
                loadAdminPackages();
            } else {
                showNotification(result.message, 'error');
                btn.innerHTML = `<span class="material-symbols-outlined text-[18px]">save</span> ${isEdit ? 'Simpan Perubahan' : 'Tambah Paket'}`;
                btn.disabled = false;
            }
        });
    });
}

function editPackage(pkg) {
    showPackageModal(pkg);
}

async function deletePackage(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus paket ini? Paket yang dihapus tidak akan tampil lagi.')) return;
    
    const result = await api.post('admin.php?action=delete_package', { id });
    if (result.success) {
        showNotification('Paket berhasil dihapus', 'success');
        loadAdminPackages();
    } else {
        showNotification(result.message, 'error');
    }
}

// --- TICKET SALES REPORT ---

async function loadSalesData(dateStr) {
    const summaryContainer = document.getElementById('sales-summary');
    const tbody = document.querySelector('#sales-table tbody');
    if (!summaryContainer || !tbody) return;

    summaryContainer.innerHTML = '<div class="col-span-full text-center text-gray-500">Memuat data...</div>';
    tbody.innerHTML = '<tr><td colspan="7" class="p-8 text-center text-gray-500">Memuat data transaksi...</td></tr>';

    const result = await api.get(`admin.php?action=ticket_sales&tanggal=${dateStr}`);
    
    if (result.success && result.data) {
        const d = result.data;
        
        // Update Summary Cards
        summaryContainer.innerHTML = `
            <div class="bg-white p-5 rounded-xl shadow-sm border border-blue-100 flex items-center gap-4">
                <div class="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined">confirmation_number</span></div>
                <div><p class="text-xs text-gray-500 font-bold uppercase">Total Transaksi</p><p class="text-2xl font-bold text-gray-800">${d.total_tiket}</p></div>
            </div>
            <div class="bg-white p-5 rounded-xl shadow-sm border border-green-100 flex items-center gap-4">
                <div class="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined">group</span></div>
                <div><p class="text-xs text-gray-500 font-bold uppercase">Total Peserta</p><p class="text-2xl font-bold text-gray-800">${d.total_peserta}</p></div>
            </div>
            <div class="bg-white p-5 rounded-xl shadow-sm border border-orange-100 flex items-center gap-4">
                <div class="w-12 h-12 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center"><span class="material-symbols-outlined">payments</span></div>
                <div><p class="text-xs text-gray-500 font-bold uppercase">Total Pendapatan</p><p class="text-xl font-bold text-gray-800">${d.total_revenue_display}</p></div>
            </div>
        `;

        // Update Table
        if (d.bookings && d.bookings.length > 0) {
            let html = '';
            d.bookings.forEach(b => {
                const time = new Date(b.tanggal_mulai).toLocaleTimeString('id-ID', {hour: '2-digit', minute:'2-digit'});
                const statusColors = {
                    pending: 'bg-yellow-100 text-yellow-800',
                    confirmed: 'bg-blue-100 text-blue-800',
                    ongoing: 'bg-green-100 text-green-800',
                    completed: 'bg-gray-100 text-gray-800',
                    cancelled: 'bg-red-100 text-red-800'
                };
                const sc = statusColors[b.status] || 'bg-gray-100 text-gray-800';
                
                html += `
                    <tr class="hover:bg-gray-50 transition-colors">
                        <td class="px-6 py-4 text-gray-600">${time}</td>
                        <td class="px-6 py-4 font-mono text-xs font-bold text-[#006591] bg-blue-50/50">${b.booking_code}</td>
                        <td class="px-6 py-4 font-semibold text-gray-800">${b.package_name}</td>
                        <td class="px-6 py-4 text-gray-600">${b.user_name || '-'}</td>
                        <td class="px-6 py-4 text-center text-gray-800 font-bold">${b.jumlah_peserta}</td>
                        <td class="px-6 py-4 text-right text-green-700 font-bold">Rp ${parseInt(b.total_harga).toLocaleString('id-ID')}</td>
                        <td class="px-6 py-4 text-center"><span class="px-2 py-1 text-[10px] uppercase font-bold rounded-full ${sc}">${b.status}</span></td>
                    </tr>
                `;
            });
            tbody.innerHTML = html;
        } else {
            tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-gray-500">Tidak ada penjualan tiket pada tanggal ${dateStr}.</td></tr>`;
        }
    } else {
        summaryContainer.innerHTML = '<div class="col-span-full text-center text-red-500">Gagal memuat laporan penjualan.</div>';
    }
}

// --- UTILS ---

function initLogout() {
    const btn = document.getElementById('logout-btn');
    if (btn) {
        btn.addEventListener('click', async () => {
            await api.get('auth.php?action=logout');
            currentUser = null;
            showNotification('Berhasil keluar', 'success');
            setTimeout(() => window.location.href = 'index.html', 500);
        });
    }
}
