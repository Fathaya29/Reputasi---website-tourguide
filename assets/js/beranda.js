/**
 * TourGuide ID - Beranda (Home) Page Functions
 * Fully dynamic with API integration
 */

document.addEventListener('DOMContentLoaded', () => {
    initHeroSearch();
    loadFeaturedDestinations();
    loadTopGuides();
    initDestinationCards();
    initGuideCards();
    initCTAButtons();
    initNewsletterForm();
    initScrollAnimations();
});

// ============================================================
// Load Featured Destinations
// ============================================================
async function loadFeaturedDestinations() {
    const container = document.getElementById('destinations-container');
    if (!container) return;

    const result = await api.get('destinations.php?action=featured&limit=3');
    if (result.success && result.data) {
        renderBerandaDestinations(result.data);
    } else {
        container.innerHTML = '<div class="col-span-full text-center py-10 text-error">Gagal memuat destinasi</div>';
    }
}

function renderBerandaDestinations(destinations) {
    const container = document.getElementById('destinations-container');
    if (!container) return;

    if (destinations.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-10">Tidak ada destinasi</div>';
        return;
    }

    let html = '';
    destinations.forEach(d => {
        html += `
        <article class="group relative overflow-hidden rounded-2xl shadow-md bg-white hover:shadow-xl transition-all h-48 cursor-pointer">
            <img src="${d.image_url || 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=600'}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="${d.nama}">
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
            <div class="absolute top-3 right-3 bg-white/90 backdrop-blur rounded-lg px-2 py-1 flex items-center text-sm">
                <span class="material-symbols-outlined text-yellow-500 text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
                <span class="font-bold ml-1 text-xs">${d.rating_avg || '0.0'}</span>
            </div>
            <div class="absolute bottom-0 left-0 right-0 p-4 text-white">
                <h3 class="font-bold text-lg mb-1">${d.nama}</h3>
                <p class="text-sm opacity-90">${d.lokasi || ''}</p>
            </div>
        </article>`;
    });
    container.innerHTML = html;

    // Re-init destination cards click handlers
    initDestinationCards();
}

// ============================================================
// Load Top Guides
// ============================================================
async function loadTopGuides() {
    const container = document.getElementById('guides-container');
    if (!container) return;

    const result = await api.get('guides.php?limit=4');
    if (result.success && result.data) {
        renderBerandaGuides(result.data);
    } else {
        container.innerHTML = '<div class="col-span-full text-center py-10 text-error">Gagal memuat guides</div>';
    }
}

function renderBerandaGuides(guides) {
    const container = document.getElementById('guides-container');
    if (!container) return;

    if (guides.length === 0) {
        container.innerHTML = '<div class="col-span-full text-center py-10">Tidak ada guide</div>';
        return;
    }

    let html = '';
    guides.forEach(g => {
        html += `
        <article class="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all p-6 text-center h-64 flex flex-col justify-between">
            <div>
                <div class="w-24 h-24 rounded-full overflow-hidden mx-auto mb-4 bg-gray-200">
                    <img src="${g.avatar_url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150'}" class="w-full h-full object-cover" alt="${g.nama_lengkap}">
                </div>
                <h3 class="font-bold text-lg mb-1">${g.nama_lengkap}</h3>
                <div class="flex items-center justify-center gap-1 mb-2">
                    <span class="material-symbols-outlined text-yellow-500 text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
                    <span class="text-sm font-bold">${g.rating_avg || '0.0'}</span>
                    <span class="text-xs text-gray-500">(${g.total_reviews || 0})</span>
                </div>
                <p class="text-sm text-gray-600">${g.kota}, ${g.provinsi}</p>
            </div>
            <div class="mt-auto pt-4 border-t">
                <p class="text-primary font-bold mb-3">Rp ${parseInt(g.daily_rate || 0).toLocaleString('id-ID')}/hari</p>
                <button class="w-full bg-secondary text-white py-2 rounded-lg font-semibold text-sm hover:bg-on-secondary-fixed-variant transition-colors">Pesan Sekarang</button>
            </div>
        </article>`;
    });
    container.innerHTML = html;

    // Re-init guide cards click handlers
    initGuideCards();
}

// ============================================================
// Hero Search Bar → redirects to destinasi or cari-guide
// ============================================================
function initHeroSearch() {
    const searchBtn = document.querySelector('section button');
    if (!searchBtn || !searchBtn.textContent.includes('Cari Sekarang')) return;

    searchBtn.addEventListener('click', () => {
        const inputs = document.querySelectorAll('.glass-card input, section input');
        const destinasi = inputs[0]?.value.trim() || '';

        if (destinasi) {
            window.location.href = `destinasi.html?search=${encodeURIComponent(destinasi)}`;
        } else {
            window.location.href = 'destinasi.html';
        }
    });

    // Enter key support on all inputs
    document.querySelectorAll('.glass-card input, section input').forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                searchBtn.click();
            }
        });
    });
}

