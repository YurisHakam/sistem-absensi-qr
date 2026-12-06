// Student Portal Views (Bagian G)
let studentData = null;

async function initStudentApp() {
  try {
    const res = await API.request('/api/student/me', {}, 'student');
    studentData = res;
    renderStudentDashboard();
  } catch (err) {
    API.clearStudentToken();
    showToast(err.message, 'error');
    renderAuthPortal('student-login');
  }
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat Pagi';
  if (h < 15) return 'Selamat Siang';
  if (h < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

async function renderStudentDashboard() {
  const root = document.getElementById('app-root');
  const { student, holidayToday, todayLog } = studentData;
  const curMonth = getCurrentMonthStr();

  root.innerHTML = `
    <div class="min-h-screen bg-slate-100">
      <!-- Top Navbar -->
      <header class="bg-white border-b border-slate-200 px-4 sm:px-8 h-16 flex items-center justify-between sticky top-0 z-20">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow">
            <i data-lucide="qr-code" class="w-5 h-5"></i>
          </div>
          <div>
            <span class="font-extrabold text-slate-900">Absensi Siswa</span>
            <span class="block text-[10px] font-bold text-slate-400 uppercase">Portal Siswa</span>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <div class="text-right hidden sm:block">
            <div class="text-sm font-bold text-slate-800">${escapeHtml(student.nama)}</div>
            <div class="text-xs text-slate-500">${escapeHtml(student.nama_kelas)} • NIS ${escapeHtml(student.nis)}</div>
          </div>
          <button onclick="openChangePasswordModal()" title="Ganti Password" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition">
            <i data-lucide="key-round" class="w-4 h-4"></i>
          </button>
          <button onclick="logoutStudent()" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="log-out" class="w-4 h-4"></i> Keluar
          </button>
        </div>
      </header>

      <!-- Main Container -->
      <main class="max-w-5xl mx-auto p-4 sm:p-8 space-y-6 animate-fade-in">
        <!-- Greeting Banner (Sesuai PDF Halaman 16) -->
        <div class="rounded-2xl p-6 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-500/20">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-3">
                <i data-lucide="sparkles" class="w-3.5 h-3.5 text-amber-300"></i>
                ${holidayToday ? `Hari Libur: ${escapeHtml(holidayToday)}` : 'Tidak ada libur hari ini! Semangat belajarnya & jangan lupa absen ya!'}
              </div>
              <h2 class="text-2xl sm:text-3xl font-extrabold">Hallo ${getGreeting()}, ${escapeHtml(student.nama)}!</h2>
              <p class="text-blue-100 text-sm mt-1">
                Status Absen Hari Ini:
                ${todayLog
                  ? `<strong class="text-emerald-200">${escapeHtml(todayLog.status)} (Masuk: ${todayLog.jam_masuk || '-'} | Keluar: ${todayLog.jam_keluar || '-'})</strong>`
                  : `<strong class="text-amber-200">Belum Absen Masuk</strong>`}
              </p>
            </div>

            <div class="flex flex-wrap gap-2.5">
              <button onclick="openStudentIzinModal()" class="px-4 py-2.5 rounded-xl bg-indigo-950/60 hover:bg-indigo-950 text-white text-xs font-bold inline-flex items-center gap-2 border border-white/20 transition">
                <i data-lucide="file-text" class="w-4 h-4"></i> Izin Tidak Masuk
              </button>
              <button onclick="openKartuAbsenModal()" class="px-4 py-2.5 rounded-xl bg-white text-indigo-700 hover:bg-blue-50 text-xs font-bold inline-flex items-center gap-2 shadow transition">
                <i data-lucide="qr-code" class="w-4 h-4"></i> Kartu Absen (QR)
              </button>
              <button onclick="navigateTo('camera')" class="px-4 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold inline-flex items-center gap-2 shadow transition">
                <i data-lucide="camera" class="w-4 h-4"></i> Scan Kamera
              </button>
            </div>
          </div>
        </div>

        <!-- Monthly Attendance & Leaves -->
        <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 class="text-lg font-extrabold text-slate-800">Riwayat Absen & Izin Perbulan</h3>
              <p class="text-xs text-slate-500">Izin harus disetujui Wali Kelas/Guru agar tidak dianggap Alpa.</p>
            </div>
            <input id="stu-month-filter" type="month" value="${curMonth}" onchange="loadStudentMonthlyData(this.value)" class="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold" />
          </div>
          <div id="stu-monthly-body"></div>
        </div>
      </main>
    </div>
  `;

  lucide.createIcons();
  await loadStudentMonthlyData(curMonth);
}

async function loadStudentMonthlyData(month) {
  const res = await API.request(`/api/student/attendance?month=${month}`, {}, 'student');
  const wrap = document.getElementById('stu-monthly-body');

  wrap.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Attendance Table -->
      <div>
        <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Data Kehadiran</h4>
        ${res.logs.length === 0 ? `<p class="text-sm text-slate-400 py-6 text-center bg-slate-50 rounded-xl">Belum ada catatan absensi di bulan ini.</p>` : `
          <div class="space-y-2">
            ${res.logs.map(l => {
              const cls = l.status === 'Hadir' ? 'bg-emerald-100 text-emerald-700' : l.status === 'Terlambat' ? 'bg-amber-100 text-amber-700' : l.status === 'Alpha' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700';
              return `
                <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div>
                    <div class="text-sm font-bold text-slate-800">${formatDateID(l.tanggal)}</div>
                    <div class="text-xs text-slate-500">Masuk: ${l.jam_masuk || '-'} • Keluar: ${l.jam_keluar || '-'}</div>
                  </div>
                  <span class="px-3 py-1 rounded-full text-xs font-bold ${cls}">${escapeHtml(l.status)}</span>
                </div>
              `;
            }).join('')}
          </div>
        `}
      </div>

      <!-- Leaves & Holidays -->
      <div class="space-y-5">
        <div>
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Status Pengajuan Izin</h4>
          ${res.leaves.length === 0 ? `<p class="text-sm text-slate-400 py-4 text-center bg-slate-50 rounded-xl">Tidak ada pengajuan izin.</p>` : `
            <div class="space-y-2">
              ${res.leaves.map(lv => {
                const stCls = lv.status === 'Menunggu Konfirmasi' ? 'bg-amber-100 text-amber-700' : lv.status === 'Diterima' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700';
                return `
                  <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                    <div>
                      <div class="text-sm font-bold text-slate-800">${escapeHtml(lv.alasan)} — ${escapeHtml(lv.tanggal)}</div>
                      <div class="text-xs text-slate-500">${escapeHtml(lv.keterangan || '-')}</div>
                    </div>
                    <span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${stCls}">${escapeHtml(lv.status)}</span>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div>
          <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Hari Libur Bulan Ini</h4>
          ${res.holidays.length === 0 ? `<p class="text-xs text-slate-400 italic">Tidak ada libur nasional bulan ini.</p>` : `
            <div class="space-y-2">
              ${res.holidays.map(h => `
                <div class="p-3 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
                  <span class="text-xs font-bold text-emerald-800">${escapeHtml(h.keterangan)}</span>
                  <span class="text-xs font-mono text-emerald-600">${escapeHtml(h.tanggal)}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    </div>
  `;
}

function openKartuAbsenModal() {
  const { student, qrDataUrl } = studentData;
  openModal('Kartu Absen Digital (QR Code)', `
    <div class="text-center space-y-4">
      <div id="qr-card-preview" class="p-6 rounded-2xl bg-gradient-to-br from-indigo-900 via-blue-800 to-indigo-950 text-white shadow-xl mx-auto max-w-xs">
        <div class="text-xs font-bold uppercase tracking-widest text-cyan-300 mb-1">Kartu Absen Siswa</div>
        <div class="text-lg font-extrabold leading-tight">${escapeHtml(student.nama)}</div>
        <div class="text-xs text-blue-200 mb-4">NIS: ${escapeHtml(student.nis)} • ${escapeHtml(student.nama_kelas)}</div>
        <div class="bg-white p-3 rounded-2xl inline-block shadow-inner">
          <img id="qr-img-el" src="${qrDataUrl}" alt="QR Code" class="w-48 h-48 mx-auto" />
        </div>
        <div class="mt-3 text-[11px] font-mono text-blue-200">${escapeHtml(student.kode_unik)}</div>
      </div>

      <p class="text-xs text-slate-500">Download kartu ini lalu tempelkan QR Code ke kamera absensi saat masuk & pulang sekolah.</p>

      <div class="flex gap-3">
        <button onclick="downloadStudentQRCard()" class="flex-1 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition">
          <i data-lucide="download" class="w-4 h-4"></i> Download Kartu Absen (PNG)
        </button>
      </div>
    </div>
  `);
}

function downloadStudentQRCard() {
  const { student, qrDataUrl } = studentData;
  const canvas = document.createElement('canvas');
  canvas.width = 500;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 500, 640);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 500, 640);

  // Header text
  ctx.fillStyle = '#67e8f9';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KARTU ABSENSI SISWA (QR CODE)', 250, 55);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(student.nama, 250, 105);

  ctx.fillStyle = '#bfdbfe';
  ctx.font = '18px sans-serif';
  ctx.fillText(`NIS: ${student.nis}  |  ${student.nama_kelas}`, 250, 140);

  // White QR Box
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(90, 175, 320, 320);

  const img = new Image();
  img.onload = () => {
    ctx.drawImage(img, 100, 185, 300, 300);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '16px monospace';
    ctx.fillText(student.kode_unik, 250, 540);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.fillText('PresentSiswa — Smart QR Attendance', 250, 595);

    const link = document.createElement('a');
    link.download = `Kartu_Absen_${student.nis}_${student.nama.replace(/\s+/g, '_')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Kartu Absen berhasil didownload!', 'success');
  };
  img.src = qrDataUrl;
}

function openStudentIzinModal() {
  const today = new Date().toISOString().slice(0, 10);
  openModal('Pengajuan Izin Tidak Masuk', `
    <form onsubmit="submitStudentIzin(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Tanggal Izin</label>
        <input id="iz-tgl" type="date" required value="${today}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Alasan</label>
        <select id="iz-alasan" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          <option value="Sakit">Sakit</option>
          <option value="Izin">Izin (Keperluan Penting)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Keterangan</label>
        <textarea id="iz-ket" rows="3" required placeholder="Jelaskan alasan tidak masuk sekolah..." class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm"></textarea>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Upload Bukti / Surat (Opsional)</label>
        <input id="iz-bukti" type="file" accept="image/*" class="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold" />
      </div>
      <button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm">Kirim Pengajuan Izin</button>
    </form>
  `);
}

async function submitStudentIzin(e) {
  e.preventDefault();
  const fd = new FormData();
  fd.append('tanggal', document.getElementById('iz-tgl').value);
  fd.append('alasan', document.getElementById('iz-alasan').value);
  fd.append('keterangan', document.getElementById('iz-ket').value);
  const fileEl = document.getElementById('iz-bukti');
  if (fileEl.files[0]) fd.append('bukti', fileEl.files[0]);

  try {
    const res = await API.request('/api/student/izin', { method: 'POST', body: fd }, 'student');
    closeModal();
    showToast(res.message, 'success');
    loadStudentMonthlyData(document.getElementById('stu-month-filter').value);
  } catch (err) { showToast(err.message, 'error'); }
}

function openChangePasswordModal() {
  openModal('Change Password Siswa', `
    <form onsubmit="submitStudentChangePass(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Password Lama</label>
        <input id="cp-old" type="password" required class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Password Baru</label>
        <input id="cp-new" type="password" required minlength="6" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Password Baru</button>
    </form>
  `);
}

async function submitStudentChangePass(e) {
  e.preventDefault();
  try {
    const res = await API.request('/api/student/change-password', {
      method: 'POST',
      body: JSON.stringify({
        oldPassword: document.getElementById('cp-old').value,
        newPassword: document.getElementById('cp-new').value
      })
    }, 'student');
    closeModal();
    showToast(res.message, 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

function logoutStudent() {
  API.clearStudentToken();
  studentData = null;
  renderAuthPortal('student-login');
}
