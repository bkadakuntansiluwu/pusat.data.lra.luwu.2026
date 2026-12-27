// =========================================================================
// TANGGAL LAPORAN FLEKSIBEL v7.3 "RADAR-SAFE" — LRA Luwu
// =========================================================================
// PRINSIP KERJA (pola sama dengan Patch Anti-Double & print_controller):
//   1. TIDAK mengubah / menghapus satu baris pun dari script.js asli dan
//      index.html. Semua perubahan HANYA di file ini.
//   2. Dimuat SETELAH script.js di HTML. Urutan salah pun tetap aman —
//      pembungkutan menunggu otomatis (polling ringan) sampai fungsi asli
//      tersedia.
//
//   UI v7.2 — Presisi, rapi, TIDAK menabrak elemen sebelahnya:
//      • Opsi dropdown cukup bernama "Custom" (bersih).
//      • Saat Custom aktif → ikon 📅 kecil muncul DI DALAM dropdown
//        (ujung kanan, gaya datepicker profesional). Ikon hidup di ruang
//        dropdown sendiri (padding-right otomatis) → MUSTAHIL menutupi
//        atau mendorong kolom "Mulai Halaman"/elemen lain di sekitarnya.
//      • Klik 📅 = buka/tutup kalender. Klik "Custom" lagi = buka lagi.
//      • Kalender popover MELAYANG (position:fixed) tepat di bawah
//        dropdown — tidak menyentuh layout halaman sama sekali, otomatis
//        menjauhi tepi layar, ikut saat scroll/resize.
//      • Semester I / II → ikon & kalender hilang total, perilaku murni
//        default asli (30 Juni / 31 Desember).
//
//   Saat custom aktif, yang ikut menyesuaikan (format meniru asli persis):
//      a. Teks tanggal TTD   : "Belopa, <tgl> <bulan> <tahun>"
//      b. Header layar       : "Periode 1 Januari <th> s/d <tgl> <bulan> <th>"
//      c. Header hal. 1 cetak: sama seperti (b)
//      d. Footer TIAP lembar : "Periode: Januari s.d <Bulan> <tahun>"
//   • Pilih Semester I / II kembali → custom dibersihkan otomatis.
//   • Pilihan custom selamat dari refresh (sessionStorage).
//   • Bisa dimatikan kapan saja: lepas baris <script> ini dari HTML.
// =========================================================================

