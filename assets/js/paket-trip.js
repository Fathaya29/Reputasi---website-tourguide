/**
 * TourGuide ID - Paket Trip Page Functions
 */

let allPackages = [];
let currentCategory = '';

document.addEventListener('DOMContentLoaded', () => {
    loadPackages();
    initCategoryFilters();
    initSorting();
    initDealOfMonth();
    initLoadMore();
});

async function loadPackages() {
    const grid = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3');
    if (!grid) return;
    
    grid.innerHTML = '<div class="col-span-full text-center py-10 text-on-surface-variant font-bold">Memuat paket trip...</div>';
    
    let url = 'packages.php';
    if (currentCategory) {
        const catMap = { 'wisata alam': 'alam', 'budaya': 'budaya', 'kuliner': 'kuliner', 'petualangan': 'petualangan' };
        if (catMap[currentCategory]) {
            url += `?kategori=${catMap[currentCategory]}`;
        }
    }
    
    const result = await api.get(url);
    if (result.success && result.data) {
        allPackages = result.data;
        renderPackages(allPackages);
    } else {
        grid.innerHTML = '<div class="col-span-full text-center text-error py-10">Gagal memuat paket trip.</div>';
    }
}

function renderPackages(packages) {
    const grid = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3');
    if (!grid) return;
    
    if (packages.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-10 text-on-surface-variant">Belum ada paket trip untuk kategori ini.</div>';
        return;
    }
    
    let html = '';
    packages.forEach(pkg => {
        html += `
        <div class="bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 group">
            <div class="relative h-64 overflow-hidden">
                <img src="${pkg.image_url || 'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&q=80&w=400'}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500">
                <div class="absolute top-4 right-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-1 shadow-sm">
                    <span class="material-symbols-outlined text-secondary text-[18px]" style="font-variation-settings: 'FILL' 1;">star</span>
                    <span class="text-label-md font-bold">${pkg.rating_avg || '5.0'}</span>
                </div>
            </div>
            <div class="p-6">
                <div class="flex gap-2 mb-4">
                    <span class="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-1 rounded">${pkg.kategori || 'Alam'}</span>
                    <span class="bg-primary/10 text-primary text-[10px] uppercase font-bold px-2 py-1 rounded">${pkg.durasi_hari || 1} Hari</span>
                </div>
                <h3 class="text-headline-md font-headline-md mb-3">${pkg.nama}</h3>
                <p class="text-body-sm text-on-surface-variant mb-6 line-clamp-2">${pkg.deskripsi || ''}</p>
                <div class="flex items-center justify-between">
                    <span class="text-headline-md font-bold text-primary">Rp ${parseInt(pkg.harga_dasar).toLocaleString('id-ID')}</span>
                    <button class="book-btn bg-primary-container text-on-primary-container p-2.5 rounded-lg hover:opacity-90 transition-opacity" data-id="${pkg.id}" data-name="${pkg.nama}" data-price="${pkg.harga_dasar}">
                        <span class="material-symbols-outlined">arrow_forward</span>
                    </button>
                </div>
            </div>
        </div>
        `;
    });
    grid.innerHTML = html;
    
    // Attach event listeners to new buttons
    grid.querySelectorAll('.book-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (!currentUser) { showLoginModal(); return; }
            showBookingModal({
                packageId: btn.dataset.id,
                packageName: btn.dataset.name,
                basePrice: btn.dataset.price
            });
        });
    });
}

function initCategoryFilters() {
    const filterBtns = document.querySelectorAll('button');
    const categories = ['Semua Paket', 'Wisata Alam', 'Budaya', 'Kuliner'];
    
    filterBtns.forEach(btn => {
        const text = btn.textContent.trim();
        if (categories.includes(text)) {
            btn.addEventListener('click', () => {
                // Reset all buttons
                filterBtns.forEach(b => {
                    if (categories.includes(b.textContent.trim())) {
                        b.className = b.className.replace('bg-primary text-on-primary', 'bg-surface-container text-on-surface-variant');
                        if (!b.className.includes('bg-surface-container')) {
                            b.classList.add('bg-surface-container', 'text-on-surface-variant');
                            b.classList.remove('bg-primary', 'text-on-primary');
                        }
                    }
                });
                // Activate clicked
                btn.className = btn.className.replace('bg-surface-container text-on-surface-variant', 'bg-primary text-on-primary');
                if (!btn.className.includes('bg-primary')) {
                    btn.classList.remove('bg-surface-container', 'text-on-surface-variant');
                    btn.classList.add('bg-primary', 'text-on-primary');
                }
                
                currentCategory = text === 'Semua Paket' ? '' : text.toLowerCase();
                loadPackages();
            });
        }
    });
}

function initSorting() {
    const sortSelect = document.querySelector('select');
    if (sortSelect && sortSelect.closest('.flex.items-center.gap-4')) {
        sortSelect.addEventListener('change', () => {
            const val = sortSelect.value;
            let sorted = [...allPackages];
            if (val.includes('Tinggi ke Rendah')) {
                sorted.sort((a, b) => b.harga_dasar - a.harga_dasar);
            } else if (val.includes('Rendah ke Tinggi')) {
                sorted.sort((a, b) => a.harga_dasar - b.harga_dasar);
            } else if (val.includes('Durasi')) {
                sorted.sort((a, b) => b.durasi_hari - a.durasi_hari);
            }
            renderPackages(sorted);
        });
    }
}

function initDealOfMonth() {
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === 'Pesan Sekarang' && btn.closest('.grid.grid-cols-1.md\\:grid-cols-12')) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                showBookingModal({
                    packageId: 1,
                    packageName: 'Ekspedisi Eksklusif Raja Ampat',
                    basePrice: 12500000
                });
            });
        }
    });
}

function initLoadMore() {
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === 'Lihat Paket Lainnya') {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                showNotification('Semua paket telah dimuat', 'info');
            });
        }
    });
}
