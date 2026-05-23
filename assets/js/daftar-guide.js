/**
 * TourGuide ID - Daftar Sebagai Guide Page Functions
 */
document.addEventListener('DOMContentLoaded', () => {
    initMultiStepForm();
    initLanguageTags();
    initFileUpload();
    initFormValidation();
});

function initMultiStepForm() {
    const steps = document.querySelectorAll('.flex.items-center.gap-3');
    let currentStep = 0;
    
    // Highlight current step
    function updateStepUI(step) {
        steps.forEach((s, i) => {
            if (i <= step) {
                s.classList.remove('opacity-50');
                s.querySelector('div')?.classList.add('bg-primary-container', 'text-on-primary-container');
                s.querySelector('div')?.classList.remove('bg-surface-container-highest', 'text-on-surface-variant');
            } else {
                s.classList.add('opacity-50');
            }
        });
    }
    updateStepUI(0);
}

function initLanguageTags() {
    const addBtn = document.querySelector('button');
    document.querySelectorAll('button').forEach(btn => {
        if (btn.textContent.trim() === '+ Tambah') {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const lang = prompt('Masukkan bahasa baru:');
                if (lang && lang.trim()) {
                    const tag = document.createElement('span');
                    tag.className = 'bg-primary/10 text-primary px-4 py-2 rounded-full text-label-sm font-label-md flex items-center gap-1';
                    tag.innerHTML = `${lang.trim()} <span class="material-symbols-outlined text-sm remove-lang" style="cursor:pointer">close</span>`;
                    tag.querySelector('.remove-lang').addEventListener('click', () => tag.remove());
                    btn.parentElement.insertBefore(tag, btn);
                }
            });
        }
    });

    // Remove existing language tags
    document.querySelectorAll('.material-symbols-outlined').forEach(icon => {
        if (icon.textContent === 'close' && icon.closest('.bg-primary\\/10')) {
            icon.style.cursor = 'pointer';
            icon.addEventListener('click', () => icon.parentElement.remove());
        }
    });
}

function initFileUpload() {
    document.querySelectorAll('.border-dashed').forEach(dropzone => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.jpg,.jpeg,.png,.pdf';
        input.style.display = 'none';
        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 5 * 1024 * 1024) {
                    showNotification('File terlalu besar! Maks 5MB', 'error');
                    return;
                }
                const icon = dropzone.querySelector('.material-symbols-outlined');
                const text = dropzone.querySelector('p');
                if (icon) icon.textContent = 'check_circle';
                if (icon) icon.classList.add('text-green-500');
                if (text) text.textContent = file.name;
                dropzone.classList.add('border-green-400', 'bg-green-50');
                showNotification(`File "${file.name}" berhasil dipilih`, 'success');
            }
        });
        dropzone.appendChild(input);
        dropzone.addEventListener('click', () => input.click());
        
        // Drag & drop
        dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('border-primary', 'bg-primary/5'); });
        dropzone.addEventListener('dragleave', () => { dropzone.classList.remove('border-primary', 'bg-primary/5'); });
        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzone.classList.remove('border-primary', 'bg-primary/5');
            if (e.dataTransfer.files[0]) { input.files = e.dataTransfer.files; input.dispatchEvent(new Event('change')); }
        });
    });
}

function initFormValidation() {
    const form = document.querySelector('form');
    if (!form) return;
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const termsCheckbox = document.getElementById('terms');
        if (termsCheckbox && !termsCheckbox.checked) {
            showNotification('Anda harus menyetujui Syarat & Ketentuan', 'warning');
            return;
        }
        
        const nama = form.querySelector('input[type="text"]')?.value.trim();
        const whatsapp = form.querySelector('input[type="tel"]')?.value.trim();
        
        if (!nama || !whatsapp) {
            showNotification('Nama dan WhatsApp wajib diisi', 'error');
            return;
        }

        const languages = [];
        form.querySelectorAll('.bg-primary\\/10').forEach(tag => {
            const text = tag.textContent.replace('close', '').trim();
            if (text) languages.push(text);
        });

        const data = {
            nama_lengkap: nama,
            whatsapp: whatsapp,
            alamat: form.querySelector('textarea')?.value || '',
            destinasi_spesialisasi: form.querySelector('select')?.value || '',
            languages: languages,
            bank_nama: form.querySelectorAll('select')[1]?.value || '',
            bank_rekening: form.querySelectorAll('input[type="text"]')[1]?.value || '',
            bank_pemilik: form.querySelectorAll('input[type="text"]')[2]?.value || ''
        };

        const result = await api.post('guides.php?action=register', data);
        if (result.success) {
            showNotification('Pendaftaran berhasil! Menunggu verifikasi admin.', 'success');
            form.reset();
        } else {
            showNotification(result.message || 'Gagal mendaftar', 'error');
        }
    });
}
