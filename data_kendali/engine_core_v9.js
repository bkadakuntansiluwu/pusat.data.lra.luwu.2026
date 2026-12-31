// =========================================================================
// [SISTEM KEAMANAN & KENDALI GLOBAL TINGKAT DEWA] — VERSI 10 "MULTI TAHUN"
// =========================================================================
// Logika inti V9 dipertahankan 100%. Yang berubah di V10:
//  1. TAHUN DINAMIS      : jalur radar_/lra_/status_kunci_ mengikuti tahun
//                           aktif. Tahun 2027 dst. muncul otomatis (tahun
//                           berjalan +1 + deteksi tahun dari server). Tahun
//                           tanpa data tampil jujur kosong, TIDAK meminjam
//                           data tahun lain.
//  2. MASTER SKPD DINAMIS: tambah/hapus SKPD induk langsung dari dashboard
//                           (menu Manajemen SKPD), tersimpan di server.
//                           Daftar bawaan di kode tetap jadi jaring pengaman.
//  3. BACKUP/RESTORE     : mencadangkan & memulihkan SEMUA tahun sekaligus
//                           (file backup lama tetap kompatibel).
//  4. SENSOR RADAR       : EventSource pindah tahun mulus tanpa bocor koneksi.
// =========================================================================
const DOMAIN_RESMI = "bkadakuntansiluwu.github.io"; 

if (window.location.protocol === "file:") {
    document.body.innerHTML = `<div style="background:#fff; height:100vh; display:flex; justify-content:center; align-items:center; color:#dc2626; font-family:sans-serif; text-align:center;"><h1>⚠️ AKSES ILEGAL DIBLOKIR</h1></div>`;
    throw new Error("Sistem mengunci diri.");
}

if (window.location.hostname !== DOMAIN_RESMI && window.location.hostname !== "localhost") {
    document.body.innerHTML = `<div style="background:#fff; height:100vh; display:flex; justify-content:center; align-items:center; color:#dc2626; font-family:sans-serif; text-align:center;"><h1>⚠️ DOMAIN TIDAK DIKENAL</h1></div>`;
    throw new Error("Sistem mengunci diri.");
}

const FIREBASE_URL = "https://lra-luwu-2026-default-rtdb.asia-southeast1.firebasedatabase.app/";
const KUNCI_SESI = "LRA_ADMIN_TOKEN_X7"; 

let sandiSesiAktif = ""; 
let statusSistemTerkini = false; 
let radarDataMentah = [];
let globalKunciSkpd = {}; 
let grafikStatistik;
// =========================================================================
// [V10] MESIN TAHUN DINAMIS & MASTER SKPD DINAMIS
// =========================================================================
// Tahun tidak lagi ditulis mati: semua jalur radar_/lra_/status_kunci_
// mengikuti TAHUN_AKTIF. Tahun berikutnya muncul otomatis di daftar tahun
// (tahun berjalan + 1, ditambah tahun yang benar-benar terdeteksi punya
// data di server). Tahun tanpa data TIDAK akan pernah menampilkan data
// tahun lain — murni kosong sampai SKPD menginput pada tahun tersebut.
const TAHUN_AWAL_SISTEM = 2026;
let TAHUN_AKTIF = null;
let daftarTahunTersedia = [];
let petaTahunBerdata = {};
let masterSkpdAktif = null;

window.ambilTahunAktif = function() { return TAHUN_AKTIF || String(TAHUN_AWAL_SISTEM); };

function tahunBerjalan() {
    try {
        return parseInt(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric' }).format(new Date()), 10);
    } catch (e) { return new Date().getFullYear(); }
}

// Master SKPD aktif: daftar dari server kalau sudah pernah disimpan,
// kalau belum pakai daftar bawaan yang tertulis di kode (jaring pengaman).
function ambilMasterSkpd() {
    if (Array.isArray(masterSkpdAktif) && masterSkpdAktif.length > 0) return masterSkpdAktif;
    return window.MASTER_SKPD_LUWU;
}

// Deteksi tahun yang punya data di server (hanya baca kunci teratas — hemat kuota)
function deteksiTahunServer() {
    return new Promise(function(selesai) {
        let sudahSelesai = false;
        let pengamanWaktu = setTimeout(function() { if (!sudahSelesai) { sudahSelesai = true; selesai({}); } }, 6000);
        fetch(`${FIREBASE_URL}.json?shallow=true&r=${Date.now()}`)
            .then(function(r) { if (!r.ok) throw new Error('gagal'); return r.json(); })
            .then(function(kunci) {
                clearTimeout(pengamanWaktu);
                if (sudahSelesai) return;
                sudahSelesai = true;
                let peta = {};
                Object.keys(kunci || {}).forEach(function(namaKunci) {
                    let cocok = namaKunci.match(/^(?:lra|radar)_(\d{4})$/);
                    if (cocok) peta[cocok[1]] = true;
                });
                selesai(peta);
            })
            .catch(function() {
                clearTimeout(pengamanWaktu);
                if (!sudahSelesai) { sudahSelesai = true; selesai({}); }
            });
    });
}

async function muatDaftarTahun() {
    let petaServer = await deteksiTahunServer();
    petaTahunBerdata = petaServer || {};
    let himpunan = {};
    Object.keys(petaTahunBerdata).forEach(function(t) { himpunan[t] = true; });
    let kini = tahunBerjalan();
    for (let y = TAHUN_AWAL_SISTEM; y <= kini + 1; y++) himpunan[String(y)] = true;
    if (TAHUN_AKTIF) himpunan[TAHUN_AKTIF] = true;
    daftarTahunTersedia = Object.keys(himpunan).sort();
}

function renderDropdownTahun() {
    let wadah = document.getElementById('tahunDropdown');
    let teks = document.getElementById('teksTahunAktif');
    if (teks) teks.innerText = ambilTahunAktif();
    if (!wadah) return;
    wadah.innerHTML = daftarTahunTersedia.map(function(t) {
        let adaData = petaTahunBerdata[t] === true;
        let aktif = (t === ambilTahunAktif());
        return `<div class="tahun-item${aktif ? ' aktif' : ''}" onclick="setTahunAktif('${t}')">
            <span class="tahun-item-label"><span class="tahun-dot${adaData ? ' ada' : ''}"></span>${t}</span>
            <span class="tahun-ket">${aktif ? '<i class="fa-solid fa-check"></i> Dipantau' : (adaData ? 'Ada data' : 'Belum ada data')}</span>
        </div>`;
    }).join('');
}

window.toggleDropdownTahun = function(ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    let sel = document.getElementById('tahunSelector');
    if (sel) sel.classList.toggle('buka');
};

window.setTahunAktif = function(tahun) {
    tahun = String(tahun);
    let sel = document.getElementById('tahunSelector');
    if (sel) sel.classList.remove('buka');
    if (tahun === ambilTahunAktif()) return;
    TAHUN_AKTIF = tahun;
    localStorage.setItem('tahunLRA', tahun);
    perbaruiTampilanTahun();
    restartSensorSiluman();
    muatSinyalDanStatus();
};

function perbaruiTampilanTahun() {
    let thn = ambilTahunAktif();
    let elPill = document.getElementById('teksTahunAktif');
    let elSidebar = document.getElementById('sidebarTahunTeks');
    let elBadge = document.getElementById('badgeTahunAktif');
    if (elPill) elPill.innerText = thn;
    if (elSidebar) elSidebar.innerText = thn;
    if (elBadge) elBadge.innerText = 'TAHUN ' + thn;
    document.title = `Dashboard Pengawasan LRA | Kabupaten Luwu ${thn}`;
    renderDropdownTahun();
}

function restartSensorSiluman() {
    tokenSensorAktif++;
    if (firebaseEventSource) { try { firebaseEventSource.close(); } catch (e) {} firebaseEventSource = null; }
    sensorPertamaKali = true;
    aktifkanSensorSiluman();
}

async function siapkanSistemTahun() {
    await muatDaftarTahun();
    let tersimpan = localStorage.getItem('tahunLRA');
    let pilihan = (tersimpan && daftarTahunTersedia.indexOf(tersimpan) !== -1) ? tersimpan : String(tahunBerjalan());
    if (daftarTahunTersedia.indexOf(pilihan) === -1) pilihan = daftarTahunTersedia[daftarTahunTersedia.length - 1] || String(TAHUN_AWAL_SISTEM);
    TAHUN_AKTIF = pilihan;
    localStorage.setItem('tahunLRA', pilihan);
    perbaruiTampilanTahun();
}

// Tutup kotak tahun kalau klik di luar area pemilih tahun
document.addEventListener('click', function(e) {
    let sel = document.getElementById('tahunSelector');
    if (sel && !sel.contains(e.target)) sel.classList.remove('buka');
});

// Tahun pada kartu login mengikuti tahun berjalan (bukan tahun aktif dashboard)
(function() {
    let elTahunFooter = document.getElementById('loginTahunFooter');
    if (elTahunFooter) elTahunFooter.innerText = String(tahunBerjalan());
})();

// ==========================================
// [FUNGSI ANTARMUKA: MATA, TEMA, & LACI MENU]
// ==========================================
window.toggleMata = function(inputId, iconId) {
    let inp = document.getElementById(inputId);
    let icon = document.getElementById(iconId);
    if (inp.type === 'password') {
        inp.type = 'text';
        icon.classList.replace('fa-eye-slash', 'fa-eye');
        icon.style.color = '#3b5998';
    } else {
        inp.type = 'password';
        icon.classList.replace('fa-eye', 'fa-eye-slash');
        icon.style.color = '#94a3b8';
    }
};

window.ubahMataLogin = function() { toggleMata('inputSandiLogin', 'toggleMataLogin'); }

window.toggleSubMenu = function(menuId) {
    let menu = document.getElementById(menuId);
    let icon = document.getElementById('arrow-' + menuId);
    if (menu.classList.contains('active')) {
        menu.classList.remove('active');
        icon.classList.remove('rotate');
    } else {
        menu.classList.add('active');
        icon.classList.add('rotate');
    }
};

window.toggleSidebar = function() {
    document.getElementById('premiumSidebar').classList.toggle('active');
    let overlay = document.getElementById('sidebarOverlay');
    if (document.getElementById('premiumSidebar').classList.contains('active')) {
        overlay.style.display = 'block';
        setTimeout(() => overlay.classList.add('active'), 10);
    } else {
        overlay.classList.remove('active');
        setTimeout(() => overlay.style.display = 'none', 300);
    }
};

window.toggleTheme = function() {
    let body = document.body;
    let icon = document.getElementById('themeIcon');
    body.classList.toggle('dark-mode');
    
    if (body.classList.contains('dark-mode')) {
        icon.classList.replace('fa-moon', 'fa-sun');
        localStorage.setItem('temaLRA', 'dark');
        if(grafikStatistik) { Chart.defaults.color = '#ffffff'; grafikStatistik.update(); }
    } else {
        icon.classList.replace('fa-sun', 'fa-moon');
        localStorage.setItem('temaLRA', 'light');
        if(grafikStatistik) { Chart.defaults.color = '#0f172a'; grafikStatistik.update(); }
    }
};

// ==========================================
// [GERBANG LOGIN ANTI-HACKER (VERIFIKASI MEMORI)]
// ==========================================
function verifikasiSandiFirebase(sandiInput) {
    return fetch(`${FIREBASE_URL}pengaturan_sistem/sandi_admin.json`).then(r => {
        if (!r.ok) throw new Error('Gagal membaca data');
        return r.text();
    }).then(sandiTersimpan => {
        if (sandiTersimpan === 'null' || sandiTersimpan === undefined || sandiTersimpan === null) {
            throw new Error('Konfigurasi sandi belum ada di server');
        }
        sandiTersimpan = sandiTersimpan.replace(/^"|"$/g, '');
        return sandiInput === sandiTersimpan;
    });
}

function lakukanPatchOtoritas(dataBody) {
    return fetch(`${FIREBASE_URL}pengaturan_sistem.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataBody)
    });
}

document.getElementById("inputSandiLogin")?.addEventListener("keyup", function(event) {
    if (event.key === "Enter") prosesLogin();
});

window.prosesLogin = function() {
    let ketikanSandi = document.getElementById('inputSandiLogin').value;
    if (!ketikanSandi) { Swal.fire('Kredensial Kosong', 'Harap masukkan sandi master.', 'warning'); return; }

    let btn = document.getElementById('btnLogin');
    btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin me-2"></i> MENGOTENTIKASI...';
    btn.disabled = true;

    verifikasiSandiFirebase(ketikanSandi).then(cocok => {
        if (cocok) {
            sandiSesiAktif = ketikanSandi; 
            sessionStorage.setItem(KUNCI_SESI, ketikanSandi); 
            mulaiSistemUtama();
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Otorisasi Diterima.', showConfirmButton: false, timer: 2000 });
        } else {
            Swal.fire('Akses Ditolak!', 'Sandi tidak dikenali.', 'error');
            btn.innerHTML = '<i class="fa-solid fa-right-to-bracket me-2"></i> MASUK SISTEM';
            btn.disabled = false;
        }
    }).catch(e => {
        Swal.fire('Koneksi Gagal', 'Gagal terhubung ke server.', 'error');
        btn.innerHTML = '<i class="fa-solid fa-right-to-bracket me-2"></i> MASUK SISTEM';
        btn.disabled = false;
    });
}

async function mulaiSistemUtama() {
    document.getElementById('loginGate').style.display = 'none';
    document.getElementById('appDashboard').style.display = 'flex';
    
    let btnLogin = document.getElementById('btnLogin');
    if(btnLogin) {
        btnLogin.innerHTML = '<i class="fa-solid fa-right-to-bracket me-2"></i> MASUK SISTEM';
        btnLogin.disabled = false;
    }
    
    if (localStorage.getItem('temaLRA') === 'dark') {
        document.body.classList.add('dark-mode');
        document.getElementById('themeIcon').classList.replace('fa-moon', 'fa-sun');
    }
    
    jalankanJam();
    inisialisasiGrafik(); 
    await siapkanSistemTahun();
    muatSinyalDanStatus(); 
    aktifkanSensorSiluman(); 
}

window.onload = function() {
    let memoriTersimpan = sessionStorage.getItem(KUNCI_SESI);
    if (memoriTersimpan) {
        verifikasiSandiFirebase(memoriTersimpan).then(cocok => {
            if (cocok) {
                sandiSesiAktif = memoriTersimpan;
                mulaiSistemUtama();
            } else {
                sessionStorage.removeItem(KUNCI_SESI);
            }
        }).catch(() => {
            sessionStorage.removeItem(KUNCI_SESI);
        });
    }
};

function jalankanJam() {
    setInterval(() => { document.getElementById('liveClock').innerText = new Date().toLocaleTimeString('id-ID', { hour12: false }); }, 1000);
}

// ==========================================
// [MESIN TELEMETRI KUOTA (GLOBAL CLOUD SYNC)]
// ==========================================
let bufferBitaLokal = 0;
let bufferHitLokal = 0;
let timerSinkronisasi = null;

function catatPemakaianKuota(ukuranBita) {
    // 1. Simpan di memori sementara (Buffer Anti-Spam Server)
    bufferBitaLokal += ukuranBita;
    bufferHitLokal += 1;

    // 2. Tunda pengiriman selama 5 detik setelah aktivitas berhenti agar tidak membuat server Firebase jebol
    clearTimeout(timerSinkronisasi);
    timerSinkronisasi = setTimeout(() => {
        sinkronkanTelemetriKeServer();
    }, 5000);
}

async function sinkronkanTelemetriKeServer() {
    if (bufferBitaLokal === 0 && bufferHitLokal === 0) return;

    try {
        // Ambil data Global milik seluruh Admin dari Firebase
        let res = await fetch(`${FIREBASE_URL}telemetri_global.json?r=${Date.now()}`);
        let dataGlobal = await res.json() || {};

        // Cek Tanggal Hari Ini (WITA)
        let tglHariIni = new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Makassar' });

        // RESET OTOMATIS JIKA BERGANTI HARI
        if (dataGlobal.tanggal !== tglHariIni) {
            dataGlobal.tanggal = tglHariIni;
            dataGlobal.bandwidth_harian = 0;
            dataGlobal.hit_harian = 0;
        }

        // Tambahkan aktivitas Admin ini ke dalam Panci Global
        dataGlobal.bandwidth_harian = (dataGlobal.bandwidth_harian || 0) + bufferBitaLokal;
        dataGlobal.hit_harian = (dataGlobal.hit_harian || 0) + bufferHitLokal;
        
        // Estimasi Ukuran Database Real-Time (Akurat mengikuti jumlah data masuk)
        let estimasiSize = (dataGlobal.estimasi_penyimpanan || 150000) + (bufferBitaLokal * 0.02); 
        if(estimasiSize > 1024 * 1024 * 1024) estimasiSize = 1024 * 1024 * 1024; // Limit 1 GB
        dataGlobal.estimasi_penyimpanan = estimasiSize;

        // Kosongkan buffer lokal
        bufferBitaLokal = 0;
        bufferHitLokal = 0;

        // Tembakkan ulang ke Firebase agar Admin lain bisa melihatnya!
        await fetch(`${FIREBASE_URL}telemetri_global.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataGlobal)
        });

        // Perbarui layar dengan data global
        updateLayarTelemetri(dataGlobal);

    } catch (error) {
        console.warn("Sinkronisasi Telemetri Tertunda", error);
    }
}

