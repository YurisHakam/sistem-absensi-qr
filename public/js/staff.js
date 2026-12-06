// Staff Dashboard & All Management Views
let staffState = {
  user: null,
  menus: [],
  activePage: 'dashboard',
  clockTimer: null
};

function initStaffApp(user, menus) {
  staffState.user = user;
  staffState.menus = menus;
  staffState.activePage = 'dashboard';
  renderStaffLayout();
  navigateStaffPage('dashboard');
}

function renderStaffLayout() {
  const root = document.getElementById('app-root');
  const u = staffState.user;

  root.innerHTML = `
    <div class="min-h-screen flex bg-slate-100">
      <!-- Mobile Overlay -->
      <div id="sidebar-overlay" onclick="toggleMobileSidebar(false)" class="fixed inset-0 bg-slate-900/50 z-30 hidden lg:hidden"></div>

      <!-- Sidebar -->
      <aside id="staff-sidebar" class="fixed lg:static inset-y-0 left-0 z-40 w-68 bg-white border-r border-slate-200/80 flex flex-col transform -translate-x-full lg:translate-x-0 transition-transform duration-200 shadow-xl lg:shadow-none" style="width: 268px;">
        <!-- Brand -->
        <div class="h-16 px-6 flex items-center justify-between border-b border-slate-100">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
              <i data-lucide="qr-code" class="w-5 h-5"></i>
            </div>
            <div>
              <span class="font-extrabold text-slate-900 text-base tracking-tight">PresentSiswa</span>
              <span class="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Absensi QR</span>
            </div>
          </div>
          <button onclick="toggleMobileSidebar(false)" class="lg:hidden p-1 text-slate-400 hover:text-slate-700">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
        </div>

        <!-- Dynamic Menu -->
        <nav id="staff-nav" class="flex-1 overflow-y-auto p-4 space-y-1.5"></nav>

        <!-- Sidebar Footer -->
        <div class="p-4 border-t border-slate-100 space-y-2">
          <button onclick="navigateTo('camera')" class="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs flex items-center justify-center gap-2 transition">
            <i data-lucide="camera" class="w-4 h-4"></i> Buka Kamera Absen
          </button>
          <button onclick="logoutStaff()" class="w-full py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs flex items-center justify-center gap-2 transition">
            <i data-lucide="log-out" class="w-4 h-4"></i> Keluar
          </button>
        </div>
      </aside>

      <!-- Main Area -->
      <div class="flex-1 flex flex-col min-w-0">
        <!-- Topbar -->
        <header class="h-16 bg-white border-b border-slate-200/80 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
          <div class="flex items-center gap-3">
            <button onclick="toggleMobileSidebar(true)" class="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100">
              <i data-lucide="menu" class="w-5 h-5"></i>
            </button>
            <h2 id="page-title" class="text-lg font-extrabold text-slate-800">Beranda</h2>
          </div>

          <div class="flex items-center gap-4">
            <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
              <i data-lucide="clock" class="w-3.5 h-3.5 text-indigo-600"></i>
              <span id="topbar-clock">--:--:--</span>
            </div>
            <div class="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div class="text-right hidden sm:block">
                <div class="text-sm font-bold text-slate-800 leading-tight">${escapeHtml(u.username)}</div>
                <div class="text-[11px] font-bold" style="color:${u.badge_color || '#4f46e5'}">${escapeHtml(u.role_name)}</div>
              </div>
              <div class="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-blue-500 text-white font-bold flex items-center justify-center shadow-sm">
                ${escapeHtml(u.username.charAt(0).toUpperCase())}
              </div>
            </div>
          </div>
        </header>

        <!-- Page Content -->
        <main id="staff-content" class="flex-1 p-4 lg:p-8 overflow-y-auto"></main>
      </div>
    </div>
  `;

  renderStaffSidebarNav();
  startTopbarClock();
  lucide.createIcons();
}

function renderStaffSidebarNav() {
  const nav = document.getElementById('staff-nav');
  if (!nav) return;

  nav.innerHTML = staffState.menus.map(m => {
    const hasSub = m.sub_menus && m.sub_menus.length > 0;
    const isParentActive = staffState.activePage === m.menu_key || (hasSub && m.sub_menus.some(s => s.sub_key === staffState.activePage));

    if (!hasSub) {
      return `
        <button onclick="navigateStaffPage('${m.menu_key}')" class="sidebar-link w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition ${staffState.activePage === m.menu_key ? 'active' : ''}">
          <i data-lucide="${m.icon || 'circle'}" class="w-4 h-4 text-slate-400"></i>
          <span>${escapeHtml(m.title)}</span>
        </button>
      `;
    }

    return `
      <div class="space-y-1">
        <button onclick="toggleSubmenuGroup('grp-${m.menu_key}')" class="sidebar-link w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition ${isParentActive ? 'bg-indigo-50/70 text-indigo-700' : ''}">
          <span class="flex items-center gap-3">
            <i data-lucide="${m.icon || 'folder'}" class="w-4 h-4 ${isParentActive ? 'text-indigo-600' : 'text-slate-400'}"></i>
            <span>${escapeHtml(m.title)}</span>
          </span>
          <i data-lucide="chevron-down" class="w-4 h-4 text-slate-400"></i>
        </button>
        <div id="grp-${m.menu_key}" class="pl-8 pr-2 space-y-1 ${isParentActive ? '' : 'hidden'}">
          ${m.sub_menus.map(sm => `
            <button onclick="navigateStaffPage('${sm.sub_key}')" class="sidebar-sublink w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/50 transition ${staffState.activePage === sm.sub_key ? 'active' : ''}">
              ${escapeHtml(sm.title)}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  lucide.createIcons({ nodes: [nav] });
}

function toggleSubmenuGroup(id) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden');
}

function toggleMobileSidebar(open) {
  const sb = document.getElementById('staff-sidebar');
  const ov = document.getElementById('sidebar-overlay');
  if (open) {
    sb.classList.remove('-translate-x-full');
    ov.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    ov.classList.add('hidden');
  }
}

function startTopbarClock() {
  if (staffState.clockTimer) clearInterval(staffState.clockTimer);
  const update = () => {
    const el = document.getElementById('topbar-clock');
    const dashClock = document.getElementById('dash-live-clock');
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour12: false });
    if (el) el.textContent = timeStr;
    if (dashClock) dashClock.textContent = timeStr;
  };
  update();
  staffState.clockTimer = setInterval(update, 1000);
}

function logoutStaff() {
  if (staffState.clockTimer) clearInterval(staffState.clockTimer);
  API.clearStaffToken();
  staffState.user = null;
  renderAuthPortal('staff-login');
}

async function navigateStaffPage(pageKey) {
  staffState.activePage = pageKey;
  renderStaffSidebarNav();
  toggleMobileSidebar(false);

  const titles = {
    dashboard: 'Beranda',
    menu_management: 'Kelola Menu & Hak Akses',
    atur_libur: 'Atur Jadwal Libur',
    data_absensi: 'Data Absensi Siswa',
    rekap_absen: 'Rekap Absen Bulanan',
    jam_absen: 'Mengatur Jam Absen',
    data_siswa: 'Data Seluruh Siswa',
    kelas_jurusan: 'Kelas & Jurusan',
    siswa_perkelas: 'Data Siswa Perkelas',
    data_izin: 'Data Izin Siswa',
    notif_wa: 'Notifikasi WhatsApp (Fonnte)',
    data_users_petugas: 'Data User Petugas / Staf',
    data_login_siswa: 'Data Login Siswa'
  };
  document.getElementById('page-title').textContent = titles[pageKey] || pageKey;

  const content = document.getElementById('staff-content');
  content.innerHTML = `<div class="flex items-center justify-center py-20"><div class="animate-spin w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full"></div></div>`;

  try {
    switch (pageKey) {
      case 'dashboard': await renderStaffDashboard(); break;
      case 'menu_management': await renderMenuManagement(); break;
      case 'atur_libur': await renderAturLibur(); break;
      case 'data_absensi': await renderDataAbsensi(); break;
      case 'rekap_absen': await renderRekapAbsen(); break;
      case 'jam_absen': await renderJamAbsen(); break;
      case 'data_siswa': await renderDataSiswa(); break;
      case 'kelas_jurusan': await renderKelasJurusan(); break;
      case 'siswa_perkelas': await renderSiswaPerkelas(); break;
      case 'data_izin': await renderDataIzin(); break;
      case 'notif_wa': await renderNotifWa(); break;
      case 'data_users_petugas': await renderUsersPetugas(); break;
      case 'data_login_siswa': await renderUsersSiswa(); break;
      default:
        content.innerHTML = `<div class="bg-white rounded-2xl p-8 text-center text-slate-500">Halaman <strong>${escapeHtml(pageKey)}</strong> siap dikustomisasi.</div>`;
    }
  } catch (err) {
    showToast(err.message, 'error');
    content.innerHTML = `<div class="bg-rose-50 border border-rose-200 text-rose-700 p-6 rounded-2xl">${escapeHtml(err.message)}</div>`;
  }
}

