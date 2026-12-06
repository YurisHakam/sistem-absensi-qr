// API & UI Helper Utilities
const API = {
  getStaffToken: () => localStorage.getItem('staff_token'),
  setStaffToken: (t) => localStorage.setItem('staff_token', t),
  clearStaffToken: () => localStorage.removeItem('staff_token'),

  getStudentToken: () => localStorage.getItem('student_token'),
  setStudentToken: (t) => localStorage.setItem('student_token', t),
  clearStudentToken: () => localStorage.removeItem('student_token'),

  async request(url, options = {}, tokenType = 'staff') {
    const token = tokenType === 'student' ? this.getStudentToken() : this.getStaffToken();
    const headers = { ...(options.headers || {}) };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || data.message || 'Terjadi kesalahan pada server.');
      err.data = data;
      err.status = res.status;
      throw err;
    }
    return data;
  }
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast-item toast-${type}`;
  const iconName = type === 'success' ? 'check-circle-2' : type === 'error' ? 'alert-circle' : type === 'warning' ? 'alert-triangle' : 'info';
  el.innerHTML = `<i data-lucide="${iconName}" class="w-5 h-5 shrink-0"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  lucide.createIcons({ nodes: [el] });
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    el.style.transition = '0.25s';
    setTimeout(() => el.remove(), 250);
  }, 3500);
}

function openModal(title, htmlContent, maxWidth = 'max-w-lg') {
  const backdrop = document.getElementById('modal-backdrop');
  const box = document.getElementById('modal-box');
  box.className = `bg-white rounded-2xl shadow-2xl w-full ${maxWidth} max-h-[90vh] overflow-y-auto animate-fade-in`;
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = htmlContent;
  backdrop.classList.remove('hidden');
  backdrop.classList.add('flex');
  lucide.createIcons({ nodes: [box] });
}

function closeModal() {
  const backdrop = document.getElementById('modal-backdrop');
  backdrop.classList.add('hidden');
  backdrop.classList.remove('flex');
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateID(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function getCurrentMonthStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
