// !!! PASTIKAN URL INI SAMA DENGAN YANG ADA DI FILE script.js DAN formulir.html !!!
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwHStLzEUesiMULF-Qa8aylJHAFtobg1roxEzFCPFFxGzV8J1DRfxtt1tN0Vg4l1TkvxQ/exec'; 

// URL BARU: Khusus untuk form pengumpulan tugas pelatihan
const SCRIPT_URL_TUGAS = 'https://script.google.com/macros/s/AKfycbxD1dFBTq9Iwmfv9itN1Ib1yNBvNf8AK2O9JLEtNo3RfhqAmZ5CbTU561J7m3rT_gvSCQ/exec';

// 1. CEK SESI LOGIN
// Jika tidak ada data user di sessionStorage, tendang kembali ke laman index.
const loggedInUser = JSON.parse(sessionStorage.getItem('userLoginData'));
if (!loggedInUser) {
    alert('Anda belum login atau sesi telah habis.');
    window.location.href = 'index.html';
}

// 2. ISI DATA TOP BAR (Nama & Asal Sekolah)
document.getElementById('userNama').innerText = getKolom(loggedInUser, 'nama') || 'GTK';
document.getElementById('userSekolah').innerText = getKolom(loggedInUser, 'asal sekolah') || 'Sekolah';

// Fungsi bantuan untuk membaca key object yang case-insensitive (huruf besar/kecil)
function getKolom(obj, kataKunci) {
    const key = Object.keys(obj).find(k => k.toLowerCase().includes(kataKunci.toLowerCase()));
    return key ? obj[key].replace(/'/g, '') : null;
}

// 3. LOGIKA PINDAH MENU SIDEBAR
const menuItems = document.querySelectorAll('.menu-item');
const sections = document.querySelectorAll('.content-section');

menuItems.forEach(menu => {
    menu.addEventListener('click', () => {
        // Hapus class active dari semua menu
        menuItems.forEach(m => m.classList.remove('active'));
        // Tambahkan class active ke menu yang diklik
        menu.classList.add('active');

        // Sembunyikan semua section
        sections.forEach(sec => sec.classList.add('hidden'));
        // Tampilkan section yang sesuai dengan data-target
        const targetId = menu.getAttribute('data-target');
        document.getElementById(targetId).classList.remove('hidden');

        // Jika menu "Data Rekan" diklik dan belum di-load, maka muat datanya
        if (targetId === 'section-rekan' && document.getElementById('rekanContainer').innerHTML.includes('Sedang memuat')) {
            loadDataRekan();
        }
    });
});

// --- LOGIKA BUKA TUTUP DETAIL PELATIHAN ---
function bukaPelatihan(idPelatihan) {
    document.getElementById('view-daftar-pelatihan').classList.add('hidden');
    document.getElementById('view-detail-pelatihan').classList.remove('hidden');
    
    // Set data diri ke dalam form tugas agar sistem tahu siapa yang mengumpulkan
    document.getElementById('tugasNamaGTK').value = getKolom(loggedInUser, 'nama');
    document.getElementById('tugasNipGTK').value = getKolom(loggedInUser, 'nip') || getKolom(loggedInUser, 'nik') || '-';
    document.getElementById('tugasAsalSekolah').value = getKolom(loggedInUser, 'asal sekolah');
}

function tutupPelatihan() {
    document.getElementById('view-detail-pelatihan').classList.add('hidden');
    document.getElementById('view-daftar-pelatihan').classList.remove('hidden');
}

// --- FUNGSI KIRIM TUGAS (UPLOAD FILE PDF) ---
document.getElementById('formTugas').addEventListener('submit', async function(e) {
    e.preventDefault();
    const btnSubmit = document.getElementById('btnSubmitTugas');
    const statusTugas = document.getElementById('statusTugas');

    btnSubmit.innerText = '⏳ Sedang mengunggah 5 dokumen, mohon tunggu...';
    btnSubmit.disabled = true;
    statusTugas.innerText = '';

    try {
        // Fungsi pembantu untuk mengubah PDF menjadi Base64
        const fileToBase64 = file => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve({
                name: file.name,
                mimetype: file.type,
                data: reader.result.split(',')[1] // Ambil kode base64-nya saja
            });
            reader.onerror = error => reject(error);
        });

        // Konversi semua file yang dipilih
        const cpData = await fileToBase64(document.getElementById('fileCP').files[0]);
        const atpData = await fileToBase64(document.getElementById('fileATP').files[0]);
        const kktpData = await fileToBase64(document.getElementById('fileKKTP').files[0]);
        const protaData = await fileToBase64(document.getElementById('fileProta').files[0]);
        const promesData = await fileToBase64(document.getElementById('filePromes').files[0]);

        // Kumpulkan paket data yang akan dikirim
        const payload = {
            namaGTK: document.getElementById('tugasNamaGTK').value,
            nipGTK: document.getElementById('tugasNipGTK').value,
            asalSekolah: document.getElementById('tugasAsalSekolah').value,
            fase: document.getElementById('tugasFase').value,
            kelas: document.getElementById('tugasKelas').value,
            mapel: document.getElementById('tugasMapel').value,
            files: { cp: cpData, atp: atpData, kktp: kktpData, prota: protaData, promes: promesData }
        };

        // Kirim data ke API Tugas yang baru
        await fetch(SCRIPT_URL_TUGAS, {
            method: 'POST',
            mode: 'no-cors',
            body: new URLSearchParams({ data: JSON.stringify(payload) })
        });

        statusTugas.innerText = '✅ Semua tugas berhasil diunggah dan tersimpan di database!';
        statusTugas.style.color = 'green';
        this.reset(); // Kosongkan form

    } catch (error) {
        console.error(error);
        statusTugas.innerText = '❌ Gagal mengunggah tugas. Pastikan ukuran file tidak terlalu besar atau cek koneksi Anda.';
        statusTugas.style.color = 'red';
    } finally {
        btnSubmit.innerText = 'Unggah & Kirim Tugas Akhir';
        btnSubmit.disabled = false;
    }
});

