// Main Application Entry Point & Router
function navigateTo(route) {
  if (route === 'camera') {
    window.history.pushState({}, '', '/camera');
    renderCameraPage();
    return;
  }
  if (route === 'auth') {
    window.history.pushState({}, '', '/auth');
    renderAuthPortal('staff-login');
    return;
  }
  if (route === 'student-auth') {
    window.history.pushState({}, '', '/student/auth');
    renderAuthPortal('student-login');
    return;
  }
}

async function bootApp() {
  const path = window.location.pathname.toLowerCase();

  if (path === '/camera') {
    renderCameraPage();
    return;
  }
  if (path.includes('regis')) {
    renderAuthPortal('staff-register');
    return;
  }
  if (path.startsWith('/student')) {
    if (API.getStudentToken()) {
      await initStudentApp();
    } else {
      renderAuthPortal('student-login');
    }
    return;
  }

  // Default: check staff token first, then student token, else Auth Portal
  if (API.getStaffToken()) {
    try {
      const res = await API.request('/api/auth/me');
      initStaffApp(res.user, res.menus);
      return;
    } catch (err) {
      API.clearStaffToken();
    }
  }

  if (API.getStudentToken()) {
    await initStudentApp();
    return;
  }

  renderAuthPortal('staff-login');
}

window.addEventListener('popstate', () => bootApp());
document.addEventListener('DOMContentLoaded', () => bootApp());
