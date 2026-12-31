/* ============================================================================
   LOGIN INFO CONTROLLER (AURA) — v5.1 "EXECUTIVE FINANCIAL CHART BACKDROP"
   ----------------------------------------------------------------------------
   - Kartu putih emboss Sapphire/Amber/Emerald/Navy (sama presisi v5.0)
   - Latar belakang: grafik keuangan SVG statis (candlestick, trend line,
     area chart, volume bar, grid) low-opacity -> keren tapi tetap bersih
   - No-scroll lock, anti-injection, anti-konflik, tanpa jam/tanggal

   CARA PASANG:
       <script src="login_info_controller.js" defer></script>
   ============================================================================ */
(function () {
    'use strict';

    if (window.__AURA_LOGIN_V51) return;
    window.__AURA_LOGIN_V51  = true;
    window.__AURA_LOGIN_V50  = true;
    window.__AURA_LOGIN_V45  = true;
    window.__AURA_LOGIN_V44  = true;
    window.__AURA_LOGIN_V43  = true;
    window.__AURA_LOGIN_V42  = true;
    window.__AURA_LOGIN_V41  = true;
    window.__AURA_LOGIN_V40  = true;
    window.__AURA_LOGIN_V31  = true;
    window.__AURA_LOGIN_V3   = true;
    window.__AURA_LOGIN_V2   = true;
    window.__LOGIN_INFO_CTRL = true;
    window.__AURA_LOGIN_PREMIUM = true;

    /* ======================= KONFIGURASI =================================== */
    var CFG = {
        merek        : 'AURA',
        merekPanjang : 'Aplikasi Uraian Realisasi Anggaran',
        pemda1       : 'Pemerintah',
        pemda2       : 'Kabupaten Luwu',
        logoPemda    : 'img/luwu.png',

        eyebrow : '',
        judul   : 'Penggunaan',
        chip    : 'Penjabaran LRA',
        pesan   : 'Unduh Data LRA - SIPD berdasarkan periode.',
        alasan  : 'Pastikan menggunakan data LRA perubahan terakhir (Final) sebagai acuan penginputan dalam menjabarkan nilai realisasi yang ditampilkan. Jika sudah ada data yang terposting sebelumnya, pastikan untuk menarik data tersebut terlebih dahulu sebelum melanjutkan penginputan berikutnya.',
        tag     : [
            '1. Unggah Data LRA Perubahan Terakhir',
            '2. Jabarkan Realisasi Anggaran',
            '3. Tentukan Periode Laporan',
            '4. Pratinjau Hasil',
            '5. Cetak Laporan'
        ],

        reskin   : true,
        masthead : true,
        capsLock : true,
        panel    : true
    };

    var ID_PANEL    = 'loginInfoPanelAURA';
    var ID_MASTHEAD = 'alpMasthead';
    var ID_STYLE    = 'alp3-style-css';

    /* ===================== TEKS AMAN (anti-injection) ====================== */
    function teksAman(s) {
        s = String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        return s
            .replace(/\*\*([^*]+)\*\*/g, '<b class="alp-ix-hl">$1</b>')
            .replace(/\*([^*]+)\*/g, '<b>$1</b>');
    }

    /* ----------------------------- ikon SVG ------------------------------- */
    function svgLogoAURA() {
        return '<svg viewBox="0 0 512 512" role="img" aria-label="Logo ' + CFG.merek + '">'
            + '<defs>'
            + '<linearGradient id="alpGradAURA51" x1="0%" y1="0%" x2="100%" y2="100%">'
            + '<stop offset="0%" stop-color="#60a5fa"></stop>'
            + '<stop offset="45%" stop-color="#3b82f6"></stop>'
            + '<stop offset="100%" stop-color="#1d4ed8"></stop>'
            + '</linearGradient>'
            + '<linearGradient id="alpGloss51" x1="0%" y1="0%" x2="0%" y2="100%">'
            + '<stop offset="0%" stop-color="rgba(255,255,255,0.55)"></stop>'
            + '<stop offset="55%" stop-color="rgba(255,255,255,0.05)"></stop>'
            + '<stop offset="100%" stop-color="rgba(0,0,0,0.08)"></stop>'
            + '</linearGradient>'
            + '</defs>'
            + '<rect width="512" height="512" rx="115" fill="url(#alpGradAURA51)"></rect>'
            + '<rect width="512" height="256" rx="115" fill="url(#alpGloss51)" opacity="0.5"></rect>'
            + '<rect x="14" y="14" width="484" height="484" rx="102" fill="none" '
            + 'stroke="rgba(255,255,255,0.38)" stroke-width="5"></rect>'
            + '<g transform="translate(107,107) scale(0.58)">'
            + '<path fill="#ffffff" d="M64 256c0-106 86-192 192-192v192h192c0 106-86 192-192 192S64 362 64 256z"></path>'
            + '<path fill="#38bdf8" d="M448 256c0-106-86-192-192-192V256h192z"></path>'
            + '</g></svg>';
    }
    function svgDb(s) {
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" '
            + 'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" '
            + 'aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>'
            + '<path d="M3 5v14a9 3 0 0 0 18 0V5"></path>'
            + '<path d="M3 12a9 3 0 0 0 18 0"></path></svg>';
    }
    function svgCheck(s) {
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" '
            + 'stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" '
            + 'aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    }
    function svgWarn(s) {
        return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" '
            + 'stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" '
            + 'aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 '
            + '0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line>'
            + '<line x1="12" y1="17" x2="12.01" y2="17"></line></svg>';
    }

    /* ====== SVG LATAR: GRAFIK KEUANGAN LEMBUT + PENDAHAN CAHAYA =========== */
    function buatSvgLatar() {
        var s = '';
        s += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" '
           + 'preserveAspectRatio="xMidYMid slice">';
        s += '<defs>';

        /* Pendaran cahaya warna aplikasi */
        s += '<radialGradient id="orbBlue51" cx="50%" cy="50%" r="50%">'
           + '<stop offset="0%" stop-color="rgba(59,130,246,0.15)"/>'
           + '<stop offset="100%" stop-color="rgba(59,130,246,0)"/>'
           + '</radialGradient>';
        s += '<radialGradient id="orbAmber51" cx="50%" cy="50%" r="50%">'
           + '<stop offset="0%" stop-color="rgba(245,158,11,0.12)"/>'
           + '<stop offset="100%" stop-color="rgba(245,158,11,0)"/>'
           + '</radialGradient>';
        s += '<radialGradient id="orbGreen51" cx="50%" cy="50%" r="50%">'
           + '<stop offset="0%" stop-color="rgba(16,185,129,0.11)"/>'
           + '<stop offset="100%" stop-color="rgba(16,185,129,0)"/>'
           + '</radialGradient>';

        /* Area chart gradient */
        s += '<linearGradient id="area51" x1="0" y1="0" x2="0" y2="1">'
           + '<stop offset="0%" stop-color="rgba(37,99,235,0.16)"/>'
           + '<stop offset="100%" stop-color="rgba(37,99,235,0)"/>'
           + '</linearGradient>';

        /* Garis tren */
        s += '<linearGradient id="trend51" x1="0" y1="0" x2="1" y2="0">'
           + '<stop offset="0%" stop-color="#3b82f6"/>'
           + '<stop offset="60%" stop-color="#0ea5e9"/>'
           + '<stop offset="100%" stop-color="#10b981"/>'
           + '</linearGradient>';

        /* Grid */
        s += '<pattern id="grid51" width="72" height="72" patternUnits="userSpaceOnUse">'
           + '<path d="M72 0H0V72" fill="none" stroke="rgba(15,23,42,0.03)" stroke-width="1"/>'
           + '</pattern>';

        s += '</defs>';

        /* Dasar + orb */
        s += '<rect width="1600" height="1000" fill="url(#grid51)"/>';
        s += '<circle cx="240" cy="200" r="440" fill="url(#orbBlue51)"/>';
        s += '<circle cx="1400" cy="800" r="460" fill="url(#orbAmber51)"/>';
        s += '<circle cx="1240" cy="160" r="380" fill="url(#orbGreen51)"/>';

        /* Kurva lembut bawah */
        s += '<path d="M0 780 C 420 700, 860 860, 1600 730 L1600 1000 L0 1000 Z" '
           + 'fill="rgba(37,99,235,0.032)"/>';
        s += '<path d="M0 880 C 520 820, 1020 940, 1600 840 L1600 1000 L0 1000 Z" '
           + 'fill="rgba(15,23,42,0.022)"/>';

        /* Garis horizontal grafik */
        var y;
        for (y = 180; y <= 820; y += 80) {
            s += '<line x1="0" y1="' + y + '" x2="1600" y2="' + y + '" '
               + 'stroke="rgba(15,23,42,0.045)" stroke-width="1"/>';
        }

        /* Candlestick lembut di kiri-kanan (tidak di tengah agar kartu tetap bersih) */
        var i, x, base, open, close, high, low, up, color, top, h;
        for (i = 0; i < 26; i++) {
            x = 40 + i * 62;
            /* Lewati area tengah kartu supaya tidak berisik tepat di belakang teks */
            if (x > 520 && x < 1080) { continue; }
            base = 520 - i * 7 + Math.sin(i * 0.8) * 70 + Math.cos(i * 1.6) * 35;
            open  = base + Math.sin(i * 1.2) * 26;
            close = base + Math.cos(i * 1.05) * 30;
            high  = Math.min(open, close) - 34 - Math.abs(Math.sin(i * 0.7)) * 40;
            low   = Math.max(open, close) + 34 + Math.abs(Math.cos(i * 0.5)) * 40;
            up    = close < open;
            color = up ? 'rgba(16,185,129,0.16)' : 'rgba(239,68,68,0.14)';
            s += '<line x1="' + (x + 11) + '" y1="' + high + '" x2="' + (x + 11)
               + '" y2="' + low + '" stroke="' + color + '" stroke-width="2.5"/>';
            top = Math.min(open, close);
            h = Math.abs(close - open);
            if (h < 8) h = 8;
            s += '<rect x="' + x + '" y="' + top + '" width="22" height="' + h
               + '" fill="' + color + '" rx="2"/>';
        }

        /* Volume bar bawah (samar) */
        for (i = 0; i < 26; i++) {
            x = 40 + i * 62;
            if (x > 520 && x < 1080) { continue; }
            var vh = 16 + Math.abs(Math.sin(i * 0.6)) * 58;
            s += '<rect x="' + (x + 2) + '" y="' + (930 - vh) + '" width="18" height="' + vh
               + '" fill="rgba(15,23,42,0.045)"/>';
        }

        /* Area & garis tren utama (melintasi penuh, tipis & transparan) */
        var pts = [];
        var px, py;
        for (i = 0; i <= 20; i++) {
            px = i * 80;
            py = 560 - i * 8 + Math.sin(i * 0.75) * 85 + Math.cos(i * 0.38) * 36;
            if (py < 200) py = 200;
            if (py > 820) py = 820;
            pts.push([px, py]);
        }

        var areaPath = 'M' + pts[0][0] + ' ' + pts[0][1];
        for (i = 1; i < pts.length; i++) areaPath += ' L' + pts[i][0] + ' ' + pts[i][1];
        areaPath += ' L1600 1000 L0 1000 Z';
        s += '<path d="' + areaPath + '" fill="url(#area51)"/>';

        var linePath = 'M' + pts[0][0] + ' ' + pts[0][1];
        for (i = 1; i < pts.length; i++) linePath += ' L' + pts[i][0] + ' ' + pts[i][1];

        s += '<path d="' + linePath + '" fill="none" stroke="url(#trend51)" '
           + 'stroke-width="10" opacity="0.07" stroke-linecap="round" stroke-linejoin="round"/>';
        s += '<path d="' + linePath + '" fill="none" stroke="url(#trend51)" '
           + 'stroke-width="2.5" opacity="0.28" stroke-linecap="round" stroke-linejoin="round"/>';

        for (i = 0; i < pts.length; i += 2) {
            s += '<circle cx="' + pts[i][0] + '" cy="' + pts[i][1]
               + '" r="4.5" fill="#2563eb" opacity="0.22"/>';
            s += '<circle cx="' + pts[i][0] + '" cy="' + pts[i][1]
               + '" r="10" fill="none" stroke="#3b82f6" stroke-width="1.5" opacity="0.12"/>';
        }

        /* Garis tren sekunder */
        var pts2 = [];
        for (i = 0; i <= 20; i++) {
            px = i * 80;
            py = 660 - i * 5 + Math.sin(i * 0.55 + 1.4) * 55;
            pts2.push([px, py]);
        }
        var line2 = 'M' + pts2[0][0] + ' ' + pts2[0][1];
        for (i = 1; i < pts2.length; i++) line2 += ' L' + pts2[i][0] + ' ' + pts2[i][1];
        s += '<path d="' + line2 + '" fill="none" stroke="#0d9488" '
           + 'stroke-width="2" opacity="0.18" stroke-linecap="round" stroke-linejoin="round"/>';

        /* Garis vertikal samar */
        for (i = 0; i <= 20; i += 4) {
            x = i * 80;
            s += '<line x1="' + x + '" y1="160" x2="' + x + '" y2="860" '
               + 'stroke="rgba(15,23,42,0.04)" stroke-width="1" stroke-dasharray="5 10"/>';
        }

        /* Label waktu & watermark LRA samar */
        var labels = ['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'];
        for (i = 0; i < labels.length; i++) {
            s += '<text x="' + (90 + i * 200) + '" y="968" fill="rgba(15,23,42,0.14)" '
               + 'font-family="monospace" font-size="16">' + labels[i] + '</text>';
        }

        s += '<text x="1560" y="130" text-anchor="end" fill="rgba(15,23,42,0.045)" '
           + 'font-family="monospace" font-size="118" font-weight="700">LRA</text>';

        s += '</svg>';
        return s;
    }

    /* ------------------------------- CSS ---------------------------------- */
    function suntikCSS() {
        var st = document.getElementById(ID_STYLE);
        if (st && st.getAttribute('data-alp') === '51') return;
        if (st) { try { st.remove(); } catch (e) {} }

        var bgUrl = 'url("data:image/svg+xml,' + encodeURIComponent(buatSvgLatar()) + '")';

        st = document.createElement('style');
        st.id = ID_STYLE;
        st.setAttribute('data-alp', '51');

        st.textContent = [

        /* ==[ ZONA GANTI WARNA — EXECUTIVE EMBOSSED SAPPHIRE ]================= */
        '.swal2-popup.alp-premium{' +
        '--alp-kartu:#ffffff;' +
        '--alp-kartu-2:#f4f7fb;' +
        '--alp-teks:#0f172a;' +
        '--alp-teks-2:#475569;' +
        '--alp-teks-3:#64748b;' +
        '--alp-garis:#dbe3ee;' +
        '--alp-biru-1:#3b82f6;' +
        '--alp-biru-2:#2563eb;' +
        '--alp-biru-3:#1d4ed8;' +
        '--alp-biru-4:#1e3a8a;' +
        '--alp-amber:#d97706;' +
        '--alp-emerald:#059669;' +
        '--alp-navy:#0f172a;' +
        '--alp-radius:16px;' +
        '--alp-radius-kecil:10px;' +
        "font-family:'Segoe UI Variable Text','Segoe UI','Inter',system-ui,-apple-system,Roboto,Arial,sans-serif;" +
        '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;' +
        'text-rendering:optimizeLegibility;' +
        'position:relative;' +
        'width:min(95vw, 552px)!important;' +
        'max-width:552px!important;' +
        'max-height:95vh!important;' +
        'overflow:hidden!important;' +
        'box-sizing:border-box!important;' +
        'background:' +
        'linear-gradient(180deg,#ffffff 0%,#f8fafd 62%,#eef3fa 100%)!important;' +
        'color:var(--alp-teks)!important;' +
        'border:1px solid rgba(255,255,255,0.9);' +
        'border-radius:var(--alp-radius)!important;' +
        'padding:clamp(16px, 2.4vh, 22px) clamp(18px, 3vw, 24px) clamp(14px, 2vh, 18px)!important;' +
        'box-shadow:' +
        '0 0 0 1px rgba(37,99,235,0.12),' +
        '0 30px 70px -18px rgba(15,23,42,0.28),' +
        '0 12px 28px -10px rgba(37,99,235,0.16),' +
        'inset 0 1.5px 0 #ffffff,' +
        'inset 0 -2px 0 rgba(15,23,42,0.04);}',

        '.swal2-popup.alp-premium::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}',
        '.swal2-popup.alp-premium{scrollbar-width:none!important;-ms-overflow-style:none!important;}',
        '.swal2-popup.alp-premium.swal2-show{animation:alpMasuk .42s cubic-bezier(.16,1,.3,1) both!important;}',

        /* Kunci scroll halaman */
        'html.alp-noscroll, body.alp-noscroll{' +
        'overflow:hidden!important;' +
        'height:100vh!important;' +
        'max-height:100vh!important;' +
        'touch-action:none!important;' +
        'overscroll-behavior:none!important;' +
        'position:fixed!important;' +
        'inset:0!important;' +
        'width:100%!important;}',

        /* Latar halaman: grafik keuangan SVG + gradasi terang institusional */
        '.swal2-container.alp-bg{' +
        'overflow:hidden!important;' +
        'height:100vh!important;' +
        'max-height:100vh!important;' +
        'width:100vw!important;' +
        'padding:0!important;' +
        'display:flex!important;' +
        'align-items:center!important;' +
        'justify-content:center!important;' +
        'background:' +
        'radial-gradient(900px 620px at 50% 45%, rgba(255,255,255,0.35), rgba(226,232,240,0.05) 70%), ' +
        bgUrl + ' center/cover no-repeat, ' +
        'linear-gradient(155deg,#f4f7fb 0%,#e8eef6 50%,#e1e9f4 100%) !important;' +
        'background-color:#e8eef6!important;}',

        /* Garis kilau atas kartu */
        '.swal2-popup.alp-premium::before{content:"";position:absolute;top:0;left:0;right:0;' +
        'height:4.5px;pointer-events:none;z-index:3;' +
        'background:linear-gradient(90deg,#f59e0b 0%,#2563eb 45%,#38bdf8 75%,#10b981 100%);}',

        /* Ambient sheen halus di dalam kartu */
        '.swal2-popup.alp-premium::after{content:"";position:absolute;inset:0;border-radius:inherit;' +
        'pointer-events:none;' +
        'background:' +
        'radial-gradient(380px 150px at 90% -5%,rgba(59,130,246,.08),transparent 65%),' +
        'radial-gradient(340px 160px at 5% 105%,rgba(16,185,129,.06),transparent 65%);}',

        '.swal2-popup.alp-premium .swal2-html-container,' +
        '.swal2-popup.alp-premium .swal2-actions{position:relative;z-index:1;}',
        '.swal2-popup.alp-premium .swal2-html-container{' +
        'margin:0!important;padding:0!important;overflow:hidden!important;}',
        '.swal2-popup.alp-premium .alp-asli{display:none!important;}',

        /* ===== MASTHEAD EMBOSS ===== */
        '#alpMasthead{display:flex;align-items:center;justify-content:space-between;gap:14px;' +
        'padding-bottom:13px;margin-bottom:13px;' +
        'border-bottom:1px solid #dbe3ee;' +
        'box-shadow:0 1px 0 rgba(255,255,255,0.9);' +
        'animation:alpUp .45s cubic-bezier(.16,1,.3,1) both;}',

        '#alpMasthead .alp-mh-kiri{display:flex;align-items:center;gap:12px;min-width:0;flex:1 1 auto;}',

        '#alpMasthead .alp-mh-logo{width:48px;height:48px;flex-shrink:0;border-radius:13px;' +
        'overflow:hidden;border:1.5px solid rgba(255,255,255,0.95);' +
        'box-shadow:' +
        '0 8px 18px -6px rgba(37,99,235,0.45),' +
        '0 2px 4px rgba(15,23,42,0.10),' +
        'inset 0 1.5px 0 rgba(255,255,255,0.45);}',
        '#alpMasthead .alp-mh-logo svg{display:block;width:100%;height:100%;}',

        '#alpMasthead .alp-mh-id{min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;}',
        '#alpMasthead .alp-mh-nama{font-size:21px;font-weight:900;letter-spacing:2.4px;line-height:1;' +
        'background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 58%,#3b82f6 100%);' +
        '-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;' +
        'filter:drop-shadow(0 1px 0 rgba(255,255,255,0.8));}',
        '#alpMasthead .alp-mh-full{font-size:10.5px;font-weight:700;' +
        'letter-spacing:.15px;color:#475569;line-height:1.25;' +
        'white-space:normal!important;overflow:visible!important;text-overflow:clip!important;' +
        'word-break:normal;overflow-wrap:break-word;}',

        '#alpMasthead .alp-mh-kanan{display:flex;align-items:center;flex-shrink:0;}',
        '#alpMasthead .alp-mh-pemda-box{display:flex;align-items:center;gap:10px;' +
        'padding:5px 10px 5px 12px;' +
        'border-left:2.5px solid #2563eb;' +
        'border-radius:0 8px 8px 0;' +
        'background:linear-gradient(90deg,rgba(37,99,235,0.05),rgba(255,255,255,0));}',
        '#alpMasthead .alp-mh-pemda{display:flex;flex-direction:column;justify-content:center;' +
        'text-align:right;line-height:1.25;}',
        '#alpMasthead .alp-mh-pemda .alp-p1{font-size:8.5px;font-weight:800;' +
        'letter-spacing:1px;color:#64748b;text-transform:uppercase;}',
        '#alpMasthead .alp-mh-pemda .alp-p2{font-size:10.5px;font-weight:900;' +
        'letter-spacing:.4px;color:#0f172a;text-transform:uppercase;margin-top:1px;}',
        '#alpMasthead .alp-mh-luwu{height:44px;width:auto;max-width:54px;' +
        'object-fit:contain;display:block;flex-shrink:0;' +
        'filter:drop-shadow(0 3px 5px rgba(15,23,42,0.18));}',

        /* ===== FORM EMBOSS & RECESSED ===== */
        '.swal2-popup.alp-premium .form-label{color:#334155!important;' +
        'font-size:11px!important;font-weight:800!important;' +
        'letter-spacing:.8px!important;margin-bottom:5px!important;text-transform:uppercase;' +
        'animation:alpUp .45s .04s cubic-bezier(.16,1,.3,1) both;}',

        '.swal2-popup.alp-premium .input-group{position:relative;overflow:visible!important;' +
        'background:linear-gradient(180deg,#f1f5f9 0%,#f8fafc 100%)!important;' +
        'border:1.5px solid #cbd5e1!important;' +
        'border-radius:var(--alp-radius-kecil)!important;' +
        'box-shadow:' +
        'inset 0 2px 5px rgba(15,23,42,0.08),' +
        'inset 0 -1px 0 rgba(255,255,255,0.9),' +
        '0 1px 0 rgba(255,255,255,0.9)!important;' +
        'transition:border-color .22s ease,box-shadow .22s ease,background .22s ease;' +
        'animation:alpUp .45s .06s cubic-bezier(.16,1,.3,1) both;}',

        '.swal2-popup.alp-premium .input-group:focus-within{' +
        'background:#ffffff!important;' +
        'border-color:#2563eb!important;' +
        'box-shadow:' +
        '0 0 0 4px rgba(37,99,235,0.16),' +
        '0 6px 16px -6px rgba(37,99,235,0.25),' +
        'inset 0 1px 2px rgba(15,23,42,0.04)!important;}',

        '.swal2-popup.alp-premium .input-group-text{background:transparent!important;' +
        'color:#64748b!important;font-size:15px;}',
        '.swal2-popup.alp-premium .form-control{background:transparent!important;' +
        'color:#0f172a!important;caret-color:#2563eb;font-weight:600;' +
        'font-size:14px!important;}',
        '.swal2-popup.alp-premium .form-control::placeholder{color:#94a3b8!important;opacity:1;}',
        '.swal2-popup.alp-premium input:-webkit-autofill{' +
        '-webkit-box-shadow:0 0 0 60px #ffffff inset!important;' +
        '-webkit-text-fill-color:#0f172a!important;caret-color:#2563eb;}',
        '.swal2-popup.alp-premium .btn{background:transparent!important;color:#64748b!important;' +
        'transition:color .18s ease,transform .18s ease;}',
        '.swal2-popup.alp-premium .btn:hover{color:#2563eb!important;transform:scale(1.06);}',

        /* Kotak sesi emboss */
        '.swal2-popup.alp-premium .mt-3.d-flex{background:linear-gradient(180deg,#eff6ff 0%,#e0edff 100%)!important;' +
        'border:1px solid #bfdbfe!important;' +
        'border-left:4px solid #2563eb!important;' +
        'border-radius:8px!important;margin-top:.7rem!important;padding:8px 11px!important;' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,0.85),0 3px 8px -4px rgba(37,99,235,0.18)!important;' +
        'animation:alpUp .45s .08s cubic-bezier(.16,1,.3,1) both;}',
        '.swal2-popup.alp-premium .text-success{color:#1d4ed8!important;}',
        '.swal2-popup.alp-premium .mt-3.d-flex span.text-success{' +
        'font-size:11.5px!important;font-weight:700;}',

        /* ===== TOMBOL MASUK GLOSSY EMBOSS ===== */
        '.swal2-popup.alp-premium .swal2-actions{margin:14px 0 0!important;' +
        'display:flex;padding:0!important;' +
        'animation:alpUp .45s .16s cubic-bezier(.16,1,.3,1) both;}',

        '.swal2-popup.alp-premium .swal2-confirm{position:relative;overflow:hidden;width:100%;margin:0!important;' +
        'background:linear-gradient(180deg,#3b82f6 0%,#2563eb 45%,#1d4ed8 100%)!important;' +
        'color:#ffffff!important;border:1px solid #1e40af!important;' +
        'border-radius:var(--alp-radius-kecil)!important;' +
        'box-shadow:' +
        '0 10px 22px -8px rgba(37,99,235,0.60),' +
        '0 3px 6px -2px rgba(29,78,216,0.45),' +
        'inset 0 1.5px 0 rgba(255,255,255,0.42),' +
        'inset 0 -2px 0 rgba(15,23,42,0.22)!important;' +
        'font-weight:800!important;letter-spacing:.8px!important;' +
        'font-size:13.5px!important;' +
        'padding:12px 22px!important;text-transform:uppercase!important;' +
        'transition:transform .16s ease,box-shadow .16s ease,filter .16s ease;}',

        '.swal2-popup.alp-premium .swal2-confirm::after{content:"";position:absolute;top:0;left:-60%;' +
        'width:40%;height:100%;' +
        'background:linear-gradient(105deg,transparent,rgba(255,255,255,0.42),transparent);' +
        'transform:skewX(-20deg);transition:left .55s ease;pointer-events:none;}',
        '.swal2-popup.alp-premium .swal2-confirm:hover::after{left:130%;}',

        '.swal2-popup.alp-premium .swal2-confirm:hover{transform:translateY(-1.5px);' +
        'filter:brightness(1.05);' +
        'box-shadow:' +
        '0 14px 28px -8px rgba(37,99,235,0.70),' +
        '0 4px 8px -2px rgba(29,78,216,0.50),' +
        'inset 0 1.5px 0 rgba(255,255,255,0.48),' +
        'inset 0 -2px 0 rgba(15,23,42,0.22)!important;}',

        '.swal2-popup.alp-premium .swal2-confirm:active{transform:translateY(1px);' +
        'box-shadow:' +
        '0 4px 10px -4px rgba(37,99,235,0.55),' +
        'inset 0 2px 5px rgba(15,23,42,0.28)!important;}',

        '.swal2-popup.alp-premium .swal2-confirm:focus{' +
        'box-shadow:0 0 0 4px rgba(37,99,235,0.26),0 10px 22px -8px rgba(37,99,235,0.60)!important;}',

        '.swal2-popup.alp-premium .swal2-validation-message{background:linear-gradient(180deg,#fef2f2,#fee2e2)!important;' +
        'color:#b91c1c!important;border:1px solid #fecaca;border-radius:8px!important;' +
        'font-size:11.5px!important;font-weight:700;padding:8px 12px!important;margin-top:10px!important;' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,0.8);}',

        /* ===== PANEL PENGGUNAAN — EMBOSSED COMMAND DECK ===== */
        '#loginInfoPanelAURA{position:relative;overflow:hidden;text-align:left;' +
        'margin-top:14px!important;' +
        'padding:14px 15px!important;' +
        'border:1px solid #d3deec!important;' +
        'border-radius:12px!important;' +
        'background:linear-gradient(180deg,#ffffff 0%,#f2f6fc 100%)!important;' +
        'box-shadow:' +
        'inset 0 1.5px 0 rgba(255,255,255,0.95),' +
        'inset 0 -1.5px 0 rgba(15,23,42,0.04),' +
        '0 12px 26px -14px rgba(15,23,42,0.18),' +
        '0 3px 8px -4px rgba(37,99,235,0.10)!important;' +
        'display:flex!important;flex-direction:column!important;gap:10px!important;' +
        'animation:alpUp .48s .10s cubic-bezier(.16,1,.3,1) both!important;}',

        '#loginInfoPanelAURA::before{content:"";position:absolute;top:0;bottom:0;left:0;width:4px;' +
        'background:linear-gradient(180deg,#f59e0b 0%,#2563eb 45%,#1d4ed8 72%,#10b981 100%);}',

        '#loginInfoPanelAURA .alp-ix-head{display:flex;align-items:center;gap:10px;}',

        '#loginInfoPanelAURA .alp-ix-ikon{width:32px;height:32px;flex-shrink:0;border-radius:9px;' +
        'display:flex;align-items:center;justify-content:center;' +
        'color:#ffffff!important;' +
        'background:linear-gradient(180deg,#3b82f6,#1d4ed8);' +
        'border:1px solid #1e40af;' +
        'box-shadow:0 5px 12px -4px rgba(37,99,235,0.55),inset 0 1px 0 rgba(255,255,255,0.4);}',

        '#loginInfoPanelAURA .alp-ix-judul{flex:1;min-width:0;display:flex;flex-direction:column;}',
        '#loginInfoPanelAURA .alp-ix-eyebrow{font-size:9px;font-weight:800;letter-spacing:1.4px;' +
        'text-transform:uppercase;color:#2563eb;line-height:1.2;font-family:monospace;}',
        '#loginInfoPanelAURA .alp-ix-title{font-size:14.5px;font-weight:900;' +
        'color:#0f172a;letter-spacing:.2px;line-height:1.25;margin-top:2px;text-transform:uppercase;}',

        '#loginInfoPanelAURA .alp-ix-chip{flex-shrink:0;font-size:9px;font-weight:900;' +
        'letter-spacing:.6px;text-transform:uppercase;color:#92400e!important;' +
        'background:linear-gradient(180deg,#fef3c7,#fde68a);' +
        'border:1px solid #f59e0b;' +
        'border-radius:6px;padding:4px 9px;font-family:monospace;' +
        'box-shadow:0 2px 6px -2px rgba(245,158,11,0.45),inset 0 1px 0 rgba(255,255,255,0.8);}',

        '#loginInfoPanelAURA .alp-ix-body{display:grid;grid-template-columns:1fr 1.25fr;' +
        'gap:9px;align-items:stretch;}',

        '#loginInfoPanelAURA .alp-ix-pesan{font-size:12.5px;color:#1e293b;' +
        'line-height:1.45;font-weight:600;' +
        'background:linear-gradient(180deg,#ffffff 0%,#f8fbff 100%);' +
        'border:1px solid #dbe6f5;border-top:2px solid #2563eb;' +
        'border-radius:8px;padding:10px 12px;display:flex;align-items:center;' +
        'box-shadow:0 4px 12px -8px rgba(37,99,235,0.22),inset 0 1px 0 #ffffff;}',
        '#loginInfoPanelAURA .alp-ix-pesan b{color:#0f172a;font-weight:800;}',
        '#loginInfoPanelAURA .alp-ix-pesan b.alp-ix-hl{color:#1d4ed8;' +
        'border-bottom:1px solid rgba(37,99,235,.45);padding-bottom:1px;}',

        '#loginInfoPanelAURA .alp-ix-alasan{display:flex;align-items:flex-start;gap:8px;' +
        'padding:10px 12px;' +
        'background:linear-gradient(180deg,#ffffff 0%,#f6fbf9 100%);' +
        'border:1px solid #d7eae2;border-top:2px solid #059669;' +
        'border-radius:8px;' +
        'font-size:11.2px;color:#475569;line-height:1.46;' +
        'box-shadow:0 4px 12px -8px rgba(5,150,105,0.22),inset 0 1px 0 #ffffff;}',
        '#loginInfoPanelAURA .alp-ix-alasan svg{flex-shrink:0;color:#059669;margin-top:2px;}',
        '#loginInfoPanelAURA .alp-ix-alasan b{color:#0f172a;}',

        '#loginInfoPanelAURA .alp-ix-kaki{display:flex;flex-wrap:wrap;gap:6px;' +
        'padding-top:9px;border-top:1px solid #dbe3ee;' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,0.9);}',

        '#loginInfoPanelAURA .alp-ix-tag{display:inline-flex;align-items:center;gap:5px;' +
        'font-size:10px;font-weight:800;color:#1e293b;' +
        'background:linear-gradient(180deg,#ffffff 0%,#f1f5f9 100%);' +
        'border:1px solid #cbd5e1;border-radius:6px;padding:4px 8px 4px 5px;' +
        'font-family:monospace;line-height:1.2;white-space:nowrap;' +
        'box-shadow:0 2px 4px -1px rgba(15,23,42,0.10),inset 0 1px 0 #ffffff;' +
        'transition:transform .15s ease,box-shadow .15s ease;}' +
        '#loginInfoPanelAURA .alp-ix-tag:hover{transform:translateY(-1px);' +
        'box-shadow:0 5px 10px -3px rgba(15,23,42,0.16),inset 0 1px 0 #ffffff;}',

        '#loginInfoPanelAURA .alp-ix-tag svg{display:none;}',
        '#loginInfoPanelAURA .alp-ix-tag::before{content:"✓";display:inline-flex;' +
        'align-items:center;justify-content:center;width:17px;height:17px;' +
        'border-radius:4px;font-size:9px;font-weight:900;color:#ffffff;flex-shrink:0;' +
        'box-shadow:inset 0 1px 0 rgba(255,255,255,0.4),0 2px 4px -1px rgba(0,0,0,0.25);}',

        '#loginInfoPanelAURA .alp-ix-tag:nth-child(1)::before{background:linear-gradient(180deg,#f59e0b,#d97706);}',
        '#loginInfoPanelAURA .alp-ix-tag:nth-child(2)::before{background:linear-gradient(180deg,#3b82f6,#2563eb);}',
        '#loginInfoPanelAURA .alp-ix-tag:nth-child(3)::before{background:linear-gradient(180deg,#2563eb,#1d4ed8);}',
        '#loginInfoPanelAURA .alp-ix-tag:nth-child(4)::before{background:linear-gradient(180deg,#334155,#0f172a);}',
        '#loginInfoPanelAURA .alp-ix-tag:nth-child(5)::before{background:linear-gradient(180deg,#10b981,#059669);}',

        /* CAPS LOCK */
        '.alp-caps{position:absolute;top:calc(100% + 6px);right:0;display:inline-flex;' +
        'align-items:center;gap:5px;background:linear-gradient(180deg,#fef3c7,#fde68a);' +
        'border:1px solid #f59e0b;color:#92400e;font-size:10.5px;font-weight:800;' +
        'padding:3px 8px;border-radius:6px;opacity:0;visibility:hidden;transform:translateY(-2px);' +
        'transition:opacity .18s,visibility .18s,transform .18s;pointer-events:none;z-index:6;' +
        'white-space:nowrap;box-shadow:0 4px 10px -4px rgba(146,64,14,.28);}',
        '.alp-caps.alp-caps-on{opacity:1;visibility:visible;transform:none;}',

        /* ANIMASI */
        '@keyframes alpMasuk{from{opacity:0;transform:translateY(14px) scale(.975);}to{opacity:1;transform:none;}}',
        '@keyframes alpUp{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}',

        /* RESPONSIF */
        '@media (max-width: 720px){' +
        '#loginInfoPanelAURA .alp-ix-body{grid-template-columns:1fr;gap:8px;}' +
        '}',

        '@media (max-width: 520px){' +
        '.swal2-popup.alp-premium{width:96vw!important;padding:14px 13px 12px!important;}' +
        '#alpMasthead{gap:10px;}' +
        '#alpMasthead .alp-mh-kiri{gap:9px;}' +
        '#alpMasthead .alp-mh-logo{width:40px;height:40px;}' +
        '#alpMasthead .alp-mh-nama{font-size:17.5px;letter-spacing:1.8px;}' +
        '#alpMasthead .alp-mh-full{font-size:9.2px;line-height:1.2;}' +
        '#alpMasthead .alp-mh-pemda-box{gap:7px;padding:4px 6px 4px 8px;}' +
        '#alpMasthead .alp-mh-pemda .alp-p1{font-size:7.2px;letter-spacing:.6px;}' +
        '#alpMasthead .alp-mh-pemda .alp-p2{font-size:8.8px;}' +
        '#alpMasthead .alp-mh-luwu{height:34px;max-width:42px;}' +
        '#loginInfoPanelAURA{padding:11px!important;gap:8px!important;}' +
        '#loginInfoPanelAURA .alp-ix-title{font-size:12.5px;}' +
        '#loginInfoPanelAURA .alp-ix-pesan{font-size:11.5px;padding:8px 10px;}' +
        '#loginInfoPanelAURA .alp-ix-alasan{font-size:10.5px;padding:8px 10px;}' +
        '#loginInfoPanelAURA .alp-ix-tag{font-size:9.3px;padding:3.5px 7px 3.5px 4.5px;}' +
        '}',

        '@media (max-width: 390px){' +
        '#alpMasthead{flex-wrap:wrap;row-gap:8px;}' +
        '#alpMasthead .alp-mh-kanan{width:100%;justify-content:flex-end;}' +
        '#alpMasthead .alp-mh-pemda-box{border-left:none;padding-left:0;background:none;}' +
        '}',

        '@media (max-height: 720px){' +
        '.swal2-popup.alp-premium{padding:12px 16px 10px!important;}' +
        '#alpMasthead{padding-bottom:8px;margin-bottom:9px;}' +
        '#alpMasthead .alp-mh-logo{width:38px;height:38px;}' +
        '#alpMasthead .alp-mh-luwu{height:34px;}' +
        '.swal2-popup.alp-premium .swal2-actions{margin-top:8px!important;}' +
        '.swal2-popup.alp-premium .swal2-confirm{padding:9px 18px!important;}' +
        '#loginInfoPanelAURA{margin-top:9px!important;padding:10px 12px!important;gap:7px!important;}' +
        '#loginInfoPanelAURA .alp-ix-pesan{padding:7px 9px!important;font-size:11px!important;}' +
        '#loginInfoPanelAURA .alp-ix-alasan{padding:7px 9px!important;font-size:10px!important;}' +
        '#loginInfoPanelAURA .alp-ix-tag{padding:3px 7px 3px 4px!important;font-size:9.2px!important;}' +
        '}',

        '@media print{#alpMasthead,#loginInfoPanelAURA,.alp-caps{display:none!important;}}',
        '@media (prefers-reduced-motion:reduce){' +
        '.swal2-popup.alp-premium.swal2-show,#loginInfoPanelAURA,' +
        '#alpMasthead,.swal2-popup.alp-premium .swal2-actions,' +
        '.swal2-popup.alp-premium .input-group,.swal2-popup.alp-premium .mt-3.d-flex,' +
        '.swal2-popup.alp-premium .form-label{animation:none!important;}' +
        '.swal2-popup.alp-premium .swal2-confirm,.swal2-popup.alp-premium .input-group,' +
        '.swal2-popup.alp-premium .btn,#loginInfoPanelAURA .alp-ix-tag{transition:none!important;}' +
        '.swal2-popup.alp-premium .swal2-confirm::after{display:none!important;}}'

        ].join('\n');

        (document.head || document.documentElement).appendChild(st);
    }

    /* -------------------- rakit masthead ------------------------- */
    function buatMasthead() {
        var m = document.createElement('div');
        m.id = ID_MASTHEAD;
        m.className = 'alp-v51';
        m.setAttribute('role', 'group');
        m.setAttribute('aria-label', CFG.merek + ' — ' + CFG.merekPanjang
                                 + ', ' + CFG.pemda1 + ' ' + CFG.pemda2);

        var kiri = document.createElement('div');
        kiri.className = 'alp-mh-kiri';

        var logo = document.createElement('div');
        logo.className = 'alp-mh-logo';
        logo.innerHTML = svgLogoAURA();

        var idb = document.createElement('div');
        idb.className = 'alp-mh-id';

        var nama = document.createElement('div');
        nama.className = 'alp-mh-nama';
        nama.textContent = CFG.merek;

        var full = document.createElement('div');
        full.className = 'alp-mh-full';
        full.textContent = CFG.merekPanjang;

        idb.appendChild(nama);
        idb.appendChild(full);
        kiri.appendChild(logo);
        kiri.appendChild(idb);

        var kanan = document.createElement('div');
        kanan.className = 'alp-mh-kanan';

        var pemdaBox = document.createElement('div');
        pemdaBox.className = 'alp-mh-pemda-box';

        var pemda = document.createElement('div');
        pemda.className = 'alp-mh-pemda';
        var p1 = document.createElement('span');
        p1.className = 'alp-p1';
        p1.textContent = CFG.pemda1;
        var p2 = document.createElement('span');
        p2.className = 'alp-p2';
        p2.textContent = CFG.pemda2;
        pemda.appendChild(p1);
        pemda.appendChild(p2);

        pemdaBox.appendChild(pemda);

        if (CFG.logoPemda) {
            var lambang = document.createElement('img');
            lambang.className = 'alp-mh-luwu';
            lambang.alt = 'Lambang ' + CFG.pemda1 + ' ' + CFG.pemda2;
            lambang.src = CFG.logoPemda;
            lambang.decoding = 'async';
            lambang.addEventListener('error', function () {
                lambang.style.display = 'none';
            });
            pemdaBox.appendChild(lambang);
        }

        kanan.appendChild(pemdaBox);

        m.appendChild(kiri);
        m.appendChild(kanan);
        return m;
    }

    /* ------------------------- rakit panel ------------------------- */
    function buatPanel() {
        var p = document.createElement('div');
        p.id = ID_PANEL;
        p.className = 'alp-v51';
        p.setAttribute('role', 'note');
        p.setAttribute('aria-label', CFG.judul);

        var head = document.createElement('div');
        head.className = 'alp-ix-head';

        var ikon = document.createElement('div');
        ikon.className = 'alp-ix-ikon';
        ikon.innerHTML = svgDb(15);

        var judul = document.createElement('div');
        judul.className = 'alp-ix-judul';

        var eb = document.createElement('span');
        eb.className = 'alp-ix-eyebrow';
        eb.textContent = CFG.eyebrow;

        var tt = document.createElement('span');
        tt.className = 'alp-ix-title';
        tt.textContent = CFG.judul;

        judul.appendChild(eb);
        judul.appendChild(tt);

        var chip = document.createElement('span');
        chip.className = 'alp-ix-chip';
        chip.textContent = CFG.chip;

        head.appendChild(ikon);
        head.appendChild(judul);
        head.appendChild(chip);

        var body = document.createElement('div');
        body.className = 'alp-ix-body';

        var pesan = document.createElement('div');
        pesan.className = 'alp-ix-pesan';
        pesan.innerHTML = '<div>' + teksAman(CFG.pesan) + '</div>';

        var alasan = document.createElement('div');
        alasan.className = 'alp-ix-alasan';
        alasan.innerHTML = svgCheck(12) + '<span>' + teksAman(CFG.alasan) + '</span>';

        body.appendChild(pesan);
        body.appendChild(alasan);

        var kaki = document.createElement('div');
        kaki.className = 'alp-ix-kaki';
        (CFG.tag || []).forEach(function (t) {
            var tag = document.createElement('span');
            tag.className = 'alp-ix-tag';
            tag.innerHTML = svgCheck(10) + '<span></span>';
            tag.lastChild.textContent = t;
            kaki.appendChild(tag);
        });

        p.appendChild(head);
        p.appendChild(body);
        p.appendChild(kaki);
        return p;
    }

    /* --------------------------- CapsLock -------------------------- */
    function pasangCaps(input) {
        if (!CFG.capsLock) return;
        if (!input || input.getAttribute('data-alp-caps') === '1') return;
        var grup = null;
        try { grup = input.closest('.input-group'); } catch (e) {}
        if (!grup || document.getElementById('alp-caps-hint')) return;

        input.setAttribute('data-alp-caps', '1');

        var hint = document.createElement('div');
        hint.id = 'alp-caps-hint';
        hint.className = 'alp-caps';
        hint.innerHTML = svgWarn(11) + '<span>Caps Lock Aktif</span>';
        grup.appendChild(hint);

        function cek(e) {
            try {
                var on = !!(e.getModifierState && e.getModifierState('CapsLock'));
                hint.classList.toggle('alp-caps-on', on);
            } catch (err) {}
        }
        input.addEventListener('keydown', cek);
        input.addEventListener('keyup', cek);
        input.addEventListener('blur', function () {
            hint.classList.remove('alp-caps-on');
        });
    }

    /* ----------------------------- pemasangan ------------------------------ */
    function cariWadah(input) {
        var wadah = null;
        try { wadah = input.closest('.text-start'); } catch (e) {}
        if (!wadah) {
            try { wadah = input.closest('.swal2-html-container'); } catch (e) {}
        }
        if (!wadah) {
            var g = input.parentElement || input;
            wadah = g.parentElement ? g.parentElement : g;
        }
        return wadah;
    }

    function kunciScroll(aktif) {
        var root = document.documentElement;
        var body = document.body;
        if (!root || !body) return;
        if (aktif) {
            root.classList.add('alp-noscroll');
            body.classList.add('alp-noscroll');
        } else {
            root.classList.remove('alp-noscroll');
            body.classList.remove('alp-noscroll');
        }
    }

    function pasang() {
        var input = document.getElementById('swal-input-password');
        if (!input) {
            kunciScroll(false);
            var stripLama = document.getElementById('alpStrip');
            if (stripLama) { try { stripLama.remove(); } catch (e) {} }
            return false;
        }

        kunciScroll(true);
        suntikCSS();

        var popup = null, kont = null;
        try { popup = input.closest('.swal2-popup'); } catch (e) {}
        try { kont  = input.closest('.swal2-container'); } catch (e) {}

        if (CFG.reskin) {
            if (popup && !popup.classList.contains('alp-premium')) {
                popup.classList.add('alp-premium');
            }
            if (kont && !kont.classList.contains('alp-bg')) {
                kont.classList.add('alp-bg');
            }
        }

        if (CFG.masthead) {
            var mhLama = document.getElementById(ID_MASTHEAD);
            if (mhLama && !(mhLama.classList && mhLama.classList.contains('alp-v51'))) {
                try { mhLama.remove(); } catch (e) {}
            }
            if (!document.getElementById(ID_MASTHEAD)) {
                try {
                    var kotakHtml = null;
                    try { kotakHtml = input.closest('.swal2-html-container'); } catch (e) {}
                    if (kotakHtml) {
                        kotakHtml.insertBefore(buatMasthead(), kotakHtml.firstChild);

                        var kolom = null;
                        try { kolom = input.closest('.text-start'); } catch (e) {}
                        var kepala = kolom ? kolom.previousElementSibling : null;
                        if (kepala && !kepala.classList.contains('alp-asli')
                            && /AURA|Aplikasi/i.test(kepala.textContent || '')) {
                            kepala.classList.add('alp-asli');
                        }
                    }
                } catch (e) {}
            }
        }

        var wadah = cariWadah(input);

        if (CFG.panel) {
            var panel = document.getElementById(ID_PANEL);
            if (panel && panel.classList && !panel.classList.contains('alp-v51')) {
                panel.remove();
                panel = null;
            }
            if (!panel) wadah.appendChild(buatPanel());
        }

        var strip = document.getElementById('alpStrip');
        if (strip) { try { strip.remove(); } catch (e) {} }

        pasangCaps(input);
        return true;
    }

    /* ================== PENGAMAT RINGAN ==================== */
    var timer = null;
    function jadwalCek() {
        if (timer) return;
        timer = setTimeout(function () {
            timer = null;
            try { pasang(); } catch (e) {}
        }, 90);
    }

    try {
        var mo = new MutationObserver(jadwalCek);
        mo.observe(document.body || document.documentElement,
                   { childList: true, subtree: true });
    } catch (e) {}

    try { pasang(); } catch (e) {}

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            try { pasang(); } catch (e) {}
        });
    }
})();