// 5. RENDER DATA PROFIL DIRI SENDIRI
const profilContainer = document.getElementById('profilData');
let htmlProfil = '<div class="result-item" style="border:none; background:transparent;">';
Object.keys(loggedInUser).forEach(key => {
    if (loggedInUser[key] !== '' && key.toLowerCase() !== 'timestamp') {
        let val = loggedInUser[key].replace(/'/g, '');
        htmlProfil += `<p style="margin-bottom:8px; border-bottom:1px dashed #ccc; padding-bottom:5px;"><strong>${key.toUpperCase()}:</strong> ${val}</p>`;
    }
});
htmlProfil += '</div>';
profilContainer.innerHTML = htmlProfil;

// 6. FUNGSI MEMUAT DATA REKAN SE-SEKOLAH DARI GOOGLE SHEET
async function loadDataRekan() {
    const rekanContainer = document.getElementById('rekanContainer');
    const npsnUser = getKolom(loggedInUser, 'npsn');

    try {
        const response = await fetch(SCRIPT_URL);
        const jsonResponse = await response.json();

        if (jsonResponse.status !== 'success') throw new Error("Gagal mengambil data dari server");

        // Filter rekan berdasarkan NPSN yang sama dengan User yang login
        const rekanSatuSekolah = jsonResponse.data.filter(item => {
            const npsnKey = Object.keys(item).find(key => key.toLowerCase().includes('npsn'));
            return item[npsnKey] && item[npsnKey].replace(/'/g, '') === npsnUser;
        });

        if (rekanSatuSekolah.length > 0) {
            let htmlRekan = '';
            rekanSatuSekolah.forEach(rekan => {
                htmlRekan += '<div class="result-item" style="margin-bottom: 15px;">';
                Object.keys(rekan).forEach(key => {
                    if (rekan[key] !== '' && key.toLowerCase() !== 'timestamp') {
                        let val = rekan[key].replace(/'/g, '');
                        // Tambahkan fitur chat WA untuk rekan
                        if(key.toLowerCase().includes('whatsapp')) {
                            let waLink = val.startsWith('0') ? '62' + val.substring(1) : val;
                            htmlRekan += `<p><strong>${key.toUpperCase()}:</strong> ${val} 
                                     <a href="https://wa.me/${waLink}" target="_blank" style="color: #27ae60; text-decoration: none; font-weight: bold; font-size:12px; margin-left: 10px;">[💬 Hubungi Rekan]</a></p>`;
                        } else {
                            htmlRekan += `<p><strong>${key.toUpperCase()}:</strong> ${val}</p>`;
                        }
                    }
                });
                htmlRekan += '</div>';
            });
            rekanContainer.innerHTML = htmlRekan;
        } else {
            rekanContainer.innerHTML = '<p style="text-align:center;">Data rekan tidak ditemukan.</p>';
        }
    } catch (error) {
        rekanContainer.innerHTML = `<p style="text-align:center; color:red;">Error: ${error.message}</p>`;
    }
}

// 7. FUNGSI LOGOUT
document.getElementById('btnLogout').addEventListener('click', () => {
    const konfirmasi = confirm('Apakah Anda yakin ingin keluar?');
    if (konfirmasi) {
        sessionStorage.removeItem('userLoginData'); // Hapus sesi
        window.location.href = 'index.html'; // Kembali ke halaman login
    }
});

// --- FUNGSI POP-UP VIDEO ---
function bukaVideo(urlVideo) {
    document.getElementById('videoFrame').src = urlVideo;
    document.getElementById('videoModal').classList.remove('hidden');
}

function tutupVideo() {
    // Mengosongkan src akan otomatis memberhentikan video (stop playback)
    document.getElementById('videoFrame').src = ""; 
    document.getElementById('videoModal').classList.add('hidden');
}

// --- LOGIKA DROPDOWN KELAS DINAMIS (MENYESUAIKAN FASE) ---
document.getElementById('tugasFase').addEventListener('change', function() {
    const faseTerpilih = this.value;
    const kelasSelect = document.getElementById('tugasKelas');
    
    // Reset / Kosongkan pilihan kelas setiap kali fase diubah
    kelasSelect.innerHTML = '<option value="">-- Pilih Kelas --</option>';
    
    // Tambahkan opsi berdasarkan Fase yang dipilih
    if (faseTerpilih === 'Fase A') {
        kelasSelect.innerHTML += '<option value="1">Kelas 1</option>';
        kelasSelect.innerHTML += '<option value="2">Kelas 2</option>';
    } else if (faseTerpilih === 'Fase B') {
        kelasSelect.innerHTML += '<option value="3">Kelas 3</option>';
        kelasSelect.innerHTML += '<option value="4">Kelas 4</option>';
    } else if (faseTerpilih === 'Fase C') {
        kelasSelect.innerHTML += '<option value="5">Kelas 5</option>';
        kelasSelect.innerHTML += '<option value="6">Kelas 6</option>';
    } else {
        // Jika Fase dikosongkan kembali
        kelasSelect.innerHTML = '<option value="">-- Pilih Fase Dulu --</option>';
    }
});