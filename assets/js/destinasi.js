/**
 * TourGuide ID - Destinasi Page Functions
 * Full dynamic API integration with filters, pagination, detail modals
 */

let allDestinations = [];
let currentPage = 1;
let totalPages = 1;

document.addEventListener('DOMContentLoaded', () => {
    loadDestinations();
    initDestinationFilters();
    initDestinationSearch();
    initMapPins();
});

function getDestGrid() {
    // Match the actual grid selector in destinasi.html
    return document.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-4') 
        || document.querySelector('.grid.grid-cols-1.sm\\:grid-cols-2.lg\\:grid-cols-3')
        || document.querySelector('section .grid');
}

async function loadDestinations(page = 1) {
    const grid = getDestGrid();
    if (!grid) return;

    grid.innerHTML = '<div class="col-span-full text-center py-10 font-bold text-on-surface-variant"><span class="material-symbols-outlined animate-spin text-3xl text-primary">progress_activity</span><p class="mt-2">Memuat destinasi...</p></div>';

    // Collect filter values
    const selects = document.querySelectorAll('.glass-card select');
    const wilayahRaw = selects[0]?.value || '';
    const kategoriRaw = selects[1]?.value || '';
    
    // Map display values to DB enum values
    const wilayahMap = {
        'Jawa': 'jawa', 'Sumatra': 'sumatra', 'Kalimantan': 'kalimantan',
        'Sulawesi': 'sulawesi', 'Bali & Nusa Tenggara': 'bali_nusa_tenggara',
        'Maluku & Papua': 'maluku_papua'
    };
    const kategoriMap = {
        'Alam (Nature)': 'alam', 'Budaya (Culture)': 'budaya',
        'Kuliner (Culinary)': 'kuliner', 'Petualangan (Adventure)': 'petualangan'
    };
    
    const wilayah = wilayahMap[wilayahRaw] || '';
    const kategori = kategoriMap[kategoriRaw] || '';

    const searchInput = document.querySelector('nav input[type="text"]');
    const search = searchInput ? searchInput.value.trim() : '';

    const params = [`page=${page}`, 'limit=8'];
    if (wilayah) params.push(`wilayah=${encodeURIComponent(wilayah)}`);
    if (kategori) params.push(`kategori=${encodeURIComponent(kategori)}`);
    if (search) params.push(`search=${encodeURIComponent(search)}`);

    const result = await api.get('destinations.php?' + params.join('&'));
    if (result.success && result.data) {
        allDestinations = result.data;
        currentPage = result.meta?.page || 1;
        totalPages = result.meta?.total_pages || 1;
        renderDestinations(result.data);
        renderPagination();
        // Update counter text
        const counter = document.querySelector('section p.text-body-sm');
        if (counter && counter.textContent.includes('destinasi')) {
            counter.textContent = `Menampilkan ${result.data.length} dari ${result.meta?.total || 0} destinasi`;
        }
    } else {
        grid.innerHTML = '<div class="col-span-full text-center py-10 text-error"><span class="material-symbols-outlined text-4xl mb-2">error</span><p>Gagal memuat destinasi.</p></div>';
    }
}

function renderDestinations(destinations) {
    const grid = getDestGrid();
    if (!grid) return;

    if (destinations.length === 0) {
        grid.innerHTML = `
        <div class="col-span-full text-center py-16 text-on-surface-variant">
            <span class="material-symbols-outlined text-6xl mb-4 opacity-30">travel_explore</span>
            <p class="font-bold text-lg mb-2">Tidak ada destinasi yang ditemukan</p>
            <p class="text-sm">Coba ubah filter atau kata kunci pencarian</p>
        </div>`;
        return;
    }

    let html = '';
    destinations.forEach(d => {
        const catLabel = (d.kategori || '').charAt(0).toUpperCase() + (d.kategori || '').slice(1);
        html += `
        <article class="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full border border-surface-container cursor-pointer hover:-translate-y-1" data-id="${d.id}">
            <div class="relative h-56 overflow-hidden">
                <img src="${d.image_url || 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600'}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="${d.nama}">
                <div class="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center shadow-sm">
                    <span class="material-symbols-outlined text-yellow-500 text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
                    <span class="text-label-sm font-bold ml-1">${d.rating_avg || '0.0'}</span>
                </div>
                <div class="absolute bottom-4 left-4 bg-primary/80 backdrop-blur-sm text-white px-3 py-1 rounded-full text-label-sm">
                    ${catLabel}
                </div>
            </div>
            <div class="p-5 flex flex-col flex-grow">
                <div class="flex items-center text-primary mb-1">
                    <span class="material-symbols-outlined text-sm mr-1">location_on</span>
                    <span class="text-label-sm uppercase tracking-wider">${d.lokasi || ''}</span>
                </div>
                <h3 class="font-headline-md text-body-lg mb-2">${d.nama}</h3>
                <p class="text-body-sm text-on-surface-variant mb-6 line-clamp-2">${d.deskripsi || ''}</p>
                <div class="mt-auto pt-4 border-t border-surface-container flex justify-between items-center">
                    <div>
                        <span class="text-label-sm text-on-surface-variant block">Mulai dari</span>
                        <span class="text-body-md font-bold text-primary">${d.harga_display || 'Rp ' + parseInt(d.harga_mulai || 0).toLocaleString('id-ID')}</span>
                    </div>
                    <button class="view-detail-btn bg-secondary text-white px-4 py-2 rounded-lg text-label-sm font-bold hover:bg-on-secondary-fixed-variant transition-colors active:scale-95" data-id="${d.id}">
                        Lihat Detail
                    </button>
                </div>
            </div>
        </article>`;
    });
    grid.innerHTML = html;

    // Attach detail click handlers
    grid.querySelectorAll('.view-detail-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            loadDestinationDetail(btn.dataset.id);
        });
    });
    grid.querySelectorAll('article[data-id]').forEach(card => {
        card.addEventListener('click', () => loadDestinationDetail(card.dataset.id));
    });
}

