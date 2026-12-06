// Auth Views: Staff Login, Staff Registration, Email Verification, Student Login & Link NIS

function renderAuthPortal(initialTab = 'staff-login') {
  const root = document.getElementById('app-root');
  root.innerHTML = `
    <div class="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      <!-- Left Hero Panel -->
      <div class="lg:w-5/12 bg-gradient-to-br from-indigo-900 via-blue-900 to-indigo-800 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div class="absolute -top-24 -right-24 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl"></div>
        <div class="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl"></div>

        <div class="relative z-10">
          <div class="flex items-center gap-3 mb-8">
            <div class="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
              <i data-lucide="qr-code" class="w-6 h-6 text-cyan-300"></i>
            </div>
            <div>
              <h1 class="text-xl font-extrabold tracking-tight">PresentSiswa</h1>
              <p class="text-xs text-blue-200">Smart QR Attendance System</p>
            </div>
          </div>

          <h2 class="text-3xl lg:text-4xl font-extrabold leading-tight mb-4">
            Sistem Absensi Siswa <span class="text-cyan-300">Via QR Code</span>
          </h2>
          <p class="text-blue-100/90 text-sm lg:text-base leading-relaxed mb-8">
            Kelola kehadiran siswa, izin tidak masuk, jadwal libur, jam absen otomatis, hingga rekap bulanan secara real-time dalam satu platform terpadu.
          </p>

          <!-- Quick Launch Camera Button -->
          <button onclick="navigateTo('camera')" class="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 hover:from-emerald-500 hover:to-cyan-600 text-slate-950 font-bold shadow-lg shadow-emerald-500/25 transition transform hover:-translate-y-0.5">
            <i data-lucide="camera" class="w-5 h-5"></i>
            <span>Buka Kamera Absensi QR</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </button>
        </div>

        <div class="relative z-10 mt-10 pt-6 border-t border-white/15 grid grid-cols-3 gap-4 text-center">
          <div class="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
            <div class="text-lg font-bold text-cyan-300">3 Role</div>
            <div class="text-[11px] text-blue-100">Admin, Wali Kelas, Guru</div>
          </div>
          <div class="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
            <div class="text-lg font-bold text-cyan-300">QR Card</div>
            <div class="text-[11px] text-blue-100">Kartu & Scanner Live</div>
          </div>
          <div class="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
            <div class="text-lg font-bold text-cyan-300">Rekap</div>
            <div class="text-[11px] text-blue-100">Export Laporan CSV</div>
          </div>
        </div>
      </div>

      <!-- Right Form Panel -->
      <div class="lg:w-7/12 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div class="w-full max-w-md">
          <!-- Mode Switcher Tabs -->
          <div class="grid grid-cols-2 gap-2 p-1.5 bg-slate-200/80 rounded-2xl mb-6">
            <button id="tab-btn-staff" onclick="switchAuthTab('staff-login')" class="py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2">
              <i data-lucide="shield-check" class="w-4 h-4"></i> Portal Staf / Guru
            </button>
            <button id="tab-btn-student" onclick="switchAuthTab('student-login')" class="py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2">
              <i data-lucide="graduation-cap" class="w-4 h-4"></i> Portal Siswa
            </button>
          </div>

          <div id="auth-form-container" class="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-100 p-7 sm:p-8 animate-fade-in"></div>
        </div>
      </div>
    </div>
  `;

  switchAuthTab(initialTab);
  lucide.createIcons();
}