(function () {
    'use strict';

    var NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
                      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var NAMA_HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']; // Senin-dahulu
    var KUNCI_SIMPAN = 'TGL_LAPORAN_CUSTOM'; // format: "d|m" (m = 1..12)
    var NILAI_CUSTOM = 'Custom'; // nama opsi: cukup "Custom"
    var _pembungkusSelesai = false;
    var _uiSudahDibuat = false;
    var _popoverTerbuka = false;

    // === Helper pembacaan state layar ===
    function ambilTahunAktif() {
        var el = document.getElementById('selectTahun');
        return el ? String(el.value || '') : '';
    }

    function tahunAktifAngka() {
        return parseInt(ambilTahunAktif(), 10) || 2026;
    }

    function ambilPeriodeAktif() {
        var el = document.getElementById('selectPeriode');
        return el ? String(el.value || '') : '';
    }

    function modeCustomAktif() {
        return ambilPeriodeAktif() === NILAI_CUSTOM;
    }

    // === Memori tanggal custom (sessionStorage, selamat dari refresh) ===
    function ambilTanggalCustom() {
        try {
            var raw = sessionStorage.getItem(KUNCI_SIMPAN);
            if (!raw) return null;
            var p = String(raw).split('|');
            var d = parseInt(p[0], 10);
            var m = parseInt(p[1], 10);
            if (!d || !m || d < 1 || d > 31 || m < 1 || m > 12) {
                sessionStorage.removeItem(KUNCI_SIMPAN);
                return null;
            }
            return { d: d, m: m - 1 };
        } catch (e) { return null; }
    }

    function simpanTanggalCustom(d, m1) {
        try {
            if (d && m1) sessionStorage.setItem(KUNCI_SIMPAN, d + '|' + m1);
            else sessionStorage.removeItem(KUNCI_SIMPAN);
        } catch (e) {}
    }

    // Validasi hari-vs-bulan (jaga-jaga saat pindah tahun).
    function tanggalValid(d, m0) {
        var tahun = tahunAktifAngka();
        var uji = new Date(tahun, m0, d);
        return (uji.getDate() === d && uji.getMonth() === m0);
    }

    // === Format teks (meniru format asli script.js persis) ===
    function teksTanggalCustom(custom) {
        // asli: "Belopa, 30 Juni " + tahun
        return 'Belopa, ' + custom.d + ' ' + NAMA_BULAN[custom.m] + ' ' + ambilTahunAktif();
    }

    function teksPeriodeCustom(custom) {
        // asli: "Periode 1 Januari " + tahun + " s/d 30 Juni " + tahun
        return 'Periode 1 Januari ' + ambilTahunAktif() + ' s/d ' +
               custom.d + ' ' + NAMA_BULAN[custom.m] + ' ' + ambilTahunAktif();
    }

    function teksFooterCustom(custom) {
        // asli (createPageTemplate): footer kiri = nilai selectPeriode + tahun.
        return 'Periode: Januari s.d ' + NAMA_BULAN[custom.m] + ' ' + ambilTahunAktif();
    }

    // === Terapkan teks custom LANGSUNG ke layar (tanpa menunggu apa pun) ===
    function terapkanTeksCustomLangsung() {
        var custom = ambilTanggalCustom();
        if (!custom || !modeCustomAktif()) return;
        var elTgl = document.getElementById('ttd-tanggal');
        var header = document.getElementById('headerTahun');
        if (elTgl) elTgl.innerText = teksTanggalCustom(custom);
        if (header) header.innerText = teksPeriodeCustom(custom);
    }

    // =========================================================================
    // PEMBAKUTAN (WRAPPER) FUNGSI ASLI — menunggu otomatis sampai siap.
    // =========================================================================
    function bungkusFungsiAsli() {
        if (_pembungkusSelesai) return true;
        if (typeof window.updateInfoTandaTangan !== 'function') return false;
        if (typeof window.gantiSemester !== 'function') return false;
        if (typeof window.createPageTemplate !== 'function') return false;
        if (typeof window.validasiCetak !== 'function') return false;

        // --- [1] updateInfoTandaTangan: teks tanggal TTD ---
        if (!window._tglLap_updateInfo) {
            window._tglLap_updateInfo = true;
            var _asliUpdateInfo = window.updateInfoTandaTangan;

            window.updateInfoTandaTangan = function () {
                var hasil = _asliUpdateInfo.apply(this, arguments);
                terapkanTeksCustomLangsung();
                return hasil;
            };
        }

        // --- [2] gantiSemester: header periode di layar ---
        if (!window._tglLap_gantiSemester) {
            window._tglLap_gantiSemester = true;
            var _asliGantiSemester = window.gantiSemester;

            window.gantiSemester = function () {
                var hasil = _asliGantiSemester.apply(this, arguments);
                terapkanTeksCustomLangsung();
                return hasil;
            };
        }

        // --- [3] createPageTemplate: header halaman 1 + footer TIAP lembar ---
        if (!window._tglLap_template) {
            window._tglLap_template = true;
            var _asliTemplate = window.createPageTemplate;

            window.createPageTemplate = function () {
                var halaman = _asliTemplate.apply(this, arguments);
                var custom = ambilTanggalCustom();
                if (custom && modeCustomAktif() && halaman) {
                    var h6 = halaman.querySelector('h6');
                    if (h6) h6.innerText = teksPeriodeCustom(custom);

                    var footer = halaman.querySelector('.pdf-footer-pro');
                    if (footer && footer.firstElementChild) {
                        footer.firstElementChild.innerText = teksFooterCustom(custom);
                    }
                }
                return halaman;
            };
        }

        // --- [4] validasiCetak: Custom wajib sudah pilih tanggal (RADAR-SAFE) ---
        // radar_loading.js punya sensor klik di <body> yang memulai layar
        // loading 0% (z-index 9999999 + menyembunyikan semua Swal) kalau
        // dropdown periode TIDAK kosong. Kalau Custom dipilih tanpa tanggal,
        // radar tetap menyala → peringatan Swal kita terkubur di belakang
        // layar loading yang berhenti di 0% selamanya.
        // TRIK: event onclick tombol Preview jalan DULU, sensor radar di
        // body jalan BELAKANG (bubble). Jadi di sini kita kosongkan dropdown
        // SEJENAK → radar melihat "kosong" → radar batal menyala → lalu
        // pulihkan nilai Custom lewat microtask Promise (jalan sebelum
        // browser sempat merepaint → dropdown tidak tampak kedip).
        if (!window._tglLap_validasi) {
            window._tglLap_validasi = true;
            var _asliValidasi = window.validasiCetak;

            window.validasiCetak = function () {
                var sel = document.getElementById('selectPeriode');
                if (sel && modeCustomAktif() && !ambilTanggalCustom()) {
                    // [A] Kosongkan dropdown SEKARANG (sinkron) — sensor
                    // radar body yang jalan belakangan akan melihat nilai
                    // kosong → batal memulai layar loading.
                    var nilaiSementara = sel.value;
                    sel.value = '';

                    // [B] Pulihkan nilai Custom lewat requestAnimationFrame —
                    // dijalankan SETELAH seluruh rantai event klik (sensor
                    // radar sudah selesai membaca nilai kosong) tapi SEBELUM
                    // browser menulis ke layar → radar batal menyala, mata
                    // tetap tidak melihat kedipan apa pun.
                    // (Microtask Promise TIDAK bisa dipakai: ia jalan di
                    // sela-sela listener klik — sensor radar sempat membaca
                    // nilai Custom lagi dan radar ikut menyala.)
                    var pulihkan = function () { sel.value = nilaiSementara; };
                    if (typeof requestAnimationFrame === 'function') {
                        requestAnimationFrame(pulihkan);
                    }
                    // Cadangan: kalau rAF tertahan (tab di belakang), tetap
                    // dipulihkan lewat macrotask ringan.
                    setTimeout(pulihkan, 0);

                    // [C] Peringatan kini terlihat jelas (tidak ada radar).
                    // Gaya persis peringatan asli script.js.
                    var fokusDropdown = function () {
                        sel.focus();
                        sel.style.boxShadow = "0 0 0 4px rgba(239,68,68,0.4)";
                        setTimeout(function () { sel.style.boxShadow = ""; }, 2000);
                    };
                    if (typeof Swal !== 'undefined' && Swal.fire) {
                        Swal.fire({
                            icon: 'warning',
                            title: 'Pilih Tanggal Laporan Dulu!',
                            text: 'Mode Custom aktif — silakan pilih tanggal laporan pada kalender yang muncul di bawah dropdown periode.',
                            confirmButtonColor: '#3b82f6',
                            confirmButtonText: 'Lanjut Pilih'
                        }).then(function () {
                            fokusDropdown();
                            bukaPopover(true);
                        });
                    } else {
                        alert('Mode Custom aktif — pilih tanggal laporan dulu pada kalender di bawah dropdown periode.');
                        fokusDropdown();
                        bukaPopover(true);
                    }
                    return; // BATAL: jangan lanjut ke validasi/cetak asli.
                }
                return _asliValidasi.apply(this, arguments);
            };
        }

        _pembungkusSelesai = true;
        return true;
    }

    // =========================================================================
    // UI v7.2 — IKON 📅 DI DALAM DROPDOWN + POPOVER MELAYANG PRESISI
    // =========================================================================
    var _elPopover;
    var _elBungkus;  // pembungkus relative milik dropdown (ruangnya sendiri)
    var _btnKal;     // ikon 📅 dalam dropdown
    var _kalBulan = 0;    // bulan yang sedang ditampilkan kalender (0..11)
    var _kalTahun = 2026; // = tahun anggaran aktif, TERKUNCI
    var _waktuChangeTerakhir = 0;

    function suntikCSS() {
        if (document.getElementById('tglLapCSS')) return;
        var css = document.createElement('style');
        css.id = 'tglLapCSS';
        css.textContent = [
            // === Pembungkus dropdown: relative, selebar kolomnya sendiri ===
            '#tglLapBungkus{position:relative;width:100%;}',
            // Ikon 📅 hidup DI DALAM ruang dropdown (absolute, tidak menambah lebar)
            '#tglLapBtnKal{position:absolute;right:7px;top:50%;transform:translateY(-50%);',
            'width:22px;height:22px;border:none;border-radius:6px;background:transparent;',
            'color:#1d4ed8;font-size:13px;cursor:pointer;padding:0;line-height:1;',
            'display:none;align-items:center;justify-content:center;z-index:5;',
            'transition:background 0.12s;}',
            '#tglLapBtnKal:hover{background:#dbeafe;}',
            '#tglLapBungkus.tglLapCustom #tglLapBtnKal{display:flex;}',
            // Ruang teks dropdown otomatis menyisakan tempat ikon → teks
            // TIDAK PERNAH tertutup ikon (padding-right presisi).
            '#tglLapBungkus.tglLapCustom #selectPeriode{padding-right:32px !important;}',

            // === Popover kalender melayang — tidak menyentuh layout ===
            '#tglLapPopover{position:fixed;z-index:99999;display:none;',
            'flex-direction:column;font-family:Segoe UI,Arial,sans-serif;',
            'background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;',
            'box-shadow:0 10px 36px rgba(15,23,42,0.18),0 2px 8px rgba(15,23,42,0.08);',
            'padding:14px;width:258px;opacity:0;transform:translateY(-6px) scale(0.98);',
            'transition:opacity 0.15s ease,transform 0.15s ease;}',
            '#tglLapPopover.tglLapTampil{display:flex;opacity:1;transform:translateY(0) scale(1);}',
            // Header popover
            '#tglLapPopover .tglLapHead{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px;}',
            '#tglLapPopover .tglLapHeadTitle{font-size:10.5px;font-weight:800;letter-spacing:0.7px;',
            'text-transform:uppercase;color:#64748b;}',
            '#tglLapPopover .tglLapTutup{width:22px;height:22px;border:none;border-radius:6px;background:#f1f5f9;',
            'color:#64748b;font-size:12px;font-weight:800;cursor:pointer;line-height:1;',
            'display:flex;align-items:center;justify-content:center;}',
            '#tglLapPopover .tglLapTutup:hover{background:#e2e8f0;color:#1e293b;}',
            // Navigasi bulan
            '#tglLapPopover .tglLapNav{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;}',
            '#tglLapPopover .tglLapNav button{width:28px;height:28px;border:1px solid #e2e8f0;border-radius:8px;',
            'background:#fff;color:#334155;font-size:14px;font-weight:800;cursor:pointer;padding:0;line-height:1;',
            'display:flex;align-items:center;justify-content:center;transition:background 0.12s,border-color 0.12s;}',
            '#tglLapPopover .tglLapNav button:hover:not(:disabled){background:#eff6ff;border-color:#93c5fd;color:#1d4ed8;}',
            '#tglLapPopover .tglLapNav button:disabled{opacity:0.25;cursor:not-allowed;}',
            '#tglLapPopover .tglLapNavJudul{font-size:13px;font-weight:800;color:#0f172a;min-width:104px;text-align:center;}',
            // Header nama hari + grid
            '#tglLapPopover .tglLapHariHeader,#tglLapGrid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;}',
            '#tglLapPopover .tglLapHariHeader span{font-size:9.5px;font-weight:800;color:#94a3b8;text-align:center;padding:3px 0;}',
            '#tglLapGrid .tglLapHari{display:flex;align-items:center;justify-content:center;',
            'width:30px;height:30px;border-radius:8px;font-size:11.5px;font-weight:600;',
            'cursor:pointer;color:#1e293b;background:transparent;user-select:none;',
            'transition:background 0.1s,color 0.1s;place-self:center;}',
            '#tglLapGrid .tglLapHari:hover{background:#e2e8f0;}',
            '#tglLapGrid .tglLapDipilih{background:#2563eb !important;color:#ffffff !important;',
            'box-shadow:0 3px 8px rgba(37,99,235,0.35);font-weight:800;}',
            '#tglLapGrid .tglLapHariIni{text-decoration:underline;text-decoration-color:#94a3b8;text-underline-offset:2px;}',
            // Footer popover
            '#tglLapPopover .tglLapKet{font-size:9px;color:#94a3b8;font-weight:600;text-align:center;',
            'margin-top:9px;padding-top:7px;border-top:1px solid #f1f5f9;}',
            '#tglLapPopover .tglLapNilai{font-size:11px;color:#475569;text-align:center;margin-top:5px;}',
            '#tglLapPopover .tglLapNilai b{color:#1d4ed8;}',
            // Jaring pengaman cetak (popover & ikon tidak pernah tercetak)
            '@media print { #tglLapPopover,#tglLapBtnKal { display: none !important; } }'
        ].join('');
        document.head.appendChild(css);
    }

    // === Suntik opsi "Custom" ke dropdown asli #selectPeriode ===
    function suntikOpsiCustom() {
        var sel = document.getElementById('selectPeriode');
        if (!sel) return false;
        if (document.getElementById('tglLapOpsiCustom')) return true; // sudah ada

        var opt = document.createElement('option');
        opt.id = 'tglLapOpsiCustom';
        opt.value = NILAI_CUSTOM;
        opt.innerText = 'Custom';
        sel.appendChild(opt);
        return true;
    }

    // === Mesin kalender ===
    function gambarKalender() {
        if (!_elPopover) return;
        _kalTahun = tahunAktifAngka(); // SELALU ikut tahun anggaran di atas

        var lbl = document.getElementById('tglLapKalLabel');
        if (lbl) lbl.innerText = NAMA_BULAN[_kalBulan] + ' ' + _kalTahun;

        var btnPrev = document.getElementById('tglLapKalPrev');
        var btnNext = document.getElementById('tglLapKalNext');
        if (btnPrev) btnPrev.disabled = (_kalBulan === 0);
        if (btnNext) btnNext.disabled = (_kalBulan === 11);

        var grid = document.getElementById('tglLapGrid');
        if (!grid) return;
        grid.innerHTML = '';

        var custom = ambilTanggalCustom();
        var hariIni = new Date();

        // Offset hari pertama (Senin-dahulu)
        var offset = (new Date(_kalTahun, _kalBulan, 1).getDay() + 6) % 7;
        var jumlahHari = new Date(_kalTahun, _kalBulan + 1, 0).getDate();

        for (var i = 0; i < offset; i++) {
            grid.appendChild(document.createElement('span')); // sel kosong
        }
        for (var d = 1; d <= jumlahHari; d++) {
            grid.appendChild(buatSelHari(d, custom, hariIni));
        }

        // Baris nilai di footer popover
        var nilaiEl = document.getElementById('tglLapNilai');
        if (nilaiEl) {
            nilaiEl.innerHTML = (custom && modeCustomAktif())
                ? 'Tanggal laporan: <b>' + custom.d + ' ' + NAMA_BULAN[custom.m] + ' ' + _kalTahun + '</b>'
                : 'Belum ada tanggal dipilih';
        }
    }

    function buatSelHari(d, custom, hariIni) {
        var sel = document.createElement('span');
        var dipilih = custom && custom.d === d && custom.m === _kalBulan;
        var adalahHariIni = (hariIni.getFullYear() === _kalTahun &&
                              hariIni.getMonth() === _kalBulan &&
                              hariIni.getDate() === d);

        sel.innerText = String(d);
        sel.title = d + ' ' + NAMA_BULAN[_kalBulan] + ' ' + _kalTahun;
        sel.className = 'tglLapHari' + (dipilih ? ' tglLapDipilih' : '');
        if (adalahHariIni && !dipilih) sel.classList.add('tglLapHariIni');
        if (adalahHariIni) sel.title += ' (hari ini)';

        sel.addEventListener('click', function () {
            simpanTanggalCustom(d, _kalBulan + 1);
            // Teks berubah LANGSUNG — header & TTD seketika.
            terapkanTeksCustomLangsung();
            gambarKalender(); // sorotan biru pindah ke tanggal baru
            tutupPopover();   // profesional: pilih = selesai = tertutup
        });
        return sel;
    }

    // === Buka/tutup popover, SELALU presisi nempel di bawah dropdown ===
    function posisikanPopover() {
        var sel = document.getElementById('selectPeriode');
        if (!sel || !_elPopover) return;
        var r = sel.getBoundingClientRect();
        var lebar = 258 + 2; // width + border
        var kiri = r.left;
        // Jangan sampai keluar layar kanan/kiri
        if (kiri + lebar > window.innerWidth - 8) kiri = Math.max(8, window.innerWidth - lebar - 8);
        if (kiri < 8) kiri = 8;
        var atas = r.bottom + 6;
        // Kalau kepanjangan ke bawah, balik ke atas dropdown
        var tinggiPopover = 330; // perkiraan aman
        if (atas + tinggiPopover > window.innerHeight - 8) {
            atas = Math.max(8, r.top - tinggiPopover - 6);
        }
        _elPopover.style.left = kiri + 'px';
        _elPopover.style.top = atas + 'px';
    }

    function bukaPopover(paksa) {
        if (!_elPopover) return;
        if (_popoverTerbuka && !paksa) return;
        _popoverTerbuka = true;
        posisikanPopover();
        _elPopover.classList.add('tglLapTampil');
        gambarKalender();
    }

    function tutupPopover() {
        if (!_elPopover) return;
        _popoverTerbuka = false;
        _elPopover.classList.remove('tglLapTampil');
    }

    // Mode ikon-dalam-dropdown: aktif/nonaktif rapi (tanpa menyentuh layout)
    function aktifkanModeCustom(ya) {
        if (!_elBungkus) return;
        if (ya) _elBungkus.classList.add('tglLapCustom');
        else _elBungkus.classList.remove('tglLapCustom');
    }

    // === Pemasangan UI (satu-satunya DOM yang disentuh: ruang dropdown sendiri) ===
    function buatKontrolTanggal() {
        if (_uiSudahDibuat) return;
        var sel = document.getElementById('selectPeriode');
        if (!sel || !suntikOpsiCustom()) return;
        if (!sel.parentElement) return;
        _uiSudahDibuat = true;

        suntikCSS();

        // --- 1. Bungkus dropdown dengan div relative (ruang kolom tetap) ---
        _elBungkus = document.createElement('div');
        _elBungkus.id = 'tglLapBungkus';
        sel.parentNode.insertBefore(_elBungkus, sel);
        _elBungkus.appendChild(sel); // dropdown pindah ke dalam pembungkus

        // --- 2. Ikon 📅 DI DALAM dropdown (tidak menambah lebar kolom) ---
        _btnKal = document.createElement('button');
        _btnKal.type = 'button';
        _btnKal.id = 'tglLapBtnKal';
        _btnKal.title = 'Buka kalender pilih tanggal laporan';
        _btnKal.innerHTML = '📅';
        _btnKal.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            if (_popoverTerbuka) tutupPopover();
            else bukaPopover(true);
        });
        _elBungkus.appendChild(_btnKal);

        // --- 3. Popover kalender (ditempel di <body>, melayang) ---
        _elPopover = document.createElement('div');
        _elPopover.id = 'tglLapPopover';
        _elPopover.className = 'no-print';

        var head = document.createElement('div');
        head.className = 'tglLapHead';
        var headTitle = document.createElement('div');
        headTitle.className = 'tglLapHeadTitle';
        headTitle.innerText = 'Pilih Tanggal Laporan';
        var btnTutup = document.createElement('button');
        btnTutup.type = 'button';
        btnTutup.className = 'tglLapTutup';
        btnTutup.title = 'Tutup kalender';
        btnTutup.innerHTML = '✕';
        btnTutup.addEventListener('click', tutupPopover);
        head.appendChild(headTitle);
        head.appendChild(btnTutup);
        _elPopover.appendChild(head);

        var nav = document.createElement('div');
        nav.className = 'tglLapNav';

        var btnPrev = document.createElement('button');
        btnPrev.type = 'button';
        btnPrev.id = 'tglLapKalPrev';
        btnPrev.title = 'Bulan sebelumnya';
        btnPrev.innerHTML = '‹';
        btnPrev.addEventListener('click', function () {
            if (_kalBulan > 0) { _kalBulan--; gambarKalender(); }
        });

        var lblBulan = document.createElement('div');
        lblBulan.id = 'tglLapKalLabel';
        lblBulan.className = 'tglLapNavJudul';
        lblBulan.innerText = '-';

        var btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.id = 'tglLapKalNext';
        btnNext.title = 'Bulan berikutnya';
        btnNext.innerHTML = '›';
        btnNext.addEventListener('click', function () {
            if (_kalBulan < 11) { _kalBulan++; gambarKalender(); }
        });

        nav.appendChild(btnPrev);
        nav.appendChild(lblBulan);
        nav.appendChild(btnNext);
        _elPopover.appendChild(nav);

        var barisHari = document.createElement('div');
        barisHari.className = 'tglLapHariHeader';
        for (var h = 0; h < 7; h++) {
            var sh = document.createElement('span');
            sh.innerText = NAMA_HARI[h];
            barisHari.appendChild(sh);
        }
        _elPopover.appendChild(barisHari);

        var grid = document.createElement('div');
        grid.id = 'tglLapGrid';
        _elPopover.appendChild(grid);

        var ket = document.createElement('div');
        ket.className = 'tglLapKet';
        ket.innerText = 'Tahun anggaran mengikuti pilihan di atas';
        _elPopover.appendChild(ket);

        var nilai = document.createElement('div');
        nilai.id = 'tglLapNilai';
        nilai.className = 'tglLapNilai';
        _elPopover.appendChild(nilai);

        document.body.appendChild(_elPopover);

        // ===================== Perilaku =====================

        // Reaksi pilihan dropdown. Urutan event: inline onchange=
        // "gantiSemester()" script.js asli jalan duluan (murni asli), lalu
        // listener ini: Custom → tampil ikon + buka popover; Semester →
        // sembunyikan ikon + tutup popover + bersihkan custom + teks
        // kembali murni default asli.
        sel.addEventListener('change', function () {
            _waktuChangeTerakhir = Date.now();
            if (modeCustomAktif()) {
                var custom = ambilTanggalCustom();
                _kalBulan = custom ? custom.m : 11;
                aktifkanModeCustom(true);
                bukaPopover(true);
                terapkanTeksCustomLangsung(); // kalau sudah ada tanggal tersimpan
            } else {
                simpanTanggalCustom(0, 0);
                aktifkanModeCustom(false);
                tutupPopover();
            }
        });

        // === FALLBACK KLIK-ULANG "Custom" ===
        // Kelemahan bawaan <select>: memilih opsi yang SAMA dengan nilai
        // saat ini TIDAK memicu event change — jadi kalender tidak terbuka.
        // Solusi: event click dengan jeda aman; ikon 📅 tetap menjadi
        // jaminan utama (selalu satu klik = buka).
        sel.addEventListener('click', function () {
            // Abaikan click yang berdempetan dengan change baru saja.
            if (Date.now() - _waktuChangeTerakhir < 400) return;
            if (!modeCustomAktif()) return;
            setTimeout(function () {
                if (modeCustomAktif() && !_popoverTerbuka) bukaPopover(true);
            }, 250);
        });

        // Keyboard: Enter/Spasi saat fokus di dropdown Custom → buka
        document.addEventListener('keydown', function (e) {
            if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === sel && modeCustomAktif()) {
                setTimeout(function () {
                    if (modeCustomAktif() && !_popoverTerbuka) bukaPopover(true);
                }, 150);
            }
        });

        // Klik di luar popover → tutup (perilaku kalender profesional)
        document.addEventListener('mousedown', function (e) {
            if (!_popoverTerbuka) return;
            if (_elPopover && _elPopover.contains(e.target)) return;
            if (_elBungkus && _elBungkus.contains(e.target)) return; // dropdown & ikon 📅
            tutupPopover();
        });

        // Tekan ESC → tutup
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && _popoverTerbuka) tutupPopover();
        });

        // Scroll / resize → popover tetap nempel dropdown (tidak nyangkut).
        // Ikon 📅 tidak perlu diposisikan manual: ia hidup DI DALAM dropdown.
        window.addEventListener('scroll', function () {
            if (_popoverTerbuka) posisikanPopover();
        }, true);
        window.addEventListener('resize', function () {
            if (_popoverTerbuka) posisikanPopover();
        });

        // Kondisi awal: pulihkan custom setelah refresh (kalau ada)
        var customAwal = ambilTanggalCustom();
        if (customAwal) {
            sel.value = NILAI_CUSTOM;
            _kalBulan = customAwal.m;
            aktifkanModeCustom(true);
            terapkanTeksCustomLangsung();
        }
    }

    // === Tahun anggaran diganti → teks custom ikut tahun baru ===
    var selectTahunEl = document.getElementById('selectTahun');
    if (selectTahunEl) {
        selectTahunEl.addEventListener('change', function () {
            _kalTahun = tahunAktifAngka();
            // Kasus langka: 29 Februari custom saat pindah ke tahun
            // non-kabisat → bersihkan custom, kembali default (jangan error).
            var custom = ambilTanggalCustom();
            if (custom && !tanggalValid(custom.d, custom.m)) {
                simpanTanggalCustom(0, 0);
                var sel = document.getElementById('selectPeriode');
                if (sel && ambilPeriodeAktif() === NILAI_CUSTOM) {
                    for (var i = 0; i < sel.options.length; i++) {
                        var ov = String(sel.options[i].value || '');
                        if (ov && ov !== NILAI_CUSTOM) { sel.value = ov; break; }
                    }
                    aktifkanModeCustom(false);
                    tutupPopover();
                }
                if (typeof window.gantiSemester === 'function') window.gantiSemester();
            } else if (custom) {
                terapkanTeksCustomLangsung(); // cukup ganti bagian tahunnya
            }
            if (_popoverTerbuka) gambarKalender();
        });
    }

    // === Inisialisasi ===
    // Dropdown #selectPeriode ada sejak awal di index.html; polling ringan
    // memastikan opsi Custom tersuntik + wrapper terpasang begitu fungsi
    // asli siap (aman walau urutan <script> berbeda). Maks ~30 detik.
    var sisaCoba = 100;
    var pewaktu = setInterval(function () {
        bungkusFungsiAsli();
        buatKontrolTanggal();
        if (_uiSudahDibuat && _pembungkusSelesai) {
            clearInterval(pewaktu);
            console.log('[Tanggal Laporan Fleksibel v7.2 Precision Inline] Terpasang. Mode: nol modifikasi script.js & index.html.');
        } else if (--sisaCoba <= 0) {
            clearInterval(pewaktu);
            console.warn('[Tanggal Laporan Fleksibel v7.2] Element/fungsi asli belum terdeteksi — aplikasi asli tetap normal.');
        }
    }, 300);

})();