/* ============================================================================
   KUNCI TAHUN DATA — AURA LRA
   v1.0 "DATA-YEAR LOCK CONTROLLER"
   ----------------------------------------------------------------------------
   - Setelah file LRA tahun X berhasil dimuat, tahun dropdown dikunci ke X.
   - Mencegah data 2026 dicetak/diposting/diekspor sebagai tahun 2027.
   - Jika ingin pindah tahun: dialog konfirmasi premium -> kosongkan data dulu.
   - TIDAK mengubah script.js, TIDAK override fungsi asli.
   - CSS terisolasi (alp-kt-*), lazy inject, ringan, anti-konflik.

   Cara pasang (index.html), tambahkan setelah sinkron_tahun_awal.js:
       <script src="kunci_tahun_data_controller.js" defer></script>
   ============================================================================ */
(function () {
    'use strict';

    if (window.__AURA_KUNCI_TAHUN_DATA_V1) return;
    window.__AURA_KUNCI_TAHUN_DATA_V1 = true;

    var SELECT_TAHUN_ID = 'selectTahun';
    var EXCEL_INPUT_ID  = 'excelFile';
    var STYLE_ID        = 'alp-kt-style';
    var BYPASS_FLAG     = '__alpKtBypass';
    var SS_KEY_DATA_TAHUN = 'AURA_DATA_TAHUN_AKTIF';

    var activeDataYear   = null;  // tahun data yang sedang dimuat di tabel
    var pendingUploadYear = null; // tahun saat file dipilih
    var suppressObserverUntil = 0;

    /* -------------------- Escape aman -------------------- */
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function getTahunDropdown() {
        try {
            var sel = document.getElementById(SELECT_TAHUN_ID);
            return sel ? String(sel.value || '').trim() : '';
        } catch (e) { return ''; }
    }

    /* -------------------- CSS premium terisolasi -------------------- */
    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        try {
            var st = document.createElement('style');
            st.id = STYLE_ID;
            st.textContent = [
                '.alp-kt-container{background:rgba(15,23,42,0.38)!important;' +
                '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);}',

                '.swal2-popup.alp-kt-popup{' +
                'width:min(92vw,440px)!important;' +
                'padding:24px 24px 20px!important;' +
                'border-radius:16px!important;' +
                'background:linear-gradient(180deg,#ffffff 0%,#f8fafc 65%,#eef3fa 100%)!important;' +
                'border:1px solid rgba(255,255,255,0.95)!important;' +
                'box-shadow:' +
                '0 0 0 1px rgba(37,99,235,0.10),' +
                '0 26px 60px -18px rgba(15,23,42,0.32),' +
                '0 12px 26px -10px rgba(217,119,6,0.16),' +
                'inset 0 1.5px 0 #ffffff,' +
                'inset 0 -2px 0 rgba(15,23,42,0.04)!important;' +
                'position:relative;overflow:hidden;' +
                "font-family:'Segoe UI Variable Text','Segoe UI','Inter',system-ui,Arial,sans-serif;" +
                '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;' +
                'color:#0f172a!important;}',

                '.swal2-popup.alp-kt-popup::before{content:"";position:absolute;' +
                'top:0;left:0;right:0;height:4.5px;' +
                'background:linear-gradient(90deg,#f59e0b 0%,#f97316 45%,#2563eb 100%);}',

                '.swal2-popup.alp-kt-popup::after{content:"";position:absolute;inset:0;' +
                'border-radius:inherit;pointer-events:none;' +
                'background:' +
                'radial-gradient(320px 130px at 90% -8%,rgba(245,158,11,0.10),transparent 62%),' +
                'radial-gradient(300px 120px at 8% 108%,rgba(37,99,235,0.07),transparent 62%);}',

                '.swal2-popup.alp-kt-popup .swal2-header,' +
                '.swal2-popup.alp-kt-popup .swal2-content,' +
                '.swal2-popup.alp-kt-popup .swal2-actions{position:relative;z-index:1;}',

                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-warning{' +
                'border-color:transparent!important;' +
                'background:linear-gradient(180deg,#fbbf24 0%,#d97706 100%)!important;' +
                'color:#ffffff!important;' +
                'box-shadow:' +
                '0 10px 24px -8px rgba(217,119,6,0.55),' +
                '0 3px 8px -2px rgba(180,83,9,0.35),' +
                'inset 0 2px 0 rgba(255,255,255,0.42),' +
                'inset 0 -3px 0 rgba(146,64,14,0.28)!important;' +
                'margin-top:2px!important;margin-bottom:12px!important;}',

                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-warning .swal2-icon-content{' +
                'color:#ffffff!important;font-weight:900!important;}',

                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-error{' +
                'border-color:transparent!important;' +
                'background:linear-gradient(180deg,#f87171 0%,#dc2626 100%)!important;' +
                'color:#ffffff!important;' +
                'box-shadow:' +
                '0 10px 24px -8px rgba(220,38,38,0.55),' +
                '0 3px 8px -2px rgba(185,28,28,0.35),' +
                'inset 0 2px 0 rgba(255,255,255,0.40),' +
                'inset 0 -3px 0 rgba(153,27,27,0.28)!important;' +
                'margin-top:2px!important;margin-bottom:12px!important;}',

                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-error [class^="swal2-x-mark-line"]{' +
                'background-color:#ffffff!important;}',

                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-error svg{' +
                'color:#ffffff!important;stroke:#ffffff!important;}',

                '.swal2-popup.alp-kt-popup .swal2-title.alp-kt-title{' +
                'color:#0f172a!important;font-size:18px!important;font-weight:800!important;' +
                'letter-spacing:0.2px!important;padding:0 4px 6px!important;margin:0!important;' +
                'line-height:1.25!important;text-transform:none!important;}',

                '.swal2-popup.alp-kt-popup .swal2-html-container.alp-kt-html{' +
                'margin:0!important;padding:0 4px!important;color:#475569!important;' +
                'font-size:12.8px!important;line-height:1.5!important;font-weight:500!important;' +
                'overflow:visible!important;}',

                '.alp-kt-desc{margin:0 0 10px;color:#475569;font-size:12.5px;line-height:1.5;}',
                '.alp-kt-years{display:flex;align-items:stretch;justify-content:center;gap:8px;margin:10px 0 12px;}',
                '.alp-kt-box{flex:1 1 0;min-width:0;padding:9px 8px;border-radius:10px;text-align:center;' +
                'display:flex;flex-direction:column;justify-content:center;gap:2px;' +
                'box-shadow:inset 0 1px 0 rgba(255,255,255,0.9),0 3px 8px -4px rgba(15,23,42,0.12);}',
                '.alp-kt-box-active{background:linear-gradient(180deg,#eff6ff 0%,#dbeafe 100%);' +
                'border:1px solid #bfdbfe;}',
                '.alp-kt-box-target{background:linear-gradient(180deg,#fffbeb 0%,#fef3c7 100%);' +
                'border:1px solid #fde68a;}',
                '.alp-kt-lbl{font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;}',
                '.alp-kt-box-active .alp-kt-lbl{color:#1e40af;}',
                '.alp-kt-box-target .alp-kt-lbl{color:#92400e;}',
                '.alp-kt-yr{font-size:18px;font-weight:900;line-height:1.1;font-family:monospace;}',
                '.alp-kt-box-active .alp-kt-yr{color:#1d4ed8;}',
                '.alp-kt-box-target .alp-kt-yr{color:#b45309;}',
                '.alp-kt-vs{display:flex;align-items:center;justify-content:center;flex:0 0 22px;' +
                'font-size:16px;font-weight:900;color:#94a3b8;}',
                '.alp-kt-note{margin:0;font-size:11.8px;color:#64748b;line-height:1.48;' +
                'background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;' +
                'box-shadow:inset 0 1px 0 #ffffff;}',
                '.alp-kt-note b{color:#0f172a;font-weight:800;}',

                '.swal2-popup.alp-kt-popup .swal2-confirm.alp-kt-confirm{' +
                'background:linear-gradient(180deg,#3b82f6 0%,#2563eb 50%,#1d4ed8 100%)!important;' +
                'color:#ffffff!important;border:1px solid #1e40af!important;' +
                'border-radius:9px!important;' +
                'box-shadow:' +
                '0 8px 18px -6px rgba(37,99,235,0.50),' +
                'inset 0 1.5px 0 rgba(255,255,255,0.38),' +
                'inset 0 -2px 0 rgba(15,23,42,0.18)!important;' +
                'font-weight:800!important;letter-spacing:0.5px!important;' +
                'font-size:12.5px!important;padding:9px 22px!important;' +
                'text-transform:uppercase!important;margin:2px 0 0!important;}',

                '.swal2-popup.alp-kt-popup .swal2-cancel.alp-kt-cancel{' +
                'background:#ffffff!important;color:#475569!important;' +
                'border:1px solid #cbd5e1!important;border-radius:9px!important;' +
                'box-shadow:inset 0 1px 0 #ffffff,0 2px 6px -3px rgba(15,23,42,0.10)!important;' +
                'font-weight:800!important;font-size:12.5px!important;' +
                'padding:9px 20px!important;text-transform:uppercase!important;}',

                '.swal2-popup.alp-kt-popup .swal2-actions{margin:14px 0 0!important;gap:8px!important;}',

                '@media (max-width:420px){' +
                '.swal2-popup.alp-kt-popup{padding:20px 16px 16px!important;border-radius:14px!important;}' +
                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-warning,' +
                '.swal2-popup.alp-kt-popup .swal2-icon.swal2-error{width:70px!important;height:70px!important;}' +
                '.swal2-popup.alp-kt-popup .swal2-title.alp-kt-title{font-size:16px!important;}' +
                '.alp-kt-yr{font-size:16px!important;}' +
                '}',

                '@media (prefers-reduced-motion:reduce){' +
                '.swal2-popup.alp-kt-popup .swal2-confirm.alp-kt-confirm,' +
                '.swal2-popup.alp-kt-popup .swal2-cancel.alp-kt-cancel{transition:none!important;}}'
            ].join('\n');
            (document.head || document.documentElement).appendChild(st);
        } catch (e) { /* diam */ }
    }

    /* -------------------- Tulis header & tanggal sesuai tahun -------------------- */
    function tulisHeaderDanTanggal(yr) {
        try {
            if (!yr) return;
            var selPeriode = document.getElementById('selectPeriode');
            var periodeStr = selPeriode ? String(selPeriode.value || '') : '';
            var header = document.getElementById('headerTahun');
            var tgl    = document.getElementById('ttd-tanggal');

            if (header) {
                if (periodeStr.indexOf('Juni') !== -1) {
                    header.innerText = 'Periode 1 Januari ' + yr + ' s/d 30 Juni ' + yr;
                } else {
                    header.innerText = 'TAHUN ANGGARAN ' + yr;
                }
            }
            if (tgl) {
                if (periodeStr.indexOf('Juni') !== -1) {
                    tgl.innerText = 'Belopa, 30 Juni ' + yr;
                } else {
                    tgl.innerText = 'Belopa, 31 Desember ' + yr;
                }
            }
        } catch (e) { /* diam */ }
    }

    /* -------------------- Pastikan dropdown ikut tahun data -------------------- */
    function pastikanDropdownIkutData() {
        try {
            if (!activeDataYear) return;
            var sel = document.getElementById(SELECT_TAHUN_ID);
            if (!sel) return;
            if (String(sel.value || '').trim() === String(activeDataYear)) return;
            sel.value = activeDataYear;
            tulisHeaderDanTanggal(activeDataYear);
        } catch (e) { /* diam */ }
    }

    /* -------------------- Bersihkan data & pindah tahun -------------------- */
    function bersihkanDanPindah(targetYear) {
        try {
            suppressObserverUntil = Date.now() + 300;
            activeDataYear = null;
            pendingUploadYear = null;

            try { if (typeof globalRawData !== 'undefined') globalRawData = []; } catch (e) {}
            try { if (typeof globalRawPAD !== 'undefined') globalRawPAD = []; } catch (e) {}
            try { if (typeof kodeSkpdAktif !== 'undefined') kodeSkpdAktif = ''; } catch (e) {}
            try { if (typeof memoriTarikDataTerakhir !== 'undefined') memoriTarikDataTerakhir = ''; } catch (e) {}
            try { sessionStorage.removeItem('LRA_RAW_DATA'); } catch (e) {}
            try { sessionStorage.removeItem(SS_KEY_DATA_TAHUN); } catch (e) {}
            try { window.brankasDraf = []; } catch (e) {}
            try { if (typeof bersihkanIndexedDB === 'function') bersihkanIndexedDB(); } catch (e) {}
            try { if (typeof tutupPreviewCetak === 'function') tutupPreviewCetak(); } catch (e) {}

            var tbody = document.getElementById('containerRender');
            if (tbody) {
                tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-5" style="font-family: Arial, sans-serif; vertical-align: middle;"><i>Harap Download File dari SIPD terlebih dahulu dalam Format excel (LRA Per Program) berdasarkan periode semester.<br>lalu upload file nya pada menu yang sudah di sediakan diatas...</i></td></tr>';
            }
            var oldTotal = document.getElementById('rowDynamicTotal');
            if (oldTotal) oldTotal.remove();

            var hn = document.getElementById('headerNamaSkpd');
            if (hn) hn.innerText = 'belum ada data skpd';
            var mu = document.getElementById('metaUrusan');
            if (mu) mu.innerText = ': -';
            var mo = document.getElementById('metaOrganisasi');
            if (mo) mo.innerText = ': -';

            var tj = document.getElementById('ttd-jabatan');
            if (tj) tj.innerText = 'PENGGUNA ANGGARAN';
            var tn = document.getElementById('ttd-nama');
            if (tn) tn.innerText = 'NAMA KEPALA SKPD';
            var tnip = document.getElementById('ttd-nip');
            if (tnip) tnip.innerText = 'NIP. xxxxxxxx';
            try { if (typeof perbaruiBadgeTTD === 'function') perbaruiBadgeTTD('empty'); } catch (e) {}

            var sel = document.getElementById(SELECT_TAHUN_ID);
            if (sel) {
                sel.value = targetYear;
                sel[BYPASS_FLAG] = true;
                try {
                    var evt = new Event('change', { bubbles: true, cancelable: true });
                    sel.dispatchEvent(evt);
                } catch (e) {
                    try {
                        var evt2 = document.createEvent('HTMLEvents');
                        evt2.initEvent('change', true, false);
                        sel.dispatchEvent(evt2);
                    } catch (e2) {
                        try { if (typeof applyFilters === 'function') applyFilters(); } catch (e3) {}
                    }
                }
                setTimeout(function () {
                    try { if (sel[BYPASS_FLAG]) delete sel[BYPASS_FLAG]; } catch (e) {}
                }, 0);
            }
        } catch (e) { /* diam */ }
    }

    /* -------------------- Dialog kunci tahun -------------------- */
    function tampilkanDialogKunci(targetYear, tahunData) {
        injectStyle();
        var tt = esc(tahunData);
        var ty = esc(targetYear);

        var html =
            '<div class="alp-kt-desc">Tabel LRA yang sedang dimuat berasal dari Tahun Anggaran <b>' + tt + '</b>.</div>' +
            '<div class="alp-kt-years">' +
                '<div class="alp-kt-box alp-kt-box-active">' +
                    '<span class="alp-kt-lbl">Data Aktif</span>' +
                    '<span class="alp-kt-yr">' + tt + '</span>' +
                '</div>' +
                '<div class="alp-kt-vs">→</div>' +
                '<div class="alp-kt-box alp-kt-box-target">' +
                    '<span class="alp-kt-lbl">Tujuan</span>' +
                    '<span class="alp-kt-yr">' + ty + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="alp-kt-note">Untuk berpindah ke <b>Tahun Anggaran ' + ty + '</b>, data di layar akan dikosongkan terlebih dahulu agar tidak tercampur dan tidak ikut tercetak atau terposting pada tahun yang salah.<br><br>Setelah berpindah, silakan upload file LRA Tahun Anggaran ' + ty + '.</div>';

        try {
            if (typeof Swal !== 'undefined' && typeof Swal.fire === 'function') {
                Swal.fire({
                    icon: 'warning',
                    title: 'Tahun Data Terkunci',
                    html: html,
                    showCancelButton: true,
                    confirmButtonText: 'Kosongkan & Pindah ke ' + targetYear,
                    cancelButtonText: 'Tetap di ' + tahunData,
                    allowOutsideClick: false,
                    customClass: {
                        container: 'alp-kt-container',
                        popup: 'alp-kt-popup',
                        title: 'alp-kt-title',
                        htmlContainer: 'alp-kt-html',
                        confirmButton: 'alp-kt-confirm',
                        cancelButton: 'alp-kt-cancel'
                    }
                }).then(function (res) {
                    if (res && res.isConfirmed) {
                        bersihkanDanPindah(targetYear);
                    }
                }).catch(function () { /* diam */ });
            } else {
                var ok = window.confirm(
                    'Data LRA Tahun Anggaran ' + tahunData + ' masih dimuat.\n' +
                    'Untuk pindah ke ' + targetYear + ', data di layar akan dikosongkan.\nLanjutkan?'
                );
                if (ok) bersihkanDanPindah(targetYear);
            }
        } catch (e) { /* diam */ }
    }

    function tampilkanMismatch() {
        injectStyle();
        var active = activeDataYear;
        var cur = getTahunDropdown();
        try {
            var sel = document.getElementById(SELECT_TAHUN_ID);
            if (sel && active) sel.value = active;
            tulisHeaderDanTanggal(active);
        } catch (e) {}

        try {
            if (typeof Swal !== 'undefined' && typeof Swal.fire === 'function') {
                Swal.fire({
                    icon: 'error',
                    title: 'Tahun Tidak Sinkron',
                    html: '<div style="font-size:12.5px;line-height:1.5;color:#475569;">Data yang dimuat adalah <b>Tahun Anggaran ' + esc(active) + '</b>, sedangkan pilihan tahun saat ini <b>' + esc(cur) + '</b>.<br><br>Sistem mengembalikan ke tahun data agar tidak terjadi kesalahan cetak atau simpan.</div>',
                    confirmButtonText: 'Mengerti',
                    customClass: {
                        container: 'alp-kt-container',
                        popup: 'alp-kt-popup',
                        title: 'alp-kt-title',
                        htmlContainer: 'alp-kt-html',
                        confirmButton: 'alp-kt-confirm'
                    }
                });
            }
        } catch (e) {}
    }

    /* -------------------- Deteksi tabel sudah berisi data -------------------- */
    function checkTableLoaded() {
        try {
            if (Date.now() < suppressObserverUntil) return;
            if (activeDataYear) return;

            var tbody = document.getElementById('containerRender');
            var hn = document.getElementById('headerNamaSkpd');
            if (!tbody || !hn) return;

            var nama = String(hn.innerText || '').trim().toLowerCase();
            if (!nama || nama === 'belum ada data skpd') return;

            var rows = tbody.querySelectorAll('tr');
            if (!rows || rows.length === 0) return;

            var hasDataRow = false;
            for (var i = 0; i < rows.length; i++) {
                if (rows[i].querySelectorAll('td').length >= 7) {
                    hasDataRow = true;
                    break;
                }
            }
            if (!hasDataRow) return;

            var yr = pendingUploadYear;
            if (!yr) {
                try { yr = sessionStorage.getItem(SS_KEY_DATA_TAHUN) || ''; } catch (e) { yr = ''; }
            }
            if (!yr) yr = getTahunDropdown();
            if (!yr) return;

            activeDataYear = String(yr).trim();
            pendingUploadYear = null;
            try { sessionStorage.setItem(SS_KEY_DATA_TAHUN, activeDataYear); } catch (e) {}

            pastikanDropdownIkutData();
        } catch (e) { /* diam */ }
    }

    /* -------------------- Snapshot tahun saat file dipilih -------------------- */
    function onExcelChangeCapture(ev) {
        try {
            var t = ev.target;
            if (!t || t.id !== EXCEL_INPUT_ID) return;

            if (t[BYPASS_FLAG]) {
                try { delete t[BYPASS_FLAG]; } catch (e) { t[BYPASS_FLAG] = false; }
                return;
            }

            var file = t.files && t.files[0];
            if (!file) return;

            var nm = String(file.name || '').toLowerCase();
            if (!nm.endsWith('.xlsx') && !nm.endsWith('.xls') && !nm.endsWith('.csv')) return;

            var yr = getTahunDropdown();
            if (yr) pendingUploadYear = yr;
        } catch (e) { /* diam */ }
    }

    /* -------------------- Kunci perubahan dropdown tahun -------------------- */
    function onSelectTahunCapture(ev) {
        try {
            var t = ev.target;
            if (!t || t.id !== SELECT_TAHUN_ID) return;

            if (t[BYPASS_FLAG]) {
                try { delete t[BYPASS_FLAG]; } catch (e) { t[BYPASS_FLAG] = false; }
                return;
            }

            if (!activeDataYear) return;

            var newVal = String(t.value || '').trim();
            var lockedVal = String(activeDataYear);

            if (!newVal || newVal === lockedVal) return;

            ev.stopImmediatePropagation();
            ev.preventDefault();

            t.value = lockedVal;
            tampilkanDialogKunci(newVal, lockedVal);
        } catch (e) { /* diam */ }
    }

    /* -------------------- Guard tombol aksi (defense in depth) -------------------- */
    function onCaptureClick(ev) {
        try {
            if (!activeDataYear) return;
            var cur = getTahunDropdown();
            if (!cur) return;
            if (String(cur) === String(activeDataYear)) return;

            var btn = ev.target && ev.target.closest ? ev.target.closest('button') : null;
            if (!btn) return;

            var oc = btn.getAttribute('onclick') || '';
            if (/validasiCetak|simpanKeCloud|exportToExcelRapi|backupDaruratOffline|window\.print/.test(oc)) {
                ev.preventDefault();
                ev.stopImmediatePropagation();
                tampilkanMismatch();
            }
        } catch (e) { /* diam */ }
    }

    /* -------------------- Init -------------------- */
    function init() {
        injectStyle();
        try {
            var tbody = document.getElementById('containerRender');
            if (tbody && typeof MutationObserver !== 'undefined') {
                var mo = new MutationObserver(function () {
                    try { checkTableLoaded(); } catch (e) {}
                });
                mo.observe(tbody, { childList: true, subtree: true });
            }
        } catch (e) {}

        setTimeout(function () { try { checkTableLoaded(); } catch (e) {} }, 0);
        setTimeout(function () { try { checkTableLoaded(); } catch (e) {} }, 400);
    }

    document.addEventListener('change', onExcelChangeCapture, true);
    document.addEventListener('change', onSelectTahunCapture, true);
    document.addEventListener('click', onCaptureClick, true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    window.addEventListener('load', function () { try { checkTableLoaded(); } catch (e) {} });

})();