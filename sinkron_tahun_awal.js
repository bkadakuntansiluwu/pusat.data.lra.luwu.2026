/* ============================================================================
   SINKRON TAHUN AWAL — AURA LRA
   v1.0 "INITIAL YEAR SYNC"
   ----------------------------------------------------------------------------
   - Menulis ulang #headerTahun & #ttd-tanggal agar mengikuti #selectTahun &
     #selectPeriode sejak halaman pertama dimuat.
   - Tidak mengubah script.js, tidak memanggil gantiSemester()/updateInfoTandaTangan()
     (hanya menulis innerText) sehingga tidak memicu muatTTDDariCloud dobel.
   - Anti double-inject, try/catch menyeluruh, tanpa timer.

   Cara pasang (index.html), tambahkan setelah script.js:
       <script src="sinkron_tahun_awal.js" defer></script>
   ============================================================================ */
(function () {
    'use strict';

    if (window.__AURA_SINKRON_TAHUN_V1) return;
    window.__AURA_SINKRON_TAHUN_V1 = true;

    function syncTeks() {
        try {
            var selTahun   = document.getElementById('selectTahun');
            var selPeriode = document.getElementById('selectPeriode');
            var header     = document.getElementById('headerTahun');
            var tgl        = document.getElementById('ttd-tanggal');

            if (!selTahun) return;

            var tahun = String(selTahun.value || '').trim();
            if (!tahun) return;

            var periodeStr = selPeriode ? String(selPeriode.value || '') : '';

            // Format header mengikuti logika asli gantiSemester()
            if (header) {
                if (periodeStr.indexOf('Juni') !== -1) {
                    header.innerText = 'Periode 1 Januari ' + tahun + ' s/d 30 Juni ' + tahun;
                } else {
                    header.innerText = 'TAHUN ANGGARAN ' + tahun;
                }
            }

            // Format tanggal TTD mengikuti logika asli updateInfoTandaTangan()
            if (tgl) {
                if (periodeStr.indexOf('Juni') !== -1) {
                    tgl.innerText = 'Belopa, 30 Juni ' + tahun;
                } else {
                    tgl.innerText = 'Belopa, 31 Desember ' + tahun;
                }
            }
        } catch (e) { /* diam */ }
    }

    function jadwalSync() {
        setTimeout(syncTeks, 0);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', jadwalSync);
    } else {
        jadwalSync();
    }

    window.addEventListener('load', jadwalSync);

    // Reaksi saat dropdown berubah (capture agar tetap jalan walau handler asli error)
    document.addEventListener('change', function (ev) {
        var t = ev.target;
        if (!t) return;
        if (t.id === 'selectTahun' || t.id === 'selectPeriode') {
            setTimeout(syncTeks, 0);
        }
    }, true);

})();