function switchAuthTab(tab) {
  const btnStaff = document.getElementById('tab-btn-staff');
  const btnStudent = document.getElementById('tab-btn-student');
  const isStaff = tab.startsWith('staff');

  if (btnStaff && btnStudent) {
    btnStaff.className = isStaff
      ? 'py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 bg-white text-indigo-600 shadow-sm'
      : 'py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900';
    btnStudent.className = !isStaff
      ? 'py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 bg-white text-indigo-600 shadow-sm'
      : 'py-2.5 px-4 rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 text-slate-600 hover:text-slate-900';
  }

  const container = document.getElementById('auth-form-container');
  if (tab === 'staff-login') {
    container.innerHTML = `
      <div class="mb-6">
        <h3 class="text-2xl font-extrabold text-slate-900">Login Staf / Pengurus</h3>
        <p class="text-sm text-slate-500 mt-1">Admin, Wali Kelas, dan Guru masuk melalui form yang sama.</p>
      </div>

      <form onsubmit="handleStaffLogin(event)" class="space-y-4">
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Email</label>
          <div class="relative">
            <i data-lucide="mail" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"></i>
            <input id="staff-email" type="email" required placeholder="Admin@gmail.com" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition" />
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Password</label>
          <div class="relative">
            <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"></i>
            <input id="staff-password" type="password" required placeholder="••••••" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm transition" />
          </div>
        </div>

        <div class="flex items-center justify-between text-xs">
          <button type="button" onclick="switchAuthTab('staff-forgot')" class="text-indigo-600 hover:underline font-semibold">Lupa Password?</button>
          <button type="button" onclick="switchAuthTab('staff-verify')" class="text-slate-500 hover:text-indigo-600 font-semibold">Verifikasi Email</button>
        </div>

        <button type="submit" class="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 transition">
          Sign Me In
        </button>
      </form>

      <!-- Demo Quick Fill -->
      <div class="mt-6 pt-5 border-t border-slate-100">
        <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 text-center">Akun Demo Cepat (Klik untuk isi)</p>
        <div class="grid grid-cols-3 gap-2">
          <button type="button" onclick="fillStaffDemo('Admin@gmail.com', '123456')" class="px-2.5 py-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition">Admin</button>
          <button type="button" onclick="fillStaffDemo('Petugas@gmail.com', '123456')" class="px-2.5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition">Petugas</button>
          <button type="button" onclick="fillStaffDemo('guru@gmail.com', '123456')" class="px-2.5 py-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-xs font-bold transition">Guru</button>
        </div>
      </div>

      <p class="text-center text-sm text-slate-500 mt-6">
        Tidak punya akun? <button onclick="switchAuthTab('staff-register')" class="text-indigo-600 font-bold hover:underline">Daftar Sign Up</button>
      </p>
    `;
  } else if (tab === 'staff-register') {
    container.innerHTML = `
      <div class="mb-5">
        <h3 class="text-2xl font-extrabold text-slate-900">Registrasi Staf Baru</h3>
        <p class="text-sm text-slate-500 mt-1">Pendaftar baru otomatis masuk ke level <strong>Wali Kelas (Role 2)</strong>.</p>
      </div>
      <form onsubmit="handleStaffRegister(event)" class="space-y-3.5">
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Username / Nama Lengkap</label>
          <input id="reg-username" type="text" required placeholder="Contoh: Budi Santoso" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Email</label>
          <input id="reg-email" type="email" required placeholder="budi@sekolah.sch.id" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Password</label>
          <input id="reg-password" type="password" required minlength="6" placeholder="Minimal 6 karakter" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Konfirmasi Password</label>
          <input id="reg-confirm" type="password" required minlength="6" placeholder="Ulangi password" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 transition">
          Sign Me Up
        </button>
      </form>
      <p class="text-center text-sm text-slate-500 mt-5">
        Sudah punya akun? <button onclick="switchAuthTab('staff-login')" class="text-indigo-600 font-bold hover:underline">Sign In</button>
      </p>
    `;
  } else if (tab === 'staff-verify') {
    container.innerHTML = `
      <div class="mb-5">
        <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
          <i data-lucide="mail-check" class="w-6 h-6"></i>
        </div>
        <h3 class="text-2xl font-extrabold text-slate-900">Verifikasi Email</h3>
        <p class="text-sm text-slate-500 mt-1">Masukkan email yang Anda daftarkan untuk mengaktifkan akun.</p>
      </div>
      <form onsubmit="handleVerifyEmail(event)" class="space-y-4">
        <input id="verify-email-input" type="email" required placeholder="contoh@email.com" class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition">
          Verifikasi Email Sekarang
        </button>
      </form>
      <button onclick="switchAuthTab('staff-login')" class="w-full mt-4 text-sm text-slate-500 hover:text-indigo-600 font-semibold">← Kembali ke Login</button>
    `;
  } else if (tab === 'staff-forgot') {
    container.innerHTML = `
      <div class="mb-5">
        <h3 class="text-2xl font-extrabold text-slate-900">Reset Password</h3>
        <p class="text-sm text-slate-500 mt-1">Masukkan email akun Anda dan password baru.</p>
      </div>
      <form onsubmit="handleForgotPassword(event)" class="space-y-4">
        <input id="forgot-email" type="email" required placeholder="Email terdaftar" class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        <input id="forgot-newpass" type="password" required minlength="6" placeholder="Password baru (min 6 karakter)" class="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        <button type="submit" class="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition">
          Simpan Password Baru
        </button>
      </form>
      <button onclick="switchAuthTab('staff-login')" class="w-full mt-4 text-sm text-slate-500 hover:text-indigo-600 font-semibold">← Kembali ke Login</button>
    `;
  } else if (tab === 'student-login') {
    container.innerHTML = `
      <div class="mb-6">
        <h3 class="text-2xl font-extrabold text-slate-900">Hallo, Silahkan Login</h3>
        <p class="text-sm text-slate-500 mt-1">Silahkan login sebagai Siswa menggunakan NIS atau Email.</p>
      </div>
      <form onsubmit="handleStudentLogin(event)" class="space-y-4">
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">NIS atau Email</label>
          <div class="relative">
            <i data-lucide="user" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"></i>
            <input id="student-identifier" type="text" required placeholder="Contoh: 7939006491" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Password</label>
          <div class="relative">
            <i data-lucide="lock" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"></i>
            <input id="student-password" type="password" required placeholder="••••••" class="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none text-sm" />
          </div>
        </div>
        <button type="submit" class="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-bold text-sm shadow-lg shadow-blue-500/30 transition">
          Login Siswa
        </button>
      </form>

      <div class="mt-5 pt-4 border-t border-slate-100">
        <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">Akun Demo Siswa</p>
        <div class="grid grid-cols-2 gap-2">
          <button type="button" onclick="fillStudentDemo('7939006491', '123456')" class="px-3 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition">Citra Wahyuni</button>
          <button type="button" onclick="fillStudentDemo('4977568152', '123456')" class="px-3 py-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-xs font-bold transition">Lukman Hakim</button>
        </div>
      </div>

      <p class="text-center text-sm text-slate-500 mt-5">
        NIS belum terkait akun? <button onclick="switchAuthTab('student-link')" class="text-indigo-600 font-bold hover:underline">Kaitkan NIS dengan Akun</button>
      </p>
    `;
  } else if (tab === 'student-link') {
    container.innerHTML = `
      <div class="mb-5">
        <h3 class="text-2xl font-extrabold text-slate-900">Kaitkan NIS dengan Akun</h3>
        <p class="text-sm text-slate-500 mt-1">Aktivasi akun siswa (kolom <code>is_active = 1</code>) agar dapat login dan unduh kartu QR.</p>
      </div>
      <form onsubmit="handleStudentLink(event)" class="space-y-3.5">
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Nomor Induk Siswa (NIS)</label>
          <input id="link-nis" type="text" required placeholder="Contoh belum aktif: 6607822750" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Email Aktif</label>
          <input id="link-email" type="email" required placeholder="ellis@siswa.sch.id" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Buat Password</label>
          <input id="link-password" type="password" required minlength="6" placeholder="Minimal 6 karakter" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none text-sm" />
        </div>
        <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 transition">
          Kaitkan & Verifikasi Akun
        </button>
      </form>
      <p class="text-center text-sm text-slate-500 mt-5">
        Sudah aktif? <button onclick="switchAuthTab('student-login')" class="text-indigo-600 font-bold hover:underline">Login Siswa</button>
      </p>
    `;
  }

  lucide.createIcons({ nodes: [container] });
}

