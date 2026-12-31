// =========================================================================
// DASHBOARD TAHUN CONTROLLER v1.0 — "TAMU YANG SOPAN"
// Untuk halaman Admin Dashboard (index.html + engine_core_v9.js + audit_forensik.js)
// =========================================================================
//
// LAHIR KARENA:
//   Dashboard asli membaca jalur data yang ditulis mati "radar_2026",
//   "lra_2026", dan "status_kunci_2026". Begitu tahun berganti, SKPD
//   menginput ke radar_2027/lra_2027 (sudah dinamis di sisi aplikasi
//   input), tetapi dashboard masih memandang tahun 2026 selamanya.
//
// TUGASNYA (semua soal TAHUN + DAFTAR SKPD, sisanya TIDAK DISENTUH):
//
//   A. PEMILIH TAHUN PREMIUM DI HEADER
//      Pil kecil bergaya dashboard bos: tahun berjalan s/d +1 selalu
//      hadir, ditambah tahun yang benar-benar terdeteksi punya data di
//      server (pembacaan "shallow" — hanya nama cabang, hemat kuota).
//      Titik hijau = tahun punya data; abu = belum. Pilihan tersimpan,
//      dan bisa di-bookmark lewat URL: index.html?tahun=2027
//
//   B. PENERJEMAH JALUR DATA (fetch + EventSource)
//      Saat tahun aktif 2026 (tahun dasar sistem): SEMUA permintaan
//      diteruskan MURNI tanpa diubah satu byte pun — perilaku dashboard
//      identik 100% dengan sebelum controller ini ada.
//      Saat tahun aktif lain (2027 dst.): HANYA penulisan jalur yang
//      diterjemahkan — radar_2026 -> radar_(tahun), lra_2026 -> lra_(tahun)
//      — sehingga dashboard memandang persis tahun yang dipilih.
//
//   C. TAHUN KOSONG = JUJUR KOSONG
//      Memilih tahun yang belum ada datanya -> jalur asli engine sendiri
//      yang menampilkan kotak "Data Belum Tersedia" (radar_(tahun) kosong
//      -> pesanKosong). Data tahun lain TIDAK PERNAH ikut bocor.
//
//   D. GEMBOK GLOBAL IKUT TAHUN (selaras tahun_controller.js di aplikasi
//      input yang membaca status_kunci_(tahun aktif)):
//      - Tombol "Buka/Tutup Akses" tetap milik engine asli; controller
//        hanya menerjemahkan kuncinya: status_kunci_2026 <->
//        status_kunci_(tahun aktif) saat menulis ke server dan saat
//        membaca balasannya. Kunci per-SKPD (kunci_skpd) JALUR DATAR,
//        tidak pernah diubah. Sandi admin tidak pernah disentuh.
//
//   E. GANTI TAHUN LANGSUNG (tanpa muat ulang halaman)
//      Sensor radar lama ditutup rapi, sensor baru dibuka pada tahun
//      baru, lalu fungsi asli muatSinyalDanStatus() dipanggil penuh.
//      Teks header, sidebar, dan judul halaman ikut tahun aktif.
//
//   F. AUDIT FORENSIK IKUT TAHUN
//      Variabel auditAktif_Tahun milik audit_forensik.js asli
//      disesuaikan ke tahun aktif (tombol "Validasi" membaca lra_(tahun)
//      dan TTD tahun yang benar).
//
//   G. MANAJEMEN MASTER SKPD TANPA EDIT KODE
//      Menu baru "Manajemen SKPD" di Sidebar -> PANGKALAN DATA ->
//      Backup & Restore. Daftar induk SKPD bisa ditambah/dihapus langsung
//      dari dashboard dan tersimpan di server
//      (pengaturan_sistem/master_skpd). Selama belum pernah disimpan,
//      daftar bawaan 65 instansi di kode tetap dipakai — perilaku lama.
//      Statistik "Total SKPD" & pemisah Induk/Bawahan otomatis mengikuti.
//
// JANJI KEAMANAN ("tamu yang sopan"):
//   - File index.html, engine_core_v9.js, audit_forensik.js, dan
//     style_sys_nx.css TIDAK DIUBAH SATU KARAKTER PUN. Controller ini
//     dimuat SETELAH keduanya sebagai satu baris <script> tambahan.
//   - Tahun aktif 2026 = semua penerjemah mati total: fetch, EventSource,
//     dan isi balasan diteruskan apa adanya (identik bit demi bit).
//   - Fungsi asli TIDAK PERNAH diganti isi: muatSinyalDanStatus,
//     aktifkanSensorSiluman, backupTotalDatabase, prosesRestoreDatabase,
//     ubahStatusSistem, toggleKunciSkpd, refreshRadarTunggal,
//     verifikasiSandiFirebase, lakukanPatchOtoritas, renderTabelRadar
//     tetap versi asli bos dan tetap dipanggil utuh.
//   - Semua blok berlapis try-catch: gagal apa pun di dalam controller,
//     dashboard tetap jalan seperti biasa (tamu gagal berbicara, rumah
//     tetap tenang).
//   - Lepas kapan saja: hapus 1 baris <script> -> seluruh sistem kembali
//     100% seperti sebelum terpasang, tanpa sisa apa pun.
//
// CARA PASANG (hanya 1 baris di index.html, letak paling bawah):
//     <script src="audit_forensik.js"></script>
//     <script src="engine_core_v9.js"></script>
//     <script src="dashboard_tahun_controller.js"></script>  <!-- BARU -->
// =========================================================================
(function () {
    'use strict';

    if (window.__DASH_TAHUN_CTRL_V1) return; // anti injeksi ganda
    window.__DASH_TAHUN_CTRL_V1 = true;

    // ------------------------------------------------------------------
    // PENJAGA HALAMAN: controller hanya boleh hidup di halaman dashboard
    // yang engine-nya benar-benar berjalan. Kalau bukan (atau engine
    // mengunci diri karena domain tidak dikenal), tamu pamit diam-diam
    // tanpa menyentuh apa pun — aman walau file ini ikut termuat di
    // halaman lain.
    // ------------------------------------------------------------------
    if (typeof window.muatSinyalDanStatus !== 'function' || !Array.isArray(window.MASTER_SKPD_LUWU)) {
        try { console.log('[DashboardTahunCtrl] Bukan halaman dashboard LRA — controller diam.'); } catch (e) {}
        return;
    }

    var TAHUN_AWAL_SISTEM = 2026;
    var KUNCI_SIMPAN_TAHUN = 'tahunLRA'; // sama dengan era Dashboard V10

    var TAHUN_AKTIF = null;          // string '2026' | '2027' | ...
    var petaTahunBerdata = {};       // tahun yang terdeteksi punya data di server
    var daftarTahunTersedia = [];
    var masterSkpdSumber = 'kode';   // 'kode' (bawaan) | 'server' (dinamis)
    var cssTertanam = false;         // penanda internal (tak bergantung pada DOM)
    var pemilihTahunTertanam = false;
    var menuSkpdTertanam = false;
    var REDUCED_MOTION = false;
    try { REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

    function jejak(msg) { try { console.log('[DashboardTahunCtrl v1.0]', msg); } catch (e) {} }

    // Tahun berjalan menurut zona WITA (Asia/Makassar)
    function tahunBerjalan() {
        try {
            return parseInt(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric' }).format(new Date()), 10);
        } catch (e) { return new Date().getFullYear(); }
    }

    // Alamat Firebase dibaca dari engine asli (bukan ditulis ulang)
    function bacaFirebaseUrl() {
        try { if (typeof FIREBASE_URL === 'string' && FIREBASE_URL) return FIREBASE_URL; } catch (e) {}
        return 'https://lra-luwu-2026-default-rtdb.asia-southeast1.firebasedatabase.app/';
    }

    // Sandi sesi admin dibaca dari engine asli (untuk verifikasi penyimpanan)
    function bacaSandiSesi() {
        try { if (typeof sandiSesiAktif === 'string' && sandiSesiAktif) return sandiSesiAktif; } catch (e) {}
        return '';
    }

    function sanitasiTahun(v) {
        try {
            var s = String(v == null ? '' : v).trim();
            if (!/^\d{4}$/.test(s)) return null;
            var n = parseInt(s, 10);
            if (n < TAHUN_AWAL_SISTEM) return null;
            if (n > tahunBerjalan() + 3) return null; // pagar jauh, cukup utk tahun ajaran mana pun
            return s;
        } catch (e) { return null; }
    }

    // Pengaman teks saat merakit editor Manajemen SKPD (anti suntikan HTML)
    function amankan(teks) {
        return String(teks == null ? '' : teks)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    }

    // =====================================================================
    // BAGIAN 1 — TAHUN AKTIF AWAL
    // Prioritas: URL ?tahun=XXXX (untuk bookmark) -> pilihan tersimpan
    // (localStorage) -> tahun berjalan WITA. Semanya disaring ketat.
    // Dihitung SEKALUS secara sinkron, sebelum fetch pertama engine
    // sempat berangkat, sehingga penerjemah jalur tidak pernah telat.
    // =====================================================================
    TAHUN_AKTIF = (function () {
        try {
            var dariUrl = null;
            try {
                var q = String((window.location && window.location.search) || '');
                var cocok = q.match(/[?&]tahun=(\d{4})/);
                if (cocok) dariUrl = cocok[1];
            } catch (e) {}
            if (dariUrl) {
                var s1 = sanitasiTahun(dariUrl);
                if (s1) { try { localStorage.setItem(KUNCI_SIMPAN_TAHUN, s1); } catch (e) {} return s1; }
            }
            var tersimpan = null;
            try { tersimpan = localStorage.getItem(KUNCI_SIMPAN_TAHUN); } catch (e) {}
            var s2 = sanitasiTahun(tersimpan);
            if (s2) return s2;
        } catch (e) {}
        return String(tahunBerjalan());
    })();

    // =====================================================================
    // BAGIAN 2 — PENERJEMAH JALUR DATA (fetch & EventSource)
    // =====================================================================
    // Prinsip: TAHUN 2026 = jalan murni (nol perubahan byte). Tahun lain
    // = HANYA tulisan jalur di URL yang diterjemahkan, ditambah dua
    // penerjemahan kecil yang dijelaskan per blok di bawah.
    // =====================================================================
    var fetchAsli = window.fetch;
    var EventSourceAsli = window.EventSource;

    // radar_2026 / lra_2026 -> radar_(tahun) / lra_(tahun)
    // Pagar lookahead [/.?] memastikan domain Firebase (lra-luwu-2026-...)
    // TIDAK PERNAH tersentuh karena memakai tanda hubung, bukan garis bawah.
    function tulisUlangUrl(url) {
        var u = String(url);
        if (TAHUN_AKTIF === String(TAHUN_AWAL_SISTEM)) return u; // tahun dasar: murni
        return u.replace(/(radar|lra)_2026(?=[\/.?]|$)/g, '$1_' + TAHUN_AKTIF);
    }

    // Balasan pengaturan_sistem.json dibungkus ulang menjadi teks baru.
    // Di browser sungguhan memakai Response asli; di lingkungan tanpa
    // Response (mis. meja uji) memakai bungkusan sederhana yang menyediakan
    // .text() dan .json() — engine hanya butuh keduanya.
    function bungkusBalasan(r, teks) {
        try {
            if (typeof Response === 'function') {
                return new Response(teks, {
                    status: r.status,
                    statusText: r.statusText,
                    headers: { 'Content-Type': 'application/json' }
                });
            }
        } catch (e) {}
        return {
            ok: r.ok !== false,
            status: r.status || 200,
            text: function () { return Promise.resolve(teks); },
            json: function () { return Promise.resolve(JSON.parse(teks)); }
        };
    }

    if (typeof fetchAsli === 'function') {
        window.fetch = function (url, opts) {
            try {
                var u = tulisUlangUrl(url);
                var metode = String((opts && opts.method) || 'GET').toUpperCase();

                // --- (D1) MENULIS GEMBOK: PATCH pengaturan_sistem ---
                // Engine asli mengirim { status_kunci_2026: ... }; saat
                // tahun aktif bukan 2026, kunci tersebut diterjemahkan
                // menjadi status_kunci_(tahun) sebelum berangkat. Bagian
                // tubuh lain (kunci_skpd/..., master_skpd, dll) utuh.
                if (TAHUN_AKTIF !== String(TAHUN_AWAL_SISTEM)
                    && metode === 'PATCH'
                    && /pengaturan_sistem\.json(\?|$)/.test(u)
                    && opts && opts.body) {
                    try {
                        var tubuh = JSON.parse(opts.body);
                        if (tubuh && typeof tubuh === 'object' && tubuh.status_kunci_2026 !== undefined) {
                            tubuh['status_kunci_' + TAHUN_AKTIF] = tubuh.status_kunci_2026;
                            delete tubuh.status_kunci_2026;
                            opts = Object.assign({}, opts, { body: JSON.stringify(tubuh) });
                        }
                    } catch (e) {}
                }

                // --- (D2) MEMBACA GEMBOK: GET pengaturan_sistem.json ---
                // Balasan server diterjemahkan SEKELILING kunci gembok:
                // status_kunci_(tahun) dipindahkan ke status_kunci_2026
                // agar pembacaan asli engine tetap benar, dan kunci 2026
                // yang basi DITIMPA nilainya (tahun baru belum dikunci =
                // terbuka). Sandi admin & kunci_skpd tidak disentuh.
                if (TAHUN_AKTIF !== String(TAHUN_AWAL_SISTEM)
                    && metode === 'GET'
                    && /pengaturan_sistem\.json(\?|$)/.test(u)) {
                    var kunciTahunIni = 'status_kunci_' + TAHUN_AKTIF;
                    return fetchAsli.call(window, u, opts).then(function (r) {
                        return r.text().then(function (teks) {
                            var obj = null;
                            try { obj = JSON.parse(teks); } catch (e) { obj = null; }
                            if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
                                obj.status_kunci_2026 = (obj[kunciTahunIni] === true);
                                return bungkusBalasan(r, JSON.stringify(obj));
                            }
                            return r; // 'null' / format asing -> balasan asli utuh
                        });
                    });
                }

                return fetchAsli.call(window, u, opts);
            } catch (e) {
                // Pengaman mutlak: apa pun yang tak terduga, permintaan
                // tetap berangkat memakai parameter asli apa adanya.
                return fetchAsli.call(window, url, opts);
            }
        };
    }

    if (typeof EventSourceAsli === 'function') {
        window.EventSource = function (url, cfg) {
            return new EventSourceAsli(tulisUlangUrl(url), cfg);
        };
        try { window.EventSource.prototype = EventSourceAsli.prototype; } catch (e) {}
    }

    // =====================================================================
    // BAGIAN 3 — AUDIT FORENSIK IKUT TAHUN
    // Variabel auditAktif_Tahun milik audit_forensik.js asli (let global)
    // digeser ke tahun aktif — tombol "Validasi" lalu membaca lra_(tahun)
    // dan TTD tahun yang benar tanpa satu perubahan pada file aslinya.
    // =====================================================================
    function selaraskanAudit() {
        try {
            if (typeof auditAktif_Tahun !== 'undefined') auditAktif_Tahun = TAHUN_AKTIF;
        } catch (e) {}
    }
    selaraskanAudit();

    // =====================================================================
    // BAGIAN 4 — MASTER SKPD DINAMIS
    // Daftar induk dibaca dari pengaturan_sistem/master_skpd.json. Selama
    // server belum punya, daftar bawaan 65 instansi di kode engine tetap
    // dipakai (perilaku lama). Begitu ada, window.MASTER_SKPD_LUWU
    // diganti isinya — engine membaca daftar ini SETIAP kali dipakai
    // (statistik, pemisah Induk/Bawahan, Mata Elang) sehingga semua
    // statistik otomatis mengikuti tanpa menyentuh satu fungsi asli pun.
    // =====================================================================
    function pasangMasterSkpd(daftar) {
        try {
            if (!Array.isArray(daftar)) return false;
            var bersih = daftar.filter(function (x) { return x && x.kode && x.nama; });
            if (bersih.length === 0) return false;
            window.MASTER_SKPD_LUWU = bersih;
            masterSkpdSumber = 'server';
            return true;
        } catch (e) { return false; }
    }

    function muatMasterSkpdDariServer() {
        try {
            fetchAsli.call(window, bacaFirebaseUrl() + 'pengaturan_sistem/master_skpd.json?r=' + Date.now())
                .then(function (r) { return r.json(); })
                .then(function (data) {
                    if (Array.isArray(data) && data.length > 0 && pasangMasterSkpd(data)) {
                        jejak('Master SKPD dari server: ' + data.length + ' instansi (dinamis).');
                        // Bila dashboard sedang tampil, segarkan statistik sekali
                        try {
                            var app = document.getElementById('appDashboard');
                            if (app && app.style && app.style.display !== 'none') window.muatSinyalDanStatus();
                        } catch (e) {}
                    }
                })
                .catch(function () { /* server sibuk -> daftar bawaan tetap dipakai */ });
        } catch (e) {}
    }
    muatMasterSkpdDariServer();

    // =====================================================================
    // BAGIAN 5 — DETEKSI TAHUN PUNYA DATA (pembacaan "shallow")
    // Hanya nama cabang teratas yang dibaca (hemat kuota), lalu dicocokkan
    // dengan pola lra_(tahun) / radar_(tahun). Enam detik tidak menjawab
    // -> daftar tahun tetap dipakai tanpa titik hijau (tamu tidak pernah
    // membuat host menunggu).
    // =====================================================================
    function deteksiTahunServer() {
        return new Promise(function (selesai) {
            var sudah = false;
            try {
                var pengaman = setTimeout(function () { if (!sudah) { sudah = true; selesai({}); } }, 6000);
                fetchAsli.call(window, bacaFirebaseUrl() + '.json?shallow=true&r=' + Date.now())
                    .then(function (r) { if (!r.ok) throw new Error('gagal'); return r.json(); })
                    .then(function (kunci) {
                        clearTimeout(pengaman);
                        if (sudah) return;
                        sudah = true;
                        var peta = {};
                        Object.keys(kunci || {}).forEach(function (nama) {
                            var cocok = nama.match(/^(?:lra|radar)_(\d{4})$/);
                            if (cocok) peta[cocok[1]] = true;
                        });
                        selesai(peta);
                    })
                    .catch(function () {
                        clearTimeout(pengaman);
                        if (!sudah) { sudah = true; selesai({}); }
                    });
            } catch (e) { if (!sudah) { sudah = true; selesai({}); } }
        });
    }

    function muatDaftarTahun() {
        return deteksiTahunServer().then(function (peta) {
            petaTahunBerdata = peta || {};
            var himpunan = {};
            Object.keys(petaTahunBerdata).forEach(function (t) { himpunan[t] = true; });
            var kini = tahunBerjalan();
            for (var y = TAHUN_AWAL_SISTEM; y <= kini + 1; y++) himpunan[String(y)] = true;
            himpunan[TAHUN_AKTIF] = true;
            daftarTahunTersedia = Object.keys(himpunan).sort();
            renderDropdownTahun();
        }).catch(function () {});
    }

    // =====================================================================
    // BAGIAN 6 — TAMPILAN: PEMILIH TAHUN PREMIUM + TAHUN PADA TEKS
    // Semua kelas diberi awalan "dtc-" dan CSS-nya disuntik sendiri agar
    // TIDAK PERNAH berbenturan dengan style_sys_nx.css milik bos, serta
    // otomatis mengikuti tema terang/gelap lewat variabel warna asli.
    // =====================================================================
    function suntikCss() {
        try {
            if (cssTertanam) return;
            cssTertanam = true;
            var style = document.createElement('style');
            style.id = 'dtc-css-tahun';
            style.textContent = ''
                + '.dtc-tahun-selector{position:relative;display:flex;align-items:center;gap:8px;background:var(--bg-card);border:1px solid var(--border-light);border-radius:10px;padding:7px 12px;cursor:pointer;user-select:none;font-family:var(--font-mono);font-weight:700;font-size:13px;color:var(--text-heading);transition:border-color .25s ease, box-shadow .25s ease;}'
                + '.dtc-tahun-selector:hover{border-color:var(--accent-royal);box-shadow:0 2px 8px rgba(59,89,152,.18);}'
                + '.dtc-tahun-selector .fa-calendar-days{color:var(--accent-navy);font-size:12px;}'
                + '.dtc-tahun-selector #dtcIkonTahun{font-size:9px;color:var(--text-muted);transition:transform .25s ease;}'
                + '.dtc-tahun-selector.buka #dtcIkonTahun{transform:rotate(180deg);color:var(--accent-royal);}'
                + '.dtc-tahun-dropdown{display:none;position:absolute;top:calc(100% + 8px);right:0;min-width:236px;background:var(--bg-card);border:1px solid var(--border-light);border-radius:12px;padding:6px;box-shadow:0 12px 32px rgba(15,23,42,.16);z-index:1060;}'
                + '.dtc-tahun-selector.buka .dtc-tahun-dropdown{display:block;animation:dtcTurun .22s ease;}'
                + '@keyframes dtcTurun{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:translateY(0);}}'
                + '.dtc-tahun-item{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:8px;font-size:13px;cursor:pointer;color:var(--text-primary);font-family:var(--font-mono);}'
                + '.dtc-tahun-item:hover{background:var(--bg-page);}'
                + '.dtc-tahun-item.aktif{background:rgba(30,58,95,.09);font-weight:800;color:var(--accent-navy);}'
                + '.dtc-tahun-item-label{display:flex;align-items:center;gap:9px;}'
                + '.dtc-dot{width:8px;height:8px;border-radius:50%;background:#cbd5e1;display:inline-block;}'
                + '.dtc-dot.ada{background:#10b981;box-shadow:0 0 6px rgba(16,185,129,.5);}'
                + '.dtc-ket{font-size:10px;color:var(--text-muted);font-family:var(--font-sans, var(--font-mono));}'
                + '.dtc-tahun-item.aktif .dtc-ket{color:var(--accent-navy);font-weight:700;}'
                + '@media (max-width:992px){.dtc-tahun-selector{padding:6px 10px;font-size:12px;}}'
                + '@media (max-width:576px){.dtc-tahun-selector{gap:6px;}.dtc-tahun-selector .fa-calendar-days{display:none;}.dtc-tahun-dropdown{right:auto;left:0;}}'
                + '@media print{.dtc-tahun-selector{display:none !important;}}';
            (document.head || document.body).appendChild(style);
        } catch (e) {}
    }

    function suntikPemilihTahun() {
        try {
            if (pemilihTahunTertanam) return;
            var wadah = document.querySelector('.header-tools');
            if (!wadah) return; // header tidak ditemukan -> fitur pilih tahun dilewati, penerjemah jalur tetap hidup
            pemilihTahunTertanam = true;

            var pil = document.createElement('div');
            pil.className = 'dtc-tahun-selector';
            pil.id = 'dtcTahunSelector';
            pil.title = 'Pilih tahun anggaran yang dipantau';
            pil.innerHTML = ''
                + '<i class="fa-solid fa-calendar-days"></i>'
                + '<span id="dtcTeksTahunAktif">' + amankan(TAHUN_AKTIF) + '</span>'
                + '<i class="fa-solid fa-chevron-down" id="dtcIkonTahun"></i>'
                + '<div class="dtc-tahun-dropdown" id="dtcTahunDropdown"></div>';

            pil.addEventListener('click', function (e) {
                try {
                    if (e && e.stopPropagation) e.stopPropagation();
                    var kotak = document.getElementById('dtcTahunDropdown');
                    if (kotak && kotak.contains && e && e.target && kotak.contains(e.target)) return;
                    pil.classList.toggle('buka');
                } catch (err) {}
            });
            wadah.insertBefore(pil, wadah.firstChild);

            // Klik di luar pemilih tahun -> kotak menutup sendiri
            document.addEventListener('click', function (e) {
                try {
                    var sel = document.getElementById('dtcTahunSelector');
                    if (sel && !(e && e.target && sel.contains && sel.contains(e.target))) sel.classList.remove('buka');
                } catch (err) {}
            });

            // Delegasi klik item tahun (dataset.tahun sudah murni digit)
            var kotakTahun = document.getElementById('dtcTahunDropdown');
            if (kotakTahun) {
                kotakTahun.addEventListener('click', function (e) {
                    try {
                        var titik = e && e.target;
                        while (titik && titik !== kotakTahun) {
                            if (titik.classList && titik.classList.contains('dtc-tahun-item')) {
                                window.setTahunAktif(titik.getAttribute('data-tahun'));
                                return;
                            }
                            titik = titik.parentNode || titik.parentElement;
                        }
                    } catch (err) {}
                });
            }
        } catch (e) {}
    }

    function renderDropdownTahun() {
        try {
            var wadah = document.getElementById('dtcTahunDropdown');
            if (!wadah) return;
            var potongan = [];
            daftarTahunTersedia.forEach(function (t) {
                var adaData = petaTahunBerdata[t] === true;
                var aktif = (t === TAHUN_AKTIF);
                potongan.push(''
                    + '<div class="dtc-tahun-item' + (aktif ? ' aktif' : '') + '" data-tahun="' + amankan(t) + '">'
                    + '<span class="dtc-tahun-item-label"><span class="dtc-dot' + (adaData ? ' ada' : '') + '"></span>' + amankan(t) + '</span>'
                    + '<span class="dtc-ket">' + (aktif ? '<i class="fa-solid fa-check"></i> Dipantau' : (adaData ? 'Ada data' : 'Belum ada data')) + '</span>'
                    + '</div>');
            });
            wadah.innerHTML = potongan.join('');
        } catch (e) {}
    }

    // Teks tahun pada kulit halaman (murni kosmetik, logika tidak tersentuh):
    // judul tab, subjudul sidebar, pesan kosong, dan tahun hak cipta login.
    function perbaruiTampilanTahun() {
        try { document.title = 'Dashboard Pengawasan LRA | Kabupaten Luwu ' + TAHUN_AKTIF; } catch (e) {}
        try {
            var sub = document.querySelector('.sidebar-brand-text .subtitle');
            if (sub) sub.innerText = 'Kabupaten Luwu ' + TAHUN_AKTIF;
        } catch (e) {}
        if (TAHUN_AKTIF !== String(TAHUN_AWAL_SISTEM)) {
            try {
                var p = document.querySelector('#pesanKosong p');
                if (p) p.innerText = 'Belum ada SKPD yang mengirimkan transmisi data pada Tahun Anggaran ' + TAHUN_AKTIF + '.';
            } catch (e) {}
            try {
                var p2 = document.querySelector('#pesanKosongBawahan p');
                if (p2) p2.innerText = 'Sistem menunggu transmisi dari unit bawahan pada Tahun Anggaran ' + TAHUN_AKTIF + '.';
            } catch (e) {}
        }
        try {
            var teksPil = document.getElementById('dtcTeksTahunAktif');
            if (teksPil) teksPil.innerText = TAHUN_AKTIF;
        } catch (e) {}
        try {
            // Tahun hak cipta kartu login mengikuti tahun berjalan (bukan tahun dipantau)
            var kini = tahunBerjalan();
            if (kini !== TAHUN_AWAL_SISTEM) {
                var gerbang = document.getElementById('loginGate');
                if (gerbang && gerbang.querySelectorAll) {
                    gerbang.querySelectorAll('div').forEach(function (el) {
                        var t = el.innerText || '';
                        if (/^©\s*\d{4}/.test(t)) el.innerText = t.replace(/^©\s*\d{4}/, '© ' + kini);
                    });
                }
            }
        } catch (e) {}
        renderDropdownTahun();
    }

    // =====================================================================
    // BAGIAN 7 — GANTI TAHUN LANGSUNG (tanpa muat ulang halaman)
    // Sensor radar lama ditutup, sensor baru dibuka pada jalur tahun baru
    // (memakai fungsi asli aktifkanSensorSiluman), lalu fungsi asli
    // muatSinyalDanStatus() dipanggil utuh. Sesi login tidak terganggu.
    // =====================================================================
    function hidupkanUlangSensor() {
        try {
            if (typeof firebaseEventSource !== 'undefined' && firebaseEventSource) {
                firebaseEventSource.close();
                firebaseEventSource = null;
            }
        } catch (e) {}
        try { if (typeof sensorPertamaKali !== 'undefined') sensorPertamaKali = true; } catch (e) {}
        try { if (typeof window.aktifkanSensorSiluman === 'function') window.aktifkanSensorSiluman(); } catch (e) {}
    }

    window.setTahunAktif = function (tahun) {
        try {
            var s = sanitasiTahun(tahun);
            var sel = document.getElementById('dtcTahunSelector');
            if (sel) sel.classList.remove('buka');
            if (!s) return;
            if (s === TAHUN_AKTIF) return;

            TAHUN_AKTIF = s;
            try { localStorage.setItem(KUNCI_SIMPAN_TAHUN, s); } catch (e) {}
            selaraskanAudit();
            perbaruiTampilanTahun();
            hidupkanUlangSensor();
            try { window.muatSinyalDanStatus(); } catch (e) {}

            try {
                if (typeof Swal !== 'undefined' && Swal.fire) {
                    Swal.fire({
                        toast: true, position: 'top-end', icon: 'info',
                        title: 'Memantau Tahun Anggaran ' + s + '...',
                        showConfirmButton: false, timer: 2600, timerProgressBar: true
                    });
                }
            } catch (e) {}
            jejak('Beralih memantau tahun ' + s + '.');
        } catch (e) { jejak('Ganti tahun meleset (diam).'); }
    };

    // =====================================================================
    // BAGIAN 8 — MENU & MODAL MANAJEMEN MASTER SKPD
    // Satu pilihan menu baru disuntik ke laci "PANGKALAN DATA -> Backup &
    // Restore" (gaya persis menu bos). Editornya memakai Swal seperti
    // engine, penyimpanannya lewat fungsi asli verifikasiSandiFirebase +
    // lakukanPatchOtoritas milik engine — jalur keamanan yang sama,
    // tanpa membuka jalan pintu baru apa pun.
    // =====================================================================
    function suntikMenuSkpd() {
        try {
            if (menuSkpdTertanam) return;
            var laci = document.getElementById('menuDatabase');
            if (!laci) return;
            menuSkpdTertanam = true;
            var tautan = document.createElement('a');
            tautan.href = '#';
            tautan.className = 'submenu-item';
            tautan.id = 'dtcMenuManajemenSkpd';
            tautan.innerHTML = '<i class="fa-solid fa-list-check me-2" style="color:#8b5cf6;"></i> Manajemen SKPD';
            tautan.addEventListener('click', function (e) {
                try { if (e && e.preventDefault) e.preventDefault(); } catch (err) {}
                window.bukaManajemenSkpd();
            });
            laci.appendChild(tautan);
        } catch (e) {}
    }

    function coreKode(kode) {
        return String(kode || '').replace(/\.0000$/, '').replace(/[^a-zA-Z0-9]/g, '');
    }

    function renderDaftarMasterEditor() {
        try {
            var kotak = document.getElementById('mgrListDtc');
            var jumlah = document.getElementById('mgrJumlahDtc');
            if (!kotak) return;
            var daftar = window.__dtcMgrList || [];
            if (jumlah) jumlah.innerText = String(daftar.length);
            if (daftar.length === 0) {
                kotak.innerHTML = '<div style="padding:18px; text-align:center; color:#94a3b8; font-size:12px;">Daftar masih kosong.<br>Salin daftar bawaan atau tambah SKPD manual.</div>';
                return;
            }
            var potongan = [];
            daftar.forEach(function (x, i) {
                potongan.push(''
                    + '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px dashed #e2e8f0;">'
                    + '<span style="font-family:var(--font-mono);font-size:10px;color:#64748b;flex-basis:172px;word-break:break-all;">' + amankan(x.kode) + '</span>'
                    + '<span style="font-weight:700;font-size:12px;color:var(--text-heading, #0f172a);flex:1;">' + amankan(x.nama) + '</span>'
                    + '<button type="button" data-dtc-hapus="' + i + '" style="background:#fef2f2;color:#dc2626;border:1px solid #fecaca;border-radius:7px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap;"><i class="fa-solid fa-trash-can"></i></button>'
                    + '</div>');
            });
            kotak.innerHTML = potongan.join('');
            // (tombol hapus ditangani lewat delegasi klik yang dipasang di didOpen)
        } catch (e) {}
    }

    window.bukaManajemenSkpd = async function () {
        try {
            // Tarik master terbaru langsung dari server (satu cabang kecil)
            var masterServer = null;
            try {
                var res = await fetchAsli.call(window, bacaFirebaseUrl() + 'pengaturan_sistem/master_skpd.json?r=' + Date.now());
                var data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    masterServer = data.filter(function (x) { return x && x.kode && x.nama; });
                }
            } catch (e) {}

            var pakaiServer = !!masterServer;
            window.__dtcMgrList = pakaiServer
                ? masterServer.map(function (x) { return { kode: x.kode, nama: x.nama }; })
                : [];
            var jumlahBawaan = (window.MASTER_SKPD_LUWU || []).length;

            Swal.fire({
                title: '<span style="font-size:17px; font-weight:800; letter-spacing:0.5px; color:#0f172a;">MANAJEMEN MASTER SKPD</span>',
                html: ''
                    + '<div style="text-align:left; font-size:12px; color:#64748b; margin-bottom:10px; line-height:1.55;">'
                    + 'Daftar induk SKPD acuan statistik dashboard. Sumber aktif: '
                    + '<b style="color:' + (pakaiServer ? '#10b981' : '#d97706') + ';">' + (pakaiServer ? 'SERVER (dinamis)' : 'KODE BAWAAN') + '</b>'
                    + '</div>'
                    + (!pakaiServer
                        ? '<div id="mgrInfoBawaanDtc" style="text-align:left; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:10px 12px; font-size:11.5px; color:#92400e; margin-bottom:10px; line-height:1.5;">'
                          + 'Master SKPD belum pernah disimpan ke server — sistem memakai <b>' + jumlahBawaan + ' daftar bawaan</b> dari kode. '
                          + 'Klik tombol di bawah untuk menyalinnya ke editor, lalu simpan agar bisa diubah tanpa edit kode.<br>'
                          + '<button type="button" id="mgrPakaiBawaanDtc" style="margin-top:8px; background:#1e3a5f; color:#fff; border:none; border-radius:7px; padding:7px 14px; font-size:11px; font-weight:700; cursor:pointer;">'
                          + '<i class="fa-solid fa-copy me-1"></i> Salin Daftar Bawaan (' + jumlahBawaan + ')</button></div>'
                        : '')
                    + '<div style="display:flex; gap:8px; margin-bottom:8px;">'
                    + '<input id="mgrKodeDtc" placeholder="Kode (contoh 1.01.0.00.0.00.01.0000)" style="flex:1.25; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:11.5px; font-family:var(--font-mono); outline:none;">'
                    + '<input id="mgrNamaDtc" placeholder="NAMA SKPD" style="flex:2; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:12px; font-weight:600; outline:none;">'
                    + '<button type="button" id="mgrTambahDtc" style="background:#10b981; color:#fff; border:none; border-radius:8px; padding:10px 14px; font-size:12px; font-weight:800; cursor:pointer; white-space:nowrap;">+ Tambah</button>'
                    + '</div>'
                    + '<div id="mgrErrDtc" style="text-align:left; font-size:11px; color:#dc2626; min-height:17px; margin-bottom:6px;"></div>'
                    + '<div id="mgrListDtc" style="max-height:300px; overflow-y:auto; border:1px solid #e2e8f0; border-radius:8px; background:#f8fafc; text-align:left;"></div>'
                    + '<div style="text-align:left; font-size:11px; color:#64748b; margin-top:8px;">Total: <b id="mgrJumlahDtc">0</b> SKPD induk — mengendalikan kotak "Total SKPD" & pemisah Induk / Bawahan.</div>',
                showCancelButton: true,
                confirmButtonText: '<i class="fa-solid fa-cloud-arrow-up me-1"></i> Simpan ke Server',
                confirmButtonColor: '#1e3a5f',
                cancelButtonText: 'Tutup',
                cancelButtonColor: '#94a3b8',
                width: 680,
                background: 'var(--bg-card, #ffffff)',
                didOpen: function () {
                    var elErr = null;
                    function tambahMasterEditor() {
                        try {
                            var elKode = document.getElementById('mgrKodeDtc');
                            var elNama = document.getElementById('mgrNamaDtc');
                            elErr = document.getElementById('mgrErrDtc');
                            var kode = String(elKode.value || '').trim();
                            var nama = String(elNama.value || '').trim().toUpperCase();
                            if (!kode || !nama) { if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>Kode dan nama SKPD wajib diisi.'; return; }
                            if (!/^[0-9][0-9.\s]*$/.test(kode)) { if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>Kode hanya boleh angka dan titik.'; return; }
                            var dobel = (window.__dtcMgrList || []).some(function (x) {
                                return coreKode(x.kode) === coreKode(kode) || String(x.nama).toUpperCase().trim() === nama;
                            });
                            if (dobel) { if (elErr) elErr.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i>SKPD tersebut sudah ada di daftar.'; return; }
                            window.__dtcMgrList.push({ kode: kode, nama: nama });
                            elKode.value = ''; elNama.value = '';
                            if (elErr) elErr.innerHTML = '';
                            renderDaftarMasterEditor();
                        } catch (e) {}
                    }

                    var kotakList = document.getElementById('mgrListDtc');
                    if (kotakList) {
                        // Delegasi tombol hapus (berlaku utk semua hasil render ulang)
                        kotakList.addEventListener('click', function (ev) {
                            try {
                                var titik = ev && ev.target;
                                while (titik && titik !== kotakList) {
                                    if (titik.getAttribute && titik.getAttribute('data-dtc-hapus') !== null) {
                                        var idx = parseInt(titik.getAttribute('data-dtc-hapus'), 10);
                                        if (!isNaN(idx)) { window.__dtcMgrList.splice(idx, 1); renderDaftarMasterEditor(); }
                                        return;
                                    }
                                    titik = titik.parentNode || titik.parentElement;
                                }
                            } catch (e) {}
                        });
                    }

                    var btnTambah = document.getElementById('mgrTambahDtc');
                    if (btnTambah) btnTambah.addEventListener('click', tambahMasterEditor);
                    var btnBawaan = document.getElementById('mgrPakaiBawaanDtc');
                    if (btnBawaan) btnBawaan.addEventListener('click', function () {
                        window.__dtcMgrList = (window.MASTER_SKPD_LUWU || []).map(function (x) { return { kode: x.kode, nama: x.nama }; });
                        var kotak = document.getElementById('mgrInfoBawaanDtc');
                        if (kotak) kotak.style.display = 'none';
                        renderDaftarMasterEditor();
                    });
                    [document.getElementById('mgrKodeDtc'), document.getElementById('mgrNamaDtc')].forEach(function (inp) {
                        if (inp) inp.addEventListener('keyup', function (e) { if (e.key === 'Enter') tambahMasterEditor(); });
                    });
                    renderDaftarMasterEditor();
                },
                preConfirm: function () {
                    if (!window.__dtcMgrList || window.__dtcMgrList.length === 0) {
                        Swal.showValidationMessage('Daftar master tidak boleh kosong.');
                        return false;
                    }
                    return window.__dtcMgrList.slice();
                }
            }).then(function (hasil) {
                if (hasil && hasil.isConfirmed && hasil.value) simpanMasterSkpd(hasil.value);
            });
        } catch (e) { jejak('Manajemen SKPD meleset (diam).'); }
    };

    async function simpanMasterSkpd(daftar) {
        try {
            Swal.fire({ title: 'Memverifikasi Otoritas...', didOpen: function () { try { Swal.showLoading(); } catch (e) {} }, allowOutsideClick: false });
            var cocok = await window.verifikasiSandiFirebase(bacaSandiSesi());
            if (!cocok) { Swal.fire('Akses Ditolak', 'Sesi tidak valid. Silakan logout dan login ulang.', 'error'); return; }
            var r = await window.lakukanPatchOtoritas({ master_skpd: daftar });
            if (!r || !r.ok) throw new Error('gagal');
            pasangMasterSkpd(daftar);
            try { window.muatSinyalDanStatus(); } catch (e) {}
            Swal.fire('Berhasil', 'Master SKPD tersimpan ke server (' + daftar.length + ' instansi). Statistik dashboard langsung mengikuti.', 'success');
            jejak('Master SKPD disimpan: ' + daftar.length + ' instansi.');
        } catch (e) {
            Swal.fire('Gagal Menyimpan', 'Tidak dapat mengirim daftar ke server. Periksa koneksi lalu coba lagi.', 'error');
        }
    }

    // =====================================================================
    // BAGIAN 9 — API PUBLIK TERBATAS + TANDA TANGAN
    // =====================================================================
    window.ambilTahunAktif = function () { return TAHUN_AKTIF || String(TAHUN_AWAL_SISTEM); };
    window.__DASH_TAHUN_CTRL = {
        versi: '1.0',
        setTahun: function (t) { window.setTahunAktif(t); },
        bukaManajemenSkpd: function () { window.bukaManajemenSkpd(); },
        sumberMasterSkpd: function () { return masterSkpdSumber; }
    };

    // ------------------------------------------------------------------
    // AKHIRI: pasang kulit, deteksi tahun, lalu pamit bekerja diam-diam
    // ------------------------------------------------------------------
    suntikCss();
    suntikPemilihTahun();
    suntikMenuSkpd();
    perbaruiTampilanTahun();
    muatDaftarTahun();

    jejak('Aktif — memantau Tahun Anggaran ' + TAHUN_AKTIF + '. File asli dashboard tidak disentuh sama sekali.');

})();
