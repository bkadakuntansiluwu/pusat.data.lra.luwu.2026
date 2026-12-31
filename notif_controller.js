/* ============================================================================
   NOTIF CONTROLLER (AURA) — v1.0 "PREMIUM SUCCESS NOTIFICATION SKIN"
   ----------------------------------------------------------------------------
   - TIDAK menyentuh script.js, TIDAK override Swal.fire, TIDAK ubah timer/
     callback/tombol. Hanya menambah class visual ke popup success SweetAlert2.
   - Semua CSS ter-scope ke .alp-notif-premium (class baru) — tidak konflik
     dengan CSS login (.alp-premium) atau Swal default.
   - Ringan: tanpa setInterval, observer debounce 60ms, early-exit cepat.
   - Kompatibel SweetAlert2 v8/v9/v10/v11 (CSS + SVG based checkmark).
   - Aman jangka panjang: guard dobel-injeksi, try/catch menyeluruh.

   CARA PASANG:
       <script src="script.js" defer></script>
       <script src="notif_controller.js" defer></script>
   ============================================================================ */
(function () {
    'use strict';

    if (window.__AURA_NOTIF_V1) return;
    window.__AURA_NOTIF_V1 = true;

    /* ======================= KONFIGURASI =================================== */
    var CFG = {
        // null  = semua popup success di-skin premium
        // array = hanya judul yang cocok, contoh: ['Berhasil Login', 'Tersimpan']
        matchTitles: null
    };

    var ID_STYLE    = 'alp-notif-style';
    var CLASS_POPUP = 'alp-notif-premium';
    var CLASS_BG    = 'alp-notif-bg';

    /* ======================= CSS SKIN PREMIUM ============================== */
    function injectCSS() {
        if (document.getElementById(ID_STYLE)) return;

        var st = document.createElement('style');
        st.id = ID_STYLE;
        st.setAttribute('data-alp', 'notif-1');

        st.textContent = [

        /* ==[ ZONA GANTI WARNA — PREMIUM SUCCESS NOTIF ]======================== */
        '.swal2-popup.' + CLASS_POPUP + '{' +
        'width:min(92vw,380px)!important;' +
        'padding:28px 26px 24px!important;' +
        'border-radius:18px!important;' +
        'background:linear-gradient(180deg,#ffffff 0%,#f8fafc 60%,#eef3fa 100%)!important;' +
        'border:1px solid rgba(255,255,255,0.95)!important;' +
        'box-shadow:' +
        '0 0 0 1px rgba(37,99,235,0.10),' +
        '0 26px 60px -18px rgba(15,23,42,0.32),' +
        '0 12px 26px -10px rgba(5,150,105,0.20),' +
        'inset 0 1.5px 0 #ffffff,' +
        'inset 0 -2px 0 rgba(15,23,42,0.04)!important;' +
        'position:relative;overflow:hidden;' +
        "font-family:'Segoe UI Variable Text','Segoe UI','Inter',system-ui,Arial,sans-serif;" +
        '-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;' +
        'text-rendering:optimizeLegibility;' +
        'color:#0f172a!important;}',

        /* Garis aksen atas: emerald -> sapphire */
        '.swal2-popup.' + CLASS_POPUP + '::before{content:"";position:absolute;' +
        'top:0;left:0;right:0;height:4.5px;' +
        'background:linear-gradient(90deg,#10b981 0%,#059669 40%,#2563eb 100%);}',

        /* Ambient sheen halus di dalam kartu */
        '.swal2-popup.' + CLASS_POPUP + '::after{content:"";position:absolute;inset:0;' +
        'border-radius:inherit;pointer-events:none;' +
        'background:' +
        'radial-gradient(340px 140px at 92% -8%,rgba(16,185,129,0.10),transparent 62%),' +
        'radial-gradient(300px 130px at 8% 108%,rgba(37,99,235,0.08),transparent 62%);}',

        '.swal2-popup.' + CLASS_POPUP + ' .swal2-header,' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-content,' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-actions{position:relative;z-index:1;}',

        /* === IKON SUCCESS: CIRCLE EMERALD GRADASI + GLOW === */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success{' +
        'border-color:transparent!important;' +
        'background:linear-gradient(180deg,#34d399 0%,#059669 100%)!important;' +
        'color:#ffffff!important;' +
        'box-shadow:' +
        '0 12px 28px -8px rgba(5,150,105,0.55),' +
        '0 4px 10px -2px rgba(4,120,87,0.35),' +
        'inset 0 2px 0 rgba(255,255,255,0.42),' +
        'inset 0 -3px 0 rgba(4,120,87,0.28)!important;' +
        'margin-top:2px!important;margin-bottom:14px!important;' +
        'animation:alpNotifGlow 1.8s ease-in-out infinite!important;}',

        /* Checkmark (v10: div background, v11: SVG stroke — keduanya pakai currentColor) */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success [class^="swal2-success-line"]{' +
        'background-color:#ffffff!important;}',

        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success svg{' +
        'color:#ffffff!important;stroke:#ffffff!important;}',

        /* Ring standar disembunyikan (karena circle sudah solid emerald) */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success .swal2-success-ring{' +
        'border-color:transparent!important;}',

        /* Masker animasi v10 disembunyikan agar tidak muncul sebagai putih di atas emerald */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success .swal2-success-circular-line-left,' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success .swal2-success-circular-line-right,' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success .swal2-success-fix{' +
        'display:none!important;}',

        /* === JUDUL === */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-title{' +
        'color:#0f172a!important;' +
        'font-size:20px!important;' +
        'font-weight:800!important;' +
        'letter-spacing:0.3px!important;' +
        'padding:0 8px 6px!important;' +
        'margin:0!important;' +
        'line-height:1.25!important;' +
        'text-transform:none!important;}',

        /* === TEKS PESAN === */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-html-container{' +
        'color:#475569!important;' +
        'font-size:13.5px!important;' +
        'font-weight:500!important;' +
        'padding:0 12px 4px!important;' +
        'margin:0!important;' +
        'line-height:1.5!important;}',

        /* === TOMBOL (jika ada — mis. hasil login tanpa timer) === */
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-actions{' +
        'margin:18px 0 0!important;gap:8px!important;}',

        '.swal2-popup.' + CLASS_POPUP + ' .swal2-confirm{' +
        'background:linear-gradient(180deg,#10b981 0%,#059669 100%)!important;' +
        'color:#ffffff!important;' +
        'border:1px solid #047857!important;' +
        'border-radius:10px!important;' +
        'font-weight:800!important;' +
        'letter-spacing:0.6px!important;' +
        'font-size:13px!important;' +
        'padding:10px 22px!important;' +
        'text-transform:uppercase!important;' +
        'box-shadow:' +
        '0 8px 18px -6px rgba(5,150,105,0.55),' +
        'inset 0 1.5px 0 rgba(255,255,255,0.4)!important;' +
        'transition:transform .15s ease,box-shadow .15s ease,filter .15s ease;}',

        '.swal2-popup.' + CLASS_POPUP + ' .swal2-confirm:hover{' +
        'transform:translateY(-1px);filter:brightness(1.06);' +
        'box-shadow:' +
        '0 12px 22px -6px rgba(5,150,105,0.65),' +
        'inset 0 1.5px 0 rgba(255,255,255,0.45)!important;}',

        '.swal2-popup.' + CLASS_POPUP + ' .swal2-confirm:focus{' +
        'box-shadow:0 0 0 4px rgba(16,185,129,0.28),0 8px 18px -6px rgba(5,150,105,0.55)!important;}',

        /* === BACKDROP: gelap halus + blur === */
        '.swal2-container.' + CLASS_BG + '{' +
        'background:rgba(15,23,42,0.32)!important;' +
        '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);}',

        /* === ANIMASI === */
        '@keyframes alpNotifGlow{' +
        '0%,100%{' +
        'box-shadow:' +
        '0 12px 28px -8px rgba(5,150,105,0.55),' +
        '0 4px 10px -2px rgba(4,120,87,0.35),' +
        'inset 0 2px 0 rgba(255,255,255,0.42),' +
        'inset 0 -3px 0 rgba(4,120,87,0.28),' +
        '0 0 0 0 rgba(16,185,129,0.45);}' +
        '50%{' +
        'box-shadow:' +
        '0 12px 28px -8px rgba(5,150,105,0.55),' +
        '0 4px 10px -2px rgba(4,120,87,0.35),' +
        'inset 0 2px 0 rgba(255,255,255,0.42),' +
        'inset 0 -3px 0 rgba(4,120,87,0.28),' +
        '0 0 0 10px rgba(16,185,129,0);}}',

        /* === RESPONSIF HP === */
        '@media (max-width:480px){' +
        '.swal2-popup.' + CLASS_POPUP + '{padding:22px 18px 20px!important;border-radius:14px!important;}' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success{width:72px!important;height:72px!important;}' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-title{font-size:17px!important;}' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-html-container{font-size:12.5px!important;}' +
        '}',

        /* === HORMATI GERAK MINIM === */
        '@media (prefers-reduced-motion:reduce){' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-icon.swal2-success{animation:none!important;}' +
        '.swal2-popup.' + CLASS_POPUP + ' .swal2-confirm{transition:none!important;}}'

        ].join('\n');

        (document.head || document.documentElement).appendChild(st);
    }

    /* ======================= MATCHER + APPLY ============================== */
    function shouldStyle(popup) {
        if (!popup) return false;
        if (!popup.querySelector('.swal2-icon.swal2-success')) return false;

        if (CFG.matchTitles && Array.isArray(CFG.matchTitles) && CFG.matchTitles.length > 0) {
            var titleEl = popup.querySelector('.swal2-title');
            var title = titleEl ? (titleEl.textContent || '') : '';
            for (var i = 0; i < CFG.matchTitles.length; i++) {
                if (title.indexOf(CFG.matchTitles[i]) !== -1) return true;
            }
            return false;
        }
        return true;
    }

    function applyStyle(popup) {
        if (!popup || popup.classList.contains(CLASS_POPUP)) return;
        if (!shouldStyle(popup)) return;

        try {
            popup.classList.add(CLASS_POPUP);
            var container = popup.closest ? popup.closest('.swal2-container') : null;
            if (container && !container.classList.contains(CLASS_BG)) {
                container.classList.add(CLASS_BG);
            }
        } catch (e) { /* diam, jangan ganggu */ }
    }

    function scanAll() {
        try {
            var popups = document.querySelectorAll('.swal2-popup');
            for (var i = 0; i < popups.length; i++) {
                applyStyle(popups[i]);
            }
        } catch (e) {}
    }

    /* ======================= OBSERVER RINGAN ============================== */
    var timer = null;
    function jadwalScan() {
        if (timer) return;
        timer = setTimeout(function () {
            timer = null;
            try { scanAll(); } catch (e) {}
        }, 60);
    }

    function init() {
        injectCSS();
        try {
            if (typeof MutationObserver !== 'undefined') {
                var mo = new MutationObserver(jadwalScan);
                mo.observe(document.body || document.documentElement, {
                    childList: true,
                    subtree: true
                });
            }
        } catch (e) {}
        scanAll();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();