async function loadDestinationDetail(id) {
    const result = await api.get(`destinations.php?action=detail&id=${id}`);
    if (result.success && result.data) {
        showDestDetailModal(result.data);
    } else {
        showNotification('Gagal memuat detail', 'error');
    }
}

function showDestDetailModal(dest) {
    const existing = document.getElementById('dest-detail-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'dest-detail-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm';
    modal.style.animation = 'fadeIn 0.2s ease';

    let packagesHtml = '';
    if (dest.packages && dest.packages.length > 0) {
        packagesHtml = `
        <div class="mt-6">
            <h3 class="font-bold text-lg mb-4 flex items-center gap-2"><span class="material-symbols-outlined text-[#006591]">hiking</span> Paket Trip Tersedia</h3>
            <div class="space-y-3">
                ${dest.packages.map(p => `
                <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-blue-50 transition-colors border border-gray-100">
                    <div>
                        <p class="font-semibold text-sm">${p.nama}</p>
                        <p class="text-xs text-gray-500">${p.durasi_hari} hari • ${p.guide_name || 'Guide TBA'}</p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-[#006591]">Rp ${parseInt(p.harga_dasar).toLocaleString('id-ID')}</p>
                        <button class="text-xs bg-[#855300] text-white px-3 py-1.5 rounded-lg mt-1 hover:opacity-90 book-package-btn" data-package-id="${p.id}" data-package-name="${p.nama}" data-price="${p.harga_dasar}">Pesan Sekarang</button>
                    </div>
                </div>`).join('')}
            </div>
        </div>`;
    } else {
        packagesHtml = `
        <div class="mt-6 bg-gray-50 rounded-xl p-6 text-center border border-gray-100">
            <span class="material-symbols-outlined text-3xl text-gray-300 mb-2">package_2</span>
            <p class="text-sm text-gray-500">Belum ada paket trip untuk destinasi ini</p>
            <a href="paket-trip.html" class="text-[#006591] font-semibold text-sm mt-2 inline-block hover:underline">Lihat Semua Paket →</a>
        </div>`;
    }

    const wilayahLabel = (dest.wilayah || '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    modal.innerHTML = `
        <div class="bg-white rounded-2xl w-full max-w-2xl shadow-2xl mx-4 max-h-[90vh] overflow-y-auto" style="animation: slideUp 0.3s ease;">
            <div class="relative h-72 overflow-hidden rounded-t-2xl">
                <img src="${dest.image_url || 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=800'}" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                <button onclick="closeModal('dest-detail-modal')" class="absolute top-4 right-4 bg-white/90 backdrop-blur rounded-full w-10 h-10 flex items-center justify-center text-gray-600 hover:text-black text-xl shadow-lg transition-colors">&times;</button>
                <div class="absolute bottom-6 left-6 text-white">
                    <div class="flex gap-2 mb-2">
                        <span class="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold">${(dest.kategori || '').toUpperCase()}</span>
                        <span class="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold">${wilayahLabel}</span>
                    </div>
                    <h2 class="text-3xl font-bold mb-1">${dest.nama || ''}</h2>
                    <p class="text-sm opacity-90 flex items-center gap-1"><span class="material-symbols-outlined text-sm">location_on</span>${dest.lokasi || ''}</p>
                </div>
            </div>
            <div class="p-8">
                <div class="flex items-center gap-6 mb-6 flex-wrap">
                    <div class="flex items-center gap-1 bg-yellow-50 px-3 py-1.5 rounded-full">
                        <span class="material-symbols-outlined text-yellow-500" style="font-variation-settings: 'FILL' 1;">star</span>
                        <span class="font-bold text-lg">${dest.rating_avg || '0.0'}</span>
                    </div>
                    <div class="text-[#006591] font-bold text-lg">Mulai Rp ${parseInt(dest.harga_mulai || 0).toLocaleString('id-ID')}</div>
                </div>
                <p class="text-gray-600 leading-relaxed mb-2">${dest.deskripsi || ''}</p>
                ${packagesHtml}
                <div class="flex gap-3 mt-8">
                    <a href="paket-trip.html" class="flex-1 bg-[#006591] text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity text-center flex items-center justify-center gap-2"><span class="material-symbols-outlined text-lg">hiking</span>Semua Paket Trip</a>
                    <a href="cari-guide.html" class="flex-1 border-2 border-[#006591] text-[#006591] py-3 rounded-xl font-semibold hover:bg-[#006591] hover:text-white transition-all text-center flex items-center justify-center gap-2"><span class="material-symbols-outlined text-lg">person_search</span>Cari Guide</a>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal('dest-detail-modal'); });

    // Book package buttons
    modal.querySelectorAll('.book-package-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            closeModal('dest-detail-modal');
            if (!currentUser) { showLoginModal(); return; }
            showBookingModal({
                packageId: btn.dataset.packageId,
                packageName: btn.dataset.packageName,
                basePrice: btn.dataset.price
            });
        });
    });
}

