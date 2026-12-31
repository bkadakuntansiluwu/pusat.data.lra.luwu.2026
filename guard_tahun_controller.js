/* ============================================================================
   GUARD TAHUN ANGGARAN — AURA LRA
   v1.2 "ANNUAL LOCK CONTROLLER (PREMIUM VALIDATION NOTICE)"
   ----------------------------------------------------------------------------
   - Menolak file Excel LRA yang tahun anggarannya tidak cocok dengan #selectTahun
   - Tidak menyentuh logika script.js, tidak override fungsi apa pun
   - Capture listener di document -> selalu jalan sebelum listener asli #excelFile
   - Anti race-condition dengan sequence token
   - Anti double-inject, anti error, ringan, aman jangka panjang
   - Tampilan notifikasi premium (CSS terisolasi, lazy-inject, tanpa library baru)
   - Tidak menyebut dropdown tahun (tahun berikutnya memang tidak disediakan)

   Cara pasang (index.html), tambahkan 1 baris setelah script.js:
       <script src="guard_tahun_controller.js" defer></script>
   ============================================================================ */
(function () {
    'use strict';

    if (window.__AURA_GUARD_TAHUN_V1) return;
    window.__AURA_GUARD_TAHUN_V1 = true;

    var INPUT_ID     = 'excelFile';
    var SELECT_ID    = 'selectTahun';
    var BYPASS_FLAG  = '__alpGuardTahunBypass';
    var STYLE_ID     = 'alp-guard-tahun-style';

    var _seq = 0; // token urutan pembacaan file (anti race-condition)

    /* -------------------- Escape aman untuk teks -------------------- */
    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /* -------------------- Suntik CSS premium (lazy, sekali saja) -------------------- */
    function injectGuardStyle() {
        if (document.getElementById(STYLE_ID)) return;
        try {
            var st = document.createElement('style');
            st.id = STYLE_ID;
            st.textContent = [
                /* Backdrop halus */
                '.alp-gt-container{background:rgba(15,23,42,0.38)!important;' +
                '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);}',

                /* Kartu utama: platinum porselen + emboss halus */
                '.swal2-popup.alp-gt-popup{' +
                'width:min(92vw,430px)!important;' +
                'padding:24px 24px 20px!important;' +
                'border-radius:16px!important;' +
                'background:linear-gradient(180deg,#ffffff 0%,#f8fafc 65%,#eef3fa 100%)!important;' +
                'border:1px solid rgba(255,255,255,0.95)!important;' +
                'box-shadow:' +
                '0 0 0 1px rgba(37,99,235,0.10),' +
                '0 26px 60px -18px rgba(15,23,42,0.32),' +
                '0 12px 26px -10px rgba(220,38,38,0.14),' +
                'inset 0 1.5px 0 #ffffff,' +
                'inset 0 -2px 0 rgba(15,23,42,0.04)!important;' +
                'position:relative;overflow:hidden;' +
                "font-family:'Segoe UI Variable Text','Segoe UI','Inter',system-ui,Arial,sans-serif;" +
                '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;' +
                'color:#0f172a!important;}',

                /* Garis aksen atas: crimson -> amber -> sapphire */
                '.swal2-popup.alp-gt-popup::before{content:"";position:absolute;' +
                'top:0;left:0;right:0;height:4.5px;' +
                'background:linear-gradient(90deg,#dc2626 0%,#f59e0b 45%,#2563eb 100%);}',

                /* Ambient sheen */
                '.swal2-popup.alp-gt-popup::after{content:"";position:absolute;inset:0;' +
                'border-radius:inherit;pointer-events:none;' +
                'background:' +
                'radial-gradient(320px 130px at 90% -8%,rgba(220,38,38,0.08),transparent 62%),' +
                'radial-gradient(300px 120px at 8% 108%,rgba(37,99,235,0.07),transparent 62%);}',

                '.swal2-popup.alp-gt-popup .swal2-header,' +
                '.swal2-popup.alp-gt-popup .swal2-content,' +
                '.swal2-popup.alp-gt-popup .swal2-actions{position:relative;z-index:1;}',

                /* Ikon error: crimson lembut + putih */
                '.swal2-popup.alp-gt-popup .swal2-icon.swal2-error{' +
                'border-color:transparent!important;' +
                'background:linear-gradient(180deg,#f87171 0%,#dc2626 100%)!important;' +
                'color:#ffffff!important;' +
                'box-shadow:' +
                '0 10px 24px -8px rgba(220,38,38,0.55),' +
                '0 3px 8px -2px rgba(185,28,28,0.35),' +
                'inset 0 2px 0 rgba(255,255,255,0.40),' +
                'inset 0 -3px 0 rgba(153,27,27,0.28)!important;' +
                'margin-top:2px!important;margin-bottom:12px!important;}',

                '.swal2-popup.alp-gt-popup .swal2-icon.swal2-error [class^="swal2-x-mark-line"]{' +
                'background-color:#ffffff!important;}',

                '.swal2-popup.alp-gt-popup .swal2-icon.swal2-error svg{' +
                'color:#ffffff!important;stroke:#ffffff!important;}',

                /* Judul */
                '.swal2-popup.alp-gt-popup .swal2-title.alp-gt-title{' +
                'color:#0f172a!important;' +
                'font-size:18px!important;' +
                'font-weight:800!important;' +
                'letter-spacing:0.2px!important;' +
                'padding:0 4px 6px!important;' +
                'margin:0!important;' +
                'line-height:1.25!important;' +
                'text-transform:none!important;}',

                /* Kontainer HTML */
                '.swal2-popup.alp-gt-popup .swal2-html-container.alp-gt-html{' +
                'margin:0!important;padding:0 4px!important;' +
                'color:#475569!important;font-size:12.8px!important;' +
                'line-height:1.5!important;font-weight:500!important;overflow:visible!important;}',

                /* Isi perbandingan tahun */
                '.alp-gt-desc{margin:0 0 10px;color:#475569;font-size:12.5px;line-height:1.5;}',
                '.alp-gt-compare{display:flex;align-items:stretch;justify-content:center;gap:8px;margin:10px 0 12px;}',
                '.alp-gt-box{flex:1 1 0;min-width:0;padding:9px 8px;border-radius:10px;text-align:center;' +
                'display:flex;flex-direction:column;justify-content:center;gap:2px;' +
                'box-shadow:inset 0 1px 0 rgba(255,255,255,0.9),0 3px 8px -4px rgba(15,23,42,0.12);}',
                '.alp-gt-box-wrong{background:linear-gradient(180deg,#fff1f2 0%,#ffe4e6 100%);' +
                'border:1px solid #fecdd3;}',
                '.alp-gt-box-right{background:linear-gradient(180deg,#eff6ff 0%,#dbeafe 100%);' +
                'border:1px solid #bfdbfe;}',
                '.alp-gt-lbl{font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;}',
                '.alp-gt-box-wrong .alp-gt-lbl{color:#9f1239;}',
                '.alp-gt-box-right .alp-gt-lbl{color:#1e40af;}',
                '.alp-gt-year{font-size:18px;font-weight:900;line-height:1.1;font-family:monospace;}',
                '.alp-gt-box-wrong .alp-gt-year{color:#be123c;}',
                '.alp-gt-box-right .alp-gt-year{color:#1d4ed8;}',
                '.alp-gt-vs{display:flex;align-items:center;justify-content:center;flex:0 0 22px;' +
                'font-size:16px;font-weight:900;color:#94a3b8;}',
                '.alp-gt-note{margin:0;font-size:11.8px;color:#64748b;line-height:1.48;' +
                'background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;' +
                'box-shadow:inset 0 1px 0 #ffffff;}',
                '.alp-gt-note b{color:#0f172a;font-weight:800;}',

                /* Tombol konfirmasi */
                '.swal2-popup.alp-gt-popup .swal2-confirm.alp-gt-confirm{' +
                'background:linear-gradient(180deg,#3b82f6 0%,#2563eb 50%,#1d4ed8 100%)!important;' +
                'color:#ffffff!important;border:1px solid #1e40af!important;' +
                'border-radius:9px!important;' +
                'box-shadow:' +
                '0 8px 18px -6px rgba(37,99,235,0.50),' +
                'inset 0 1.5px 0 rgba(255,255,255,0.38),' +
                'inset 0 -2px 0 rgba(15,23,42,0.18)!important;' +
                'font-weight:800!important;letter-spacing:0.5px!important;' +
                'font-size:12.5px!important;padding:9px 26px!important;' +
                'text-transform:uppercase!important;' +
                'transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;' +
                'margin:2px 0 0!important;}',

                '.swal2-popup.alp-gt-popup .swal2-confirm.alp-gt-confirm:hover{' +
                'transform:translateY(-1px);filter:brightness(1.05);' +
                'box-shadow:' +
                '0 12px 22px -6px rgba(37,99,235,0.62),' +
                'inset 0 1.5px 0 rgba(255,255,255,0.42)!important;}',

                '.swal2-popup.alp-gt-popup .swal2-actions{margin:14px 0 0!important;}',

                /* Responsif HP kecil */
                '@media (max-width:420px){' +
                '.swal2-popup.alp-gt-popup{padding:20px 16px 16px!important;border-radius:14px!important;}' +
                '.swal2-popup.alp-gt-popup .swal2-icon.swal2-error{width:70px!important;height:70px!important;}' +
                '.swal2-popup.alp-gt-popup .swal2-title.alp-gt-title{font-size:16px!important;}' +
                '.alp-gt-year{font-size:16px!important;}' +
                '.alp-gt-compare{gap:6px;}' +
                '}',

                /* Hormati gerak minimal */
                '@media (prefers-reduced-motion:reduce){' +
                '.swal2-popup.alp-gt-popup .swal2-confirm.alp-gt-confirm{transition:none!important;}}'
            ].join('\n');
            (document.head || document.documentElement).appendChild(st);
        } catch (e) { /* diam, jangan ganggu */ }
    }

    /* -------------------- Deteksi tahun dari rawData + nama file -------------------- */
    function deteksiTahunDariData(rawData, namaFile) {
        try {
            if (!Array.isArray(rawData)) return null;

            var tahunKandidat = null;
            var semuaTahun = [];
            var maxRow = Math.min(30, rawData.length);

            for (var r = 0; r < maxRow; r++) {
                var row = rawData[r];
                if (!row || !Array.isArray(row)) continue;

                var teksBaris = row.map(function (c) {
                    return String(c == null ? '' : c);
                }).join(' ');

                if (!teksBaris.trim()) continue;

                // 1. Prioritas utama: "Tahun Anggaran 2026"
                var m1 = teksBaris.match(/tahun\s*anggaran\s*[:\-]?\s*(20\d{2})/i);
                if (m1) { tahunKandidat = m1[1]; break; }

                // 2. Pola periode: "30 Juni 2026" / "31 Desember 2026"
                if (!tahunKandidat) {
                    var m2 = teksBaris.match(/(?:30\s*juni|31\s*desember)\s*(20\d{2})/i);
                    if (m2) tahunKandidat = m2[1];
                }

                // 3. "Tahun 2026" (hindari kata "lalu/sebelumnya")
                if (!tahunKandidat && !/sebelumnya|lalu/i.test(teksBaris)) {
                    var m3 = teksBaris.match(/tahun\s*[:\-]?\s*(20\d{2})/i);
                    if (m3) tahunKandidat = m3[1];
                }

                // Kumpulkan semua tahun untuk fallback
                var matches = teksBaris.match(/\b(20\d{2})\b/g);
                if (matches) {
                    for (var k = 0; k < matches.length; k++) semuaTahun.push(matches[k]);
                }
            }

            if (tahunKandidat) return tahunKandidat;

            // 4. Fallback nama file, mis. "LRA_2026.xlsx"
            if (namaFile) {
                var mFile = String(namaFile).match(/\b(20\d{2})\b/);
                if (mFile) return mFile[1];
            }

            // 5. Fallback: satu tahun unik di header
            var uniq = [];
            for (var i = 0; i < semuaTahun.length; i++) {
                if (uniq.indexOf(semuaTahun[i]) === -1) uniq.push(semuaTahun[i]);
            }
            if (uniq.length === 1) return uniq[0];

            return null;
        } catch (e) {
            return null;
        }
    }

    /* -------------------- Baca file lalu deteksi tahun -------------------- */
    function bacaDanDeteksiTahun(file) {
        return new Promise(function (resolve) {
            try {
                var reader = new FileReader();
                reader.onload = function (ev) {
                    try {
                        var data = new Uint8Array(ev.target.result);
                        var workbook = XLSX.read(data, { type: 'array' });
                        var sheet = workbook.Sheets[workbook.SheetNames[0]];
                        var raw = XLSX.utils.sheet_to_json(sheet, { header: 1 });
                        resolve(deteksiTahunDariData(raw, file.name));
                    } catch (err) {
                        resolve(null);
                    }
                };
                reader.onerror = function () { resolve(null); };
                reader.readAsArrayBuffer(file);
            } catch (e) {
                resolve(null);
            }
        });
    }

    /* -------------------- Notifikasi penolakan (premium, tanpa sebut dropdown) -------------------- */
    function tampilkanPenolakan(tahunFile, tahunTerpilih) {
        var tf = esc(tahunFile);
        var tt = esc(tahunTerpilih);

        var htmlIsi =
            '<div class="alp-gt-desc">Data LRA yang diunggah tidak sesuai dengan tahun anggaran aktif.</div>' +
            '<div class="alp-gt-compare">' +
                '<div class="alp-gt-box alp-gt-box-wrong">' +
                    '<span class="alp-gt-lbl">File Terdeteksi</span>' +
                    '<span class="alp-gt-year">' + tf + '</span>' +
                '</div>' +
                '<div class="alp-gt-vs">≠</div>' +
                '<div class="alp-gt-box alp-gt-box-right">' +
                    '<span class="alp-gt-lbl">Tahun Aktif</span>' +
                    '<span class="alp-gt-year">' + tt + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="alp-gt-note">' +
                'Unggahan dibatalkan. ' +
                'Silakan gunakan file LRA yang sesuai dengan <b>Tahun Anggaran ' + tt + '</b>.' +
            '</div>';

        try {
            if (typeof Swal !== 'undefined' && typeof Swal.fire === 'function') {
                injectGuardStyle();
                Swal.fire({
                    icon: 'error',
                    title: 'Tahun Anggaran Tidak Sesuai',
                    html: htmlIsi,
                    confirmButtonText: 'Mengerti',
                    allowOutsideClick: true,
                    customClass: {
                        container: 'alp-gt-container',
                        popup: 'alp-gt-popup',
                        title: 'alp-gt-title',
                        htmlContainer: 'alp-gt-html',
                        confirmButton: 'alp-gt-confirm'
                    }
                });
            } else {
                alert('Tahun Anggaran file (' + tahunFile +
                      ') tidak sesuai dengan Tahun Anggaran aktif (' +
                      tahunTerpilih + '). Unggahan dibatalkan.');
            }
        } catch (e) { /* diam */ }
    }

    /* -------------------- Capture listener -------------------- */
    function onCaptureChange(ev) {
        var input = ev.target;
        if (!input || input.id !== INPUT_ID) return;

        // Putaran bypass -> teruskan ke listener asli
        if (input[BYPASS_FLAG]) {
            try { delete input[BYPASS_FLAG]; } catch (e) { input[BYPASS_FLAG] = false; }
            return;
        }

        // Prasyarat lingkungan siap
        if (typeof XLSX === 'undefined') return;
        if (typeof window.processAndBuildLRA !== 'function') return;

        var selectTahun = document.getElementById(SELECT_ID);
        if (!selectTahun) return;
        var tahunTerpilih = String(selectTahun.value || '').trim();
        if (!tahunTerpilih) return;

        var file = input.files && input.files[0];
        if (!file) return;

        var nm = String(file.name || '').toLowerCase();
        if (!nm.endsWith('.xlsx') && !nm.endsWith('.xls') && !nm.endsWith('.csv')) {
            // Bukan Excel -> biarkan validasi asli yang menolak
            return;
        }

        // Tahan event agar listener asli tidak jalan lebih dulu
        ev.stopPropagation();
        ev.preventDefault();

        var mySeq = ++_seq;

        bacaDanDeteksiTahun(file).then(function (tahunFile) {
            // Abaikan hasil bacaan lama bila user sudah memilih file lain
            if (mySeq !== _seq) return;

            if (tahunFile && String(tahunFile) !== String(tahunTerpilih)) {
                tampilkanPenolakan(tahunFile, tahunTerpilih);
                try { input.value = ''; } catch (e) {}
                return;
            }

            // Cocok atau tidak terdeteksi -> teruskan ke alur asli
            input[BYPASS_FLAG] = true;
            try {
                var evt2 = new Event('change', { bubbles: true, cancelable: true });
                input.dispatchEvent(evt2);
            } catch (e) {
                try {
                    var evt3 = document.createEvent('HTMLEvents');
                    evt3.initEvent('change', true, false);
                    input.dispatchEvent(evt3);
                } catch (e2) { /* diam */ }
            }
        });
    }

    document.addEventListener('change', onCaptureChange, true);

})();