function updateLayarTelemetri(data) {
    let maxStorage = 1024 * 1024 * 1024; // 1 GB (Kapasitas Gratis Firebase)
    let currentStorage = data.estimasi_penyimpanan || 0;
    
    // Perhitungan Dinamis (KB atau MB)
    let formatPenyimpanan = currentStorage > (1024 * 1024) 
        ? `${(currentStorage / (1024 * 1024)).toFixed(2)} MB` 
        : `${(currentStorage / 1024).toFixed(2)} KB`;
        
    let persenStorage = (currentStorage / maxStorage) * 100;

    let elPenyimpanan = document.getElementById('teksPenyimpananGlobal');
    let barPenyimpanan = document.getElementById('barPenyimpanan');
    let elHit = document.getElementById('teksHitHarian');
    let elBandwidth = document.getElementById('teksBandwidthHarian');

    if (elPenyimpanan) elPenyimpanan.innerText = `${formatPenyimpanan} / 1024 MB`;
    if (barPenyimpanan) barPenyimpanan.style.width = `${Math.min(persenStorage, 100)}%`;
    
    if (elHit) elHit.innerText = `${data.hit_harian || 0} Kali Tarikan`;
    
    if (elBandwidth) {
        let bw = data.bandwidth_harian || 0;
        if (bw > 1024 * 1024) elBandwidth.innerText = `${(bw / (1024*1024)).toFixed(2)} MB`;
        else elBandwidth.innerText = `${(bw / 1024).toFixed(2)} KB`;
    }
}

// Tarik data pertama kali saat Admin Login
setTimeout(() => sinkronkanTelemetriKeServer(), 2000);

// ==========================================
// [ANIMASI DROPDOWN KUOTA]
// ==========================================
window.toggleDropdownKuota = function() {
    let wadah = document.getElementById('wadahDetailKuota');
    let ikon = document.getElementById('ikonDropdownKuota');
    let card = document.getElementById('cardServerKouta');
    
    if (wadah.style.display === 'none') {
        wadah.style.display = 'block';
        card.style.height = 'auto'; 
        setTimeout(() => {
            wadah.style.opacity = '1';
            wadah.style.transform = 'translateY(0)';
            ikon.style.transform = 'rotate(180deg)';
            ikon.style.color = '#3b82f6';
        }, 10);
    } else {
        wadah.style.opacity = '0';
        wadah.style.transform = 'translateY(-10px)';
        ikon.style.transform = 'rotate(0deg)';
        ikon.style.color = 'var(--text-muted)';
        setTimeout(() => {
            wadah.style.display = 'none';
        }, 300);
    }
};

let firebaseEventSource = null;
let sensorPertamaKali = true; 
let tokenSensorAktif = 0;

function aktifkanSensorSiluman() {
        // [V10] Token generasi sensor: sensor tahun lama dilarang menyala kembali sendiri
        let tokenSensorSaya = ++tokenSensorAktif;
    if (!firebaseEventSource) {
        // [INJEKSI CERDAS] Bungkus dengan fungsi agar bisa memanggil dirinya sendiri jika putus
        function hubungkanRadar() {
            if (tokenSensorSaya !== tokenSensorAktif) return;
            firebaseEventSource = new EventSource(`${FIREBASE_URL}radar_${ambilTahunAktif()}.json`);
            
            // Kunci penahan debounce untuk menghindari pembacaan berulang-ulang sepotong demi sepotong
        let penahanSinyalRadar = null;

        firebaseEventSource.addEventListener('put', function(e) {
            if (sensorPertamaKali) {
                sensorPertamaKali = false;
                return; 
            }
            
            let ind = document.getElementById('indikatorRadar');
            if(ind) ind.innerHTML = '<i class="fa-solid fa-bolt text-warning me-1"></i> Mendeteksi Pergerakan SKPD...';
            
            // [INJEKSI DEWA: ANTI-REPEATED READ]
            // Batalkan fetch jika ada paket pecahan lain yang masuk dalam rentang 400ms.
            // Ini memaksa sistem memuat data LANGSUNG KESELURUHAN secara utuh setelah stabil!
            clearTimeout(penahanSinyalRadar);
            penahanSinyalRadar = setTimeout(function() {
                muatSinyalDanStatus();
            }, 400); 
        });

            firebaseEventSource.addEventListener('keep-alive', function(e) {});

            // [ANTI-DELAY / ANTI-MATI SURI] Jika internet ngadat, paksa sambung ulang dalam 3 detik!
            firebaseEventSource.onerror = function() {
                firebaseEventSource.close();
                firebaseEventSource = null;
                if (tokenSensorSaya === tokenSensorAktif) setTimeout(hubungkanRadar, 3000);
            };
        }
        hubungkanRadar();
    }
}

