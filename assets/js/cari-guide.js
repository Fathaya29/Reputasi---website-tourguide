/**
 * TourGuide ID - Cari Guide Page Functions
 * Full dynamic API integration
 */
let allGuides = [];

document.addEventListener('DOMContentLoaded', () => {
    loadGuides();
    initGuideFilters();
    initRateRange();
    initGuideSearch();
});

async function loadGuides() {
    const grid = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-2.xl\\:grid-cols-2');
    if (!grid) return;
    
    grid.innerHTML = '<div class="col-span-full text-center py-10 font-bold text-on-surface-variant">Memuat daftar guide...</div>';
    
    const searchInput = document.querySelector('nav input[type="text"]');
    const q = searchInput ? searchInput.value.trim() : '';
    
    const citySelect = document.querySelector('aside select');
    const city = citySelect && citySelect.value !== 'Semua Lokasi' ? citySelect.value : '';
    
    const rangeInput = document.querySelector('input[type="range"]');
    const maxRate = rangeInput ? parseInt(rangeInput.value) * 1000 : 2000000;
    
    let url = 'guides.php';
    const params = [];
    if (q) params.push(`search=${encodeURIComponent(q)}`);
    if (city) params.push(`kota=${encodeURIComponent(city)}`);
    if (maxRate < 2000000) params.push(`max_rate=${maxRate}`);
    
    if (params.length > 0) url += '?' + params.join('&');
    
    const result = await api.get(url);
    if (result.success && result.data) {
        allGuides = result.data;
        renderGuides(allGuides);
    } else {
        grid.innerHTML = '<div class="col-span-full text-center py-10 text-error">Gagal memuat daftar guide.</div>';
    }
}

function renderGuides(guides) {
    const grid = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-2.xl\\:grid-cols-2');
    if (!grid) return;
    
    if (guides.length === 0) {
        grid.innerHTML = `
        <div class="col-span-full text-center py-16 text-on-surface-variant">
            <span class="material-symbols-outlined text-6xl mb-4 opacity-30">person_search</span>
            <p class="font-bold text-lg mb-2">Tidak ada guide yang ditemukan</p>
            <p class="text-sm">Coba ubah filter pencarian Anda</p>
        </div>`;
        return;
    }
    
    let html = '';
    guides.forEach(g => {
        const specialties = g.specialties && g.specialties.length > 0 ? g.specialties : ['Tour Guide'];
        const languages = g.languages && g.languages.length > 0 ? g.languages : ['Indonesia'];
        
        html += `
        <article class="group bg-surface-container-lowest rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-outline-variant/20 hover:-translate-y-1">
            <div class="relative h-48 bg-gradient-to-br from-[#006591]/20 to-[#0ea5e9]/20">
                <img src="${g.cover_url || 'https://images.unsplash.com/photo-1533669955142-6a73332af4db?auto=format&fit=crop&q=80&w=400'}" class="w-full h-full object-cover" alt="${g.nama_lengkap}">
                <div class="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <span class="material-symbols-outlined text-yellow-500 text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
                    <span class="font-bold text-sm">${g.rating_avg || '5.0'}</span>
                    <span class="text-xs text-gray-400">(${g.total_reviews || 0})</span>
                </div>
            </div>
            <div class="p-6 relative">
                <div class="absolute -top-10 left-6">
                    <img src="${g.avatar_url || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(g.nama_lengkap) + '&background=006591&color=fff&size=80'}" class="w-20 h-20 rounded-full border-4 border-white object-cover shadow-md bg-primary/20">
                </div>
                <div class="pt-12 mb-4">
                    <div class="flex items-center justify-between mb-1">
                        <h3 class="font-headline-md text-headline-md text-on-background">${g.nama_lengkap}</h3>
                        ${g.is_verified == 1 ? `
                        <div class="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-lg">
                            <span class="material-symbols-outlined text-green-600 text-sm" style="font-variation-settings: 'FILL' 1;">verified</span>
                            <span class="text-label-sm text-green-700">Verified</span>
                        </div>` : ''}
                    </div>
                    <div class="flex items-center gap-2 text-on-surface-variant text-body-sm mb-4">
                        <span class="material-symbols-outlined text-body-sm">location_on</span>
                        <span>${g.kota || 'Indonesia'}${g.provinsi ? ', ' + g.provinsi : ''}</span>
                    </div>
                    ${g.bio ? `<p class="text-sm text-on-surface-variant mb-4 line-clamp-2">${g.bio}</p>` : ''}
                    <div class="flex flex-wrap gap-2 mb-6">
                        ${specialties.map(s => `<span class="bg-primary-container/20 text-on-primary-container px-3 py-1 rounded-full text-label-sm font-label-sm">${s}</span>`).join('')}
                        ${languages.map(l => `<span class="bg-secondary/10 text-secondary px-3 py-1 rounded-full text-label-sm font-label-sm">${l}</span>`).join('')}
                    </div>
                    <div class="flex items-center justify-between mt-auto pt-4 border-t border-outline-variant/30">
                        <div>
                            <span class="text-label-sm text-on-surface-variant block">Mulai dari</span>
                            <span class="font-headline-md text-primary">Rp ${parseInt(g.daily_rate).toLocaleString('id-ID')}<span class="text-body-sm font-normal text-on-surface-variant">/hari</span></span>
                        </div>
                        <button class="book-guide-btn bg-secondary text-on-secondary px-6 py-3 rounded-xl font-label-md hover:opacity-90 active:scale-95 transition-all" data-id="${g.id}" data-name="${g.nama_lengkap}" data-rate="${g.daily_rate}">
                            Book Now
                        </button>
                    </div>
                </div>
            </div>
        </article>`;
    });
    grid.innerHTML = html;
    
    // Attach booking handlers
    grid.querySelectorAll('.book-guide-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            if (!currentUser) { showLoginModal(); return; }
            showBookingModal({
                guideId: btn.dataset.id,
                guideName: btn.dataset.name,
                basePrice: btn.dataset.rate
            });
        });
    });
}

function initGuideFilters() {
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === 'Terapkan Filter') {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                loadGuides();
            });
        }
    });
}

function initRateRange() {
    const rangeInput = document.querySelector('input[type="range"]');
    if (!rangeInput) return;
    const labels = rangeInput.parentElement?.querySelectorAll('span');
    rangeInput.addEventListener('input', () => {
        const value = rangeInput.value;
        if (labels && labels[1]) {
            labels[1].textContent = value >= 2000 ? 'Rp 2jt+' : `Rp ${value}rb`;
        }
    });
}

function initGuideSearch() {
    const searchInput = document.querySelector('nav input[type="text"]');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                loadGuides();
            }
        });
        const params = new URLSearchParams(window.location.search);
        const s = params.get('search');
        if (s) {
            searchInput.value = s;
        }
    }
}
