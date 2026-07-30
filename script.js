// !!! MASUKKAN URL WEB APP GOOGLE APPS SCRIPT ANDA DI SINI !!!
// URL ini sama dengan yang Anda pasang di file formulir.html
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwHStLzEUesiMULF-Qa8aylJHAFtobg1roxEzFCPFFxGzV8J1DRfxtt1tN0Vg4l1TkvxQ/exec'; 

/// -- FUNGSI LOGIN (TERKONEKSI DATABASE) --
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const nipInput = document.getElementById('nip').value.trim();
    const npsnInput = document.getElementById('npsnLogin').value.trim();
    const btnSubmit = this.querySelector('button[type="submit"]');
    
    // Ubah teks tombol jadi loading
    const textAsli = btnSubmit.innerText;
    btnSubmit.innerText = 'Memverifikasi Data...';
    btnSubmit.disabled = true;

    try {
        const response = await fetch(SCRIPT_URL);
        const jsonResponse = await response.json();

        if (jsonResponse.status !== 'success') {
            throw new Error('Gagal terhubung ke database.');
        }

        const allData = jsonResponse.data;

        // Cari data yang NIP dan NPSN-nya cocok persis
        const userDitemukan = allData.find(item => {
            const nipKey = Object.keys(item).find(key => key.toLowerCase().includes('nip'));
            const npsnKey = Object.keys(item).find(key => key.toLowerCase().includes('npsn'));
            
            const dbNip = item[nipKey] ? item[nipKey].replace(/'/g, '').trim() : '';
            const dbNpsn = item[npsnKey] ? item[npsnKey].replace(/'/g, '').trim() : '';

            return (dbNip === nipInput && dbNpsn === npsnInput);
        });

        if (userDitemukan) {
            // Jika berhasil, simpan datanya di memory browser sementara (Session)
            sessionStorage.setItem('userLoginData', JSON.stringify(userDitemukan));
            // Pindahkan halaman ke Dashboard
            window.location.href = 'dashboard.html';
        } else {
            alert('❌ Login Gagal! NIP/NIK atau NPSN tidak ditemukan di database. Silakan isi form pendataan terlebih dahulu jika belum terdaftar.');
        }

    } catch (error) {
        console.error(error);
        alert('Terjadi kesalahan server saat login.');
    } finally {
        btnSubmit.innerText = textAsli;
        btnSubmit.disabled = false;
    }
});