function renderPagination() {
    const paginationContainer = document.querySelector('.flex.justify-center');
    if (!paginationContainer) return;
    
    const nav = paginationContainer.querySelector('nav') || paginationContainer;

    if (totalPages <= 1) {
        nav.innerHTML = '';
        return;
    }

    let html = '';
    // Prev
    html += `<button class="w-10 h-10 flex items-center justify-center rounded-lg border border-outline-variant hover:bg-surface-container transition-colors ${currentPage <= 1 ? 'opacity-30 pointer-events-none' : ''}" data-page="${currentPage - 1}">
        <span class="material-symbols-outlined">chevron_left</span>
    </button>`;

    for (let i = 1; i <= Math.min(totalPages, 5); i++) {
        html += `<button class="w-10 h-10 flex items-center justify-center rounded-lg ${i === currentPage ? 'bg-primary text-white font-bold' : 'border border-outline-variant hover:bg-surface-container'} transition-colors" data-page="${i}">${i}</button>`;
    }
    if (totalPages > 5) {
        html += '<span class="px-2">...</span>';
        html += `<button class="w-10 h-10 flex items-center justify-center rounded-lg border border-outline-variant hover:bg-surface-container transition-colors" data-page="${totalPages}">${totalPages}</button>`;
    }

    // Next
    html += `<button class="w-10 h-10 flex items-center justify-center rounded-lg border border-outline-variant hover:bg-surface-container transition-colors ${currentPage >= totalPages ? 'opacity-30 pointer-events-none' : ''}" data-page="${currentPage + 1}">
        <span class="material-symbols-outlined">chevron_right</span>
    </button>`;

    nav.innerHTML = html;

    nav.querySelectorAll('button[data-page]').forEach(btn => {
        btn.addEventListener('click', () => {
            const page = parseInt(btn.dataset.page);
            if (page >= 1 && page <= totalPages && page !== currentPage) {
                loadDestinations(page);
                window.scrollTo({ top: 400, behavior: 'smooth' });
            }
        });
    });
}

function initDestinationFilters() {
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.includes('Terapkan Filter')) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                loadDestinations(1);
            });
        }
    });

    // "Hapus Semua" button
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === 'Hapus Semua') {
            btn.addEventListener('click', () => {
                const selects = document.querySelectorAll('.glass-card select');
                selects.forEach(s => s.selectedIndex = 0);
                const searchInput = document.querySelector('nav input[type="text"]');
                if (searchInput) searchInput.value = '';
                loadDestinations(1);
                showNotification('Semua filter dihapus', 'info');
            });
        }
    });

    // Filter chip close buttons
    document.querySelectorAll('.glass-card span .material-symbols-outlined').forEach(closeIcon => {
        if (closeIcon.textContent === 'close') {
            closeIcon.parentElement.style.cursor = 'pointer';
            closeIcon.parentElement.addEventListener('click', function() {
                this.remove();
            });
        }
    });
}

function initDestinationSearch() {
    const searchInput = document.querySelector('nav input[type="text"]');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') loadDestinations(1);
        });
        
        // Load search from URL
        const params = new URLSearchParams(window.location.search);
        const search = params.get('search');
        if (search) {
            searchInput.value = search;
        }
    }
}

function initMapPins() {
    document.querySelectorAll('.group.cursor-pointer').forEach(pin => {
        if (!pin.closest('.grid')) {
            pin.addEventListener('click', () => {
                const label = pin.querySelector('.text-label-sm')?.textContent.trim() || '';
                if (label) {
                    const searchInput = document.querySelector('nav input[type="text"]');
                    if (searchInput) searchInput.value = label;
                    loadDestinations(1);
                    window.scrollTo({ top: 400, behavior: 'smooth' });
                }
            });
        }
    });
}

// Add CSS animation
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
`;
document.head.appendChild(style);