// ============================================================
// Destination Cards → Show detail modal instead of navigating
// ============================================================
function initDestinationCards() {
    const cards = document.querySelectorAll('.group.relative.overflow-hidden.rounded-2xl');
    
    cards.forEach(card => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
            const name = card.querySelector('h3, .font-bold, .text-headline-md')?.textContent.trim() || '';
            const desc = card.querySelector('p, .text-body-sm')?.textContent.trim() || '';
            const img = card.querySelector('img')?.src || '';
            
            showDestinationModal({ nama: name, deskripsi: desc, image_url: img });
        });
    });

    // "Lihat Semua" link
    document.querySelectorAll('a').forEach(link => {
        if (link.textContent.includes('Lihat Semua')) {
            link.href = 'destinasi.html';
            link.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = 'destinasi.html';
            });
        }
    });
}

// ============================================================
// Destination Detail Modal
// ============================================================
function showDestinationModal(dest) {
    const modal = document.createElement('div');
    modal.id = 'destination-modal';
    modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl w-full max-w-2xl shadow-2xl mx-4 max-h-[90vh] overflow-y-auto animate-in">
            <div class="relative h-64 overflow-hidden rounded-t-2xl">
                <img src="${dest.image_url || 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&q=80&w=800'}" class="w-full h-full object-cover">
                <div class="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                <button onclick="closeModal('destination-modal')" class="absolute top-4 right-4 bg-white/90 backdrop-blur rounded-full w-10 h-10 flex items-center justify-center text-gray-600 hover:text-black text-xl">&times;</button>
                <div class="absolute bottom-6 left-6 text-white">
                    <h2 class="text-2xl font-bold mb-1">${dest.nama || 'Destinasi'}</h2>
                    ${dest.lokasi ? `<p class="text-sm opacity-90 flex items-center gap-1"><span class="material-symbols-outlined text-sm">location_on</span>${dest.lokasi}</p>` : ''}
                </div>
            </div>
            <div class="p-8">
                <p class="text-gray-600 mb-6 leading-relaxed">${dest.deskripsi || 'Destinasi wisata yang menakjubkan di Indonesia.'}</p>
                <div class="flex items-center gap-6 mb-6">
                    ${dest.rating_avg ? `<div class="flex items-center gap-1"><span class="material-symbols-outlined text-yellow-500" style="font-variation-settings: 'FILL' 1;">star</span><span class="font-bold">${dest.rating_avg}</span></div>` : ''}
                    ${dest.harga_display || dest.harga_mulai ? `<div class="text-[#006591] font-bold">Mulai ${dest.harga_display || 'Rp ' + parseInt(dest.harga_mulai).toLocaleString('id-ID')}</div>` : ''}
                </div>
                <div class="flex gap-3">
                    <a href="paket-trip.html" class="flex-1 bg-[#006591] text-white py-3 rounded-xl font-semibold hover:opacity-90 transition-opacity text-center">Lihat Paket Trip</a>
                    <a href="cari-guide.html" class="flex-1 border-2 border-[#006591] text-[#006591] py-3 rounded-xl font-semibold hover:bg-[#006591] hover:text-white transition-all text-center">Cari Guide</a>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal('destination-modal'); });
}

// ============================================================
// Guide Cards → "Pesan Sekarang" with improved booking modal
// ============================================================
function initGuideCards() {
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === 'Pesan Sekarang') {
            const card = btn.closest('.bg-surface-container-lowest, .bg-white, article');
            if (!card) return;
            
            const nameEl = card.querySelector('h3');
            const name = nameEl ? nameEl.textContent.trim() : '';
            const priceEl = card.querySelector('.text-primary, .font-headline-md');
            let price = 500000;
            if (priceEl) {
                const m = priceEl.textContent.match(/[\d.]+/g);
                if (m) price = parseInt(m.join(''));
            }

            btn.addEventListener('click', (e) => {
                e.preventDefault();
                if (!currentUser) {
                    showLoginModal();
                    return;
                }
                showBookingModal({
                    guideName: name,
                    guideId: null,
                    basePrice: price
                });
            });
        }
    });
}

// ============================================================
// CTA Section Buttons
// ============================================================
function initCTAButtons() {
    document.querySelectorAll('button').forEach(btn => {
        const text = btn.textContent.trim();
        if (text === 'Cari Guide Sekarang') {
            btn.addEventListener('click', () => window.location.href = 'cari-guide.html');
        } else if (text === 'Daftar Sebagai Guide') {
            btn.addEventListener('click', () => {
                if (currentUser) {
                    window.location.href = 'profil.html';
                } else {
                    showLoginModal();
                }
            });
        }
    });
}

// ============================================================
// Newsletter Form
// ============================================================
function initNewsletterForm() {
    const emailInput = document.querySelector('footer input[type="email"]');
    const submitBtn = emailInput?.parentElement?.querySelector('button');
    
    if (submitBtn) {
        submitBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const email = emailInput.value.trim();
            if (!email || !email.includes('@')) {
                showNotification('Masukkan email yang valid', 'warning');
                return;
            }
            showNotification('Terima kasih! Anda akan menerima info terbaru.', 'success');
            emailInput.value = '';
        });
    }
}

// ============================================================
// Scroll Animations (Intersection Observer)
// ============================================================
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('section').forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(section);
    });

    // Keep hero visible
    const hero = document.querySelector('section');
    if (hero) {
        hero.style.opacity = '1';
        hero.style.transform = 'none';
    }
}