function fillStaffDemo(email, pass) {
  document.getElementById('staff-email').value = email;
  document.getElementById('staff-password').value = pass;
}

function fillStudentDemo(nis, pass) {
  document.getElementById('student-identifier').value = nis;
  document.getElementById('student-password').value = pass;
}

async function handleStaffLogin(e) {
  e.preventDefault();
  const email = document.getElementById('staff-email').value;
  const password = document.getElementById('staff-password').value;
  try {
    const res = await API.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    API.setStaffToken(res.token);
    showToast(`Selamat datang, ${res.user.username}!`, 'success');
    initStaffApp(res.user, res.menus);
  } catch (err) {
    showToast(err.message, 'error');
    if (err.data?.needVerification) {
      switchAuthTab('staff-verify');
      document.getElementById('verify-email-input').value = err.data.email;
    }
  }
}

async function handleStaffRegister(e) {
  e.preventDefault();
  const username = document.getElementById('reg-username').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const confirmPassword = document.getElementById('reg-confirm').value;
  try {
    const res = await API.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password, confirmPassword })
    });
    showToast(res.message, 'success');
    switchAuthTab('staff-verify');
    document.getElementById('verify-email-input').value = res.email;
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleVerifyEmail(e) {
  e.preventDefault();
  const email = document.getElementById('verify-email-input').value;
  try {
    const res = await API.request('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
    showToast(res.message, 'success');
    switchAuthTab('staff-login');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleForgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email').value;
  const newPassword = document.getElementById('forgot-newpass').value;
  try {
    const res = await API.request('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email, newPassword })
    });
    showToast(res.message, 'success');
    switchAuthTab('staff-login');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleStudentLogin(e) {
  e.preventDefault();
  const identifier = document.getElementById('student-identifier').value;
  const password = document.getElementById('student-password').value;
  try {
    const res = await API.request('/api/student/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password })
    });
    API.setStudentToken(res.token);
    showToast(`Halo ${res.student.nama}!`, 'success');
    initStudentApp();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleStudentLink(e) {
  e.preventDefault();
  const nis = document.getElementById('link-nis').value;
  const email = document.getElementById('link-email').value;
  const password = document.getElementById('link-password').value;
  try {
    const res = await API.request('/api/student/auth/link', {
      method: 'POST',
      body: JSON.stringify({ nis, email, password })
    });
    showToast(res.message, 'success');
    switchAuthTab('student-login');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