// ==========================================
// [INISIALISASI GRAFIK & SINKRONISASI]
// ==========================================
function inisialisasiGrafik() {
    const ctx = document.getElementById('chartStatistik').getContext('2d');
    Chart.defaults.color = document.body.classList.contains('dark-mode') ? '#ffffff' : '#0f172a';
    
    if(grafikStatistik) grafikStatistik.destroy(); 
    
    grafikStatistik = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Belum Mulai', 'Sedang Proses', 'Selesai 100%'],
            datasets: [{
                label: 'Jumlah SKPD',
                data: [0, 0, 0],
                backgroundColor: ['rgba(100, 116, 139, 0.7)', 'rgba(245, 158, 11, 0.8)', 'rgba(16, 185, 129, 0.8)'],
                borderWidth: 0,
                borderRadius: 6,
                barPercentage: 0.5
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 } },
                x: { grid: { display: false } }
            }
        }
    });
}

function updateStatistikRadar(total, proses, tuntas) {
    let elTotal = document.getElementById('statTotal'); let elProses = document.getElementById('statProses'); let elTuntas = document.getElementById('statTuntas');
    if(elTotal) elTotal.innerText = total; if(elProses) elProses.innerText = proses; if(elTuntas) elTuntas.innerText = tuntas;
    if(grafikStatistik) {
        grafikStatistik.data.datasets[0].data = [total - (proses + tuntas), proses, tuntas];
        grafikStatistik.update();
    }
}

