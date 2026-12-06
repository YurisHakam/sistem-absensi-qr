// Camera QR Attendance Scanner Page (Bagian G - Halaman 16-17)
let cameraState = {
  scanner: null,
  isScanning: false,
  modeOverride: '',
  timerInterval: null,
  lastScanCode: '',
  lastScanTime: 0
};

async function renderCameraPage() {
  stopQrCamera();
  const root = document.getElementById('app-root');

  root.innerHTML = `
    <div class="min-h-screen bg-slate-900 text-white flex flex-col">
      <!-- Top Bar -->
      <header class="bg-slate-950/80 border-b border-slate-800 px-4 sm:px-8 h-16 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-slate-950">
            <i data-lucide="scan-line" class="w-5 h-5"></i>
          </div>
          <div>
            <h1 class="font-extrabold text-base tracking-tight">Kamera Absensi QR</h1>
            <p class="text-[11px] text-slate-400">Tempelkan Kartu QR Siswa ke depan kamera</p>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <button onclick="backFromCamera()" class="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold inline-flex items-center gap-2 transition">
            <i data-lucide="arrow-left" class="w-4 h-4"></i> Kembali ke Portal
          </button>
        </div>
      </header>

      <!-- Main Scanner Grid -->
      <main class="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Left: Camera & Upload & Manual Input -->
        <div class="lg:col-span-7 space-y-5">
          <div class="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 shadow-2xl">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div class="flex items-center gap-2">
                <span id="cam-status-dot" class="w-3 h-3 rounded-full bg-slate-500"></span>
                <span class="text-sm font-bold">Absen Kamera</span>
              </div>

              <div class="flex items-center gap-2">
                <select id="camera-select" class="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200">
                  <option value="">Mendeteksi kamera...</option>
                </select>
                <button id="btn-toggle-cam" onclick="toggleQrCamera()" class="px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition">
                  Mulai Kamera
                </button>
              </div>
            </div>

            <!-- QR Reader Viewport -->
            <div class="relative bg-slate-950 rounded-2xl overflow-hidden border border-slate-700 min-h-[280px] flex items-center justify-center">
              <div id="qr-reader" class="w-full"></div>
              <div id="qr-placeholder" class="text-center p-8">
                <i data-lucide="camera" class="w-14 h-14 text-slate-600 mx-auto mb-3"></i>
                <p class="text-sm text-slate-400">Klik <strong>Mulai Kamera</strong> untuk scan langsung via webcam,<br/>atau gunakan <strong>Upload Gambar Kartu QR</strong> / <strong>Simulasi Cepat</strong> di bawah.</p>
              </div>
            </div>

            <!-- Countdown Status Bar (Sesuai PDF Hal 17) -->
            <div id="cam-countdown-box" class="mt-4 p-4 rounded-2xl bg-slate-900/90 border border-slate-700 text-center">
              <p class="text-sm font-bold text-cyan-300">Memuat jadwal jam absen...</p>
            </div>
          </div>

          <!-- Upload QR Image & Manual / Demo Scan -->
          <div class="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 class="text-sm font-bold text-white">Alternatif Scan (Tanpa Webcam)</h3>
                <p class="text-xs text-slate-400">Upload file PNG Kartu Absen atau ketik NIS / Kode Unik siswa.</p>
              </div>
              <label class="cursor-pointer px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-2 transition">
                <i data-lucide="upload" class="w-4 h-4"></i> Upload Gambar QR
                <input type="file" id="qr-file-input" accept="image/*" class="hidden" onchange="scanQrFromFile(this)" />
              </label>
            </div>

            <form onsubmit="handleManualQrSubmit(event)" class="flex gap-2">
              <input id="manual-qr-input" type="text" placeholder="Masukkan NIS (misal: 7939006491) atau Kode QR..." class="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-cyan-400" />
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm transition">
                Scan QR
              </button>
            </form>

            <!-- Quick Demo Students -->
            <div class="pt-2 flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-bold text-slate-400 uppercase">Uji Cepat Siswa:</span>
              <button type="button" onclick="triggerQrScan('7939006491')" class="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold">Citra (7939006491)</button>
              <button type="button" onclick="triggerQrScan('4977568152')" class="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold">Lukman (4977568152)</button>
              <button type="button" onclick="triggerQrScan('6607822750')" class="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold">Ellis (6607822750)</button>
            </div>
          </div>
        </div>

        <!-- Right: Hasil Scan + Mode Simulasi + Recent Logs -->
        <div class="lg:col-span-5 space-y-5">
          <!-- Mode Simulasi Jam (untuk Testing di luar jam absen) -->
          <div class="bg-slate-800/80 border border-slate-700 rounded-3xl p-5">
            <div class="flex items-center justify-between mb-2">
              <label class="text-xs font-bold text-slate-400 uppercase tracking-wider">Mode Jadwal Absen</label>
              <span class="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">Testing Helper</span>
            </div>
            <select id="cam-mode-override" onchange="changeCameraMode(this.value)" class="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white">
              <option value="">Otomatis (Sesuai Jam Sekarang)</option>
              <option value="Masuk">Simulasi: Jam Absen Masuk</option>
              <option value="Terlambat">Simulasi: Jam Absen Terlambat</option>
              <option value="Keluar">Simulasi: Jam Absen Keluar</option>
            </select>
          </div>

          <!-- Hasil Scan Card (Sesuai PDF Hal 17) -->
          <div class="bg-white text-slate-800 rounded-3xl p-6 shadow-2xl min-h-[200px] flex flex-col justify-center">
            <div class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Hasil Scan Absensi</div>
            <div id="scan-result-box" class="text-center py-4">
              <i data-lucide="qr-code" class="w-12 h-12 text-slate-300 mx-auto mb-2"></i>
              <p class="text-sm text-slate-400">Menunggu pemindaian kartu QR siswa...</p>
            </div>
          </div>

          <!-- Recent Scans Today -->
          <div class="bg-slate-800/80 border border-slate-700 rounded-3xl p-5">
            <h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Riwayat Absen Hari Ini</h3>
            <div id="cam-recent-list" class="space-y-2 max-h-64 overflow-y-auto"></div>
          </div>
        </div>
      </main>
    </div>
  `;

  lucide.createIcons();
  initCameraDevices();
  await refreshCameraStatus();
  if (cameraState.timerInterval) clearInterval(cameraState.timerInterval);
  cameraState.timerInterval = setInterval(refreshCameraStatus, 5000);
}