// -- FUNGSI PENCARIAN DATA GTK BERDASARKAN NPSN --
document.getElementById('searchForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const npsnSearch = document.getElementById('npsnSearch').value.trim();
    const resultsContainer = document.getElementById('searchResults');
    
    // Tampilkan status loading
    resultsContainer.innerHTML = '<p style="text-align:center; color:#34495e;">Sedang mengambil data dari database server...</p>';
    resultsContainer.classList.remove('hidden');

    try {
        const response = await fetch(SCRIPT_URL);
        const jsonResponse = await response.json();

        if (jsonResponse.status !== 'success') {
            throw new Error(jsonResponse.message);
        }

        const allData = jsonResponse.data;

        // Cari data berdasarkan NPSN
        const matchedData = allData.filter(item => {
            const npsnKey = Object.keys(item).find(key => key.toLowerCase().includes('npsn'));
            return item[npsnKey] && item[npsnKey].replace(/'/g, '') === npsnSearch;
        });

        if (matchedData.length > 0) {
            // --- 1. MENCARI NAMA SEKOLAH ---
            const namaSekolahKey = Object.keys(matchedData[0]).find(key => key.toLowerCase().includes('asal sekolah'));
            const namaSekolah = namaSekolahKey ? matchedData[0][namaSekolahKey] : 'Nama Sekolah Tidak Diketahui';

            // --- 2. MENGHITUNG JUMLAH REKAP GTK ---
            let totalPNS = 0, totalPPPK = 0, totalPPPKPW = 0, totalHonorer = 0;

            matchedData.forEach(item => {
                const statusKey = Object.keys(item).find(key => key.toLowerCase().includes('status'));
                if (statusKey) {
                    const statusVal = item[statusKey].trim().toUpperCase();
                    if (statusVal === 'PNS') totalPNS++;
                    else if (statusVal === 'PPPK') totalPPPK++;
                    else if (statusVal === 'PPPK PW') totalPPPKPW++;
                    else if (statusVal === 'TENAGA HONORER' || statusVal === 'HONORER') totalHonorer++;
                }
            });

            // --- 3. MEMBUAT TAMPILAN HEADER (REKAP DATA) ---
            let html = `
                <div style="background: rgba(255,255,255,0.7); padding: 15px; border-radius: 12px; margin-bottom: 20px; border: 1px solid rgba(255,255,255,0.9); box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
                    <h3 style="text-align:center; color:#2c3e50; margin-bottom: 12px; font-size:18px;">🏢 ${namaSekolah}</h3>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 5px;">
                        <span style="background: #2c3e50; color: white; padding: 6px 12px; border-radius: 8px; font-size:13px; font-weight:600;">Total GTK: ${matchedData.length}</span>
                        <span style="background: #27ae60; color: white; padding: 6px 12px; border-radius: 8px; font-size:13px;">PNS: <strong>${totalPNS}</strong></span>
                        <span style="background: #2980b9; color: white; padding: 6px 12px; border-radius: 8px; font-size:13px;">PPPK: <strong>${totalPPPK}</strong></span>
                        <span style="background: #8e44ad; color: white; padding: 6px 12px; border-radius: 8px; font-size:13px;">PPPK PW: <strong>${totalPPPKPW}</strong></span>
                        <span style="background: #e67e22; color: white; padding: 6px 12px; border-radius: 8px; font-size:13px;">Honorer: <strong>${totalHonorer}</strong></span>
                    </div>
                </div>
                <h4 style="color:#34495e; margin-bottom: 15px; text-align:center;">📋 Daftar Rincian GTK</h4>
            `;

            // --- 4. MEMBUAT TAMPILAN RINCIAN (MENGHILANGKAN KOLOM RAHASIA) ---
            // Daftar kata kunci kolom yang tidak boleh ditampilkan di laman publik
            const excludedColumns = ['whatsapp', 'asal sekolah', 'npsn', 'timestamp'];

            matchedData.forEach(data => {
                html += '<div class="result-item">';
                
                Object.keys(data).forEach(key => {
                    const headerName = key.toLowerCase();
                    
                    // Cek apakah nama kolom ini mengandung kata yang ada di excludedColumns
                    const isExcluded = excludedColumns.some(excludedKey => headerName.includes(excludedKey));

                    // Hanya tampilkan jika kolom tidak dikosongkan (bukan rahasia) dan isinya ada
                    if (!isExcluded && data[key] !== '') {
                        let value = data[key].replace(/'/g, ''); // Hapus petik jika ada
                        html += `<p><strong>${key.toUpperCase()}:</strong> ${value}</p>`;
                    }
                });
                
                html += '</div>';
            });
            resultsContainer.innerHTML = html;
        } else {
            resultsContainer.innerHTML = `<p style="text-align:center; color:#e74c3c; font-weight:600;">Data GTK tidak ditemukan untuk NPSN: ${npsnSearch}</p>`;
        }
        
    } catch (error) {
        console.error(error);
        resultsContainer.innerHTML = `<p style="text-align:center; color:#e74c3c;">Terjadi kesalahan saat mencari data: ${error.message}</p>`;
    }
});

// --- FUNGSI LOGIN ADMIN (Pop-up di Index) ---
function bukaLoginAdmin(e) {
    e.preventDefault();
    document.getElementById('adminLoginModal').classList.remove('hidden');
}

function tutupLoginAdmin() {
    document.getElementById('adminLoginModal').classList.add('hidden');
}

function loginAdmin() {
    const user = document.getElementById('adminUser').value;
    const pass = document.getElementById('adminPass').value;
    
    if(user === 'adminkkg' && pass === 'lws3901') {
        // Simpan sesi admin ke memori browser
        sessionStorage.setItem('adminLoggedIn', 'true');
        // Arahkan ke halaman admin
        window.location.href = 'admin.html';
    } else {
        document.getElementById('adminError').innerText = "Username atau Password salah!";
    }
}