// ==========================================
// 1. BERANDA (DASHBOARD)
// ==========================================
async function renderStaffDashboard() {
  const data = await API.request('/api/dashboard');
  const todayFormatted = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Top Row: Clock + Permintaan Izin -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Hari Ini Card -->
        <div class="lg:col-span-4 bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between">
          <div>
            <div class="flex items-center gap-2 text-indigo-600 font-bold text-sm mb-3">
              <i data-lucide="calendar" class="w-4 h-4"></i> Hari ini
            </div>
            <div id="dash-live-clock" class="text-4xl font-extrabold text-slate-900 tracking-tight mb-1">--:--:--</div>
            <div class="text-sm text-slate-500 font-medium">${todayFormatted}</div>
          </div>
          <div class="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span class="text-slate-400 font-semibold">Status Kamera QR</span>
            <button onclick="navigateTo('camera')" class="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-bold hover:bg-emerald-100 transition">Buka Scanner →</button>
          </div>
        </div>

        <!-- Permintaan Izin Bulan Ini -->
        <div class="lg:col-span-8 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-slate-800 text-base">Permintaan Izin Bulan Ini</h3>
            <button onclick="navigateStaffPage('data_izin')" class="px-3.5 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">Lihat semua</button>
          </div>
          ${data.pendingLeaves.length === 0 ? `<p class="text-sm text-slate-400 py-6 text-center">Tidak ada pengajuan izin bulan ini.</p>` : `
            <div class="space-y-3">
              ${data.pendingLeaves.map(l => {
                const badgeCls = l.status === 'Menunggu Konfirmasi' ? 'bg-amber-100 text-amber-700' : l.status === 'Diterima' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700';
                return `
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 transition">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">${escapeHtml(l.student_name.charAt(0))}</div>
                      <div>
                        <div class="text-sm font-bold text-slate-800">${escapeHtml(l.student_name)} <span class="text-xs font-normal text-slate-500">(${escapeHtml(l.nama_kelas)})</span></div>
                        <div class="text-xs text-slate-500 truncate max-w-md">${escapeHtml(l.alasan)} — ${escapeHtml(l.keterangan || '-')}</div>
                      </div>
                    </div>
                    <span class="px-3 py-1 rounded-full text-[11px] font-bold self-start sm:self-center ${badgeCls}">${escapeHtml(l.status)}</span>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </div>

      <!-- 3 Gradient Stat Cards (Sesuai PDF Halaman 3) -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="rounded-2xl p-6 text-white bg-gradient-to-br from-blue-600 to-indigo-700 shadow-lg shadow-blue-500/20 flex items-center gap-5">
          <div class="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
            <i data-lucide="users" class="w-7 h-7"></i>
          </div>
          <div>
            <div class="text-sm font-semibold text-blue-100">Jumlah Siswa</div>
            <div class="text-3xl font-extrabold">${data.stats.totalSiswa}</div>
            <div class="text-xs text-blue-100/80 mt-0.5">Seluruh siswa aktif sekolah</div>
          </div>
        </div>

        <div class="rounded-2xl p-6 text-white bg-gradient-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-500/20 flex items-center gap-5">
          <div class="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
            <i data-lucide="user-check" class="w-7 h-7"></i>
          </div>
          <div>
            <div class="text-sm font-semibold text-amber-100">Jumlah Pengguna</div>
            <div class="text-3xl font-extrabold">${data.stats.totalPengguna}</div>
            <div class="text-xs text-amber-100/80 mt-0.5">Admin, Wali Kelas & Guru</div>
          </div>
        </div>

        <div class="rounded-2xl p-6 text-white bg-gradient-to-br from-purple-600 to-fuchsia-600 shadow-lg shadow-purple-500/20 flex items-center gap-5">
          <div class="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center">
            <i data-lucide="school" class="w-7 h-7"></i>
          </div>
          <div>
            <div class="text-sm font-semibold text-purple-100">Kelas & Jurusan</div>
            <div class="text-3xl font-extrabold">${data.stats.totalKelas} <span class="text-base font-normal">Kelas</span></div>
            <div class="text-xs text-purple-100/80 mt-0.5">Dari ${data.stats.totalJurusan} Jurusan tersedia</div>
          </div>
        </div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

// ==========================================
// 2. KELOLA MENU (MENU MANAGEMENT - C)
// ==========================================
async function renderMenuManagement() {
  const data = await API.request('/api/menu-management');
  const content = document.getElementById('staff-content');

  const hasMenuAcc = (roleId, menuId) => {
    const found = data.menuAccess.find(a => a.role_id === roleId && a.menu_id === menuId);
    return found && found.has_access === 1;
  };
  const hasSubAcc = (roleId, subId) => {
    const found = data.subAccess.find(a => a.role_id === roleId && a.sub_menu_id === subId);
    return found && found.has_access === 1;
  };

  content.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Main Menu Access Table -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 class="text-lg font-extrabold text-slate-800">Menu Access User</h3>
            <p class="text-xs text-slate-500">Atur hak akses menu utama untuk setiap level/role pengguna.</p>
          </div>
          <button onclick="openAddMenuModal()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 transition">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Menu
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
                <th class="py-3 px-4">Menu</th>
                ${data.roles.map(r => `<th class="py-3 px-4 text-center">${escapeHtml(r.name)}</th>`).join('')}
                <th class="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${data.menus.map(m => `
                <tr class="hover:bg-slate-50/70">
                  <td class="py-3.5 px-4">
                    <span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-bold">
                      <i data-lucide="${m.icon || 'circle'}" class="w-3.5 h-3.5"></i> ${escapeHtml(m.title)}
                    </span>
                  </td>
                  ${data.roles.map(r => `
                    <td class="py-3.5 px-4 text-center">
                      <label class="toggle-switch">
                        <input type="checkbox" ${hasMenuAcc(r.id, m.id) ? 'checked' : ''} onchange="toggleMenuAccess('menu', ${r.id}, ${m.id}, this.checked)" />
                        <span class="toggle-slider"></span>
                      </label>
                    </td>
                  `).join('')}
                  <td class="py-3.5 px-4 text-right space-x-2">
                    <button onclick="openSubMenuAccessModal(${m.id}, '${escapeHtml(m.title)}')" class="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition">Sub Menu</button>
                    ${m.id > 5 ? `<button onclick="deleteMenu(${m.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Sub Menu Access Full Matrix -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h3 class="text-lg font-extrabold text-slate-800">Sub Menu Access</h3>
            <p class="text-xs text-slate-500">Kontrol akses detail sub-menu pada setiap role.</p>
          </div>
          <button onclick="openAddSubMenuModal()" class="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-2 transition">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah Sub Menu
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
                <th class="py-3 px-4">Sub Menu</th>
                <th class="py-3 px-4">Parent Menu</th>
                ${data.roles.map(r => `<th class="py-3 px-4 text-center">${escapeHtml(r.name)}</th>`).join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${data.subMenus.map(sm => {
                const parent = data.menus.find(m => m.id === sm.menu_id);
                return `
                  <tr class="hover:bg-slate-50/70">
                    <td class="py-3 px-4 font-semibold text-slate-700">${escapeHtml(sm.title)}</td>
                    <td class="py-3 px-4 text-xs text-slate-500">${escapeHtml(parent ? parent.title : '-')}</td>
                    ${data.roles.map(r => `
                      <td class="py-3 px-4 text-center">
                        <label class="toggle-switch">
                          <input type="checkbox" ${hasSubAcc(r.id, sm.id) ? 'checked' : ''} onchange="toggleMenuAccess('submenu', ${r.id}, ${sm.id}, this.checked)" />
                          <span class="toggle-slider"></span>
                        </label>
                      </td>
                    `).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

async function toggleMenuAccess(type, roleId, targetId, checked) {
  try {
    const res = await API.request('/api/menu-management/access', {
      method: 'PUT',
      body: JSON.stringify({ type, role_id: roleId, target_id: targetId, has_access: checked })
    });
    staffState.menus = res.menus;
    renderStaffSidebarNav();
    showToast('Hak akses diperbarui!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
    renderMenuManagement();
  }
}

async function openSubMenuAccessModal(menuId, menuTitle) {
  const data = await API.request('/api/menu-management');
  const subs = data.subMenus.filter(s => s.menu_id === menuId);
  const hasSubAcc = (roleId, subId) => {
    const found = data.subAccess.find(a => a.role_id === roleId && a.sub_menu_id === subId);
    return found && found.has_access === 1;
  };

  if (subs.length === 0) {
    openModal(`Sub Menu: ${menuTitle}`, `<p class="text-sm text-slate-500">Menu ini belum memiliki sub menu.</p>`);
    return;
  }

  openModal(`Sub Menu Access — ${menuTitle}`, `
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase">
            <th class="py-2 text-left">Sub Menu</th>
            ${data.roles.map(r => `<th class="py-2 text-center">${escapeHtml(r.name)}</th>`).join('')}
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          ${subs.map(sm => `
            <tr>
              <td class="py-3 font-semibold text-slate-700">${escapeHtml(sm.title)}</td>
              ${data.roles.map(r => `
                <td class="py-3 text-center">
                  <label class="toggle-switch">
                    <input type="checkbox" ${hasSubAcc(r.id, sm.id) ? 'checked' : ''} onchange="toggleMenuAccess('submenu', ${r.id}, ${sm.id}, this.checked)" />
                    <span class="toggle-slider"></span>
                  </label>
                </td>
              `).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `, 'max-w-xl');
}

function openAddMenuModal() {
  openModal('Tambah Menu Baru', `
    <form onsubmit="submitAddMenu(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama Menu</label>
        <input id="new-menu-title" type="text" required placeholder="Contoh: Laporan" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Menu Key (unik)</label>
        <input id="new-menu-key" type="text" required placeholder="contoh: laporan" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Menu</button>
    </form>
  `);
}

async function submitAddMenu(e) {
  e.preventDefault();
  try {
    await API.request('/api/menu-management/menus', {
      method: 'POST',
      body: JSON.stringify({
        title: document.getElementById('new-menu-title').value,
        menu_key: document.getElementById('new-menu-key').value
      })
    });
    closeModal();
    showToast('Menu ditambahkan!', 'success');
    renderMenuManagement();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteMenu(id) {
  if (!confirm('Hapus menu ini?')) return;
  await API.request(`/api/menu-management/menus/${id}`, { method: 'DELETE' });
  showToast('Menu dihapus!', 'success');
  renderMenuManagement();
}

async function openAddSubMenuModal() {
  const data = await API.request('/api/menu-management');
  openModal('Tambah Sub Menu', `
    <form onsubmit="submitAddSubMenu(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Parent Menu</label>
        <select id="new-sub-parent" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          ${data.menus.map(m => `<option value="${m.id}">${escapeHtml(m.title)}</option>`).join('')}
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama Sub Menu</label>
        <input id="new-sub-title" type="text" required class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Sub Key (unik)</label>
        <input id="new-sub-key" type="text" required class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-purple-600 text-white font-bold text-sm">Simpan Sub Menu</button>
    </form>
  `);
}

async function submitAddSubMenu(e) {
  e.preventDefault();
  try {
    await API.request('/api/menu-management/submenus', {
      method: 'POST',
      body: JSON.stringify({
        menu_id: document.getElementById('new-sub-parent').value,
        title: document.getElementById('new-sub-title').value,
        sub_key: document.getElementById('new-sub-key').value
      })
    });
    closeModal();
    showToast('Sub menu ditambahkan!', 'success');
    renderMenuManagement();
  } catch (err) { showToast(err.message, 'error'); }
}

// ==========================================
// 3. ATUR JADWAL LIBUR (D.1)
// ==========================================
async function renderAturLibur() {
  const data = await API.request('/api/holidays');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
      <!-- Libur Nasional -->
      <div class="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex items-center justify-between mb-5">
          <div>
            <h3 class="text-lg font-extrabold text-slate-800">Libur Nasional</h3>
            <p class="text-xs text-slate-500">Daftar tanggal merah atau hari libur resmi sekolah.</p>
          </div>
          <button onclick="openHolidayModal()" class="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition">
            <i data-lucide="plus" class="w-4 h-4"></i> Tambah
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
                <th class="py-3 px-3">Tanggal</th>
                <th class="py-3 px-3">Keterangan</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${data.national.map(h => `
                <tr>
                  <td class="py-3 px-3 font-semibold text-slate-700">${escapeHtml(h.tanggal)}</td>
                  <td class="py-3 px-3">
                    <span class="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">${escapeHtml(h.keterangan)}</span>
                  </td>
                  <td class="py-3 px-3">
                    <span class="px-2.5 py-1 rounded-full text-xs font-bold ${h.status === 'Aktif' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}">${escapeHtml(h.status)}</span>
                  </td>
                  <td class="py-3 px-3 text-right space-x-1">
                    <button onclick="deleteNationalHoliday(${h.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Libur Weekend -->
      <div class="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-fit">
        <h3 class="text-lg font-extrabold text-slate-800 mb-1">Libur Weekend</h3>
        <p class="text-xs text-slate-500 mb-5">Aktifkan atau nonaktifkan hari libur akhir pekan.</p>
        <div class="space-y-4">
          ${data.weekend.map(w => `
            <div class="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
              <div class="flex items-center gap-3">
                <span class="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-700 font-bold text-xs">${escapeHtml(w.hari)}</span>
                <span class="text-xs font-semibold text-slate-500">${escapeHtml(w.status)}</span>
              </div>
              <label class="toggle-switch">
                <input type="checkbox" ${w.status === 'Aktif' ? 'checked' : ''} onchange="toggleWeekendHoliday(${w.id}, this.checked)" />
                <span class="toggle-slider"></span>
              </label>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

function openHolidayModal() {
  openModal('Tambah Libur Nasional', `
    <form onsubmit="submitNationalHoliday(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Tanggal</label>
        <input id="hol-date" type="date" required class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Keterangan</label>
        <input id="hol-desc" type="text" required placeholder="Contoh: Libur Hari Kemerdekaan" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Status</label>
        <select id="hol-status" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          <option value="Aktif">Aktif</option>
          <option value="Nonaktif">Nonaktif</option>
        </select>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Libur</button>
    </form>
  `);
}

async function submitNationalHoliday(e) {
  e.preventDefault();
  try {
    await API.request('/api/holidays/national', {
      method: 'POST',
      body: JSON.stringify({
        tanggal: document.getElementById('hol-date').value,
        keterangan: document.getElementById('hol-desc').value,
        status: document.getElementById('hol-status').value
      })
    });
    closeModal();
    showToast('Libur nasional ditambahkan!', 'success');
    renderAturLibur();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteNationalHoliday(id) {
  if (!confirm('Hapus tanggal libur ini?')) return;
  await API.request(`/api/holidays/national/${id}`, { method: 'DELETE' });
  showToast('Libur dihapus!', 'success');
  renderAturLibur();
}

async function toggleWeekendHoliday(id, checked) {
  await API.request(`/api/holidays/weekend/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ status: checked ? 'Aktif' : 'Nonaktif' })
  });
  showToast('Status libur weekend diperbarui!', 'success');
  renderAturLibur();
}

// ==========================================
// 4. DATA ABSENSI (D.2 - Cari & Update Keterangan)
// ==========================================
async function renderDataAbsensi() {
  const [kelasList, jurusanList] = await Promise.all([
    API.request('/api/kelas'),
    API.request('/api/jurusan')
  ]);

  const curMonth = getCurrentMonthStr();
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <!-- Filter Card -->
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 class="text-base font-extrabold text-slate-800 mb-4">Cari Absen Siswa</h3>
        <form onsubmit="searchAbsensi(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">NIS / Nama</label>
            <input id="abs-nis" type="text" placeholder="Contoh: 7939006491" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Kelas</label>
            <select id="abs-kelas" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">Semua Kelas</option>
              ${kelasList.map(k => `<option value="${k.id}">${escapeHtml(k.nama_kelas)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Jurusan</label>
            <select id="abs-jurusan" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">Semua Jurusan</option>
              ${jurusanList.map(j => `<option value="${j.id}">${escapeHtml(j.nama_jurusan)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Bulan</label>
            <input id="abs-month" type="month" value="${curMonth}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" class="py-2.5 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition">
            <i data-lucide="search" class="w-4 h-4"></i> Cari Absen
          </button>
        </form>
      </div>

      <!-- Result + Update Panel -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 overflow-x-auto">
          <h3 class="text-base font-extrabold text-slate-800 mb-4">Data Absen Siswa</h3>
          <div id="absensi-table-wrap"></div>
        </div>

        <div class="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-fit">
          <h3 class="text-base font-extrabold text-slate-800 mb-1">Pengabsenan / Validasi</h3>
          <p class="text-xs text-slate-500 mb-4">Update keterangan siswa (Bolos, Izin, Alpha, Terlambat, atau Absen Keluar).</p>
          <form onsubmit="submitUpdateAbsen(event)" class="space-y-3.5">
            <div>
              <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Siswa Terpilih</label>
              <select id="upd-student-id" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"></select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Tanggal</label>
              <input id="upd-tanggal" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Keterangan</label>
              <select id="upd-status" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
                <option value="Hadir">Hadir</option>
                <option value="Alpha">Alpha</option>
                <option value="Izin">Izin</option>
                <option value="Sakit">Sakit</option>
                <option value="Terlambat">Terlambat</option>
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jam Masuk</label>
                <input id="upd-masuk" type="time" step="1" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jam Keluar</label>
                <input id="upd-keluar" type="time" step="1" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Catatan</label>
              <input id="upd-ket" type="text" placeholder="Opsional..." class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition">
              <i data-lucide="check-square" class="w-4 h-4"></i> Absen / Update
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  lucide.createIcons({ nodes: [content] });
  await searchAbsensi();
}

async function searchAbsensi(e) {
  if (e) e.preventDefault();
  const nis = document.getElementById('abs-nis').value;
  const kelas = document.getElementById('abs-kelas').value;
  const jurusan = document.getElementById('abs-jurusan').value;
  const month = document.getElementById('abs-month').value;

  const qs = new URLSearchParams({ nis, kelas_id: kelas, jurusan_id: jurusan, month }).toString();
  const res = await API.request(`/api/attendance/search?${qs}`);

  // Populate update dropdown
  const sel = document.getElementById('upd-student-id');
  sel.innerHTML = res.students.map(s => `<option value="${s.id}">${escapeHtml(s.nis)} — ${escapeHtml(s.nama)} (${escapeHtml(s.nama_kelas)})</option>`).join('');

  const wrap = document.getElementById('absensi-table-wrap');
  if (res.students.length === 0) {
    wrap.innerHTML = `<p class="text-sm text-slate-400 text-center py-8">Tidak ada data siswa yang cocok.</p>`;
    return;
  }

  wrap.innerHTML = `
    <table class="w-full text-xs">
      <thead>
        <tr class="border-b border-slate-100 text-left font-bold text-slate-400 uppercase">
          <th class="py-3 px-2">NIS</th>
          <th class="py-3 px-2">Nama</th>
          <th class="py-3 px-2">Kelas</th>
          <th class="py-3 px-2">Riwayat Bulan ${escapeHtml(res.month)}</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${res.students.map(s => `
          <tr class="hover:bg-slate-50 cursor-pointer" onclick="document.getElementById('upd-student-id').value='${s.id}'">
            <td class="py-3 px-2 font-mono font-semibold text-indigo-600">${escapeHtml(s.nis)}</td>
            <td class="py-3 px-2 font-bold text-slate-800">${escapeHtml(s.nama)}</td>
            <td class="py-3 px-2 text-slate-500">${escapeHtml(s.nama_kelas)}</td>
            <td class="py-3 px-2">
              <div class="flex flex-wrap gap-1.5">
                ${s.logs.length === 0 ? '<span class="text-slate-400 italic">Belum ada log</span>' : s.logs.map(l => {
                  const code = l.status.charAt(0);
                  const d = l.tanggal.split('-')[2];
                  return `<span title="${l.tanggal}: ${l.status} (${l.jam_masuk || '-'} / ${l.jam_keluar || '-'})" class="rekap-cell rekap-${code}">${d}:${code}</span>`;
                }).join('')}
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function submitUpdateAbsen(e) {
  e.preventDefault();
  try {
    await API.request('/api/attendance/update', {
      method: 'POST',
      body: JSON.stringify({
        student_id: document.getElementById('upd-student-id').value,
        tanggal: document.getElementById('upd-tanggal').value,
        status: document.getElementById('upd-status').value,
        jam_masuk: document.getElementById('upd-masuk').value || null,
        jam_keluar: document.getElementById('upd-keluar').value || null,
        keterangan: document.getElementById('upd-ket').value
      })
    });
    showToast('Keterangan absen berhasil diupdate!', 'success');
    await searchAbsensi();
  } catch (err) { showToast(err.message, 'error'); }
}

// ==========================================
// 5. REKAP ABSEN (D.3 + Export CSV)
// ==========================================
let latestRekapData = null;

async function renderRekapAbsen() {
  const [kelasList, jurusanList] = await Promise.all([
    API.request('/api/kelas'),
    API.request('/api/jurusan')
  ]);
  const curMonth = getCurrentMonthStr();
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 class="text-base font-extrabold text-slate-800 mb-4">Filter Rekap Absen</h3>
        <form onsubmit="loadRekapAbsen(event)" class="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Kelas</label>
            <select id="rek-kelas" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">Semua Kelas</option>
              ${kelasList.map(k => `<option value="${k.id}">${escapeHtml(k.nama_kelas)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Jurusan</label>
            <select id="rek-jurusan" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">Semua Jurusan</option>
              ${jurusanList.map(j => `<option value="${j.id}">${escapeHtml(j.nama_jurusan)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Bulan</label>
            <input id="rek-month" type="month" value="${curMonth}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" class="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition">
            Rekap
          </button>
        </form>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 id="rekap-heading" class="text-base font-extrabold text-slate-800">Data Absen Siswa</h3>
          <button onclick="downloadRekapCSV()" class="px-4 py-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white text-xs font-bold inline-flex items-center gap-2 transition">
            <i data-lucide="download" class="w-4 h-4"></i> Download Rekapan (CSV)
          </button>
        </div>
        <div id="rekap-table-wrap" class="overflow-x-auto"></div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
  await loadRekapAbsen();
}

async function loadRekapAbsen(e) {
  if (e) e.preventDefault();
  const kelas = document.getElementById('rek-kelas').value;
  const jurusan = document.getElementById('rek-jurusan').value;
  const month = document.getElementById('rek-month').value;
  const qs = new URLSearchParams({ kelas_id: kelas, jurusan_id: jurusan, month }).toString();
  const res = await API.request(`/api/attendance/rekap?${qs}`);
  latestRekapData = res;

  document.getElementById('rekap-heading').textContent = `Data Absen Bulan ${res.month}`;
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const wrap = document.getElementById('rekap-table-wrap');

  wrap.innerHTML = `
    <table class="w-full text-xs border-collapse">
      <thead>
        <tr class="border-b border-slate-200 text-slate-400 uppercase font-bold">
          <th class="py-2.5 px-2 text-left sticky left-0 bg-white">NIS</th>
          <th class="py-2.5 px-2 text-left sticky left-20 bg-white min-w-[140px]">Nama</th>
          <th class="py-2.5 px-2 text-left">Kelas</th>
          ${days.map(d => `<th class="py-2.5 px-1 text-center">${d}</th>`).join('')}
          <th class="py-2.5 px-2 text-center bg-emerald-50 text-emerald-700">H</th>
          <th class="py-2.5 px-2 text-center bg-amber-50 text-amber-700">T</th>
          <th class="py-2.5 px-2 text-center bg-blue-50 text-blue-700">I</th>
          <th class="py-2.5 px-2 text-center bg-purple-50 text-purple-700">S</th>
          <th class="py-2.5 px-2 text-center bg-rose-50 text-rose-700">A</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${res.data.map(st => `
          <tr class="hover:bg-slate-50">
            <td class="py-2 px-2 font-mono text-slate-500 sticky left-0 bg-white">${escapeHtml(st.nis)}</td>
            <td class="py-2 px-2 font-bold text-slate-800 sticky left-20 bg-white">${escapeHtml(st.nama)}</td>
            <td class="py-2 px-2 text-slate-500 whitespace-nowrap">${escapeHtml(st.nama_kelas)}</td>
            ${days.map(d => {
              const log = st.dayMap[d];
              if (!log) return `<td class="py-2 px-1 text-center text-slate-300">-</td>`;
              const c = log.status.charAt(0);
              return `<td class="py-2 px-1 text-center"><span class="rekap-cell rekap-${c}">${c}</span></td>`;
            }).join('')}
            <td class="py-2 px-2 text-center font-bold text-emerald-700 bg-emerald-50/40">${st.summary.Hadir}</td>
            <td class="py-2 px-2 text-center font-bold text-amber-700 bg-amber-50/40">${st.summary.Terlambat}</td>
            <td class="py-2 px-2 text-center font-bold text-blue-700 bg-blue-50/40">${st.summary.Izin}</td>
            <td class="py-2 px-2 text-center font-bold text-purple-700 bg-purple-50/40">${st.summary.Sakit}</td>
            <td class="py-2 px-2 text-center font-bold text-rose-700 bg-rose-50/40">${st.summary.Alpha}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function downloadRekapCSV() {
  if (!latestRekapData || latestRekapData.data.length === 0) {
    showToast('Tidak ada data untuk diunduh.', 'warning');
    return;
  }
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const headers = ['NIS', 'Nama', 'Kelas', 'Jurusan', ...days.map(d => `Tgl ${d}`), 'Hadir', 'Terlambat', 'Izin', 'Sakit', 'Alpha'];
  const rows = latestRekapData.data.map(st => [
    st.nis,
    `"${st.nama}"`,
    `"${st.nama_kelas}"`,
    `"${st.nama_jurusan}"`,
    ...days.map(d => st.dayMap[d] ? st.dayMap[d].status.charAt(0) : '-'),
    st.summary.Hadir,
    st.summary.Terlambat,
    st.summary.Izin,
    st.summary.Sakit,
    st.summary.Alpha
  ]);
  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Rekap_Absen_${latestRekapData.month}.csv`;
  link.click();
  showToast('Rekapan absen berhasil diunduh!', 'success');
}

// ==========================================
// 6. JAM ABSEN (D.4)
// ==========================================
async function renderJamAbsen() {
  const hours = await API.request('/api/attendance-hours');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-fade-in">
      <div class="mb-5">
        <h3 class="text-lg font-extrabold text-slate-800">Mengatur Jam Absen</h3>
        <p class="text-xs text-slate-500">Kamera absensi QR akan aktif otomatis sesuai jadwal jam yang ditentukan di bawah ini.</p>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
              <th class="py-3 px-4">No</th>
              <th class="py-3 px-4">Tipe</th>
              <th class="py-3 px-4">Mulai</th>
              <th class="py-3 px-4">Selesai</th>
              <th class="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${hours.map((h, i) => {
              const badge = h.tipe === 'Masuk' ? 'bg-emerald-100 text-emerald-700' : h.tipe === 'Terlambat' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700';
              return `
                <tr>
                  <td class="py-4 px-4 font-semibold text-slate-500">${i + 1}</td>
                  <td class="py-4 px-4"><span class="px-3 py-1 rounded-full text-xs font-bold ${badge}">${escapeHtml(h.tipe)}</span></td>
                  <td class="py-4 px-4 font-mono font-bold text-slate-700">${escapeHtml(h.mulai)}</td>
                  <td class="py-4 px-4 font-mono font-bold text-slate-700">${escapeHtml(h.selesai)}</td>
                  <td class="py-4 px-4 text-right">
                    <button onclick="openEditHourModal(${h.id}, '${escapeHtml(h.tipe)}', '${escapeHtml(h.mulai)}', '${escapeHtml(h.selesai)}')" class="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition">Edit Jam</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openEditHourModal(id, tipe, mulai, selesai) {
  openModal(`Edit Jam Absen — ${tipe}`, `
    <form onsubmit="submitEditHour(event, ${id})" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jam Mulai</label>
        <input id="hr-mulai" type="time" step="1" required value="${mulai}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jam Selesai</label>
        <input id="hr-selesai" type="time" step="1" required value="${selesai}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Perubahan</button>
    </form>
  `);
}

async function submitEditHour(e, id) {
  e.preventDefault();
  let mulai = document.getElementById('hr-mulai').value;
  let selesai = document.getElementById('hr-selesai').value;
  if (mulai.length === 5) mulai += ':00';
  if (selesai.length === 5) selesai += ':00';
  await API.request(`/api/attendance-hours/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ mulai, selesai })
  });
  closeModal();
  showToast('Jam absen berhasil diperbarui!', 'success');
  renderJamAbsen();
}

// ==========================================
// 7. DATA SELURUH SISWA (E.1)
// ==========================================
async function renderDataSiswa(search = '') {
  const [students, kelasList] = await Promise.all([
    API.request(`/api/students?search=${encodeURIComponent(search)}`),
    API.request('/api/kelas')
  ]);
  window._cachedKelas = kelasList;
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-fade-in">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div class="relative w-full sm:w-72">
          <i data-lucide="search" class="w-4 h-4 text-slate-400 absolute left-3.5 top-3"></i>
          <input id="student-search-input" type="text" value="${escapeHtml(search)}" placeholder="Cari NIS, Nama, atau Kelas..." onkeydown="if(event.key==='Enter') renderDataSiswa(this.value)" class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
        </div>
        <button onclick="openStudentModal()" class="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center gap-2 transition">
          <i data-lucide="plus" class="w-4 h-4"></i> Tambah Siswa
        </button>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
              <th class="py-3 px-3">No</th>
              <th class="py-3 px-3">NIS</th>
              <th class="py-3 px-3">Nama</th>
              <th class="py-3 px-3">L/P</th>
              <th class="py-3 px-3">Kelas</th>
              <th class="py-3 px-3">Alamat</th>
              <th class="py-3 px-3">Nomor HP</th>
              <th class="py-3 px-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${students.map((s, idx) => `
              <tr class="hover:bg-slate-50">
                <td class="py-3 px-3 text-slate-400">${idx + 1}</td>
                <td class="py-3 px-3 font-mono font-semibold text-indigo-600">${escapeHtml(s.nis)}</td>
                <td class="py-3 px-3 font-bold text-slate-800">${escapeHtml(s.nama)}</td>
                <td class="py-3 px-3 text-xs">${escapeHtml(s.jenis_kelamin)}</td>
                <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">${escapeHtml(s.nama_kelas)}</span></td>
                <td class="py-3 px-3 text-xs text-slate-500 max-w-[180px] truncate">${escapeHtml(s.alamat)}</td>
                <td class="py-3 px-3 text-xs text-slate-600">${escapeHtml(s.no_hp)}</td>
                <td class="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                  <button onclick='openStudentModal(${JSON.stringify(s).replace(/'/g, "&#39;")})' class="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                  <button onclick="deleteStudent(${s.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

function openStudentModal(st = null) {
  const kelasOpts = (window._cachedKelas || []).map(k => `<option value="${k.id}" ${st && st.kelas_id === k.id ? 'selected' : ''}>${escapeHtml(k.nama_kelas)}</option>`).join('');
  openModal(st ? 'Edit Data Siswa' : 'Tambah Siswa Baru', `
    <form onsubmit="submitStudentForm(event, ${st ? st.id : 'null'})" class="space-y-3.5">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-600 uppercase mb-1">NIS</label>
          <input id="st-nis" type="text" required value="${st ? escapeHtml(st.nis) : ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Kelas</label>
          <select id="st-kelas" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm">${kelasOpts}</select>
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama Lengkap</label>
        <input id="st-nama" type="text" required value="${st ? escapeHtml(st.nama) : ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jenis Kelamin</label>
          <select id="st-jk" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm">
            <option value="Laki-laki" ${st && st.jenis_kelamin === 'Laki-laki' ? 'selected' : ''}>Laki-laki</option>
            <option value="Perempuan" ${st && st.jenis_kelamin === 'Perempuan' ? 'selected' : ''}>Perempuan</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Tanggal Lahir</label>
          <input id="st-tgl" type="date" value="${st ? escapeHtml(st.tanggal_lahir) : ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nomor HP</label>
        <input id="st-hp" type="text" value="${st ? escapeHtml(st.no_hp) : ''}" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Alamat</label>
        <textarea id="st-alamat" rows="2" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm">${st ? escapeHtml(st.alamat) : ''}</textarea>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Data</button>
    </form>
  `);
}

async function submitStudentForm(e, id) {
  e.preventDefault();
  const payload = {
    nis: document.getElementById('st-nis').value,
    nama: document.getElementById('st-nama').value,
    jenis_kelamin: document.getElementById('st-jk').value,
    kelas_id: document.getElementById('st-kelas').value,
    tanggal_lahir: document.getElementById('st-tgl').value,
    no_hp: document.getElementById('st-hp').value,
    alamat: document.getElementById('st-alamat').value
  };
  try {
    if (id) {
      await API.request(`/api/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Data siswa diperbarui!', 'success');
    } else {
      await API.request('/api/students', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Siswa baru ditambahkan!', 'success');
    }
    closeModal();
    renderDataSiswa();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteStudent(id) {
  if (!confirm('Hapus data siswa ini?')) return;
  await API.request(`/api/students/${id}`, { method: 'DELETE' });
  showToast('Siswa dihapus!', 'success');
  renderDataSiswa();
}

// ==========================================
// 8. KELAS & JURUSAN (E.2 - Vertical Nav Pill)
// ==========================================
async function renderKelasJurusan(activeTab = 'kelas') {
  const [kelasList, jurusanList] = await Promise.all([
    API.request('/api/kelas'),
    API.request('/api/jurusan')
  ]);
  window._cachedJurusan = jurusanList;
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
      <!-- Vertical Nav Pill -->
      <div class="lg:col-span-3">
        <div class="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-2">
          <div class="text-xs font-bold text-slate-400 uppercase px-2 mb-2">Pilih Data</div>
          <button onclick="renderKelasJurusan('kelas')" class="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition ${activeTab === 'kelas' ? 'bg-indigo-900 text-white shadow' : 'text-slate-600 hover:bg-slate-50'}">Kelas</button>
          <button onclick="renderKelasJurusan('jurusan')" class="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold transition ${activeTab === 'jurusan' ? 'bg-indigo-900 text-white shadow' : 'text-slate-600 hover:bg-slate-50'}">Jurusan</button>
        </div>
      </div>

      <!-- Data Table -->
      <div class="lg:col-span-9 bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        ${activeTab === 'kelas' ? `
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-lg font-extrabold text-slate-800">Data Kelas</h3>
            <button onclick="openKelasModal()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="plus" class="w-4 h-4"></i> Tambah Kelas
            </button>
          </div>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
                <th class="py-3 px-3">Nama Kelas</th>
                <th class="py-3 px-3">Tingkat</th>
                <th class="py-3 px-3">Jurusan</th>
                <th class="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${kelasList.map(k => `
                <tr>
                  <td class="py-3 px-3 font-bold text-slate-800">${escapeHtml(k.nama_kelas)}</td>
                  <td class="py-3 px-3">${escapeHtml(k.tingkat)}</td>
                  <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold">${escapeHtml(k.nama_jurusan)}</span></td>
                  <td class="py-3 px-3 text-right space-x-1">
                    <button onclick="deleteKelas(${k.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : `
          <div class="flex items-center justify-between mb-5">
            <h3 class="text-lg font-extrabold text-slate-800">Data Jurusan</h3>
            <button onclick="openJurusanModal()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <i data-lucide="plus" class="w-4 h-4"></i> Tambah Jurusan
            </button>
          </div>
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
                <th class="py-3 px-3">ID Jurusan</th>
                <th class="py-3 px-3">Jurusan</th>
                <th class="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${jurusanList.map(j => `
                <tr>
                  <td class="py-3 px-3 font-mono text-slate-500">${j.id}</td>
                  <td class="py-3 px-3 font-bold text-slate-800">${escapeHtml(j.nama_jurusan)}</td>
                  <td class="py-3 px-3 text-right">
                    <button onclick="deleteJurusan(${j.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

function openKelasModal() {
  const jurOpts = (window._cachedJurusan || []).map(j => `<option value="${j.id}">${escapeHtml(j.nama_jurusan)}</option>`).join('');
  openModal('Tambah Kelas', `
    <form onsubmit="submitKelas(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama Kelas</label>
        <input id="kl-nama" type="text" required placeholder="Contoh: X IPA 2" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Tingkat</label>
        <select id="kl-tingkat" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          <option value="X">X</option><option value="XI">XI</option><option value="XII">XII</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Jurusan</label>
        <select id="kl-jur" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">${jurOpts}</select>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">Simpan Kelas</button>
    </form>
  `);
}

async function submitKelas(e) {
  e.preventDefault();
  await API.request('/api/kelas', {
    method: 'POST',
    body: JSON.stringify({
      nama_kelas: document.getElementById('kl-nama').value,
      tingkat: document.getElementById('kl-tingkat').value,
      jurusan_id: document.getElementById('kl-jur').value
    })
  });
  closeModal();
  showToast('Kelas ditambahkan!', 'success');
  renderKelasJurusan('kelas');
}

async function deleteKelas(id) {
  try {
    await API.request(`/api/kelas/${id}`, { method: 'DELETE' });
    showToast('Kelas dihapus!', 'success');
    renderKelasJurusan('kelas');
  } catch (err) { showToast(err.message, 'error'); }
}

function openJurusanModal() {
  openModal('Tambah Jurusan', `
    <form onsubmit="submitJurusan(event)" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama Jurusan</label>
        <input id="jur-nama" type="text" required placeholder="Contoh: Bahasa" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">Simpan Jurusan</button>
    </form>
  `);
}

async function submitJurusan(e) {
  e.preventDefault();
  await API.request('/api/jurusan', {
    method: 'POST',
    body: JSON.stringify({ nama_jurusan: document.getElementById('jur-nama').value })
  });
  closeModal();
  showToast('Jurusan ditambahkan!', 'success');
  renderKelasJurusan('jurusan');
}

async function deleteJurusan(id) {
  try {
    await API.request(`/api/jurusan/${id}`, { method: 'DELETE' });
    showToast('Jurusan dihapus!', 'success');
    renderKelasJurusan('jurusan');
  } catch (err) { showToast(err.message, 'error'); }
}

// ==========================================
// 9. SISWA PERKELAS (E.3)
// ==========================================
async function renderSiswaPerkelas() {
  const rows = await API.request('/api/students/perkelas');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-fade-in">
      <h3 class="text-lg font-extrabold text-slate-800 mb-5">Jumlah Siswa Perkelas & Jurusan</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        ${rows.map(r => `
          <div class="rounded-2xl p-5 text-white bg-gradient-to-br from-indigo-900 to-blue-700 shadow-lg shadow-indigo-900/20 flex items-center gap-4">
            <div class="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <i data-lucide="users" class="w-6 h-6 text-cyan-300"></i>
            </div>
            <div>
              <div class="text-xs font-bold text-blue-200 uppercase">${escapeHtml(r.nama_kelas)}</div>
              <div class="text-2xl font-extrabold my-0.5">${r.total_siswa}</div>
              <div class="text-[11px] text-blue-100/80">Total siswa (${escapeHtml(r.nama_jurusan)})</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

// ==========================================
// 10. DATA IZIN (E.4 - Filter & Approve/Reject)
// ==========================================
async function renderDataIzin() {
  const kelasList = await API.request('/api/kelas');
  const curMonth = getCurrentMonthStr();
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="space-y-6 animate-fade-in">
      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 class="text-base font-extrabold text-slate-800 mb-4">Cari Izin Siswa</h3>
        <form onsubmit="loadDataIzin(event)" class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Kelas</label>
            <select id="izin-kelas" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
              <option value="">Semua Kelas</option>
              ${kelasList.map(k => `<option value="${k.id}">${escapeHtml(k.nama_kelas)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-500 uppercase mb-1">Bulan</label>
            <input id="izin-month" type="month" value="${curMonth}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <button type="submit" class="py-2.5 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2">
            <i data-lucide="search" class="w-4 h-4"></i> Cari Izin
          </button>
        </form>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h3 class="text-base font-extrabold text-slate-800 mb-4">Daftar Pengajuan Izin Siswa</h3>
        <div id="izin-table-wrap" class="overflow-x-auto"></div>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
  await loadDataIzin();
}

async function loadDataIzin(e) {
  if (e) e.preventDefault();
  const kelas = document.getElementById('izin-kelas').value;
  const month = document.getElementById('izin-month').value;
  const rows = await API.request(`/api/izin?kelas_id=${kelas}&month=${month}`);
  const wrap = document.getElementById('izin-table-wrap');

  if (rows.length === 0) {
    wrap.innerHTML = `<p class="text-sm text-slate-400 text-center py-8">Belum ada data izin untuk filter ini.</p>`;
    return;
  }

  wrap.innerHTML = `
    <table class="w-full text-sm">
      <thead>
        <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
          <th class="py-3 px-3">Nama</th>
          <th class="py-3 px-3">Tanggal</th>
          <th class="py-3 px-3">Alasan</th>
          <th class="py-3 px-3">Status</th>
          <th class="py-3 px-3 text-right">Aksi</th>
        </tr>
      </thead>
      <tbody class="divide-y divide-slate-100">
        ${rows.map(r => {
          const stCls = r.status === 'Menunggu Konfirmasi' ? 'bg-amber-400 text-slate-900' : r.status === 'Diterima' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white';
          return `
            <tr>
              <td class="py-3 px-3">
                <div class="font-bold text-slate-800">${escapeHtml(r.student_name)}</div>
                <div class="text-xs text-slate-500">${escapeHtml(r.nama_kelas)}</div>
              </td>
              <td class="py-3 px-3 text-slate-600">${formatDateID(r.tanggal)}</td>
              <td class="py-3 px-3"><span class="px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-bold">${escapeHtml(r.alasan)}</span></td>
              <td class="py-3 px-3"><span class="px-3 py-1 rounded-full text-xs font-bold ${stCls}">${escapeHtml(r.status)}</span></td>
              <td class="py-3 px-3 text-right">
                <button onclick='openIzinDetailModal(${JSON.stringify(r).replace(/'/g, "&#39;")})' class="px-3.5 py-1.5 rounded-full bg-indigo-900 hover:bg-indigo-800 text-white text-xs font-bold">Lihat Detail</button>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function openIzinDetailModal(r) {
  openModal('Konfirmasi Izin (Approve Perizinan)', `
    <div class="space-y-4">
      <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
        <div class="text-xs text-slate-400 font-bold uppercase">Siswa</div>
        <div class="text-base font-extrabold text-slate-800">${escapeHtml(r.student_name)} (${escapeHtml(r.nama_kelas)})</div>
        <div class="text-xs text-slate-500 mt-1">${formatDateID(r.tanggal)} • <strong>${escapeHtml(r.alasan)}</strong></div>
      </div>

      <div>
        <div class="text-xs font-bold text-slate-500 uppercase mb-1.5">Bukti</div>
        ${r.bukti_url ? `<img src="${escapeHtml(r.bukti_url)}" class="max-h-56 rounded-xl border border-slate-200 object-contain" />` : `<div class="p-4 rounded-xl bg-slate-50 text-xs text-slate-400 italic text-center">Tidak ada lampiran gambar bukti</div>`}
      </div>

      <div>
        <div class="text-xs font-bold text-slate-500 uppercase mb-1">Keterangan</div>
        <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">${escapeHtml(r.keterangan || '-')}</div>
      </div>

      <div class="flex items-center gap-3 pt-2">
        <button onclick="processIzin(${r.id}, 'Diterima')" class="flex-1 py-2.5 rounded-xl bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-sm transition">Izinkan</button>
        <button onclick="processIzin(${r.id}, 'Ditolak')" class="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm transition">Tolak</button>
      </div>
    </div>
  `);
}

async function processIzin(id, status) {
  await API.request(`/api/izin/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status })
  });
  closeModal();
  showToast(`Izin berhasil ${status.toLowerCase()}!`, 'success');
  loadDataIzin();
}

// ==========================================
// 11. USERS MANAGEMENT (F)
// ==========================================
async function renderUsersPetugas() {
  const users = await API.request('/api/users/staff');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-fade-in">
      <div class="mb-5">
        <h3 class="text-lg font-extrabold text-slate-800">Data User Petugas / Staf</h3>
        <p class="text-xs text-slate-500">Atur level (Administrator, Wali Kelas, Guru) dan status aktif akun staf.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
              <th class="py-3 px-3">Nama</th>
              <th class="py-3 px-3">Email</th>
              <th class="py-3 px-3">Level</th>
              <th class="py-3 px-3">Status Akun</th>
              <th class="py-3 px-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${users.map(u => `
              <tr>
                <td class="py-3.5 px-3 font-bold text-slate-800">${escapeHtml(u.username)}</td>
                <td class="py-3.5 px-3 text-slate-600">${escapeHtml(u.email)}</td>
                <td class="py-3.5 px-3">
                  <span class="px-3 py-1 rounded-full text-white text-xs font-bold" style="background:${u.badge_color || '#4f46e5'}">${escapeHtml(u.role_name)}</span>
                </td>
                <td class="py-3.5 px-3">
                  <span class="px-2.5 py-1 rounded-full text-xs font-bold ${u.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${u.is_active ? 'Aktif' : 'Nonaktif'}</span>
                </td>
                <td class="py-3.5 px-3 text-right space-x-1">
                  <button onclick='openEditStaffUser(${JSON.stringify(u).replace(/'/g, "&#39;")})' class="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100"><i data-lucide="pencil" class="w-4 h-4"></i></button>
                  <button onclick="deleteStaffUser(${u.id})" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

function openEditStaffUser(u) {
  openModal('Edit User Petugas', `
    <form onsubmit="submitEditStaffUser(event, ${u.id})" class="space-y-4">
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nama</label>
        <input id="eu-name" type="text" required value="${escapeHtml(u.username)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Level / Role</label>
        <select id="eu-role" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          <option value="1" ${u.role_id === 1 ? 'selected' : ''}>Administrator (Role 1)</option>
          <option value="2" ${u.role_id === 2 ? 'selected' : ''}>Wali Kelas (Role 2)</option>
          <option value="3" ${u.role_id === 3 ? 'selected' : ''}>Guru (Role 3)</option>
        </select>
      </div>
      <div>
        <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Status Akun</label>
        <select id="eu-active" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
          <option value="1" ${u.is_active ? 'selected' : ''}>Aktif</option>
          <option value="0" ${!u.is_active ? 'selected' : ''}>Nonaktif</option>
        </select>
      </div>
      <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-sm">Simpan Perubahan</button>
    </form>
  `);
}

async function submitEditStaffUser(e, id) {
  e.preventDefault();
  try {
    await API.request(`/api/users/staff/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        username: document.getElementById('eu-name').value,
        role_id: Number(document.getElementById('eu-role').value),
        is_active: document.getElementById('eu-active').value === '1'
      })
    });
    closeModal();
    showToast('User petugas diperbarui!', 'success');
    renderUsersPetugas();
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteStaffUser(id) {
  if (!confirm('Hapus user ini?')) return;
  try {
    await API.request(`/api/users/staff/${id}`, { method: 'DELETE' });
    showToast('User dihapus!', 'success');
    renderUsersPetugas();
  } catch (err) { showToast(err.message, 'error'); }
}

async function renderUsersSiswa() {
  const rows = await API.request('/api/users/students');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 animate-fade-in">
      <div class="mb-5">
        <h3 class="text-lg font-extrabold text-slate-800">User Log Siswa (Data Login Siswa)</h3>
        <p class="text-xs text-slate-500">Status <code>is_active = 1</code> menandakan siswa sudah mengaitkan NIS dengan email.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-slate-100 text-left text-xs font-bold text-slate-400 uppercase">
              <th class="py-3 px-3">ID</th>
              <th class="py-3 px-3">NIS Siswa</th>
              <th class="py-3 px-3">Nama Siswa</th>
              <th class="py-3 px-3">Email</th>
              <th class="py-3 px-3 text-center">is_active</th>
              <th class="py-3 px-3">Kode Unik QR</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${rows.map(r => `
              <tr>
                <td class="py-3 px-3 text-slate-400">${r.id}</td>
                <td class="py-3 px-3"><span class="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-xs font-bold">${escapeHtml(r.nis)}</span></td>
                <td class="py-3 px-3 font-bold text-slate-800">${escapeHtml(r.nama)}</td>
                <td class="py-3 px-3 text-slate-600 text-xs">${escapeHtml(r.email || 'Belum ditautkan')}</td>
                <td class="py-3 px-3 text-center">
                  <label class="toggle-switch">
                    <input type="checkbox" ${r.is_active ? 'checked' : ''} onchange="toggleStudentActive(${r.id}, this.checked)" />
                    <span class="toggle-slider"></span>
                  </label>
                </td>
                <td class="py-3 px-3 font-mono text-xs text-slate-500">${escapeHtml(r.kode_unik)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function toggleStudentActive(id, checked) {
  await API.request(`/api/users/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ is_active: checked })
  });
  showToast('Status aktif akun siswa diperbarui!', 'success');
}

// ==========================================
// 12. NOTIFIKASI WHATSAPP (FONNTE)
// ==========================================
async function renderNotifWa() {
  const s = await API.request('/api/wa/settings');
  const content = document.getElementById('staff-content');

  content.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
      <!-- Form Pengaturan Fonnte -->
      <div class="lg:col-span-7 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div class="flex items-center gap-3 mb-5">
          <div class="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <i data-lucide="message-circle" class="w-6 h-6"></i>
          </div>
          <div>
            <h3 class="text-lg font-extrabold text-slate-800">Pengaturan WhatsApp Gateway (Fonnte)</h3>
            <p class="text-xs text-slate-500">Kirim notifikasi otomatis saat siswa absen QR atau izin disetujui/ditolak.</p>
          </div>
        </div>

        <form onsubmit="saveWaSettings(event)" class="space-y-4">
          <div class="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
            <div>
              <div class="text-sm font-bold text-slate-800">Aktifkan Notifikasi WhatsApp</div>
              <div class="text-xs text-slate-500">Kirim pesan otomatis via API Fonnte</div>
            </div>
            <label class="toggle-switch">
              <input id="wa-enabled" type="checkbox" ${s.is_enabled ? 'checked' : ''} />
              <span class="toggle-slider"></span>
            </label>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Token API Fonnte</label>
            <input id="wa-token" type="text" required value="${escapeHtml(s.token)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 font-mono text-sm" />
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nomor WA Penerima Utama / Admin (Opsional)</label>
            <input id="wa-admin-target" type="text" value="${escapeHtml(s.admin_target || '')}" placeholder="Contoh: 081234567890 (pisahkan koma jika lebih dari 1)" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
            <p class="text-[11px] text-slate-400 mt-1">Isi dengan nomor WA Anda / Wali Kelas jika ingin semua notifikasi absen masuk ke nomor tersebut.</p>
          </div>

          <div class="flex items-center gap-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-100">
            <input id="wa-send-student" type="checkbox" ${s.send_to_student ? 'checked' : ''} class="w-4 h-4 accent-indigo-600 rounded" />
            <label for="wa-send-student" class="text-xs font-semibold text-slate-700 cursor-pointer">
              Kirim juga notifikasi ke Nomor HP yang terdaftar di data masing-masing siswa
            </label>
          </div>

          <button type="submit" class="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition shadow-lg shadow-emerald-500/20">
            Simpan Pengaturan Fonnte
          </button>
        </form>
      </div>

      <!-- Tes Kirim Pesan WA -->
      <div class="lg:col-span-5 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-fit">
        <h3 class="text-base font-extrabold text-slate-800 mb-1">Tes Kirim WhatsApp</h3>
        <p class="text-xs text-slate-500 mb-4">Uji coba koneksi token Fonnte ke nomor WhatsApp tujuan.</p>

        <form onsubmit="submitTestWa(event)" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Nomor WA Tujuan</label>
            <input id="wa-test-target" type="text" required placeholder="Contoh: 081234567890" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-600 uppercase mb-1">Pesan Tes</label>
            <textarea id="wa-test-msg" rows="3" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm">*Tes PresentSiswa*
Notifikasi WhatsApp Fonnte berhasil terhubung!</textarea>
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition">
            <i data-lucide="send" class="w-4 h-4"></i> Kirim Pesan Tes
          </button>
        </form>
      </div>
    </div>
  `;
  lucide.createIcons({ nodes: [content] });
}

async function saveWaSettings(e) {
  e.preventDefault();
  try {
    const res = await API.request('/api/wa/settings', {
      method: 'PUT',
      body: JSON.stringify({
        token: document.getElementById('wa-token').value.trim(),
        is_enabled: document.getElementById('wa-enabled').checked,
        send_to_student: document.getElementById('wa-send-student').checked,
        admin_target: document.getElementById('wa-admin-target').value.trim()
      })
    });
    showToast(res.message, 'success');
  } catch (err) { showToast(err.message, 'error'); }
}

async function submitTestWa(e) {
  e.preventDefault();
  try {
    const res = await API.request('/api/wa/test', {
      method: 'POST',
      body: JSON.stringify({
        target: document.getElementById('wa-test-target').value.trim(),
        message: document.getElementById('wa-test-msg').value
      })
    });
    showToast(res.message, 'success');
  } catch (err) { showToast(err.message, 'error'); }
}