async function initCameraDevices() {
  const select = document.getElementById('camera-select');
  try {
    const devices = await Html5Qrcode.getCameras();
    if (devices && devices.length > 0) {
      select.innerHTML = devices.map(d => `<option value="${d.id}">${escapeHtml(d.label || 'Kamera ' + d.id)}</option>`).join('');
    } else {
      select.innerHTML = `<option value="">Kamera tidak ditemukan</option>`;
    }
  } catch (err) {
    select.innerHTML = `<option value="">Kamera tidak tersedia / izin ditolak</option>`;
  }
}

async function toggleQrCamera() {
  if (cameraState.isScanning) {
    stopQrCamera();
    return;
  }
  const camId = document.getElementById('camera-select').value;
  if (!camId) {
    showToast('Tidak ada kamera terdeteksi. Gunakan Upload Gambar QR atau Simulasi Cepat.', 'warning');
    return;
  }

  document.getElementById('qr-placeholder').classList.add('hidden');
  cameraState.scanner = new Html5Qrcode('qr-reader');
  try {
    await cameraState.scanner.start(
      camId,
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => {
        const now = Date.now();
        if (decodedText === cameraState.lastScanCode && now - cameraState.lastScanTime < 4000) return;
        cameraState.lastScanCode = decodedText;
        cameraState.lastScanTime = now;
        triggerQrScan(decodedText);
      },
      () => {}
    );
    cameraState.isScanning = true;
    document.getElementById('btn-toggle-cam').textContent = 'Stop Kamera';
    document.getElementById('btn-toggle-cam').className = 'px-4 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs transition';
    document.getElementById('cam-status-dot').className = 'w-3 h-3 rounded-full bg-emerald-400 pulse-ring';
  } catch (err) {
    document.getElementById('qr-placeholder').classList.remove('hidden');
    showToast('Gagal membuka kamera: ' + err, 'error');
  }
}

function stopQrCamera() {
  if (cameraState.scanner && cameraState.isScanning) {
    cameraState.scanner.stop().then(() => {
      cameraState.scanner.clear();
    }).catch(() => {});
  }
  cameraState.isScanning = false;
  const btn = document.getElementById('btn-toggle-cam');
  const dot = document.getElementById('cam-status-dot');
  const ph = document.getElementById('qr-placeholder');
  if (btn) {
    btn.textContent = 'Mulai Kamera';
    btn.className = 'px-4 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs transition';
  }
  if (dot) dot.className = 'w-3 h-3 rounded-full bg-slate-500';
  if (ph) ph.classList.remove('hidden');
}

async function scanQrFromFile(input) {
  if (!input.files || !input.files[0]) return;
  const html5QrCode = new Html5Qrcode('qr-reader');
  try {
    const decodedText = await html5QrCode.scanFile(input.files[0], false);
    triggerQrScan(decodedText);
  } catch (err) {
    showToast('QR Code tidak terbaca pada gambar tersebut.', 'error');
  }
  input.value = '';
}