window.muatSinyalDanStatus = function() {
    let ind = document.getElementById('indikatorRadar');
    if(ind) ind.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin me-1"></i> Memuat...';
    
    Promise.all([
        fetch(`${FIREBASE_URL}radar_${ambilTahunAktif()}.json?r=${Date.now()}`).then(r => r.text()),
        fetch(`${FIREBASE_URL}pengaturan_sistem.json?r=${Date.now()}`).then(r => r.text())
    ]).then(([radarTxt, sistemTxt]) => {
        
        let beratBita = new Blob([radarTxt, sistemTxt]).size;
        catatPemakaianKuota(beratBita);

        let dataRadar = radarTxt !== "null" ? JSON.parse(radarTxt) : {};
        let dataSistem = sistemTxt !== "null" ? JSON.parse(sistemTxt) : {};

        if(ind) ind.innerHTML = '<i class="fa-solid fa-satellite-dish text-success me-1"></i> AKTIF';
        let elWaktuUpdate = document.getElementById('waktuUpdateTerakhir');
        if(elWaktuUpdate) elWaktuUpdate.innerText = new Date().toLocaleTimeString('id-ID', {timeZone: 'Asia/Makassar', hour:'2-digit', minute:'2-digit', second:'2-digit'});
        
        let isLockedGlobal = dataSistem && dataSistem[`status_kunci_${ambilTahunAktif()}`] === true;
        statusSistemTerkini = isLockedGlobal; 
        
        let statusBox = document.getElementById('sidebarStatusBox');
        let headerBadge = document.getElementById('headerStatusBadge');

        if (isLockedGlobal) {
            if(statusBox) { statusBox.className = "sidebar-status-box status-box-closed"; statusBox.innerHTML = '<i class="fa-solid fa-lock me-2 text-danger"></i> Akses Global Ditutup'; }
            if(headerBadge) { headerBadge.className = "badge bg-danger px-3 py-2"; headerBadge.innerHTML = '<i class="fa-solid fa-lock me-1"></i> AKSES DITUTUP'; }
        } else {
            if(statusBox) { statusBox.className = "sidebar-status-box status-box-open"; statusBox.innerHTML = '<i class="fa-solid fa-lock-open me-2 text-success"></i> Akses Global Terbuka'; }
            if(headerBadge) { headerBadge.className = "badge bg-success px-3 py-2"; headerBadge.innerHTML = '<i class="fa-solid fa-lock-open me-1"></i> AKSES DIBUKA'; }
        }

        globalKunciSkpd = (dataSistem && dataSistem.kunci_skpd) ? dataSistem.kunci_skpd : {};
        // [V10] Master SKPD dinamis: pakai daftar dari server bila sudah pernah disimpan
        masterSkpdAktif = (dataSistem && Array.isArray(dataSistem.master_skpd) && dataSistem.master_skpd.length > 0)
            ? dataSistem.master_skpd.filter(function(x) { return x && x.kode && x.nama; })
            : null;
        radarDataMentah = [];
        window.daftarSkpdOnline = []; 
        let totalSkpd = 0, prosesSkpd = 0, tuntasSkpd = 0;
        let pesanKosong = document.getElementById('pesanKosong');

        if (!dataRadar || Object.keys(dataRadar).length === 0) {
            if(pesanKosong) pesanKosong.style.display = 'block';
            // [V10] Tahun tanpa data: tampil jujur kosong — TIDAK pernah meminjam data tahun lain
            window.dataIndukGlobal = [];
            window.dataBawahanGlobal = [];
            radarDataMentah = [];
            window.daftarSkpdOnline = [];
            renderTabelRadar([], 'badanRadar');
            renderTabelRadar([], 'badanRadarBawahan');
            let elOn = document.getElementById('teksJumlahOnline');
            if (elOn) elOn.innerText = '0 Online';
            let badgeBawahanKosong = document.getElementById('badgeCounterBawahan');
            if (badgeBawahanKosong) {
                badgeBawahanKosong.innerHTML = '0 Terdeteksi';
                badgeBawahanKosong.style.background = 'rgba(59,130,246,0.1)';
                badgeBawahanKosong.style.color = '#3b82f6';
                badgeBawahanKosong.style.borderColor = 'rgba(59,130,246,0.2)';
            }
            updateStatistikRadar(ambilMasterSkpd().length, 0, 0);
            return;
        }
        if(pesanKosong) pesanKosong.style.display = 'none';

        // === [INJEKSI DEWA: FILTER DUPLIKASI SKPD & PENGGABUNGAN CERDAS] ===
        let petaSkpdUnik = {};

        // LOOP 1: Menyaring SKPD yang double (PAD vs Belanja)
        for (let kode in dataRadar) {
            let info = dataRadar[kode];
            let namaRaw = info.nama_skpd || "Instansi Anonim";
            
            let namaBersih = namaRaw.toUpperCase().replace(/\s+/g, ' ').trim();
            let isPadOnly = kode.startsWith('PAD_');
            let persenMentah = parseFloat(info.persentase || 0);
            let persenAkurat = parseFloat(persenMentah.toFixed(2));
            
            let waktuAsli = info.waktu_update;
            let ts = (!isNaN(waktuAsli) && waktuAsli !== null && waktuAsli !== "") ? Number(waktuAsli) : 0;

            if (!petaSkpdUnik[namaBersih]) {
                petaSkpdUnik[namaBersih] = {
                    kode_asli: kode,
                    nama: namaRaw,
                    persen: persenAkurat,
                    waktu_ts: ts,
                    waktu_str: waktuAsli,
                    is_pad_only: isPadOnly,
					sisa: info.sisa_belum_terinci !== undefined ? parseFloat(info.sisa_belum_terinci) : null, 
                    valid: info.status_valid !== undefined ? info.status_valid : true
                };
            } 
			
			else {
                let dataLama = petaSkpdUnik[namaBersih];
                
                if (dataLama.is_pad_only && !isPadOnly) {
                    dataLama.kode_asli = kode;
                    dataLama.persen = persenAkurat; 
                    dataLama.is_pad_only = false;
                    dataLama.nama = namaRaw;
                } else if (!dataLama.is_pad_only && !isPadOnly) {
                    if (ts > dataLama.waktu_ts) {
                        dataLama.kode_asli = kode;
                        dataLama.persen = persenAkurat;
                        dataLama.nama = namaRaw;
                    }
                }
                
                if (ts > dataLama.waktu_ts) {
                    dataLama.waktu_ts = ts;
                    dataLama.waktu_str = waktuAsli;
                }
            }
        }

        // LOOP 2: Menghitung Statistik & Merakit Data Mentah untuk di Sorting
        for (let namaBersih in petaSkpdUnik) {
            let item = petaSkpdUnik[namaBersih];
            
            let waktuUpdateManusia = "Belum ada riwayat";
            let ts = item.waktu_ts;
            
            if (ts > 0) {
                let selisihMenit = (Date.now() - ts) / (1000 * 60);
                if (selisihMenit <= 15) {
                    window.daftarSkpdOnline.push(item.nama);
                }
                
                let objDate = new Date(ts);
                if (!isNaN(objDate.getTime())) {
                    let tgl = objDate.toLocaleDateString('id-ID', { timeZone: 'Asia/Makassar', day: '2-digit', month: 'short', year: 'numeric' });
                    let jam = objDate.toLocaleTimeString('id-ID', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':');
                    waktuUpdateManusia = `${tgl}, ${jam} WITA`; 
                } else {
                    waktuUpdateManusia = item.waktu_str;
                }
            } else {
                waktuUpdateManusia = item.waktu_str || "Belum ada riwayat";
            }

            // Hitung statistik (Akurat 1 Dinas = 1 Hitungan)
            totalSkpd++;
            if (item.persen === 100) tuntasSkpd++; 
            else if (item.persen > 0) prosesSkpd++;

            // Masukkan data murni untuk dirender ke tabel
            radarDataMentah.push({
                kode_asli: item.kode_asli, 
                kode_format: item.kode_asli.replace(/_/g, '.'), 
                nama: item.nama, 
                persen: item.persen,
                sisa: item.sisa,       
                valid: item.valid,     
                waktu_update: waktuUpdateManusia,
                waktu_mesin: ts
            });
        }
        // =====================================================================
        
        let elTeksOnline = document.getElementById('teksJumlahOnline');
        if (elTeksOnline) elTeksOnline.innerText = `${window.daftarSkpdOnline.length} Online`;      
        
        // BARIS INI KITA HAPUS: updateStatistikRadar(totalSkpd, prosesSkpd, tuntasSkpd);
        
        // === [INJEKSI DEWA: ALGORITMA LEADERBOARD KLASEMEN] ===
        radarDataMentah.sort((a, b) => {
            if (b.persen !== a.persen) return b.persen - a.persen; 
            return b.waktu_mesin - a.waktu_mesin;
        });
        
        // =====================================================================
        // [KECERDASAN BARU] : PEMISAHAN OTOMATIS INDUK & BAWAHAN
        // =====================================================================
        window.dataIndukGlobal = [];
        window.dataBawahanGlobal = [];

        // Variabel penampung murni HANYA untuk Induk
        let murniProsesInduk = 0;
        let murniTuntasInduk = 0;

        radarDataMentah.forEach(item => {
            // Bersihkan kode untuk dicocokkan dengan MASTER_SKPD_LUWU
            let masukCore = item.kode_asli.replace(/^PAD_/, '').replace(/[_.]0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
            
            // Cek apakah dia termasuk di dalam 57 SKPD Induk?
            let isInduk = ambilMasterSkpd().some(master => {
                let masterCore = master.kode.replace(/\.0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
                return (masterCore === masukCore) || (master.nama.toUpperCase().trim() === item.nama.toUpperCase().trim());
            });

            // Pisahkan secara presisi ke kamarnya masing-masing
            if (isInduk) {
                window.dataIndukGlobal.push(item);
                
                // KECERDASAN TAMBAHAN: Hitung statistik HANYA jika dia adalah Induk!
                if (item.sisa === 0 && item.persen > 0 && item.valid !== false) murniTuntasInduk++;
                else if (item.persen > 0) murniProsesInduk++;
            } else {
                window.dataBawahanGlobal.push(item);
            }
        });

        // 1. Lempar data ke dua tabel yang berbeda di Dashboard
        renderTabelRadar(window.dataIndukGlobal, 'badanRadar');
        renderTabelRadar(window.dataBawahanGlobal, 'badanRadarBawahan');
        
        // 2. TEMBAKKAN ANGKA MURNI KE KOTAK & GRAFIK STATISTIK!
        // Memakai angka mutlak dari jumlah MASTER (57 Instansi) agar grafik "Belum Mulai" bekerja sempurna!
        let totalIndukMutlak = ambilMasterSkpd().length; 
        updateStatistikRadar(totalIndukMutlak, murniProsesInduk, murniTuntasInduk);
        // =====================================================================

		// 3. SUNTIKAN KECERDASAN LENCANA (BADGE) DROPDOWN BAWAHAN
        let badgeBawahan = document.getElementById('badgeCounterBawahan');
        if (badgeBawahan) {
            if (window.dataBawahanGlobal.length > 0) {
                // Jika ada Puskesmas yang masuk, lencana berubah Hijau Menyala!
                badgeBawahan.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> ${window.dataBawahanGlobal.length} Terdeteksi`;
                badgeBawahan.style.background = 'rgba(16, 185, 129, 0.1)';
                badgeBawahan.style.color = '#10b981';
                badgeBawahan.style.borderColor = 'rgba(16, 185, 129, 0.2)';
            } else {
                // Jika masih kosong, lencana kembali kalem warna Biru Redup
                badgeBawahan.innerHTML = `0 Terdeteksi`;
                badgeBawahan.style.background = 'rgba(59,130,246,0.1)';
                badgeBawahan.style.color = '#3b82f6';
                badgeBawahan.style.borderColor = 'rgba(59,130,246,0.2)';
            }
        }
		
    }).catch(e => {
        console.error("Kesalahan Sistem:", e); // Menampilkan detail error di konsol jika terjadi lagi
        if(ind) ind.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-danger me-1"></i> Gagal Sinkron';
    });
}

// ==========================================
// [OTORITAS & MANAJEMEN DATABASE PRE-CHECK]
// ==========================================
window.ubahStatusSistem = function(perintahKunci) {
    if (perintahKunci === statusSistemTerkini) { Swal.fire({ icon: 'info', title: 'Tidak Ada Perubahan', text: perintahKunci ? "Akses penginputan data SKPD SUDAH DITUTUP." : "Akses penginputan data SKPD SUDAH DIBUKA.", confirmButtonColor: '#1e3a5f' }); return; }
    Swal.fire({
        title: perintahKunci ? "Tutup Akses Global?" : "Buka Akses Global?",
        html: `<div style="font-size:13px; margin-bottom:15px; color: var(--text-primary);">${perintahKunci ? "Status penginputan semua SKPD akan dikunci." : "Semua SKPD bisa melakukan penginputan kembali."}</div>
               <div style="position:relative; width:85%; margin:0 auto;">
                   <input type="password" id="inputSandiRahasia" class="swal2-input m-0 w-100" style="padding-right:40px;" placeholder="Sandi otoritas...">
                   <i class="fa-solid fa-eye-slash" id="mataGembokGlobal" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); cursor:pointer; color:#94a3b8;" onclick="toggleMata('inputSandiRahasia', 'mataGembokGlobal')"></i>
               </div>`,
        showCancelButton: true, confirmButtonColor: perintahKunci ? '#dc2626' : '#10b981',
        preConfirm: () => {
            let sandi = document.getElementById('inputSandiRahasia').value;
            if(!sandi) { Swal.showValidationMessage('Sandi wajib diisi'); return false; }
            return sandi;
        }
    }).then((res) => {
        if(res.isConfirmed && res.value) {
            Swal.fire({ title: 'Memverifikasi...', didOpen: () => Swal.showLoading() });
            verifikasiSandiFirebase(res.value).then(cocok => {
                if (!cocok) { Swal.fire('Ditolak!', 'Sandi otoritas salah.', 'error'); return; }
                return lakukanPatchOtoritas({ [`status_kunci_${ambilTahunAktif()}`]: perintahKunci });
            }).then(r => {
                if (r && r.ok) { muatSinyalDanStatus(); Swal.fire('Berhasil', 'Sistem diperbarui', 'success'); }
            }).catch(() => Swal.fire('Ditolak!', 'Sandi otoritas salah.', 'error'));
        }
    });
}

window.backupTotalDatabase = function() {
    Swal.fire({
        title: 'Konfirmasi Cadangkan Data?', text: "Proses ini akan menyimpan seluruh data LRA SKPD (semua tahun yang tersedia di server).",
        showCancelButton: true, confirmButtonText: 'Ok Bos', confirmButtonColor: '#2563eb'
    }).then((result) => {
        if (result.isConfirmed) {
            Swal.fire({ title: 'Memverifikasi Otoritas...', didOpen: () => Swal.showLoading() });
            verifikasiSandiFirebase(sandiSesiAktif).then(cocok => {
                if (!cocok) { Swal.fire('Akses Ditolak', 'Sesi tidak valid. Silakan logout dan login ulang.', 'error'); throw new Error('Sesi kadaluarsa'); }
                return deteksiTahunServer();
            }).then(async function(petaTahun) {
                // [V10] Cadangkan SEMUA tahun yang benar-benar ada datanya di server
                let tahunAda = Object.keys(petaTahun || {}).sort();
                if (tahunAda.length === 0) tahunAda = [ambilTahunAktif()];

                let backupGabungan = { pengaturan_sistem: {} };
                for (let i = 0; i < tahunAda.length; i++) {
                    let y = tahunAda[i];
                    let lraData = await fetch(`${FIREBASE_URL}lra_${y}.json`).then(r => r.json()).catch(() => null);
                    let radarData = await fetch(`${FIREBASE_URL}radar_${y}.json`).then(r => r.json()).catch(() => null);
                    backupGabungan[`lra_${y}`] = lraData || {};
                    backupGabungan[`radar_${y}`] = radarData || {};
                }
                let sistemData = await fetch(`${FIREBASE_URL}pengaturan_sistem.json`).then(r => r.json()).catch(() => null);
                backupGabungan.pengaturan_sistem = sistemData || {};
                delete backupGabungan.pengaturan_sistem.sandi_admin;
                let blob = new Blob([JSON.stringify(backupGabungan, null, 2)], { type: "application/json" });
                let a = document.createElement('a'); a.href = URL.createObjectURL(blob);
                let tk = new Date(); let nf = `BACKUP_LRA_${tk.getFullYear()}${String(tk.getMonth()+1).padStart(2,'0')}${String(tk.getDate()).padStart(2,'0')}_${String(tk.getHours()).padStart(2,'0')}${String(tk.getMinutes()).padStart(2,'0')}.json`;
                a.download = nf; document.body.appendChild(a); a.click(); a.remove();
                Swal.fire('Backup Sukses', `${tahunAda.length} tahun data tercadangkan (${tahunAda.join(', ')})<br>Nama file: ${nf}`, 'success');
            }).catch(() => Swal.fire('Backup Gagal', 'Terjadi gangguan koneksi saat membaca server.', 'error'));
        }
    });
}

window.triggerRestoreDatabase = function() {
    if(statusSistemTerkini === true) { Swal.fire({ icon: 'warning', title: 'Sistem Terkunci!', text: 'Harap klik BUKA AKSES GLOBAL terlebih dahulu sebelum melakukan Restore.', confirmButtonColor: '#1e3a5f' }); return; }
    Swal.fire({
        title: 'KONFIRMASI PEMULIHAN DATA', html: 'Anda akan menimpa database server saat ini menggunakan file cadangan lokal.<br><br><b>Masukkan Kata Sandi:</b>',
        input: 'password', showCancelButton: true, confirmButtonColor: '#d97706',
        preConfirm: (sandi) => { if(!sandi) Swal.showValidationMessage('Sandi wajib diisi'); return sandi; }
    }).then((result) => {
        if(result.isConfirmed) {
            Swal.fire({ title: 'Memeriksa Otoritas...', didOpen: () => Swal.showLoading() });
            verifikasiSandiFirebase(result.value).then(cocok => {
                if (!cocok) { Swal.fire('Akses Ditolak', 'Sandi otoritas salah.', 'error'); return; }
                Swal.close(); 
                document.getElementById('fileRestore').click(); 
            }).catch(() => Swal.fire('Galat', 'Gagal memverifikasi.', 'error'));
        }
    });
}

window.prosesRestoreDatabase = function(event) {
    let file = event.target.files[0]; if (!file) return;
    let reader = new FileReader();
    reader.onload = function(e) {
        try {
            let jsonData = JSON.parse(e.target.result);
            // [V10] Terima kunci tahun apa pun (lra_2026, radar_2027, dst.) — file backup lama tetap sah
            let kunciTahunValid = Object.keys(jsonData).filter(function(k) { return /^(lra|radar)_\d{4}$/.test(k); });
            if (kunciTahunValid.length === 0) { Swal.fire('File Salah', 'Ini bukan file Backup LRA yang valid.', 'error'); return; }
            
            Swal.fire({ title: 'Memulihkan...', html: 'Mengirim ribuan baris data secara paralel...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
            let kumpulanJanjiUpload = [];
            
            kunciTahunValid.forEach(function(kunci) {
                for (let ks in jsonData[kunci]) kumpulanJanjiUpload.push(fetch(`${FIREBASE_URL}${kunci}/${ks}.json`, { method:'PUT', headers: {'Content-Type':'application/json'}, body:JSON.stringify(jsonData[kunci][ks]) }));
            });
            if (jsonData.pengaturan_sistem) {
                delete jsonData.pengaturan_sistem.sandi_admin;
                kumpulanJanjiUpload.push(fetch(`${FIREBASE_URL}pengaturan_sistem.json`, { method:'PATCH', headers: {'Content-Type':'application/json'}, body:JSON.stringify(jsonData.pengaturan_sistem) }));
            }

            Promise.all(kumpulanJanjiUpload).then(arr => {
                if (arr.every(r => r.ok)) {
                    muatSinyalDanStatus();
                    segarkanDaftarTahun();
                    Swal.fire('Pemulihan Selesai!', `Seluruh data berhasil dikembalikan (${kunciTahunValid.join(', ')}).`, 'success');
                }
                else { Swal.fire('Peringatan', 'Proses selesai, namun sebagian data ditolak.', 'warning'); }
            }).catch(err => Swal.fire('Koneksi Putus', 'Gagal saat proses pemulihan.', 'error'));
        } catch (err) { Swal.fire('File Rusak', 'Format file JSON korup.', 'error'); }
        event.target.value = ''; 
    }; reader.readAsText(file);
}

window.toggleKunciSkpd = function(kodeAsli, namaSkpd, perintahKunci) {
    Swal.fire({
        title: perintahKunci ? "Kunci Laporan SKPD?" : "Buka Kunci SKPD?",
        html: `<div style="font-size: 13px; text-align:left; margin-bottom:15px; color: var(--text-heading);">Instansi: <b>${namaSkpd}</b><br><br>${perintahKunci ? "Kunci Inputan SKPD ini pada:" : "Buka kembali akses input rincian untuk instansi ini?"}</div>
               ${perintahKunci ? `<select id="inputSemesterSkpd" class="swal2-select m-0 mb-3 w-100"><option value="Semester 1">Semester I (Jan - Jun)</option><option value="Semester 2">Semester II (1 Tahun)</option></select>` : ""}
               <div style="position: relative;">
               <input type="password" id="inputSandiPerSkpd" class="swal2-input m-0 w-100" style="padding-right:40px;" placeholder="Ketik sandi otoritas...">
               <i class="fa-solid fa-eye-slash" id="mataSandiSkpd" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%); cursor: pointer; color: #94a3b8;" onclick="toggleMata('inputSandiPerSkpd', 'mataSandiSkpd')"></i>
               </div>`,
        showCancelButton: true, confirmButtonColor: perintahKunci ? '#10b981' : '#dc2626',
        preConfirm: () => { return { sandi: document.getElementById('inputSandiPerSkpd').value, semester: perintahKunci ? document.getElementById('inputSemesterSkpd').value : "" }; }
    }).then((res) => {
        if (res.isConfirmed && res.value.sandi) {
            Swal.fire({ title: 'Memverifikasi...', didOpen: () => Swal.showLoading() });
            verifikasiSandiFirebase(res.value.sandi).then(cocok => {
                if (!cocok) { Swal.fire('Gagal', 'Sandi otoritas salah.', 'error'); throw new Error('Sandi salah'); }
                return lakukanPatchOtoritas({ [`kunci_skpd/${kodeAsli}/terkunci`]: perintahKunci, [`kunci_skpd/${kodeAsli}/semester`]: res.value.semester });
            }).then(r => { 
                if (r && r.ok) { muatSinyalDanStatus(); Swal.fire('Berhasil', `Instansi berhasil di${perintahKunci ? 'kunci' : 'buka'}.`, 'success'); }
            }).catch(() => {});
        }
    });
};

window.lihatDetailSkpd = function(kode) { Swal.fire('Informasi Modul', `Fasilitas pembacaan arsip untuk instansi ${kode.replace(/_/g, '.')} sedang dalam tahap pemutakhiran.`, 'info'); }

// =========================================================================
// [MESIN RENDER TABEL RADAR GANDA (DUAL ENGINE)]
// =========================================================================
function renderTabelRadar(dataArray, targetTbodyId = 'badanRadar') {
    let tbody = document.getElementById(targetTbodyId);
    if (!tbody) return;
    
    tbody.innerHTML = ''; 
    
    // Matikan/Hidupkan Pesan Kosong secara dinamis sesuai target tabel
    let targetPesanKosong = (targetTbodyId === 'badanRadar') ? 'pesanKosong' : 'pesanKosongBawahan';
    let pesanKosongEl = document.getElementById(targetPesanKosong);
    
    if (dataArray.length === 0) {
        if(pesanKosongEl) pesanKosongEl.style.display = 'block';
        return; // Hentikan render jika tidak ada data di kategori ini
    } else {
        if(pesanKosongEl) pesanKosongEl.style.display = 'none';
    }

    const fragmenMemori = document.createDocumentFragment();

    dataArray.forEach((item, index) => {
        let nilaiPersenNum = parseFloat(item.persen || 0);
        let nilaiPersen = nilaiPersenNum.toFixed(2);

        let isTuntas = (item.sisa === 0 && nilaiPersenNum > 0 && item.valid !== false);
        let isOver = (item.valid === false || nilaiPersenNum > 100);

        let warnaBar = isTuntas ? 'bg-success' : (isOver ? 'bg-danger' : (nilaiPersenNum >= 75 ? 'bg-warning' : 'bg-primary'));
        
        let infoGembok = globalKunciSkpd[item.kode_asli];
        let isDigembok = infoGembok && infoGembok.terkunci === true;
        
        let ts = '';
        if (isTuntas) {
            ts = `<span class="badge bg-success"><i class="fa-solid fa-check-double me-1"></i> Selesai 100%</span>`;
        } else if (isOver) {
            ts = `<span class="badge" style="background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; box-shadow: 0 2px 4px rgba(220, 38, 38, 0.1);"><i class="fa-solid fa-triangle-exclamation me-1"></i> OVERBUDGET (${nilaiPersen}%)</span>`;
        } else {
            ts = `<span class="fw-bold text-heading">${nilaiPersen}%</span>`;
        }
        
        if (isDigembok) ts += `<div class="mt-2"><span class="badge" style="background-color: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid #ef4444;"><i class="fa-solid fa-lock me-1"></i> TERKUNCI: Selesai ${infoGembok.semester}</span></div>`;

        let bgRowStyle = isDigembok ? 'border-left: 3px solid #ef4444;' : (isOver ? 'border-left: 4px solid #dc2626; background-color: #fff1f2;' : (isTuntas ? 'border-left: 3px solid #10b981;' : '')); 

        let elemenWaktu = item.waktu_update !== "Belum ada riwayat" 
            ? `<span style="color: var(--accent-blue);"><i class="fa-regular fa-clock me-1"></i> Terakhir Update: ${item.waktu_update}</span>` 
            : `<span style="color: var(--text-faint);"><i class="fa-solid fa-circle-minus me-1"></i> Belum ada riwayat</span>`;

        let tr = document.createElement('tr');
        if(bgRowStyle !== '') tr.style.cssText = bgRowStyle;
        
        let lebarVisual = nilaiPersenNum > 100 ? 100 : nilaiPersenNum;
        let amanNama = item.nama.replace(/'/g, "\\'").replace(/"/g, '&quot;');
        
        tr.innerHTML = `
            <td class="text-center fw-bold text-muted" style="vertical-align: middle;">${index + 1}</td>
            <td class="fw-bold text-muted" style="vertical-align: middle;">${item.kode_format}</td>
            <td style="vertical-align: middle;">
                <div class="fw-bold text-uppercase text-heading" style="margin-bottom: 6px;">${item.nama}</div>
                <!-- KODE CERDAS: Menambahkan ID pada blok waktu agar bisa diperbarui secara live -->
                <div id="waktu_update_${item.kode_asli}" style="font-size: 10px; font-family: var(--font-mono); background: var(--bg-page); border: 1px solid var(--border-light); display: inline-block; padding: 4px 8px; border-radius: 6px;">
                    ${elemenWaktu}
                </div>
            </td>
            <td style="vertical-align: middle;">
                <div class="d-flex justify-content-between mb-2">
                    <span class="text-muted d-flex align-items-center" style="font-size:11px;">
                        Inputan Realisasi 
                        <i class="fa-solid fa-arrows-rotate ms-2" style="cursor: pointer; color: #3b82f6; font-size: 11px; transition: 0.3s;" onclick="refreshRadarTunggal('${item.kode_asli}', this)" title="Tarik Persentase Asli dari Server"></i>
                    </span>
                    <span class="text-end" id="wrap_persen_${item.kode_asli}">${ts}</span>
                </div>
                <div class="progress-premium" id="container_bar_${item.kode_asli}" style="${isTuntas ? 'height: 6px;' : ''}">
                    <div id="bar_persen_${item.kode_asli}" class="progress-bar-glow h-100 ${warnaBar}" style="width: ${lebarVisual}%"></div>
                </div>
            </td>
            <td class="text-center" style="vertical-align: middle;">
                <button onclick="lihatDetailSkpd('${item.kode_asli}')" class="btn btn-outline-primary w-100 mb-1"><i class="fa-solid fa-magnifying-glass"></i> Rincian</button>
                <button onclick="mulaiAuditForensik('${item.kode_asli}', '${amanNama}')" class="btn btn-outline-warning w-100 mb-1" style="font-weight: 700; color: #d97706; border-color: #fbbf24;"><i class="fa-solid fa-file-shield"></i> Validasi</button>
                ${isDigembok ? `<button onclick="toggleKunciSkpd('${item.kode_asli}', '${amanNama}', false)" class="btn btn-danger w-100"><i class="fa-solid fa-unlock"></i> Buka Kunci</button>` : `<button onclick="toggleKunciSkpd('${item.kode_asli}', '${amanNama}', true)" class="btn btn-outline-success w-100"><i class="fa-solid fa-lock"></i> Kunci</button>`}
            </td>
        `;
        fragmenMemori.appendChild(tr);
    });
    tbody.appendChild(fragmenMemori);
}

window.filterRadar = function() {
    let k = document.getElementById('cariSkpd').value.toLowerCase();
    
    // Keamanan jika data belum termuat
    if (!window.dataIndukGlobal || !window.dataBawahanGlobal) return; 

    // Saring kedua tabel secara bersamaan (Real-Time)
    let filterInduk = window.dataIndukGlobal.filter(item => item.nama.toLowerCase().includes(k) || item.kode_format.includes(k));
    let filterBawahan = window.dataBawahanGlobal.filter(item => item.nama.toLowerCase().includes(k) || item.kode_format.includes(k));
    
    // Tampilkan hasil saringan
    renderTabelRadar(filterInduk, 'badanRadar');
    renderTabelRadar(filterBawahan, 'badanRadarBawahan');
}

// =========================================================================
// [ANIMASI KELAS DEWA] : TOGGLE DROPDOWN UNIT BAWAHAN
// =========================================================================
window.toggleDropdownBawahan = function() {
    let wadah = document.getElementById('wadahTabelBawahan');
    let ikon = document.getElementById('ikonDropdownBawahan');
    
    if (wadah.style.display === 'none') {
        // PERINTAH BUKA DROPDOWN
        wadah.style.display = 'block';
        // Memberi jeda 10ms agar CSS punya waktu merender animasi transisi
        setTimeout(() => {
            wadah.style.opacity = '1';
            wadah.style.transform = 'translateY(0)';
            ikon.style.transform = 'rotate(180deg)'; // Panah memutar ke atas
            ikon.style.color = '#3b82f6'; // Ikon menyala biru saat terbuka
        }, 10);
    } else {
        // PERINTAH TUTUP DROPDOWN
        wadah.style.opacity = '0';
        wadah.style.transform = 'translateY(-15px)'; // Efek melayang perlahan ke atas
        ikon.style.transform = 'rotate(0deg)'; // Panah memutar ke bawah lagi
        ikon.style.color = 'var(--text-muted)';
        
        // Sembunyikan elemen secara total setelah animasi selesai (400ms)
        setTimeout(() => {
            wadah.style.display = 'none';
        }, 400); 
    }
};

window.prosesLogout = function() {
    Swal.fire({
        title: 'Akhiri Sesi?', 
        html: '<span style="font-size: 14px; color: var(--text-muted);">Anda akan keluar dari sistem.</span>',
        icon: 'warning', 
        showCancelButton: true, 
        confirmButtonColor: '#dc2626', 
        cancelButtonColor: '#64748b', 
        confirmButtonText: '<i class="fa-solid fa-power-off me-1"></i> Ya, Keluar', 
        reverseButtons: true 
    }).then((result) => {
        if (result.isConfirmed) {
            sandiSesiAktif = ""; 
            sessionStorage.removeItem(KUNCI_SESI);
            
            if (firebaseEventSource) { firebaseEventSource.close(); firebaseEventSource = null; } 
            tokenSensorAktif++; // [V10] Pastikan timer sambung-ulang sensor lama ikut dimatikan

            Swal.fire({ 
                title: 'Menutup Akses...', 
                timer: 1000, 
                showConfirmButton: false, 
                allowOutsideClick: false, 
                didOpen: () => Swal.showLoading() 
            }).then(() => {
                document.getElementById('appDashboard').style.display = 'none';
                document.getElementById('loginGate').style.display = 'flex';
                
                let inputSandi = document.getElementById('inputSandiLogin');
                if(inputSandi) inputSandi.value = '';
            });
        }
    });
};

// ==========================================
// [FUNGSI POP-UP SKPD ONLINE]
// ==========================================
window.tampilkanDaftarOnline = function() {
    if (!window.daftarSkpdOnline || window.daftarSkpdOnline.length === 0) {
        Swal.fire({
            icon: 'info',
            title: 'Tidak Ada SKPD Aktif',
            text: 'Saat ini belum ada instansi yang melakukan transmisi data dalam 15 menit terakhir.',
            confirmButtonColor: '#1e3a5f'
        });
        return;
    }

    // Susun HTML untuk daftar SKPD
    let listHtml = '<div style="max-height: 280px; overflow-y: auto; text-align: left; font-size: 12px; font-family: var(--font-mono); background: var(--bg-page); padding: 12px; border-radius: 8px; border: 1px solid var(--border-light);">';
    
    // Urutkan nama sesuai abjad agar rapi
    let daftarUrut = window.daftarSkpdOnline.sort();
    
    daftarUrut.forEach(nama => {
        listHtml += `<div style="padding: 10px 8px; border-bottom: 1px dashed var(--border-default); color: var(--text-heading); display: flex; align-items: center;">
                        <span class="status-dot-bar" style="margin-right: 10px; background-color: #10b981; box-shadow: 0 0 6px #10b981;"></span> 
                        ${nama}
                     </div>`;
    });
    listHtml += '</div>';

    Swal.fire({
        title: '<div style="font-size: 16px; font-weight: 800; color: var(--text-heading);"><i class="fa-solid fa-satellite-dish text-success me-2"></i> SKPD SEDANG AKTIF</div>',
        html: `<div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Aktivitas transmisi dalam 15 menit terakhir.</div>${listHtml}`,
        showConfirmButton: true,
        confirmButtonText: 'Tutup Monitor',
        confirmButtonColor: '#1e3a5f',
        background: 'var(--bg-card)'
    });
};

// =========================================================================
// [INJEKSI DEWA: PENARIK PERSENTASE TUNGGAL DENGAN PENGAMAN DATA]
// =========================================================================
window.refreshRadarTunggal = function(kodeAsli, iconElement) {
    // 1. Berikan efek putar halus pada ikon
    iconElement.style.transition = 'transform 0.8s linear';
    iconElement.style.transform = 'rotate(360deg)';
    iconElement.style.color = '#94a3b8'; 
    iconElement.style.pointerEvents = 'none'; 

    // 2. Tarik data spesifik khusus untuk SKPD tersebut dari server
    fetch(`${FIREBASE_URL}radar_${ambilTahunAktif()}/${kodeAsli}.json?r=${Date.now()}`)
    .then(r => r.json())
    .then(data => {
        if (data !== null && data !== undefined) {
            
            // [PENGAMAN CERDAS]: Mendeteksi apakah data berupa objek atau angka langsung
            let persenMentah = 0;
            let waktuAsli = null;

            if (typeof data === 'object') {
                persenMentah = parseFloat(data.persentase || data.persen || 0);
                waktuAsli = data.waktu_update;
            } else {
                persenMentah = parseFloat(data || 0);
            }

            let nilaiPersen = persenMentah.toFixed(2);
            
            // [INJEKSI DEWA 4]: Pengaman Refresh Tunggal
            let sisaUang = data.sisa_belum_terinci !== undefined ? parseFloat(data.sisa_belum_terinci) : null;
            let statusValid = data.status_valid !== undefined ? data.status_valid : true;
            
            let isTuntas = (sisaUang === 0 && persenMentah > 0 && statusValid !== false);
            let isOver = (statusValid === false || persenMentah > 100);
            
            let warnaBar = isTuntas ? 'bg-success' : (isOver ? 'bg-danger' : (persenMentah >= 75 ? 'bg-warning' : 'bg-primary'));
            let lebarVisual = persenMentah > 100 ? 100 : persenMentah;
            
            let infoGembok = globalKunciSkpd[kodeAsli];
            let isDigembok = infoGembok && infoGembok.terkunci === true;
            
            // Merakit lencana status persentase
            let ts = '';
            if (isTuntas) {
                ts = `<span class="badge bg-success"><i class="fa-solid fa-check-double me-1"></i> Selesai 100%</span>`;
            } else if (isOver) {
                ts = `<span class="badge" style="background-color: #fef2f2; color: #dc2626; border: 1px solid #fecaca; box-shadow: 0 2px 4px rgba(220, 38, 38, 0.1);"><i class="fa-solid fa-triangle-exclamation me-1"></i> OVERBUDGET (${nilaiPersen}%)</span>`;
            } else {
                ts = `<span class="fw-bold text-heading">${nilaiPersen}%</span>`;
            }
            
            if (isDigembok) {
                ts += `<div class="mt-2"><span class="badge" style="background-color: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid #ef4444;"><i class="fa-solid fa-lock me-1"></i> TERKUNCI: Selesai ${infoGembok.semester}</span></div>`;
            }

            // Memperbarui Tampilan Nilai Persentase & Bar Progres secara Instan
            let wrap = document.getElementById(`wrap_persen_${kodeAsli}`);
            if(wrap) wrap.innerHTML = ts;

            let bar = document.getElementById(`bar_persen_${kodeAsli}`);
            if(bar) {
                bar.className = `progress-bar-glow h-100 ${warnaBar}`;
                bar.style.width = `${lebarVisual}%`;
            }

            let cBar = document.getElementById(`container_bar_${kodeAsli}`);
            if(cBar) cBar.style.height = isTuntas ? '6px' : '';

            // Memperbarui Teks Waktu Pembaruan Terakhir
            let tsWaktu = (!isNaN(waktuAsli) && waktuAsli !== null && waktuAsli !== "") ? Number(waktuAsli) : 0;
            let waktuUpdateManusia = "Belum ada riwayat";
            
            if (tsWaktu > 0) {
                let objDate = new Date(tsWaktu);
                if (!isNaN(objDate.getTime())) {
                    let tgl = objDate.toLocaleDateString('id-ID', { timeZone: 'Asia/Makassar', day: '2-digit', month: 'short', year: 'numeric' });
                    let jam = objDate.toLocaleTimeString('id-ID', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit' }).replace(/\./g, ':');
                    waktuUpdateManusia = `${tgl}, ${jam} WITA`;
                } else {
                    waktuUpdateManusia = waktuAsli;
                }
            }

            let elemenWaktuUpdate = waktuUpdateManusia !== "Belum ada riwayat" 
                ? `<span style="color: var(--accent-blue);"><i class="fa-regular fa-clock me-1"></i> Terakhir Update: ${waktuUpdateManusia}</span>` 
                : `<span style="color: var(--text-faint);"><i class="fa-solid fa-circle-minus me-1"></i> Belum ada riwayat</span>`;
            
            let wrapWaktu = document.getElementById(`waktu_update_${kodeAsli}`);
            if(wrapWaktu) wrapWaktu.innerHTML = elemenWaktuUpdate;

            // Indikator Visual Berhasil (Ikon kembali tegak & berubah warna hijau)
            setTimeout(() => {
                iconElement.style.transform = 'rotate(0deg)'; 
                iconElement.style.color = '#10b981'; 
            }, 800);

            setTimeout(() => { 
                iconElement.style.color = '#3b82f6'; 
                iconElement.style.pointerEvents = 'auto'; 
            }, 2000);
        }
    })
    .catch(e => {
        // Indikator Visual Gagal (Ikon kembali tegak & berubah warna merah)
        iconElement.style.transform = 'rotate(0deg)';
        iconElement.style.color = '#ef4444'; 
        setTimeout(() => { 
            iconElement.style.color = '#3b82f6'; 
            iconElement.style.pointerEvents = 'auto'; 
        }, 2000);
    });
};




// =========================================================================
// [FITUR BARU] SENSOR MATA ELANG (PENDETEKSI SKPD BELUM PROSES) - FINAL
// =========================================================================

// 1. KAMUS MASTER MUTLAK (Berdasarkan KODE SKPD)
window.MASTER_SKPD_LUWU = [
    { kode: "1.01.0.00.0.00.01.0000", nama: "DINAS PENDIDIKAN" },
	{ kode: "1.01.2.19.0.00.01.0000", nama: "DINAS PENDIDIKAN, KEPEMUDAAN DAN OLAHRAGA" },
    { kode: "1.02.0.00.0.00.01.0000", nama: "RSUD BATARA GURU" },
    { kode: "1.02.0.00.0.00.02.0000", nama: "DINAS KESEHATAN" },
    { kode: "1.03.0.00.0.00.01.0000", nama: "DINAS PEKERJAAN UMUM DAN PENATAAN RUANG" },
    { kode: "1.04.1.03.0.00.01.0000", nama: "DINAS PERUMAHAN DAN KAWASAN PERMUKIMAN" },
    { kode: "1.05.0.00.0.00.01.0000", nama: "SATUAN POLISI PAMONG PRAJA" },
    { kode: "1.05.0.00.0.00.02.0000", nama: "DINAS PEMADAM KEBAKARAN" },
    { kode: "1.05.0.00.0.00.04.0000", nama: "BADAN PENANGGULANGAN BENCANA DAERAH" },
    { kode: "1.06.0.00.0.00.01.0000", nama: "DINAS SOSIAL" },
    { kode: "2.07.3.32.0.00.02.0000", nama: "DINAS KETENAGAKERJAAN DAN TRANSMIGRASI" },
    { kode: "2.08.0.00.0.00.01.0000", nama: "DINAS PEMBERDAYAAN PEREMPUAN DAN PERLINDUNGAN ANAK" },
    { kode: "2.09.0.00.0.00.01.0000", nama: "DINAS KETAHANAN PANGAN" },
    { kode: "2.10.0.00.0.00.01.0000", nama: "DINAS PERTANAHAN" },
    { kode: "2.11.0.00.0.00.01.0000", nama: "DINAS LINGKUNGAN HIDUP" },
    { kode: "2.12.0.00.0.00.01.0000", nama: "DINAS KEPENDUDUKAN DAN PENCATATAN SIPIL" },
    { kode: "2.13.0.00.0.00.01.0000", nama: "DINAS PEMBERDAYAAN MASYARAKAT DAN DESA" },
    { kode: "2.14.0.00.0.00.01.0000", nama: "DINAS PENGENDALIAN PENDUDUK DAN KELUARGA BERENCANA" },
    { kode: "2.15.0.00.0.00.01.0000", nama: "DINAS PERHUBUNGAN" },
    { kode: "2.16.2.21.2.20.04.0000", nama: "DINAS KOMUNIKASI, INFORMATIKA, STATISTIK DAN PERSANDIAN" },
    { kode: "2.17.3.31.0.00.02.0000", nama: "DINAS KOPERASI UKM DAN PERINDUSTRIAN" },
    { kode: "2.18.0.00.0.00.23.0000", nama: "DINAS PENANAMAN MODAL DAN PELAYANAN TERPADU SATU PINTU" },
    { kode: "2.19.0.00.0.00.01.0000", nama: "DINAS KEPEMUDAAN DAN OLAH RAGA" },
    { kode: "2.23.2.24.0.00.02.0000", nama: "DINAS PERPUSTAKAAN DAN KEARSIPAN" },
    { kode: "3.25.0.00.0.00.03.0000", nama: "DINAS PERIKANAN" },
    { kode: "3.26.2.22.0.00.01.0000", nama: "DINAS PARIWISATA DAN KEBUDAYAAN" },
    { kode: "3.27.0.00.0.00.01.0000", nama: "DINAS PERTANIAN" },
    { kode: "3.30.0.00.0.00.01.0000", nama: "DINAS PERDAGANGAN" },
    { kode: "4.01.0.00.0.00.01.0000", nama: "SEKRETARIAT DAERAH" },
    { kode: "4.02.0.00.0.00.01.0000", nama: "SEKRETARIAT DPRD" },
    { kode: "5.01.5.05.0.00.02.0000", nama: "BADAN PERENCANAAN PEMBANGUNAN, RISET DAN INOVASI DAERAH" },
    { kode: "5.02.0.00.0.00.02.0000", nama: "BADAN KEUANGAN DAN ASET DAERAH" },
    { kode: "5.02.0.00.0.00.03.0000", nama: "BADAN PENDAPATAN DAERAH" },
    { kode: "5.03.5.04.0.00.02.0000", nama: "BADAN KEPEGAWAIAN DAN PENGEMBANGAN SUMBER DAYA MANUSIA" },
    { kode: "6.01.0.00.0.00.01.0000", nama: "INSPEKTORAT DAERAH" },
    { kode: "7.01.0.00.0.00.01.0000", nama: "KECAMATAN BAJO" },
    { kode: "7.01.0.00.0.00.02.0000", nama: "KECAMATAN BAJO BARAT" },
    { kode: "7.01.0.00.0.00.03.0000", nama: "KECAMATAN BASSE SANGTEMPE" },
    { kode: "7.01.0.00.0.00.04.0000", nama: "KECAMATAN BASSE SANGTEMPE UTARA" },
    { kode: "7.01.0.00.0.00.05.0000", nama: "KECAMATAN BELOPA" },
    { kode: "7.01.0.00.0.00.06.0000", nama: "KECAMATAN BELOPA UTARA" },
    { kode: "7.01.0.00.0.00.07.0000", nama: "KECAMATAN BUPON" },
    { kode: "7.01.0.00.0.00.08.0000", nama: "KECAMATAN KAMANRE" },
    { kode: "7.01.0.00.0.00.09.0000", nama: "KECAMATAN LAMASI" },
    { kode: "7.01.0.00.0.00.10.0000", nama: "KECAMATAN LAMASI TIMUR" },
    { kode: "7.01.0.00.0.00.11.0000", nama: "KECAMATAN LAROMPONG" },
    { kode: "7.01.0.00.0.00.12.0000", nama: "KECAMATAN LAROMPONG SELATAN" },
    { kode: "7.01.0.00.0.00.13.0000", nama: "KECAMATAN LATIMOJONG" },
    { kode: "7.01.0.00.0.00.14.0000", nama: "KECAMATAN PONRANG" },
    { kode: "7.01.0.00.0.00.15.0000", nama: "KECAMATAN PONRANG SELATAN" },
    { kode: "7.01.0.00.0.00.16.0000", nama: "KECAMATAN SULI" },
    { kode: "7.01.0.00.0.00.17.0000", nama: "KECAMATAN SULI BARAT" },
    { kode: "7.01.0.00.0.00.18.0000", nama: "KECAMATAN WALENRANG" },
    { kode: "7.01.0.00.0.00.19.0000", nama: "KECAMATAN WALENRANG BARAT" },
    { kode: "7.01.0.00.0.00.20.0000", nama: "KECAMATAN WALENRANG TIMUR" },
    { kode: "7.01.0.00.0.00.21.0000", nama: "KECAMATAN WALENRANG UTARA" },
    { kode: "7.01.0.00.0.00.22.0000", nama: "KECAMATAN BUA" },
    { kode: "8.01.0.00.0.00.01.0000", nama: "BADAN KESATUAN BANGSA, POLITIK DAN PERLINDUNGAN MASYARAKAT" },	
	{ kode: "1.04.2.10.0.00.01.0000", nama: "DINAS PERUMAHAN, KAWASAN PERMUKIMAN DAN PERTANAHAN" },
	{ kode: "2.17.3.30.3.31.01.0000", nama: "DINAS KOPERASI, USAHA KECIL DAN MENENGAH, PERINDUSTRIAN DAN PERDAGANGAN" },
	{ kode: "2.14.2.08.0.00.02.0000", nama: "DINAS PENGENDALIAN PENDUDUK, KELUARGA BERENCANA, PEMBERDAYAAN PEREMPUAN DAN PERLINDUNGAN ANAK" },
	{ kode: "1.03.0.00.0.00.02.0000", nama: "DINAS BINA MARGA, CIPTA KARYA DAN TATA RUANG" },
	{ kode: "1.03.0.00.0.00.03.0000", nama: "DINAS SUMBER DAYA AIR DAN BINA KONSTRUKSI" },
	{ kode: "3.27.2.09.0.00.01.0000", nama: "DINAS PANGAN DAN TANAMAN PANGAN" },
	{ kode: "3.27.0.00.0.00.02.0000", nama: "DINAS PERKEBUNAN, HORTIKULTURA DAN PETERNAKAN" }

	
];

window.daftarSkpdBelumProgres = [];

// 2. FUNGSI UNTUK MENAMPILKAN POP-UP DAFTAR BELUM PROSES
window.tampilkanSkpdBelumProgres = function() {
    if (!window.daftarSkpdBelumProgres || window.daftarSkpdBelumProgres.length === 0) {
        Swal.fire({
            icon: 'success',
            title: 'Luar Biasa!',
            text: `Seluruh ${ambilMasterSkpd().length} SKPD sudah melakukan penginputan dan memiliki progres di atas 0%.`,
            confirmButtonColor: '#10b981'
        });
        return;
    }

    let listHtml = '<div style="max-height: 300px; overflow-y: auto; text-align: left; font-size: 12px; background: var(--bg-page); padding: 12px; border-radius: 8px; border: 1px solid var(--border-light);">';
    
    window.daftarSkpdBelumProgres.forEach(item => {
        listHtml += `<div style="padding: 10px 8px; border-bottom: 1px dashed var(--border-default); display: flex; flex-direction: column;">
                        <span style="font-size: 9px; font-family: monospace; color: var(--text-muted);">${item.kode}</span>
                        <span style="font-weight: 700; color: var(--text-heading); margin-bottom: 4px;">${item.nama}</span>
                        <span style="color: #dc2626; font-size: 10px; font-weight: 800; text-transform: uppercase;"><i class="fa-solid fa-xmark-circle me-1"></i> ${item.status}</span>
                     </div>`;
    });
    listHtml += '</div>';

    Swal.fire({
        title: '<div style="font-size: 16px; font-weight: 800; color: #dc2626;"><i class="fa-solid fa-user-clock me-2"></i> SKPD BELUM PROSES</div>',
        html: `<div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Daftar instansi yang belum pernah melakukan sinkronisasi data.</div>${listHtml}`,
        showConfirmButton: true,
        confirmButtonText: 'Tutup Monitor',
        confirmButtonColor: '#dc2626',
        background: 'var(--bg-card)'
    });
};

// 3. FUNGSI UNTUK MENYUNTIKKAN TOMBOL KE HEADER
function injeksiTombolBelumProgres() {
    if (document.getElementById('btnBelumProgres')) return;
    let container = document.querySelector('.header-tools');
    if (container) {
        let btn = document.createElement('button');
        btn.id = 'btnBelumProgres';
        btn.className = 'btn btn-outline-danger btn-sm d-flex align-items-center gap-2 me-2';
        btn.style.cssText = 'border-radius: 50px; font-weight: 700; font-family: var(--font-mono); font-size: 11px; padding: 6px 14px; transition: all 0.3s; box-shadow: 0 2px 6px rgba(220,38,38,0.15); background: rgba(220, 38, 38, 0.05);';
        btn.onclick = window.tampilkanSkpdBelumProgres;
        btn.innerHTML = `<i class="fa-solid fa-user-clock text-danger"></i> <span id="teksBelumProgres" style="color: #dc2626;">0 Belum Proses</span>`;
        
        let btnOnline = document.getElementById('btnOnlineSKPD');
        if(btnOnline) {
            btnOnline.parentNode.insertBefore(btn, btnOnline.nextSibling);
        } else {
            container.appendChild(btn); // Fallback mutlak
        }
    }
}

// 4. MESIN OTOMATIS MATA ELANG (INDEPENDENT ENGINE - 100% ANTI GAGAL)
// Mesin ini akan terus berpatroli setiap 2 detik untuk menjaga tombol & keakuratan data
setInterval(() => {
    // 1. Selalu pastikan tombol tertanam di layar (Anti-Hilang)
    injeksiTombolBelumProgres();
    
    // 2. Hitung sisa SKPD secara Real-Time berdasarkan tabel yang ada saat ini
    if (typeof radarDataMentah !== 'undefined') {
        let daftarBelumProgres = [];
        
        ambilMasterSkpd().forEach(master => {
            // Bersihkan kode: Buang tulisan ".0000" di ekor, lalu bersihkan simbol lain
            let masterCore = master.kode.replace(/\.0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
            
            let apakahSudahBekerja = radarDataMentah.some(masuk => {
                let masukCore = masuk.kode_asli.replace(/^PAD_/, '').replace(/[_.]0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
                
                // Syarat 1: Angka kodenya persis sama (100% Akurat)
                let isKodeCocok = (masterCore === masukCore);
                
                // Syarat 2: Namanya sama persis (Bukan sekadar mirip, untuk jaga-jaga kalau kodenya rusak di Excel)
                let isNamaCocok = (master.nama.toUpperCase().trim() === masuk.nama.toUpperCase().trim());
                
                return isKodeCocok || isNamaCocok;
            });

            // Jika tidak ditemukan di Radar, masukkan ke daftar merah
            if (!apakahSudahBekerja) {
                daftarBelumProgres.push({ 
                    kode: master.kode, 
                    nama: master.nama, 
                    status: 'Belum Ada Transmisi Data' 
                });
            }
        });

        window.daftarSkpdBelumProgres = daftarBelumProgres;
        
        // Update angka di tombol secara instan
        let elTeksBelumProgres = document.getElementById('teksBelumProgres');
        if (elTeksBelumProgres) {
            elTeksBelumProgres.innerText = `${daftarBelumProgres.length} Belum Proses`;
        }
    }
}, 2000);

// =========================================================================
// KUNCI KONTAK YANG HILANG (INI YANG MEMBUAT TOMBOL MUNCUL DI LAYAR)
// =========================================================================
setTimeout(injeksiTombolBelumProgres, 2000);

// =========================================================================
// [V10] MANAJEMEN MASTER SKPD — TAMBAH / HAPUS SKPD TANPA EDIT KODE
// =========================================================================
function _escHtml(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
}

async function segarkanDaftarTahun() {
    await muatDaftarTahun();
    renderDropdownTahun();
}

function _renderDaftarMasterEditor() {
    let wadah = document.getElementById('mgrList');
    let elJumlah = document.getElementById('mgrJumlah');
    if (!wadah) return;
    let daftar = window.__mgrList || [];
    if (daftar.length === 0) {
        wadah.innerHTML = `<div style="padding: 24px 12px; text-align: center; color: #94a3b8; font-size: 12px; font-style: italic;">Daftar masih kosong — tambah SKPD lewat kotak di atas.</div>`;
    } else {
        let urut = daftar.map(function(item, i) { return { item: item, i: i }; })
                         .sort(function(a, b) { return String(a.item.kode).localeCompare(String(b.item.kode)); });
        wadah.innerHTML = urut.map(function(baris) {
            return `<div class="mgr-row">
                <span class="mgr-kode">${_escHtml(baris.item.kode)}</span>
                <span class="mgr-nama">${_escHtml(baris.item.nama)}</span>
                <button type="button" class="mgr-hapus" onclick="hapusMasterEditor(${baris.i})" title="Hapus dari daftar"><i class="fa-solid fa-trash-can"></i></button>
            </div>`;
        }).join('');
    }
    if (elJumlah) elJumlah.innerText = String(daftar.length);
}

window.hapusMasterEditor = function(idx) {
    if (!window.__mgrList || idx < 0 || idx >= window.__mgrList.length) return;
    let nama = window.__mgrList[idx].nama;
    window.__mgrList.splice(idx, 1);
    _renderDaftarMasterEditor();
    let elErr = document.getElementById('mgrErr');
    if (elErr) elErr.innerHTML = `<span style="color:#d97706;"><i class="fa-solid fa-check me-1"></i>Dihapus: ${_escHtml(nama)} — klik "Simpan ke Server" agar permanen.</span>`;
};

function _tambahMasterEditor() {
    let elKode = document.getElementById('mgrKode');
    let elNama = document.getElementById('mgrNama');
    let elErr = document.getElementById('mgrErr');
    if (!elKode || !elNama) return;

    let kode = elKode.value.trim();
    let nama = elNama.value.trim().toUpperCase().replace(/\s+/g, ' ');

    if (!/^\d+(\.\d+)*$/.test(kode)) {
        if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>Kode rekening hanya angka & titik. Contoh: 1.01.0.00.0.00.01.0000';
        return;
    }
    if (nama.length < 4) {
        if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>Nama SKPD minimal 4 huruf.';
        return;
    }
    let dobel = (window.__mgrList || []).some(function(x) {
        let coreA = String(x.kode).replace(/\.0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
        let coreB = kode.replace(/\.0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
        return coreA === coreB || String(x.nama).toUpperCase().trim() === nama;
    });
    if (dobel) {
        if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>SKPD tersebut sudah ada di daftar.';
        return;
    }

    window.__mgrList.push({ kode: kode, nama: nama });
    elKode.value = ''; elNama.value = '';
    if (elErr) elErr.innerHTML = '';
    _renderDaftarMasterEditor();
}

window.bukaManajemenSkpd = async function() {
    // Tarik master terbaru langsung dari server (ringan — hanya satu cabang)
    let masterServer = null;
    try {
        let res = await fetch(`${FIREBASE_URL}pengaturan_sistem/master_skpd.json?r=${Date.now()}`);
        let data = await res.json();
        if (Array.isArray(data) && data.length > 0) masterServer = data.filter(function(x) { return x && x.kode && x.nama; });
    } catch (e) {}

    let pakaiServer = !!masterServer;
    window.__mgrList = pakaiServer ? masterServer.map(function(x) { return { kode: x.kode, nama: x.nama }; }) : [];
    let jumlahBawaan = (window.MASTER_SKPD_LUWU || []).length;

    Swal.fire({
        title: '<span style="font-size:17px; font-weight:800; letter-spacing:0.5px; color:#0f172a;">MANAJEMEN MASTER SKPD</span>',
        html: `
            <div style="text-align:left; font-size:12px; color:#64748b; margin-bottom:10px; line-height:1.55;">
                Daftar induk SKPD acuan statistik dashboard. Sumber aktif:
                <b style="color:${pakaiServer ? '#10b981' : '#d97706'};">${pakaiServer ? 'SERVER (dinamis)' : 'KODE BAWAAN'}</b>
            </div>
            ${!pakaiServer ? `
            <div id="mgrInfoBawaan" style="text-align:left; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:10px 12px; font-size:11.5px; color:#92400e; margin-bottom:10px; line-height:1.5;">
                Master SKPD belum pernah disimpan ke server — sistem memakai <b>${jumlahBawaan} daftar bawaan</b> dari kode.
                Klik tombol di bawah untuk menyalinnya ke editor, lalu simpan agar bisa diubah tanpa edit kode.<br>
                <button type="button" id="mgrPakaiBawaan" style="margin-top:8px; background:#1e3a5f; color:#fff; border:none; border-radius:7px; padding:7px 14px; font-size:11px; font-weight:700; cursor:pointer;">
                    <i class="fa-solid fa-copy me-1"></i> Salin Daftar Bawaan (${jumlahBawaan})
                </button>
            </div>` : ''}
            <div style="display:flex; gap:8px; margin-bottom:8px;">
                <input id="mgrKode" placeholder="Kode (contoh 1.01.0.00.0.00.01.0000)" style="flex:1.25; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:11.5px; font-family:var(--font-mono); outline:none;">
                <input id="mgrNama" placeholder="NAMA SKPD" style="flex:2; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:12px; font-weight:600; outline:none;">
                <button type="button" id="mgrTambah" style="background:#10b981; color:#fff; border:none; border-radius:8px; padding:10px 14px; font-size:12px; font-weight:800; cursor:pointer; white-space:nowrap;">+ Tambah</button>
            </div>
            <div id="mgrErr" style="text-align:left; font-size:11px; color:#dc2626; min-height:17px; margin-bottom:6px;"></div>
            <div id="mgrList" style="max-height:300px; overflow-y:auto; border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; text-align:left;"></div>
            <div style="text-align:left; font-size:11px; color:#64748b; margin-top:8px;">Total: <b id="mgrJumlah">0</b> SKPD induk — mengendalikan kotak "Total SKPD" & pemisah Induk / Bawahan.</div>
        `,
        showCancelButton: true,
        confirmButtonText: '<i class="fa-solid fa-cloud-arrow-up me-1"></i> Simpan ke Server',
        confirmButtonColor: '#1e3a5f',
        cancelButtonText: 'Tutup',
        cancelButtonColor: '#94a3b8',
        width: 680,
        didOpen: function() {
            let btnTambah = document.getElementById('mgrTambah');
            if (btnTambah) btnTambah.addEventListener('click', _tambahMasterEditor);
            let btnBawaan = document.getElementById('mgrPakaiBawaan');
            if (btnBawaan) btnBawaan.addEventListener('click', function() {
                window.__mgrList = (window.MASTER_SKPD_LUWU || []).map(function(x) { return { kode: x.kode, nama: x.nama }; });
                let kotak = document.getElementById('mgrInfoBawaan');
                if (kotak) kotak.style.display = 'none';
                _renderDaftarMasterEditor();
            });
            [document.getElementById('mgrKode'), document.getElementById('mgrNama')].forEach(function(inp) {
                if (inp) inp.addEventListener('keyup', function(e) { if (e.key === 'Enter') _tambahMasterEditor(); });
            });
            _renderDaftarMasterEditor();
        },
        preConfirm: function() {
            if (!window.__mgrList || window.__mgrList.length === 0) {
                Swal.showValidationMessage('Daftar master tidak boleh kosong.');
                return false;
            }
            return window.__mgrList.slice();
        }
    }).then(function(res) {
        if (res.isConfirmed && res.value) simpanMasterSkpd(res.value);
    });
};

async function simpanMasterSkpd(daftar) {
    Swal.fire({ title: 'Memverifikasi Otoritas...', didOpen: () => Swal.showLoading(), allowOutsideClick: false });
    try {
        let cocok = await verifikasiSandiFirebase(sandiSesiAktif);
        if (!cocok) { Swal.fire('Akses Ditolak', 'Sesi tidak valid. Silakan logout dan login ulang.', 'error'); return; }
        let r = await lakukanPatchOtoritas({ master_skpd: daftar });
        if (!r || !r.ok) throw new Error('gagal');
        await muatSinyalDanStatus();
        Swal.fire('Berhasil', `Master SKPD tersimpan ke server (${daftar.length} instansi). Statistik dashboard langsung mengikuti.`, 'success');
    } catch (e) {
        Swal.fire('Gagal Menyimpan', 'Tidak dapat mengirim daftar ke server. Periksa koneksi lalu coba lagi.', 'error');
    }
}