function handleManualQrSubmit(e) {
  e.preventDefault();
  const val = document.getElementById('manual-qr-input').value.trim();
  if (!val) return;
  triggerQrScan(val);
}

function changeCameraMode(val) {
  cameraState.modeOverride = val;
  refreshCameraStatus();
}

async function refreshCameraStatus() {
  try {
    const res = await API.request(`/api/camera/status?mode=${encodeURIComponent(cameraState.modeOverride)}`);
    const box = document.getElementById('cam-countdown-box');
    if (!box) return;

    if (res.session.active) {
      const rem = res.session.remainingSeconds;
      const hrs = Math.floor(rem / 3600);
      const mins = Math.floor((rem % 3600) / 60);
      const secs = rem % 60;
      const badge = res.session.isDemo ? ' <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-900 text-[10px] font-extrabold ml-1">MODE SIMULASI</span>' : '';
      box.innerHTML = `
        <p class="text-sm font-bold text-emerald-400">
          Silahkan absen ${escapeHtml(res.session.tipe)}, berlaku ${hrs} Jam ${mins} Menit ${secs} Detik lagi ${badge}
        </p>
        ${res.holiday ? `<p class="text-xs text-amber-300 mt-1">Catatan: Hari ini terdaftar libur (${escapeHtml(res.holiday)})</p>` : ''}
      `;
    } else {
      box.innerHTML = `
        <p class="text-sm font-bold text-rose-400">Kamera tidak aktif — di luar jam absen (${escapeHtml(res.currentTime)})</p>
        <p class="text-xs text-slate-400 mt-1">Pilih <strong>Mode Jadwal Absen</strong> di sebelah kanan untuk simulasi pengujian.</p>
      `;
    }

    const list = document.getElementById('cam-recent-list');
    if (list) {
      if (res.recentScans.length === 0) {
        list.innerHTML = `<p class="text-xs text-slate-500 text-center py-4">Belum ada siswa yang absen hari ini.</p>`;
      } else {
        list.innerHTML = res.recentScans.map(s => `
          <div class="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700/80 flex items-center justify-between text-xs">
            <div>
              <div class="font-bold text-white">${escapeHtml(s.nama)}</div>
              <div class="text-[11px] text-slate-400">${escapeHtml(s.nama_kelas)} • Masuk: ${s.jam_masuk || '-'} | Keluar: ${s.jam_keluar || '-'}</div>
            </div>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${s.status === 'Hadir' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}">${escapeHtml(s.status)}</span>
          </div>
        `).join('');
      }
    }
  } catch (err) {}
}

async function triggerQrScan(code) {
  const resBox = document.getElementById('scan-result-box');
  try {
    const res = await fetch('/api/camera/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qr_code: code, mode_override: cameraState.modeOverride })
    });
    const data = await res.json();

    if (res.ok && (data.status === 'success_in' || data.status === 'success_out')) {
      resBox.innerHTML = `
        <div class="animate-fade-in space-y-2">
          <div class="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <i data-lucide="check-circle-2" class="w-7 h-7"></i>
          </div>
          <div class="text-base font-extrabold text-emerald-600">${escapeHtml(data.message)}</div>
          <div class="text-xs text-slate-500">NIS: ${escapeHtml(data.student.nis)} • Jam: ${escapeHtml(data.jam)}</div>
        </div>
      `;
      showToast(data.message, 'success');
    } else if (data.status === 'already_in' || data.status === 'already_out') {
      resBox.innerHTML = `
        <div class="animate-fade-in space-y-2">
          <div class="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <i data-lucide="info" class="w-7 h-7"></i>
          </div>
          <div class="text-base font-extrabold text-emerald-600">${escapeHtml(data.message)}</div>
          <div class="text-xs text-slate-500">${escapeHtml(data.student.nama)} (${escapeHtml(data.student.nama_kelas)})</div>
        </div>
      `;
      showToast(data.message, 'info');
    } else {
      resBox.innerHTML = `
        <div class="animate-fade-in space-y-2">
          <div class="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <i data-lucide="x-circle" class="w-7 h-7"></i>
          </div>
          <div class="text-base font-extrabold text-rose-600">${escapeHtml(data.message)}</div>
        </div>
      `;
      showToast(data.message, 'error');
    }
    lucide.createIcons({ nodes: [resBox] });
    refreshCameraStatus();
  } catch (err) {
    showToast('Gagal memproses scan QR.', 'error');
  }
}

function backFromCamera() {
  stopQrCamera();
  if (cameraState.timerInterval) clearInterval(cameraState.timerInterval);
  bootApp();
}
