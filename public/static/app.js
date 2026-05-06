// ============================================================
//  CareConnect – Complete Frontend Application v2.0
//  Features: JWT Auth, RBAC, Commission (10%), Gender categories,
//  Booking types (hourly/daily/weekly/monthly), Payment bifurcation,
//  Forgot/Reset password, Admin password reset, Package pricing,
//  Mobile-responsive, Role dashboards, Health, Emergency, Maps
// ============================================================

const COMMISSION_RATE = 0.10;

const State = {
  user: null,
  token: null,
  currentPage: 'landing',
  notifications: [],
  map: null,
};

// ── API ─────────────────────────────────────────────────────
const API = {
  base: '/api',
  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (State.token) h['Authorization'] = 'Bearer ' + State.token;
    return h;
  },
  async get(path) {
    try {
      const r = await fetch(this.base + path, { headers: this.headers() });
      return r.json();
    } catch { return { success: false, message: 'Network error' }; }
  },
  async post(path, body) {
    try {
      const r = await fetch(this.base + path, { method: 'POST', headers: this.headers(), body: JSON.stringify(body) });
      return r.json();
    } catch { return { success: false, message: 'Network error' }; }
  },
  async put(path, body) {
    try {
      const r = await fetch(this.base + path, { method: 'PUT', headers: this.headers(), body: JSON.stringify(body) });
      return r.json();
    } catch { return { success: false, message: 'Network error' }; }
  },
  async del(path) {
    try {
      const r = await fetch(this.base + path, { method: 'DELETE', headers: this.headers() });
      return r.json();
    } catch { return { success: false, message: 'Network error' }; }
  }
};

// ── Helpers ─────────────────────────────────────────────────
function rupee(n) { return '₹' + (n || 0).toLocaleString('en-IN'); }
function fmtDate(d) { return d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'; }
function fmtTime(t) { return t || '—'; }
function stars(n) { return '★'.repeat(Math.round(n || 0)) + '☆'.repeat(5 - Math.round(n || 0)); }
function badge(status) {
  const map = {
    pending: 'bg-yellow-100 text-yellow-800',
    accepted: 'bg-blue-100 text-blue-800',
    ongoing: 'bg-green-100 text-green-800',
    completed: 'bg-purple-100 text-purple-800',
    cancelled: 'bg-red-100 text-red-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
    active: 'bg-red-100 text-red-800',
    resolved: 'bg-gray-100 text-gray-800',
    acknowledged: 'bg-blue-100 text-blue-800'
  };
  return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold ${map[status] || 'bg-gray-100 text-gray-600'}">${status}</span>`;
}
function genderBadge(g) {
  return g === 'female'
    ? `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-pink-100 text-pink-700"><i class="fas fa-female mr-1"></i>Lady</span>`
    : `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-700"><i class="fas fa-male mr-1"></i>Gentleman</span>`;
}
function bookingCategoryLabel(cat) {
  const labels = {
    hourly: '⏱ Hourly',
    short_term_daily: '📅 Short-term (Daily)',
    long_term_weekly: '📆 Long-term (Weekly)',
    long_term_monthly: '🗓 Long-term (Monthly)'
  };
  return labels[cat] || cat;
}

// ── Toast ────────────────────────────────────────────────────
function toast(msg, type = 'info') {
  let c = document.getElementById('toast-container');
  if (!c) {
    c = document.createElement('div');
    c.id = 'toast-container';
    c.style.cssText = 'position:fixed;top:1rem;right:1rem;z-index:9999;display:flex;flex-direction:column;gap:.5rem;max-width:320px';
    document.body.appendChild(c);
  }
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
  const colors = { success: '#16a34a', error: '#dc2626', warning: '#d97706', info: '#2563eb' };
  const t = document.createElement('div');
  t.style.cssText = 'background:white;border-radius:.75rem;box-shadow:0 4px 20px rgba(0,0,0,.12);padding:.75rem 1rem;display:flex;align-items:flex-start;gap:.75rem;border-left:4px solid ' + colors[type];
  t.innerHTML = `<i class="fas ${icons[type]||icons.info}" style="color:${colors[type]};margin-top:2px;flex-shrink:0"></i><div style="flex:1;font-size:.875rem;font-weight:500;color:#1e293b">${msg}</div><button onclick="this.parentElement.remove()" style="background:none;border:none;cursor:pointer;color:#94a3b8;font-size:1rem;flex-shrink:0">×</button>`;
  c.appendChild(t);
  setTimeout(() => t.remove && t.remove(), 4500);
}

// ── Auth ─────────────────────────────────────────────────────
function initAuth() {
  const tk = localStorage.getItem('cc_token');
  const u = localStorage.getItem('cc_user');
  if (tk && u) {
    State.token = tk;
    State.user = JSON.parse(u);
    initAuthUI();
    routeToDashboard();
  } else {
    showPage('landing');
  }
}

function logout() {
  API.post('/auth/logout', {});
  State.token = null;
  State.user = null;
  localStorage.removeItem('cc_token');
  localStorage.removeItem('cc_user');
  document.getElementById('nav-auth').classList.add('hidden');
  document.getElementById('nav-public').classList.remove('hidden');
  document.getElementById('user-dropdown').classList.add('hidden');
  showPage('landing');
  toast('Logged out successfully', 'info');
}

function initAuthUI() {
  const u = State.user;
  if (!u) return;
  document.getElementById('nav-auth').classList.remove('hidden');
  document.getElementById('nav-public').classList.add('hidden');
  const initials = u.name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('nav-avatar').textContent = initials;
  document.getElementById('nav-username').textContent = u.name.split(' ')[0];
  const roleMap = { super_admin: 'Super Admin', doctor: 'Doctor', caretaker: 'Caretaker', family_member: 'Family', patient: 'Patient' };
  document.getElementById('nav-role').textContent = roleMap[u.role] || u.role;
  document.getElementById('dropdown-name').textContent = u.name;
  document.getElementById('dropdown-email').textContent = u.email;
  loadNotifCount();
}

function routeToDashboard() {
  const r = State.user?.role;
  if (r === 'super_admin') showPage('admin');
  else if (r === 'doctor') showPage('doctor-dashboard');
  else if (r === 'caretaker') showPage('caretaker-dashboard');
  else if (r === 'family_member') showPage('dashboard');
  else if (r === 'patient') showPage('dashboard');
  else showPage('landing');
}

async function login(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) { toast('Enter email and password', 'warning'); return; }
  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Logging in…';
  const res = await API.post('/auth/login', { email, password });
  if (res.success) {
    State.token = res.data.token;
    State.user = res.data.user;
    localStorage.setItem('cc_token', State.token);
    localStorage.setItem('cc_user', JSON.stringify(State.user));
    initAuthUI();
    toast('Welcome, ' + State.user.name + '!', 'success');
    routeToDashboard();
  } else {
    toast(res.message || 'Login failed', 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Login';
  }
}

async function register(e) {
  e.preventDefault();
  const role = document.getElementById('reg-role').value;
  const body = {
    name: document.getElementById('reg-name').value.trim(),
    email: document.getElementById('reg-email').value.trim(),
    phone: document.getElementById('reg-phone').value.trim(),
    password: document.getElementById('reg-password').value,
    role,
    city: document.getElementById('reg-city').value,
    area: document.getElementById('reg-area').value.trim(),
    gender: document.getElementById('reg-gender') ? document.getElementById('reg-gender').value : 'female'
  };
  if (!body.name || !body.email || !body.phone || !body.password || !body.role) {
    toast('All fields required', 'warning'); return;
  }
  const btn = document.getElementById('reg-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Registering…';
  const res = await API.post('/auth/register', body);
  if (res.success) {
    State.token = res.data.token;
    State.user = res.data.user;
    localStorage.setItem('cc_token', State.token);
    localStorage.setItem('cc_user', JSON.stringify(State.user));
    initAuthUI();
    toast('Registration successful! OTP: ' + res.data.otp, 'success');
    showPage('otp-verify');
  } else {
    toast(res.message || 'Registration failed', 'error');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-user-plus mr-2"></i>Register';
  }
}

async function forgotPassword(e) {
  e.preventDefault();
  const email = document.getElementById('forgot-email').value.trim();
  if (!email) { toast('Enter email', 'warning'); return; }
  const res = await API.post('/auth/forgot-password', { email });
  if (res.success) {
    toast('OTP sent! Demo OTP: ' + res.data?.otp, 'success');
    showPage('reset-password', { email });
  } else toast(res.message, 'error');
}

async function resetPassword(e) {
  e.preventDefault();
  const email = document.getElementById('reset-email').value.trim();
  const otp = document.getElementById('reset-otp').value.trim();
  const newPassword = document.getElementById('reset-password').value;
  if (!email || !otp || !newPassword) { toast('All fields required', 'warning'); return; }
  const res = await API.post('/auth/reset-password', { email, otp, newPassword });
  if (res.success) {
    toast('Password reset! Please login.', 'success');
    showPage('login');
  } else toast(res.message, 'error');
}

async function verifyOTP(e) {
  e.preventDefault();
  const email = State.user?.email || document.getElementById('otp-email').value;
  const otp = document.getElementById('otp-input').value.trim();
  const res = await API.post('/auth/verify-otp', { email, otp });
  if (res.success) {
    if (State.user) State.user.isVerified = true;
    toast('Verified! Welcome to CareConnect', 'success');
    routeToDashboard();
  } else toast(res.message, 'error');
}

// ── Notifications ────────────────────────────────────────────
async function loadNotifCount() {
  const res = await API.get('/notifications?userId=' + State.user?.id);
  if (res.success) {
    const unread = res.data.filter(n => !n.isRead).length;
    const badge = document.getElementById('notif-badge');
    if (badge) { badge.textContent = unread; badge.classList.toggle('hidden', unread === 0); }
    State.notifications = res.data;
  }
}

function toggleNotifications() {
  const panel = document.getElementById('notifications-panel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) renderNotifPanel();
}

function renderNotifPanel() {
  const list = document.getElementById('notifications-list');
  if (!list) return;
  const icons = { booking: 'fa-calendar', payment: 'fa-credit-card', emergency: 'fa-exclamation-triangle', health: 'fa-heartbeat', medicine: 'fa-pills', system: 'fa-bell' };
  const colors = { booking: 'text-blue-500', payment: 'text-green-500', emergency: 'text-red-500', health: 'text-orange-500', medicine: 'text-purple-500', system: 'text-gray-500' };
  list.innerHTML = State.notifications.length ? State.notifications.slice(0, 10).map(n => `
    <div class="px-4 py-3 ${n.isRead ? '' : 'bg-blue-50'} border-b border-gray-100 hover:bg-gray-50 transition">
      <div class="flex items-start gap-3">
        <i class="fas ${icons[n.type]} ${colors[n.type]} mt-0.5 text-sm flex-shrink-0"></i>
        <div class="flex-1 min-w-0">
          <div class="font-semibold text-gray-800 text-sm">${n.title}</div>
          <div class="text-gray-500 text-xs mt-0.5 leading-relaxed">${n.message}</div>
          <div class="text-gray-400 text-xs mt-1">${fmtDate(n.createdAt)}</div>
        </div>
        ${!n.isRead ? '<div class="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1"></div>' : ''}
      </div>
    </div>
  `).join('') : '<div class="p-6 text-center text-gray-400 text-sm">No notifications</div>';
}

async function markAllRead() {
  await API.put('/notifications/mark-all-read', { userId: State.user?.id });
  State.notifications.forEach(n => n.isRead = true);
  renderNotifPanel();
  const badge = document.getElementById('notif-badge');
  if (badge) badge.classList.add('hidden');
  toast('All notifications marked as read', 'success');
}

// ── Navigation ───────────────────────────────────────────────
function toggleUserMenu() { document.getElementById('user-dropdown').classList.toggle('hidden'); }
function toggleMobileMenu() { document.getElementById('mobile-menu').classList.toggle('hidden'); }
function closeMobileMenu() { document.getElementById('mobile-menu').classList.add('hidden'); }

document.addEventListener('click', function(e) {
  const menu = document.getElementById('user-dropdown');
  const container = document.getElementById('user-menu-container');
  if (menu && container && !container.contains(e.target)) menu.classList.add('hidden');
  const notifPanel = document.getElementById('notifications-panel');
  const notifBtn = e.target.closest('[onclick="toggleNotifications()"]');
  if (notifPanel && !notifPanel.contains(e.target) && !notifBtn) notifPanel.classList.add('hidden');
});

// ── Page Router ──────────────────────────────────────────────
function showPage(page, params = {}) {
  if (!State.user && !['landing','login','register','forgot','reset-password','otp-verify'].includes(page)) {
    showPage('login'); return;
  }
  State.currentPage = page;
  closeMobileMenu();
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="flex items-center justify-center h-64"><div class="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full"></div></div>';
  const pages = {
    landing: renderLanding,
    login: renderLogin,
    register: renderRegister,
    forgot: renderForgotPassword,
    'reset-password': renderResetPassword,
    'otp-verify': renderOTPVerify,
    dashboard: renderDashboard,
    'doctor-dashboard': renderDoctorDashboard,
    'caretaker-dashboard': renderCaretakerDashboard,
    bookings: renderBookings,
    'new-booking': renderNewBooking,
    'caretakers-list': renderCaretakers,
    'doctors-list': renderDoctors,
    'health-logs': renderHealthLogs,
    emergency: renderEmergency,
    medicines: renderMedicines,
    payments: renderPayments,
    'payment-details': renderPaymentDetails,
    reviews: renderReviews,
    'map-view': renderMapView,
    profile: renderProfile,
    settings: renderSettings,
    admin: renderAdminDashboard,
    'admin-users': renderAdminUsers,
    'admin-kyc': renderAdminKYC,
    'admin-bookings': renderAdminBookings,
    'admin-revenue': renderAdminRevenue,
    'admin-doctors': renderAdminDoctors,
    'admin-packages': renderAdminPackages,
    'admin-map': renderAdminMap,
  };
  const renderer = pages[page];
  if (renderer) renderer(content, params);
  else content.innerHTML = '<div class="p-8 text-center text-gray-500">Page not found</div>';
  window.scrollTo(0, 0);
}
window.showPage = showPage;

// ── Sidebar helpers ──────────────────────────────────────────
function sidebar(links) {
  const role = State.user?.role || '';
  return `
  <aside class="hidden lg:block w-64 flex-shrink-0">
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sticky top-20">
      <div class="space-y-1">
        ${links.map(l => `
          <button onclick="showPage('${l.page}')" class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${State.currentPage === l.page ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}">
            <i class="fas ${l.icon} w-4 text-center"></i>
            <span>${l.label}</span>
            ${l.badge ? `<span class="ml-auto bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full">${l.badge}</span>` : ''}
          </button>
        `).join('')}
      </div>
    </div>
  </aside>`;
}

function mobileNav(links) {
  return `<div class="lg:hidden flex overflow-x-auto gap-2 pb-2 mb-4 scrollbar-hide">
    ${links.map(l => `
      <button onclick="showPage('${l.page}')" class="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${State.currentPage === l.page ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}">
        <i class="fas ${l.icon}"></i><span>${l.label}</span>
      </button>
    `).join('')}
  </div>`;
}

function familyLinks() {
  return [
    { page: 'dashboard', icon: 'fa-home', label: 'Dashboard' },
    { page: 'caretakers-list', icon: 'fa-user-nurse', label: 'Find Caretaker' },
    { page: 'bookings', icon: 'fa-calendar-check', label: 'Bookings' },
    { page: 'doctors-list', icon: 'fa-stethoscope', label: 'Doctors' },
    { page: 'health-logs', icon: 'fa-heartbeat', label: 'Health Logs' },
    { page: 'medicines', icon: 'fa-pills', label: 'Medicines' },
    { page: 'payments', icon: 'fa-credit-card', label: 'Payments' },
    { page: 'emergency', icon: 'fa-exclamation-triangle', label: 'Emergency' },
    { page: 'map-view', icon: 'fa-map-marked-alt', label: 'Map View' },
    { page: 'reviews', icon: 'fa-star', label: 'Reviews' },
  ];
}

function adminLinks() {
  return [
    { page: 'admin', icon: 'fa-tachometer-alt', label: 'Dashboard' },
    { page: 'admin-users', icon: 'fa-users', label: 'Users' },
    { page: 'admin-kyc', icon: 'fa-id-card', label: 'KYC Approvals' },
    { page: 'admin-doctors', icon: 'fa-stethoscope', label: 'Doctor Approvals' },
    { page: 'admin-bookings', icon: 'fa-calendar-check', label: 'All Bookings' },
    { page: 'admin-revenue', icon: 'fa-chart-line', label: 'Revenue & Commission' },
    { page: 'admin-packages', icon: 'fa-box-open', label: 'Package Pricing' },
    { page: 'admin-map', icon: 'fa-map', label: 'GIS Map' },
  ];
}

// ─────────────────────────────────────────────────────────────
// LANDING PAGE
// ─────────────────────────────────────────────────────────────
function renderLanding(el) {
  el.innerHTML = `
  <!-- Hero -->
  <section class="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white">
    <div class="max-w-screen-xl mx-auto px-4 py-16 md:py-24">
      <div class="grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div class="inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-1.5 text-sm mb-6">
            <i class="fas fa-shield-alt text-green-400"></i> Trusted by 10,000+ families in Mumbai
          </div>
          <h1 class="text-4xl md:text-5xl font-poppins font-bold leading-tight mb-6">
            Professional Care for Your <span class="text-blue-300">Loved Ones</span>
          </h1>
          <p class="text-blue-200 text-lg leading-relaxed mb-8">Book verified caretakers, consult specialist doctors, monitor health in real-time & get emergency support — all in one platform.</p>
          <div class="flex flex-wrap gap-4">
            <button onclick="showPage('register')" class="bg-white text-blue-900 font-bold px-6 py-3 rounded-xl hover:bg-blue-50 transition">Get Started Free</button>
            <button onclick="showPage('login')" class="border border-white/30 text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition">Login</button>
          </div>
          <div class="flex flex-wrap gap-6 mt-8 text-sm text-blue-200">
            <span><i class="fas fa-check-circle text-green-400 mr-1"></i>KYC Verified Caretakers</span>
            <span><i class="fas fa-check-circle text-green-400 mr-1"></i>Lady & Gentleman Caretakers</span>
            <span><i class="fas fa-check-circle text-green-400 mr-1"></i>24/7 Emergency SOS</span>
            <span><i class="fas fa-check-circle text-green-400 mr-1"></i>Transparent 10% Platform Fee</span>
          </div>
        </div>
        <div class="hidden md:grid grid-cols-2 gap-4">
          ${[
            ['fa-user-nurse','#3b82f6','Verified Caretakers','1,200+ active'],
            ['fa-stethoscope','#22c55e','Specialist Doctors','450+ empanelled'],
            ['fa-map-marker-alt','#f97316','Live Tracking','Real-time GPS'],
            ['fa-exclamation-triangle','#ef4444','Emergency SOS','< 5 min response']
          ].map(([ic,col,t,s]) => `
            <div class="bg-white/10 backdrop-blur rounded-2xl p-5">
              <i class="fas ${ic} text-2xl mb-3" style="color:${col}"></i>
              <div class="font-bold text-lg">${t}</div>
              <div class="text-blue-300 text-sm">${s}</div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  </section>

  <!-- Features -->
  <section id="features" class="py-16 bg-gray-50">
    <div class="max-w-screen-xl mx-auto px-4">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-poppins font-bold text-gray-900 mb-3">Everything Your Family Needs</h2>
        <p class="text-gray-500 max-w-2xl mx-auto">Comprehensive elder care management platform with cutting-edge features</p>
      </div>
      <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        ${[
          ['fa-user-nurse','blue','Smart Matching','Location-based caretaker matching with skill filters & gender preference'],
          ['fa-calendar-check','green','Flexible Bookings','Hourly, daily, weekly or monthly — pay only for what you need'],
          ['fa-heartbeat','red','Health Monitoring','Track BP, sugar, pulse & get AI-powered health insights'],
          ['fa-exclamation-triangle','orange','Emergency SOS','One-tap SOS alerts to family, doctors & nearby caretakers'],
          ['fa-map-marker-alt','purple','Live GPS Tracking','Real-time caretaker location with geo-fencing alerts'],
          ['fa-pills','yellow','Medicine Reminders','Scheduled alerts & completion tracking for all medications'],
          ['fa-video','teal','Video Consultation','WebRTC-powered doctor consultations from home'],
          ['fa-credit-card','indigo','Secure Payments','Razorpay — UPI, card, wallet with transparent billing']
        ].map(([ic,col,t,s]) => `
          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition">
            <div class="w-12 h-12 bg-${col}-100 rounded-xl flex items-center justify-center mb-4">
              <i class="fas ${ic} text-${col}-600 text-xl"></i>
            </div>
            <h3 class="font-semibold text-gray-900 mb-2">${t}</h3>
            <p class="text-gray-500 text-sm leading-relaxed">${s}</p>
          </div>
        `).join('')}
      </div>
    </div>
  </section>

  <!-- Pricing -->
  <section id="pricing" class="py-16 bg-white">
    <div class="max-w-screen-xl mx-auto px-4">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-poppins font-bold text-gray-900 mb-3">Transparent Pricing</h2>
        <div class="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-medium">
          <i class="fas fa-info-circle"></i> Platform charges only 10% commission — caretaker earns 90%
        </div>
      </div>
      <div class="grid md:grid-cols-3 gap-8">
        ${[
          { name:'Basic Care',price:'₹1,999',dur:'/month',color:'blue',features:['5 bookings/month','Health log monitoring','Medicine reminders','1 doctor consultation','Email support']},
          { name:'Premium Care',price:'₹4,999',dur:'/3 months',color:'green',featured:true,features:['Unlimited bookings','Priority smart matching','Advanced health analytics','GPS live tracking','5 video consultations','24/7 emergency support','Unlimited doctor consultations']},
          { name:'Emergency',price:'₹999',dur:'/month',color:'red',features:['SOS alert system','5 emergency contacts','Nearest caretaker dispatch','Ambulance coordination','Fall detection','24/7 helpline']}
        ].map(p => `
          <div class="rounded-2xl border-2 ${p.featured ? 'border-green-500 shadow-lg shadow-green-100' : 'border-gray-200'} p-8 relative">
            ${p.featured ? '<div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-green-500 text-white text-xs font-bold px-4 py-1 rounded-full">MOST POPULAR</div>' : ''}
            <h3 class="text-xl font-bold text-gray-900 mb-2">${p.name}</h3>
            <div class="flex items-end gap-1 mb-6">
              <span class="text-3xl font-poppins font-bold text-${p.color}-600">${p.price}</span>
              <span class="text-gray-400 text-sm mb-1">${p.dur}</span>
            </div>
            <ul class="space-y-2 mb-8">
              ${p.features.map(f => `<li class="flex items-center gap-2 text-sm text-gray-600"><i class="fas fa-check text-${p.color}-500 flex-shrink-0"></i>${f}</li>`).join('')}
            </ul>
            <button onclick="showPage('register')" class="w-full py-3 rounded-xl font-semibold transition ${p.featured ? 'bg-green-600 text-white hover:bg-green-700' : 'border-2 border-' + p.color + '-500 text-' + p.color + '-600 hover:bg-' + p.color + '-50'}">Get Started</button>
          </div>
        `).join('')}
      </div>
    </div>
  </section>

  <!-- Quick Login Demo -->
  <section class="py-10 bg-gray-900 text-white">
    <div class="max-w-screen-xl mx-auto px-4 text-center">
      <h3 class="text-xl font-bold mb-2">Demo Access – Quick Login</h3>
      <p class="text-gray-400 text-sm mb-6">Click any role to auto-fill credentials and explore the platform</p>
      <div class="flex flex-wrap justify-center gap-3">
        ${[
          ['super_admin','Admin','admin@careconnect.in','admin123','fa-crown','yellow'],
          ['family_member','Family','family@careconnect.in','family123','fa-users','blue'],
          ['doctor','Doctor','doctor@careconnect.in','doctor123','fa-stethoscope','green'],
          ['caretaker','Caretaker','caretaker@careconnect.in','care123','fa-user-nurse','purple'],
          ['patient','Patient','patient@careconnect.in','patient123','fa-bed','red'],
        ].map(([r,label,email,pw,ic,col]) => `
          <button onclick="quickLogin('${email}','${pw}')" class="flex items-center gap-2 bg-${col}-600 hover:bg-${col}-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition">
            <i class="fas ${ic}"></i>${label}
          </button>
        `).join('')}
      </div>
    </div>
  </section>

  <footer class="bg-gray-900 text-gray-400 py-8 text-center text-sm border-t border-gray-800">
    <p>© 2024 CareConnect — Elderly & Patient Care Platform | Mumbai, Thane, Navi Mumbai</p>
    <p class="mt-1 text-gray-500">Platform fee: 10% on all caretaker bookings. Transparent & Fair.</p>
  </footer>`;
}

async function quickLogin(email, pw) {
  const res = await API.post('/auth/login', { email, password: pw });
  if (res.success) {
    State.token = res.data.token; State.user = res.data.user;
    localStorage.setItem('cc_token', State.token);
    localStorage.setItem('cc_user', JSON.stringify(State.user));
    initAuthUI();
    toast('Welcome, ' + State.user.name + '!', 'success');
    routeToDashboard();
  } else toast('Login failed', 'error');
}
window.quickLogin = quickLogin;

// ─────────────────────────────────────────────────────────────
// LOGIN PAGE
// ─────────────────────────────────────────────────────────────
function renderLogin(el) {
  el.innerHTML = `
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center mb-8">
          <div class="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <i class="fas fa-heart-pulse text-white text-2xl"></i>
          </div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Welcome Back</h1>
          <p class="text-gray-500 text-sm mt-1">Sign in to CareConnect</p>
        </div>
        <form onsubmit="login(event)" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
            <div class="relative">
              <i class="fas fa-envelope absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input id="login-email" type="email" placeholder="you@example.com" class="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm" required />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div class="relative">
              <i class="fas fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input id="login-password" type="password" placeholder="••••••••" class="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-sm" required />
            </div>
          </div>
          <div class="flex justify-end">
            <button type="button" onclick="showPage('forgot')" class="text-sm text-blue-600 hover:text-blue-700">Forgot password?</button>
          </div>
          <button id="login-btn" type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
            <i class="fas fa-sign-in-alt"></i> Login
          </button>
        </form>
        <div class="mt-6 pt-6 border-t border-gray-100">
          <p class="text-center text-sm text-gray-500 mb-4">Quick Demo Access</p>
          <div class="grid grid-cols-3 gap-2">
            ${[['Admin','admin@careconnect.in','admin123','yellow'],['Family','family@careconnect.in','family123','blue'],['Doctor','doctor@careconnect.in','doctor123','green'],['Caretaker','caretaker@careconnect.in','care123','purple'],['Patient','patient@careconnect.in','patient123','red']].map(([l,e,p,c]) => `
              <button onclick="document.getElementById('login-email').value='${e}';document.getElementById('login-password').value='${p}'" class="text-xs bg-${c}-50 hover:bg-${c}-100 text-${c}-700 border border-${c}-200 rounded-lg py-2 px-2 transition">${l}</button>
            `).join('')}
          </div>
        </div>
        <p class="text-center text-sm text-gray-500 mt-6">New user? <button onclick="showPage('register')" class="text-blue-600 font-semibold hover:underline">Register here</button></p>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// REGISTER PAGE
// ─────────────────────────────────────────────────────────────
function renderRegister(el) {
  el.innerHTML = `
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4 py-8">
    <div class="w-full max-w-lg">
      <div class="bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center mb-6">
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Create Account</h1>
          <p class="text-gray-500 text-sm mt-1">Join CareConnect today</p>
        </div>
        <form onsubmit="register(event)" class="space-y-4">
          <div class="grid grid-cols-2 gap-4">
            <div class="col-span-2 sm:col-span-1">
              <label class="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input id="reg-name" type="text" placeholder="Priya Mehta" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required />
            </div>
            <div class="col-span-2 sm:col-span-1">
              <label class="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
              <input id="reg-phone" type="tel" placeholder="9876543210" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required />
            </div>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input id="reg-email" type="email" placeholder="you@example.com" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Password *</label>
            <input id="reg-password" type="password" placeholder="Minimum 6 characters" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required minlength="6" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Role *</label>
            <select id="reg-role" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" onchange="toggleGenderField()" required>
              <option value="">Select your role</option>
              <option value="family_member">Family Member (Relative)</option>
              <option value="caretaker">Caretaker (Aaya)</option>
              <option value="doctor">Doctor</option>
              <option value="patient">Patient</option>
            </select>
          </div>
          <div id="gender-field" class="hidden">
            <label class="block text-sm font-medium text-gray-700 mb-1">Caretaker Category *</label>
            <select id="reg-gender" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white">
              <option value="female">👩 Lady Caretaker</option>
              <option value="male">👨 Gentleman Caretaker</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">City *</label>
              <select id="reg-city" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white">
                <option>Mumbai</option><option>Thane</option><option>Navi Mumbai</option><option>Pune</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Area</label>
              <input id="reg-area" type="text" placeholder="Bandra, Andheri…" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
            </div>
          </div>
          <button id="reg-btn" type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition flex items-center justify-center gap-2">
            <i class="fas fa-user-plus"></i> Register
          </button>
        </form>
        <p class="text-center text-sm text-gray-500 mt-4">Already registered? <button onclick="showPage('login')" class="text-blue-600 font-semibold hover:underline">Login</button></p>
      </div>
    </div>
  </div>`;
}

function toggleGenderField() {
  const role = document.getElementById('reg-role').value;
  document.getElementById('gender-field').classList.toggle('hidden', role !== 'caretaker');
}
window.toggleGenderField = toggleGenderField;

// ─────────────────────────────────────────────────────────────
// FORGOT / RESET / OTP PAGES
// ─────────────────────────────────────────────────────────────
function renderForgotPassword(el) {
  el.innerHTML = `
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-2xl shadow-xl p-8">
        <button onclick="showPage('login')" class="text-gray-400 hover:text-gray-600 mb-6 flex items-center gap-2 text-sm"><i class="fas fa-arrow-left"></i> Back to Login</button>
        <div class="text-center mb-8">
          <div class="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4"><i class="fas fa-key text-orange-500 text-2xl"></i></div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Forgot Password?</h1>
          <p class="text-gray-500 text-sm mt-2">Enter your email to receive a reset OTP</p>
        </div>
        <form onsubmit="forgotPassword(event)" class="space-y-4">
          <input id="forgot-email" type="email" placeholder="your@email.com" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required />
          <button type="submit" class="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition"><i class="fas fa-paper-plane mr-2"></i>Send OTP</button>
        </form>
        <p class="text-center text-sm text-gray-400 mt-4">Contact admin at admin@careconnect.in for account issues</p>
      </div>
    </div>
  </div>`;
}

function renderResetPassword(el, params) {
  el.innerHTML = `
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center mb-6">
          <div class="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4"><i class="fas fa-lock-open text-green-500 text-2xl"></i></div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Reset Password</h1>
        </div>
        <form onsubmit="resetPassword(event)" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input id="reset-email" type="email" value="${params?.email || ''}" class="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none text-sm" required />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">OTP (6 digits)</label>
            <input id="reset-otp" type="text" placeholder="123456" maxlength="6" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input id="reset-password" type="password" placeholder="Minimum 6 characters" class="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm" required minlength="6" />
          </div>
          <button type="submit" class="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition"><i class="fas fa-check mr-2"></i>Reset Password</button>
        </form>
        <p class="text-center mt-4"><button onclick="showPage('forgot')" class="text-sm text-blue-600 hover:underline">Resend OTP</button></p>
      </div>
    </div>
  </div>`;
}

function renderOTPVerify(el) {
  el.innerHTML = `
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-2xl shadow-xl p-8 text-center">
        <div class="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4"><i class="fas fa-mobile-alt text-blue-500 text-2xl"></i></div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-2">Verify OTP</h1>
        <p class="text-gray-500 text-sm mb-8">Enter the OTP sent to your phone/email</p>
        <form onsubmit="verifyOTP(event)" class="space-y-4">
          <input id="otp-input" type="text" placeholder="Enter 6-digit OTP" maxlength="6" class="w-full text-center text-2xl tracking-widest px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" required />
          <button type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition"><i class="fas fa-check mr-2"></i>Verify</button>
        </form>
        <button onclick="routeToDashboard()" class="mt-4 text-sm text-gray-400 hover:text-gray-600">Skip for now (Demo)</button>
      </div>
    </div>
  </div>`;
}
window.routeToDashboard = routeToDashboard;

// ─────────────────────────────────────────────────────────────
// FAMILY DASHBOARD
// ─────────────────────────────────────────────────────────────
async function renderDashboard(el) {
  const [bookRes, healthRes, notifRes] = await Promise.all([
    API.get('/bookings?familyMemberId=' + State.user?.id),
    API.get('/health?patientId=p001&limit=3'),
    API.get('/notifications?userId=' + State.user?.id)
  ]);
  const myBookings = bookRes.data || [];
  const recentHealth = healthRes.data || [];
  const unreadNotifs = (notifRes.data || []).filter(n => !n.isRead);

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <!-- Welcome -->
        <div class="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl p-6 mb-6">
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 class="text-2xl font-poppins font-bold">Hello, ${State.user?.name?.split(' ')[0]}! 👋</h2>
              <p class="text-blue-200 mt-1">Manage your family's care with ease</p>
            </div>
            <div class="flex gap-3">
              <button onclick="showPage('new-booking')" class="bg-white text-blue-700 font-bold px-4 py-2 rounded-xl text-sm hover:bg-blue-50 transition flex items-center gap-2">
                <i class="fas fa-plus"></i> Book Caretaker
              </button>
              <button onclick="triggerEmergency()" class="bg-red-500 hover:bg-red-600 text-white font-bold px-4 py-2 rounded-xl text-sm flex items-center gap-2 transition">
                <i class="fas fa-exclamation-triangle"></i> SOS
              </button>
            </div>
          </div>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          ${[
            ['fa-calendar-check','blue','Active Bookings', myBookings.filter(b=>['pending','accepted','ongoing'].includes(b.status)).length],
            ['fa-heartbeat','green','Health Logs Today', recentHealth.length > 0 ? 'Recorded' : 'Pending'],
            ['fa-bell','orange','Notifications', unreadNotifs.length + ' unread'],
            ['fa-exclamation-triangle','red','Emergencies', '0 Active']
          ].map(([ic,col,label,val]) => `
            <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div class="w-10 h-10 bg-${col}-100 rounded-xl flex items-center justify-center mb-3">
                <i class="fas ${ic} text-${col}-600"></i>
              </div>
              <div class="text-2xl font-bold text-gray-900">${val}</div>
              <div class="text-sm text-gray-500 mt-1">${label}</div>
            </div>
          `).join('')}
        </div>

        <!-- Bookings & Health split -->
        <div class="grid lg:grid-cols-2 gap-6 mb-6">
          <!-- Recent Bookings -->
          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-gray-900">Recent Bookings</h3>
              <button onclick="showPage('bookings')" class="text-sm text-blue-600 hover:underline">View all</button>
            </div>
            ${myBookings.length ? myBookings.slice(0, 3).map(b => `
              <div class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                <div>
                  <div class="font-medium text-gray-900 text-sm">${b.caretakerName}</div>
                  <div class="text-xs text-gray-500">${bookingCategoryLabel(b.bookingCategory)} • ${fmtDate(b.startDate)}</div>
                </div>
                <div class="text-right">
                  ${badge(b.status)}
                  <div class="text-xs font-semibold text-gray-700 mt-1">${rupee(b.totalAmount)}</div>
                </div>
              </div>
            `).join('') : '<p class="text-gray-400 text-sm text-center py-4">No bookings yet. <button onclick="showPage(\'new-booking\')" class="text-blue-600 hover:underline">Book now</button></p>'}
          </div>

          <!-- Recent Health -->
          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-gray-900">Latest Health Reading</h3>
              <button onclick="showPage('health-logs')" class="text-sm text-blue-600 hover:underline">View all</button>
            </div>
            ${recentHealth.length ? (() => {
              const h = recentHealth[0];
              return `
                <div class="text-xs text-gray-500 mb-4">${fmtDate(h.date)} – ${h.notes}</div>
                <div class="grid grid-cols-3 gap-3">
                  ${[['fa-heart','red','BP',h.bp],['fa-tint','orange','Sugar',h.sugar+' mg/dL'],['fa-heartbeat','blue','Pulse',h.pulse+' bpm']].map(([ic,col,l,v]) => `
                    <div class="bg-${col}-50 rounded-xl p-3 text-center">
                      <i class="fas ${ic} text-${col}-500 mb-1"></i>
                      <div class="font-bold text-gray-900 text-sm">${v}</div>
                      <div class="text-xs text-gray-500">${l}</div>
                    </div>
                  `).join('')}
                </div>`;
            })() : '<p class="text-gray-400 text-sm text-center py-4">No health logs yet</p>'}
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            ${[
              ['fa-user-nurse','blue','Find Caretaker','caretakers-list'],
              ['fa-stethoscope','green','Book Doctor','doctors-list'],
              ['fa-pills','purple','Medicine Reminder','medicines'],
              ['fa-map-marked-alt','orange','Live Map','map-view']
            ].map(([ic,col,l,p]) => `
              <button onclick="showPage('${p}')" class="flex flex-col items-center gap-2 p-4 bg-${col}-50 hover:bg-${col}-100 rounded-xl transition">
                <i class="fas ${ic} text-${col}-600 text-xl"></i>
                <span class="text-sm font-medium text-gray-700">${l}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// DOCTOR DASHBOARD
// ─────────────────────────────────────────────────────────────
async function renderDoctorDashboard(el) {
  const [healthRes, patientRes] = await Promise.all([
    API.get('/health?doctorId=' + State.user?.id + '&limit=5'),
    API.get('/patients?doctorId=' + State.user?.id)
  ]);
  const logs = healthRes.data || [];
  const doctorLinks = [
    { page: 'doctor-dashboard', icon: 'fa-home', label: 'Dashboard' },
    { page: 'health-logs', icon: 'fa-heartbeat', label: 'Patient Health' },
    { page: 'caretakers-list', icon: 'fa-user-nurse', label: 'Caretakers' },
    { page: 'reviews', icon: 'fa-star', label: 'My Reviews' },
    { page: 'profile', icon: 'fa-user', label: 'My Profile' },
  ];

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(doctorLinks)}
      <div class="flex-1 min-w-0">
        ${mobileNav(doctorLinks)}
        <div class="bg-gradient-to-r from-green-600 to-teal-700 text-white rounded-2xl p-6 mb-6">
          <h2 class="text-2xl font-poppins font-bold">Dr. ${State.user?.name?.split(' ').slice(-1)[0]} Dashboard</h2>
          <p class="text-green-200 mt-1">Patient care & health monitoring overview</p>
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          ${[['fa-users','green','Patients Assigned','2'],['fa-heartbeat','blue','Health Records',logs.length],['fa-star','yellow','Rating','4.9 ★'],['fa-video','purple','Consultations','12 this month']].map(([ic,col,l,v]) => `
            <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div class="w-10 h-10 bg-${col}-100 rounded-xl flex items-center justify-center mb-3"><i class="fas ${ic} text-${col}-600"></i></div>
              <div class="text-2xl font-bold text-gray-900">${v}</div>
              <div class="text-sm text-gray-500 mt-1">${l}</div>
            </div>
          `).join('')}
        </div>
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-900 mb-4">Recent Patient Health Logs</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead><tr class="border-b border-gray-100">${['Date','Patient','BP','Sugar','Pulse','O₂ Sat','Status'].map(h=>`<th class="text-left py-2 px-3 text-gray-500 font-medium text-xs">${h}</th>`).join('')}</tr></thead>
              <tbody>${logs.length ? logs.map(h => `
                <tr class="border-b border-gray-50 hover:bg-gray-50">
                  <td class="py-2.5 px-3 text-gray-600">${fmtDate(h.date)}</td>
                  <td class="py-2.5 px-3 font-medium text-gray-900">${h.patientId === 'p001' ? 'Ramesh Kumar' : 'Kamla Devi'}</td>
                  <td class="py-2.5 px-3">${h.bp}</td>
                  <td class="py-2.5 px-3">${h.sugar} mg/dL</td>
                  <td class="py-2.5 px-3">${h.pulse} bpm</td>
                  <td class="py-2.5 px-3">${h.oxygenSaturation || '—'}%</td>
                  <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700">Normal</span></td>
                </tr>`).join('') : '<tr><td colspan="7" class="py-6 text-center text-gray-400">No health logs</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// CARETAKER DASHBOARD
// ─────────────────────────────────────────────────────────────
async function renderCaretakerDashboard(el) {
  const bookRes = await API.get('/bookings?caretakerId=' + State.user?.id);
  const myBookings = bookRes.data || [];
  const user = State.user;

  const ctLinks = [
    { page: 'caretaker-dashboard', icon: 'fa-home', label: 'Dashboard' },
    { page: 'bookings', icon: 'fa-calendar-check', label: 'My Bookings' },
    { page: 'health-logs', icon: 'fa-heartbeat', label: 'Health Logs' },
    { page: 'profile', icon: 'fa-user', label: 'My Profile' },
    { page: 'reviews', icon: 'fa-star', label: 'My Reviews' },
  ];

  // Earnings calculation
  const paidBookings = myBookings.filter(b => b.isPaid);
  const totalGross = paidBookings.reduce((s, b) => s + b.totalAmount, 0);
  const totalCommission = paidBookings.reduce((s, b) => s + b.commissionAmount, 0);
  const totalNet = paidBookings.reduce((s, b) => s + b.caretakerEarnings, 0);

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(ctLinks)}
      <div class="flex-1 min-w-0">
        ${mobileNav(ctLinks)}
        <div class="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl p-6 mb-6">
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-2xl font-poppins font-bold">Welcome, ${user?.name?.split(' ')[0]}!</h2>
              <p class="text-purple-200 mt-1">${user?.gender === 'female' ? '👩 Lady Caretaker' : '👨 Gentleman Caretaker'} · ${user?.area || 'Mumbai'}</p>
            </div>
            <button onclick="toggleAvailability()" class="bg-white text-purple-700 font-bold px-4 py-2 rounded-xl text-sm hover:bg-purple-50 transition">
              <i class="fas fa-toggle-on mr-1"></i> Toggle Availability
            </button>
          </div>
        </div>

        <!-- Earnings breakdown -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <h3 class="font-bold text-gray-900 mb-4">💰 Earnings Breakdown (10% Platform Fee)</h3>
          <div class="grid grid-cols-3 gap-4">
            <div class="bg-gray-50 rounded-xl p-4 text-center">
              <div class="text-xl font-bold text-gray-800">${rupee(totalGross)}</div>
              <div class="text-xs text-gray-500 mt-1">Total Billed to Family</div>
            </div>
            <div class="bg-red-50 rounded-xl p-4 text-center">
              <div class="text-xl font-bold text-red-600">-${rupee(totalCommission)}</div>
              <div class="text-xs text-gray-500 mt-1">Platform Commission (10%)</div>
            </div>
            <div class="bg-green-50 rounded-xl p-4 text-center">
              <div class="text-xl font-bold text-green-600">${rupee(totalNet)}</div>
              <div class="text-xs text-gray-500 mt-1">Your Net Earnings (90%)</div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          ${[
            ['fa-calendar-check','blue','Active',myBookings.filter(b=>['accepted','ongoing'].includes(b.status)).length],
            ['fa-hourglass-half','yellow','Pending',myBookings.filter(b=>b.status==='pending').length],
            ['fa-check-circle','green','Completed',myBookings.filter(b=>b.status==='completed').length],
            ['fa-star','orange','Rating','★ 4.8']
          ].map(([ic,col,l,v]) => `
            <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div class="w-10 h-10 bg-${col}-100 rounded-xl flex items-center justify-center mb-3"><i class="fas ${ic} text-${col}-600"></i></div>
              <div class="text-2xl font-bold text-gray-900">${v}</div>
              <div class="text-sm text-gray-500 mt-1">${l}</div>
            </div>
          `).join('')}
        </div>

        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-900 mb-4">Recent Bookings</h3>
          <div class="space-y-3">
            ${myBookings.slice(0, 4).map(b => `
              <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div>
                  <div class="font-medium text-gray-900 text-sm">${b.patientName || 'Patient'}</div>
                  <div class="text-xs text-gray-500">${bookingCategoryLabel(b.bookingCategory)} · ${fmtDate(b.startDate)}</div>
                </div>
                <div class="text-right">
                  ${badge(b.status)}
                  <div class="text-xs text-green-600 font-semibold mt-1">Net: ${rupee(b.caretakerEarnings)}</div>
                </div>
              </div>
            `).join('') || '<p class="text-gray-400 text-sm text-center py-4">No bookings yet</p>'}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

async function toggleAvailability() {
  const res = await API.put('/caretakers/' + State.user?.id + '/availability', { isAvailable: true });
  if (res.success) toast('Availability updated!', 'success');
}
window.toggleAvailability = toggleAvailability;

// ─────────────────────────────────────────────────────────────
// CARETAKERS LIST
// ─────────────────────────────────────────────────────────────
async function renderCaretakers(el) {
  el.innerHTML = `<div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <h2 class="text-xl font-bold text-gray-900 mb-4">Find Verified Caretakers</h2>
          <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <input id="ct-search" type="text" placeholder="Name, area, skill…" class="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
            <select id="ct-gender" class="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              <option value="">All Genders</option>
              <option value="female">👩 Lady Caretaker</option>
              <option value="male">👨 Gentleman Caretaker</option>
            </select>
            <select id="ct-skill" class="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              <option value="">All Skills</option>
              <option value="elder_care">Elder Care</option>
              <option value="dementia_care">Dementia Care</option>
              <option value="bedridden_care">Bedridden Care</option>
              <option value="post_surgery">Post Surgery</option>
              <option value="diabetes_care">Diabetes Care</option>
              <option value="physiotherapy_assist">Physiotherapy</option>
              <option value="medication_management">Medication Mgmt</option>
            </select>
            <select id="ct-avail" class="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              <option value="">All Status</option>
              <option value="true">Available Now</option>
            </select>
          </div>
          <button onclick="loadCaretakers()" class="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition flex items-center gap-2">
            <i class="fas fa-search"></i> Search
          </button>
        </div>
        <div id="ct-list" class="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          <div class="col-span-full flex justify-center py-8"><div class="animate-spin w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full"></div></div>
        </div>
      </div>
    </div>
  </div>`;
  loadCaretakers();
}

async function loadCaretakers() {
  const search = document.getElementById('ct-search')?.value || '';
  const gender = document.getElementById('ct-gender')?.value || '';
  const skill = document.getElementById('ct-skill')?.value || '';
  const available = document.getElementById('ct-avail')?.value || '';
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (gender) params.set('gender', gender);
  if (skill) params.set('skill', skill);
  if (available) params.set('available', available);

  const res = await API.get('/caretakers?' + params);
  const listEl = document.getElementById('ct-list');
  if (!listEl) return;
  if (!res.success || !res.data?.length) {
    listEl.innerHTML = '<div class="col-span-full text-center py-8 text-gray-400">No caretakers found</div>';
    return;
  }
  listEl.innerHTML = res.data.map(ct => `
    <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition">
      <div class="flex items-start gap-4 mb-4">
        <div class="w-14 h-14 bg-gradient-to-br from-${ct.gender==='female'?'pink':'blue'}-400 to-${ct.gender==='female'?'rose':'indigo'}-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
          ${ct.name.charAt(0)}
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-bold text-gray-900">${ct.name}</div>
          <div class="flex items-center gap-1 mt-1">
            ${genderBadge(ct.gender)}
          </div>
          <div class="text-xs text-gray-500 mt-1">${ct.area}, ${ct.city}</div>
          <div class="text-yellow-500 text-sm mt-1">${stars(ct.rating)} <span class="text-gray-500 text-xs">(${ct.totalReviews})</span></div>
        </div>
        <div class="flex-shrink-0">
          <span class="px-2 py-1 rounded-full text-xs font-semibold ${ct.isAvailable ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}">${ct.isAvailable ? '● Available' : '● Busy'}</span>
        </div>
      </div>
      <div class="flex flex-wrap gap-1 mb-4">
        ${(ct.skills || []).slice(0, 3).map(s => `<span class="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full">${s.replace(/_/g,' ')}</span>`).join('')}
        ${ct.skills?.length > 3 ? `<span class="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full">+${ct.skills.length-3} more</span>` : ''}
      </div>
      <div class="grid grid-cols-2 gap-2 mb-4 text-sm">
        <div class="bg-gray-50 rounded-xl p-2.5 text-center">
          <div class="font-bold text-gray-900">${rupee(ct.hourlyRate)}<span class="text-xs text-gray-400">/hr</span></div>
        </div>
        <div class="bg-gray-50 rounded-xl p-2.5 text-center">
          <div class="font-bold text-gray-900">${rupee(ct.dailyRate)}<span class="text-xs text-gray-400">/day</span></div>
        </div>
        <div class="bg-gray-50 rounded-xl p-2.5 text-center">
          <div class="font-bold text-gray-900">${rupee(ct.weeklyRate || ct.dailyRate*7)}<span class="text-xs text-gray-400">/week</span></div>
        </div>
        <div class="bg-gray-50 rounded-xl p-2.5 text-center">
          <div class="font-bold text-gray-900">${rupee(ct.monthlyRate)}<span class="text-xs text-gray-400">/month</span></div>
        </div>
      </div>
      <div class="bg-yellow-50 rounded-lg p-2 text-xs text-yellow-700 mb-3 flex items-center gap-1">
        <i class="fas fa-info-circle"></i> Platform fee 10% · Caretaker earns 90%
      </div>
      <div class="flex gap-2">
        <button onclick="showPage('new-booking',{caretakerId:'${ct.id}',caretakerName:'${ct.name}'})" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-xl transition">
          <i class="fas fa-calendar-plus mr-1"></i> Book Now
        </button>
        <button onclick="showPage('caretakers-list')" class="px-3 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition text-sm"><i class="fas fa-info"></i></button>
      </div>
    </div>
  `).join('');
}
window.loadCaretakers = loadCaretakers;

// ─────────────────────────────────────────────────────────────
// NEW BOOKING PAGE
// ─────────────────────────────────────────────────────────────
async function renderNewBooking(el, params = {}) {
  const ctRes = await API.get('/caretakers');
  const caretakers = ctRes.data || [];
  const today = new Date().toISOString().split('T')[0];

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8 max-w-2xl">
          <button onclick="showPage('bookings')" class="text-gray-400 hover:text-gray-600 mb-6 flex items-center gap-2 text-sm"><i class="fas fa-arrow-left"></i> Back</button>
          <h2 class="text-xl font-bold text-gray-900 mb-6">📅 New Caretaker Booking</h2>

          <!-- Commission notice -->
          <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <i class="fas fa-info-circle text-blue-500 mt-0.5"></i>
            <div class="text-sm text-blue-800">
              <strong>Transparent Pricing:</strong> CareConnect charges a 10% platform fee on bookings.
              The caretaker receives 90% of the amount billed.
            </div>
          </div>

          <form onsubmit="submitBooking(event)" class="space-y-5" id="booking-form">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Caretaker *</label>
              <select id="bk-caretaker" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white" required onchange="updateBookingCalc()">
                <option value="">Select caretaker…</option>
                ${caretakers.map(ct => `<option value="${ct.id}" data-hourly="${ct.hourlyRate}" data-daily="${ct.dailyRate}" data-weekly="${ct.weeklyRate||ct.dailyRate*7}" data-monthly="${ct.monthlyRate}" data-gender="${ct.gender}" ${params.caretakerId===ct.id?'selected':''}>${ct.name} (${ct.gender==='female'?'Lady':'Gentleman'}) · ${rupee(ct.dailyRate)}/day · ${ct.area}</option>`).join('')}
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-2">Booking Type *</label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2" id="booking-type-selector">
                ${[
                  ['hourly','⏱ Hourly','Per hour basis'],
                  ['short_term_daily','📅 Daily','Short-term (1+ days)'],
                  ['long_term_weekly','📆 Weekly','Long-term (1 week)'],
                  ['long_term_monthly','🗓 Monthly','Long-term (1 month+)']
                ].map(([val,label,desc]) => `
                  <label class="cursor-pointer">
                    <input type="radio" name="bookingCategory" value="${val}" class="sr-only" onchange="updateBookingFields('${val}');updateBookingCalc()" ${val==='short_term_daily'?'checked':''}>
                    <div class="booking-type-btn border-2 border-gray-200 rounded-xl p-3 text-center hover:border-blue-400 transition" data-val="${val}">
                      <div class="text-lg mb-0.5">${label.split(' ')[0]}</div>
                      <div class="text-xs font-semibold text-gray-700">${label.split(' ').slice(1).join(' ')}</div>
                      <div class="text-xs text-gray-400">${desc}</div>
                    </div>
                  </label>
                `).join('')}
              </div>
            </div>

            <div class="grid sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                <input id="bk-start" type="date" value="${today}" min="${today}" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" required onchange="updateBookingCalc()" />
              </div>
              <div id="end-date-wrapper">
                <label class="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                <input id="bk-end" type="date" value="${today}" min="${today}" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" onchange="updateBookingCalc()" />
              </div>
            </div>

            <div id="time-fields" class="hidden grid sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">Start Time *</label>
                <input id="bk-starttime" type="time" value="08:00" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" onchange="updateBookingCalc()" />
              </div>
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">End Time *</label>
                <input id="bk-endtime" type="time" value="14:00" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" onchange="updateBookingCalc()" />
              </div>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Patient Address *</label>
              <input id="bk-address" type="text" placeholder="Full address where care is needed" class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none" required />
            </div>
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea id="bk-notes" rows="3" placeholder="Special requirements, patient condition, etc." class="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
            </div>

            <!-- Cost Breakdown -->
            <div id="cost-breakdown" class="bg-gray-50 rounded-2xl p-5 border border-gray-200">
              <h4 class="font-bold text-gray-900 mb-3">💰 Cost Breakdown</h4>
              <div class="space-y-2 text-sm">
                <div class="flex justify-between"><span class="text-gray-600">Gross Amount</span><span id="bk-gross" class="font-semibold">₹0</span></div>
                <div class="flex justify-between text-red-600"><span>Platform Fee (10%)</span><span id="bk-commission">-₹0</span></div>
                <div class="flex justify-between text-green-600"><span>Caretaker Earnings (90%)</span><span id="bk-earnings">₹0</span></div>
                <div class="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900 text-base">
                  <span>You Pay</span><span id="bk-total">₹0</span>
                </div>
              </div>
            </div>

            <button type="submit" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl transition flex items-center justify-center gap-2">
              <i class="fas fa-calendar-plus"></i> Create Booking
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>`;

  // Highlight selected booking type
  document.querySelectorAll('.booking-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.booking-type-btn').forEach(b => b.classList.remove('border-blue-500', 'bg-blue-50'));
      btn.classList.add('border-blue-500', 'bg-blue-50');
    });
  });
  // Select daily by default
  const defaultBtn = document.querySelector('[data-val="short_term_daily"]');
  if (defaultBtn) { defaultBtn.classList.add('border-blue-500', 'bg-blue-50'); }
  updateBookingFields('short_term_daily');
  updateBookingCalc();
}

function updateBookingFields(cat) {
  const timeFields = document.getElementById('time-fields');
  const endWrapper = document.getElementById('end-date-wrapper');
  if (!timeFields) return;
  if (cat === 'hourly') {
    timeFields.classList.remove('hidden');
    endWrapper && (endWrapper.style.display = 'none');
  } else {
    timeFields.classList.add('hidden');
    endWrapper && (endWrapper.style.display = '');
    if (cat === 'long_term_weekly') {
      const start = document.getElementById('bk-start')?.value;
      if (start) {
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        const endEl = document.getElementById('bk-end');
        if (endEl) endEl.value = end.toISOString().split('T')[0];
      }
    } else if (cat === 'long_term_monthly') {
      const start = document.getElementById('bk-start')?.value;
      if (start) {
        const end = new Date(start);
        end.setMonth(end.getMonth() + 1);
        const endEl = document.getElementById('bk-end');
        if (endEl) endEl.value = end.toISOString().split('T')[0];
      }
    }
  }
  updateBookingCalc();
}
window.updateBookingFields = updateBookingFields;

function updateBookingCalc() {
  const ctSelect = document.getElementById('bk-caretaker');
  const opt = ctSelect?.selectedOptions[0];
  if (!opt || !opt.value) return;

  const cat = document.querySelector('input[name="bookingCategory"]:checked')?.value || 'short_term_daily';
  const hourly = parseFloat(opt.dataset.hourly || 0);
  const daily = parseFloat(opt.dataset.daily || 0);
  const weekly = parseFloat(opt.dataset.weekly || daily * 7);
  const monthly = parseFloat(opt.dataset.monthly || 0);

  let gross = 0;
  if (cat === 'hourly') {
    const st = document.getElementById('bk-starttime')?.value;
    const et = document.getElementById('bk-endtime')?.value;
    if (st && et) {
      const hours = (new Date('2024-01-01T' + et).getTime() - new Date('2024-01-01T' + st).getTime()) / 3600000;
      gross = Math.max(1, hours) * hourly;
    }
  } else if (cat === 'short_term_daily') {
    const start = document.getElementById('bk-start')?.value;
    const end = document.getElementById('bk-end')?.value;
    if (start && end) {
      const days = Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1);
      gross = days * daily;
    }
  } else if (cat === 'long_term_weekly') {
    gross = weekly;
  } else if (cat === 'long_term_monthly') {
    const start = document.getElementById('bk-start')?.value;
    const end = document.getElementById('bk-end')?.value;
    if (start && end) {
      const months = Math.max(1, Math.round((new Date(end) - new Date(start)) / (30 * 86400000)));
      gross = months * monthly;
    } else gross = monthly;
  }

  gross = Math.round(gross);
  const commission = Math.round(gross * 0.10);
  const earnings = gross - commission;

  document.getElementById('bk-gross').textContent = rupee(gross);
  document.getElementById('bk-commission').textContent = '-' + rupee(commission);
  document.getElementById('bk-earnings').textContent = rupee(earnings);
  document.getElementById('bk-total').textContent = rupee(gross);
}
window.updateBookingCalc = updateBookingCalc;

async function submitBooking(e) {
  e.preventDefault();
  const cat = document.querySelector('input[name="bookingCategory"]:checked')?.value;
  const body = {
    patientId: 'p001',
    caretakerId: document.getElementById('bk-caretaker').value,
    familyMemberId: State.user?.id,
    bookingCategory: cat,
    startDate: document.getElementById('bk-start').value,
    endDate: document.getElementById('bk-end')?.value || document.getElementById('bk-start').value,
    startTime: cat === 'hourly' ? document.getElementById('bk-starttime')?.value : undefined,
    endTime: cat === 'hourly' ? document.getElementById('bk-endtime')?.value : undefined,
    address: document.getElementById('bk-address').value,
    notes: document.getElementById('bk-notes').value
  };
  if (!body.caretakerId) { toast('Please select a caretaker', 'warning'); return; }
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating…';
  const res = await API.post('/bookings', body);
  if (res.success) {
    toast('Booking created! ' + rupee(res.data.totalAmount) + ' (Caretaker earns: ' + rupee(res.data.caretakerEarnings) + ')', 'success');
    showPage('bookings');
  } else {
    toast(res.message || 'Failed to create booking', 'error');
    btn.disabled = false; btn.innerHTML = '<i class="fas fa-calendar-plus mr-2"></i>Create Booking';
  }
}
window.submitBooking = submitBooking;

// ─────────────────────────────────────────────────────────────
// BOOKINGS LIST
// ─────────────────────────────────────────────────────────────
async function renderBookings(el) {
  const role = State.user?.role;
  const qParam = role === 'caretaker' ? 'caretakerId=' + State.user?.id : 'familyMemberId=' + State.user?.id;
  const res = await API.get('/bookings?' + qParam);
  const data = res.data || [];

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(role === 'caretaker' ? [{page:'caretaker-dashboard',icon:'fa-home',label:'Dashboard'},{page:'bookings',icon:'fa-calendar-check',label:'Bookings'},{page:'profile',icon:'fa-user',label:'Profile'}] : familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">My Bookings</h2>
          ${role !== 'caretaker' ? `<button onclick="showPage('new-booking')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition"><i class="fas fa-plus"></i> New Booking</button>` : ''}
        </div>

        <!-- Summary -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          ${[
            ['All', data.length, 'gray'],
            ['Pending', data.filter(b=>b.status==='pending').length, 'yellow'],
            ['Ongoing', data.filter(b=>['accepted','ongoing'].includes(b.status)).length, 'green'],
            ['Completed', data.filter(b=>b.status==='completed').length, 'blue']
          ].map(([l,n,c]) => `<div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center"><div class="text-2xl font-bold text-${c}-600">${n}</div><div class="text-xs text-gray-500 mt-1">${l}</div></div>`).join('')}
        </div>

        <div class="space-y-4">
          ${data.length ? data.map(b => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 md:p-6 hover:shadow-md transition">
              <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div class="flex-1">
                  <div class="flex items-center gap-3 flex-wrap mb-2">
                    ${badge(b.status)}
                    <span class="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">${bookingCategoryLabel(b.bookingCategory)}</span>
                    ${b.caretakerGender ? genderBadge(b.caretakerGender) : ''}
                  </div>
                  <div class="font-bold text-gray-900">${b.caretakerName || 'Caretaker'}</div>
                  <div class="text-sm text-gray-500 mt-1">${fmtDate(b.startDate)} ${b.endDate !== b.startDate ? '→ ' + fmtDate(b.endDate) : ''} ${b.startTime ? '• ' + b.startTime + ' – ' + b.endTime : ''}</div>
                  ${b.notes ? `<div class="text-xs text-gray-400 mt-1 truncate max-w-md">${b.notes}</div>` : ''}
                </div>
                <div class="text-right">
                  <div class="text-xl font-bold text-gray-900">${rupee(b.totalAmount)}</div>
                  <div class="text-xs text-green-600 font-medium">Caretaker earns: ${rupee(b.caretakerEarnings)}</div>
                  <div class="text-xs text-red-500">Platform fee: ${rupee(b.commissionAmount)}</div>
                  <div class="mt-2">
                    ${b.isPaid ? '<span class="text-xs text-green-600 font-semibold"><i class="fas fa-check-circle mr-1"></i>Paid</span>' : '<span class="text-xs text-orange-500 font-semibold"><i class="fas fa-clock mr-1"></i>Unpaid</span>'}
                  </div>
                </div>
              </div>
              ${b.status === 'pending' && role === 'caretaker' ? `
                <div class="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button onclick="updateBookingStatus('${b.id}','accepted')" class="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold py-2 rounded-xl transition">Accept</button>
                  <button onclick="updateBookingStatus('${b.id}','cancelled')" class="flex-1 border border-red-200 text-red-600 hover:bg-red-50 text-sm font-semibold py-2 rounded-xl transition">Decline</button>
                </div>
              ` : ''}
              ${b.status === 'accepted' && role === 'caretaker' ? `
                <div class="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button onclick="updateBookingStatus('${b.id}','ongoing')" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 rounded-xl transition">Mark Started</button>
                </div>
              ` : ''}
              ${b.status === 'ongoing' && role === 'caretaker' ? `
                <div class="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                  <button onclick="updateBookingStatus('${b.id}','completed')" class="flex-1 bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold py-2 rounded-xl transition">Mark Completed</button>
                </div>
              ` : ''}
            </div>
          `).join('') : '<div class="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100"><i class="fas fa-calendar-times text-4xl text-gray-300 mb-4"></i><p class="text-gray-500">No bookings yet</p><button onclick="showPage(\'new-booking\')" class="mt-4 bg-blue-600 text-white px-6 py-2 rounded-xl text-sm font-medium">Book a Caretaker</button></div>'}
        </div>
      </div>
    </div>
  </div>`;
}

async function updateBookingStatus(id, status) {
  const res = await API.put('/bookings/' + id + '/status', { status });
  if (res.success) {
    toast('Booking ' + status + '!', 'success');
    showPage('bookings');
  } else toast(res.message, 'error');
}
window.updateBookingStatus = updateBookingStatus;

// ─────────────────────────────────────────────────────────────
// PAYMENTS PAGE
// ─────────────────────────────────────────────────────────────
async function renderPayments(el) {
  const [payRes, planRes] = await Promise.all([
    API.get('/payments?userId=' + State.user?.id),
    API.get('/payments/plans')
  ]);
  const pmts = payRes.data || [];
  const plans = planRes.data || [];

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-6">Payments & Billing</h2>

        <!-- Commission info banner -->
        <div class="bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-6">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center"><i class="fas fa-percent text-blue-600"></i></div>
            <div>
              <div class="font-bold text-blue-900">Transparent 10% Platform Fee</div>
              <div class="text-sm text-blue-700">CareConnect charges 10% on caretaker bookings. Your caretaker receives 90% of what you pay.</div>
            </div>
          </div>
        </div>

        <!-- Subscription Plans -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h3 class="font-bold text-gray-900 mb-4">Subscription Plans</h3>
          <div class="grid sm:grid-cols-3 gap-4">
            ${plans.map(p => `
              <div class="border-2 ${p.type==='premium'?'border-green-400':'border-gray-200'} rounded-2xl p-5">
                <div class="font-bold text-gray-900 mb-1">${p.name}</div>
                <div class="text-2xl font-poppins font-bold text-${p.type==='premium'?'green':'blue'}-600 mb-3">${rupee(p.price)}<span class="text-sm text-gray-400 font-normal">/${p.duration}</span></div>
                <ul class="space-y-1 mb-4">
                  ${(p.features||[]).map(f=>`<li class="text-xs text-gray-600 flex items-center gap-1"><i class="fas fa-check text-green-500 flex-shrink-0"></i>${f}</li>`).join('')}
                </ul>
                <button onclick="subscribePlan('${p.id}','${p.type}',${p.price})" class="w-full py-2 rounded-xl text-sm font-semibold border-2 border-${p.type==='premium'?'green':'blue'}-500 text-${p.type==='premium'?'green':'blue'}-600 hover:bg-${p.type==='premium'?'green':'blue'}-50 transition">
                  Subscribe
                </button>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Transaction History -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">Transaction History</h3>
          <div class="space-y-4">
            ${pmts.length ? pmts.map(p => `
              <div class="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div>
                    <div class="font-medium text-gray-900 text-sm">${p.description}</div>
                    <div class="text-xs text-gray-400 mt-0.5">${fmtDate(p.createdAt)} · ${p.method?.toUpperCase() || 'UPI'}</div>
                  </div>
                  <div class="text-right">
                    ${badge(p.status)}
                    <div class="text-lg font-bold text-gray-900 mt-1">${rupee(p.amount)}</div>
                  </div>
                </div>
                ${p.bookingId ? `
                  <div class="mt-3 pt-3 border-t border-gray-200 grid grid-cols-3 gap-2 text-xs">
                    <div class="bg-white rounded-lg p-2 text-center"><div class="font-semibold text-gray-800">${rupee(p.amount)}</div><div class="text-gray-500">Total Billed</div></div>
                    <div class="bg-red-50 rounded-lg p-2 text-center"><div class="font-semibold text-red-600">-${rupee(p.commissionAmount)}</div><div class="text-gray-500">Platform 10%</div></div>
                    <div class="bg-green-50 rounded-lg p-2 text-center"><div class="font-semibold text-green-600">${rupee(p.caretakerEarnings)}</div><div class="text-gray-500">Caretaker 90%</div></div>
                  </div>
                ` : '<div class="mt-2 text-xs text-gray-400"><i class="fas fa-info-circle mr-1"></i>Subscription payment — no commission applied</div>'}
              </div>
            `).join('') : '<p class="text-gray-400 text-sm text-center py-4">No transactions yet</p>'}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

async function subscribePlan(planId, type, price) {
  const res = await API.post('/payments/create-order', {
    amount: price, userId: State.user?.id, plan: type,
    description: 'CareConnect Plan Subscription'
  });
  if (res.success) {
    toast('Subscription order created! Razorpay payment would open here (Demo)', 'success');
    // In production: open Razorpay checkout
  } else toast(res.message, 'error');
}
window.subscribePlan = subscribePlan;

function renderPaymentDetails(el, params) { renderPayments(el); }

// ─────────────────────────────────────────────────────────────
// HEALTH LOGS
// ─────────────────────────────────────────────────────────────
async function renderHealthLogs(el) {
  const res = await API.get('/health?patientId=p001&limit=10');
  const logs = res.data || [];

  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">Health Monitoring</h2>
          <button onclick="addHealthLog()" class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition"><i class="fas fa-plus"></i> Add Log</button>
        </div>

        <!-- Latest Vitals -->
        ${logs.length ? (() => {
          const h = logs[0];
          return `
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            ${[
              ['fa-heart','red','Blood Pressure',h.bp,'mmHg'],
              ['fa-tint','orange','Blood Sugar',h.sugar,'mg/dL'],
              ['fa-heartbeat','blue','Pulse Rate',h.pulse,'bpm'],
              ['fa-thermometer-half','yellow','Temperature',h.temperature,'°F'],
              ['fa-weight','green','Weight',h.weight,'kg'],
              ['fa-lungs','cyan','Oxygen Sat',h.oxygenSaturation,'%']
            ].map(([ic,col,l,v,u]) => `
              <div class="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 text-center">
                <i class="fas ${ic} text-${col}-500 text-lg mb-2"></i>
                <div class="font-bold text-gray-900 text-lg">${v || '—'}</div>
                <div class="text-xs text-gray-400">${u}</div>
                <div class="text-xs text-gray-600 mt-1">${l}</div>
              </div>
            `).join('')}
          </div>`;
        })() : ''}

        <!-- Chart placeholder -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
          <h3 class="font-bold text-gray-900 mb-4">Vitals Trend (Last 7 Days)</h3>
          <canvas id="health-chart" height="100"></canvas>
        </div>

        <!-- Log Table -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">Health Log History</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead><tr class="border-b border-gray-100">${['Date','BP','Sugar','Pulse','Temp','SpO₂','Notes'].map(h=>`<th class="text-left py-2 px-3 text-gray-500 font-medium text-xs">${h}</th>`).join('')}</tr></thead>
              <tbody>
                ${logs.map(h => `
                  <tr class="border-b border-gray-50 hover:bg-gray-50">
                    <td class="py-2.5 px-3 font-medium text-gray-700">${fmtDate(h.date)}</td>
                    <td class="py-2.5 px-3">${h.bp}</td>
                    <td class="py-2.5 px-3">${h.sugar} mg/dL</td>
                    <td class="py-2.5 px-3">${h.pulse} bpm</td>
                    <td class="py-2.5 px-3">${h.temperature || '—'}°F</td>
                    <td class="py-2.5 px-3">${h.oxygenSaturation || '—'}%</td>
                    <td class="py-2.5 px-3 text-xs text-gray-500 max-w-xs truncate">${h.notes}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;

  // Render chart
  setTimeout(() => {
    const canvas = document.getElementById('health-chart');
    if (!canvas || !window.Chart) return;
    const labels = logs.slice(0,7).map(h => h.date.slice(5)).reverse();
    const sugars = logs.slice(0,7).map(h => h.sugar).reverse();
    const pulses = logs.slice(0,7).map(h => h.pulse).reverse();
    new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          { label: 'Sugar (mg/dL)', data: sugars, borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,0.1)', tension: 0.4, fill: true },
          { label: 'Pulse (bpm)', data: pulses, borderColor: '#3b82f6', backgroundColor: 'rgba(59,130,246,0.1)', tension: 0.4, fill: true }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: 'top' } }, scales: { y: { beginAtZero: false } } }
    });
  }, 200);
}

async function addHealthLog() {
  const bp = prompt('Enter BP (e.g., 130/80):');
  const sugar = prompt('Enter blood sugar (mg/dL):');
  const pulse = prompt('Enter pulse (bpm):');
  if (!bp || !sugar || !pulse) return;
  const res = await API.post('/health', {
    patientId: 'p001', caretakerId: State.user?.id,
    bp, sugar: parseFloat(sugar), pulse: parseFloat(pulse),
    notes: 'Manual entry', date: new Date().toISOString().split('T')[0]
  });
  if (res.success) { toast('Health log added!', 'success'); showPage('health-logs'); }
  else toast(res.message, 'error');
}
window.addHealthLog = addHealthLog;

// ─────────────────────────────────────────────────────────────
// EMERGENCY
// ─────────────────────────────────────────────────────────────
async function renderEmergency(el) {
  const res = await API.get('/emergency?patientId=p001');
  const logs = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <!-- SOS Card -->
        <div class="bg-gradient-to-br from-red-600 to-red-800 text-white rounded-2xl p-8 text-center mb-6">
          <div class="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 ring-4 ring-white/30">
            <i class="fas fa-exclamation-triangle text-3xl"></i>
          </div>
          <h2 class="text-2xl font-poppins font-bold mb-2">Emergency SOS</h2>
          <p class="text-red-200 mb-6">Immediately alerts family, doctor & nearest caretakers</p>
          <button onclick="triggerEmergency()" class="bg-white text-red-700 hover:bg-red-50 font-bold text-lg px-10 py-4 rounded-2xl transition animate-pulse shadow-lg">
            <i class="fas fa-phone-alt mr-2"></i> TRIGGER SOS ALERT
          </button>
          <p class="text-red-300 text-xs mt-4">Or call: <strong>112</strong> | Ambulance: <strong>102</strong></p>
        </div>

        <div class="grid sm:grid-cols-3 gap-4 mb-6">
          ${[['fa-clock','orange','Active',logs.filter(l=>l.status==='active').length],['fa-check','green','Resolved',logs.filter(l=>l.status==='resolved').length],['fa-history','blue','Total',logs.length]].map(([ic,col,l,n])=>`
            <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 text-center">
              <i class="fas ${ic} text-${col}-500 text-xl mb-2"></i>
              <div class="text-2xl font-bold text-gray-900">${n}</div>
              <div class="text-sm text-gray-500">${l} Emergencies</div>
            </div>
          `).join('')}
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">Emergency Log History</h3>
          <div class="space-y-4">
            ${logs.map(l => `
              <div class="p-4 bg-gray-50 rounded-xl border-l-4 border-${l.status==='active'?'red':l.status==='resolved'?'green':'orange'}-500">
                <div class="flex items-start justify-between">
                  <div>
                    <span class="font-bold text-gray-900 capitalize">${l.type?.replace(/_/g,' ')}</span>
                    ${badge(l.status)}
                    <div class="text-sm text-gray-600 mt-1">${l.notes}</div>
                    <div class="text-xs text-gray-400 mt-1">${fmtDate(l.createdAt)} ${l.resolvedAt ? '→ Resolved: ' + fmtDate(l.resolvedAt) : ''}</div>
                  </div>
                  ${l.status === 'active' ? `<button onclick="resolveEmergency('${l.id}')" class="bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg font-semibold transition">Resolve</button>` : ''}
                </div>
              </div>
            `).join('') || '<p class="text-gray-400 text-sm text-center py-4">No emergency events. Stay safe!</p>'}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

async function triggerEmergency() {
  if (!State.user) { toast('Please login first', 'warning'); return; }
  if (!confirm('Trigger Emergency SOS? This will alert all contacts immediately!')) return;
  const res = await API.post('/emergency', {
    patientId: 'p001', triggeredBy: State.user.id,
    type: 'sos', notes: 'SOS triggered by ' + State.user.name,
    location: { lat: 19.0896, lng: 72.8495 }
  });
  if (res.success) toast('🚨 SOS Alert sent! Help is on the way!', 'error');
  else toast('SOS triggered (demo)', 'warning');
}
window.triggerEmergency = triggerEmergency;

async function resolveEmergency(id) {
  await API.put('/emergency/' + id + '/resolve', { status: 'resolved' });
  toast('Emergency resolved', 'success');
  showPage('emergency');
}
window.resolveEmergency = resolveEmergency;

// ─────────────────────────────────────────────────────────────
// MEDICINES
// ─────────────────────────────────────────────────────────────
async function renderMedicines(el) {
  const res = await API.get('/medicines?patientId=p001');
  const meds = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">Medicine Reminders</h2>
          <button onclick="addMedicine()" class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition"><i class="fas fa-plus"></i> Add Medicine</button>
        </div>
        <div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          ${meds.map(m => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div class="flex items-start justify-between mb-3">
                <div class="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center"><i class="fas fa-pills text-purple-600"></i></div>
                <span class="px-2 py-0.5 text-xs rounded-full font-semibold ${m.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}">${m.isActive ? 'Active' : 'Inactive'}</span>
              </div>
              <div class="font-bold text-gray-900 mb-1">${m.name}</div>
              <div class="text-sm text-gray-600">${m.dosage} · ${m.frequency?.replace(/_/g,' ')}</div>
              <div class="flex flex-wrap gap-1 mt-3">
                ${(m.times || []).map(t => `<span class="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full"><i class="fas fa-clock mr-1"></i>${t}</span>`).join('')}
              </div>
              <div class="text-xs text-gray-400 mt-3">${fmtDate(m.startDate)} → ${fmtDate(m.endDate)}</div>
              <button onclick="markMedicineTaken('${m.id}')" class="w-full mt-4 py-2 border border-green-200 text-green-600 hover:bg-green-50 rounded-xl text-sm font-medium transition"><i class="fas fa-check mr-1"></i>Mark Taken</button>
            </div>
          `).join('') || '<div class="col-span-full text-center py-8 text-gray-400">No medicines added</div>'}
        </div>
      </div>
    </div>
  </div>`;
}

async function markMedicineTaken(id) {
  await API.post('/medicines/' + id + '/log', { status: 'taken', takenAt: new Date().toISOString() });
  toast('Medicine marked as taken!', 'success');
}
window.markMedicineTaken = markMedicineTaken;

function addMedicine() { toast('Add medicine form – coming soon (Demo mode)', 'info'); }
window.addMedicine = addMedicine;

// ─────────────────────────────────────────────────────────────
// DOCTORS LIST
// ─────────────────────────────────────────────────────────────
async function renderDoctors(el) {
  const res = await API.get('/doctors');
  const docs = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-6">Specialist Doctors</h2>
        <div class="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
          ${docs.filter(d=>d.isApproved).map(d => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition">
              <div class="flex items-start gap-4 mb-4">
                <div class="w-14 h-14 bg-gradient-to-br from-green-400 to-teal-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold flex-shrink-0">${d.name.charAt(0)}</div>
                <div>
                  <div class="font-bold text-gray-900">${d.name}</div>
                  <div class="text-sm text-blue-600 font-medium">${d.specialization}</div>
                  <div class="text-xs text-gray-500">${d.hospitalName}</div>
                  <div class="text-yellow-500 text-sm mt-1">${stars(d.rating)} <span class="text-gray-400 text-xs">(${d.totalReviews})</span></div>
                </div>
              </div>
              <div class="text-xs text-gray-500 mb-3">${d.qualification}</div>
              <div class="flex flex-wrap gap-1 mb-4">
                ${(d.availableSlots||[]).map(s => `<span class="px-2 py-0.5 bg-green-50 text-green-700 text-xs rounded-full">${s}</span>`).join('')}
              </div>
              <div class="flex items-center justify-between">
                <div class="font-bold text-gray-900">${rupee(d.consultationFee)}<span class="text-xs text-gray-400">/consult</span></div>
                <button onclick="bookConsultation('${d.id}')" class="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition">Book</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

async function bookConsultation(docId) {
  toast('Video consultation booking – Razorpay & WebRTC integration (Demo)', 'info');
}
window.bookConsultation = bookConsultation;

// ─────────────────────────────────────────────────────────────
// REVIEWS
// ─────────────────────────────────────────────────────────────
async function renderReviews(el) {
  const res = await API.get('/reviews');
  const reviews = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">Ratings & Reviews</h2>
          <button onclick="addReview()" class="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition"><i class="fas fa-star"></i> Write Review</button>
        </div>
        <div class="space-y-4">
          ${reviews.map(r => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div class="flex items-start justify-between mb-3">
                <div>
                  <div class="font-bold text-gray-900">${r.reviewerName}</div>
                  <div class="text-xs text-gray-500">${fmtDate(r.createdAt)} · ${r.targetType}</div>
                </div>
                <div class="text-yellow-400 text-lg">${stars(r.rating)}</div>
              </div>
              <p class="text-gray-700 text-sm leading-relaxed">"${r.comment}"</p>
              ${r.isModerated ? '<div class="mt-2 text-xs text-green-600"><i class="fas fa-check-circle mr-1"></i>Verified review</div>' : ''}
            </div>
          `).join('') || '<div class="text-center py-8 text-gray-400">No reviews yet</div>'}
        </div>
      </div>
    </div>
  </div>`;
}

function addReview() { toast('Review submission – available after completing a booking (Demo)', 'info'); }
window.addReview = addReview;

// ─────────────────────────────────────────────────────────────
// MAP VIEW
// ─────────────────────────────────────────────────────────────
async function renderMapView(el) {
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-4">Live Location Map</h2>
        <div id="main-map" class="w-full rounded-2xl overflow-hidden shadow-sm border border-gray-200" style="height:500px"></div>
        <div class="mt-4 flex flex-wrap gap-4 text-sm">
          <span class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-blue-500"></div>Caretaker</span>
          <span class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-red-500"></div>Patient</span>
          <span class="flex items-center gap-2"><div class="w-3 h-3 rounded-full bg-green-500"></div>Available</span>
        </div>
      </div>
    </div>
  </div>`;

  setTimeout(async () => {
    if (!window.L) return;
    const map = L.map('main-map').setView([19.0760, 72.8777], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const res = await API.get('/admin/map/locations');
    if (res.success) {
      res.data.caretakers.forEach(ct => {
        L.circleMarker([ct.lat, ct.lng], { color: ct.isAvailable ? '#22c55e' : '#6b7280', radius: 10, fillColor: '#3b82f6', fillOpacity: 0.8, weight: 2 })
          .addTo(map)
          .bindPopup(`<strong>${ct.name}</strong><br>${ct.gender === 'female' ? '👩 Lady' : '👨 Gentleman'}<br>⭐ ${ct.rating}<br>${ct.isAvailable ? '✅ Available' : '❌ Busy'}`);
      });
      res.data.patients.forEach(pt => {
        L.circleMarker([pt.lat, pt.lng], { color: '#dc2626', radius: 10, fillColor: '#ef4444', fillOpacity: 0.8, weight: 2 })
          .addTo(map)
          .bindPopup(`<strong>${pt.name}</strong><br>🏠 Patient`);
      });
    }
  }, 400);
}

// ─────────────────────────────────────────────────────────────
// PROFILE
// ─────────────────────────────────────────────────────────────
async function renderProfile(el) {
  const res = await API.get('/auth/me');
  const user = res.data || State.user;
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="max-w-2xl">
          <h2 class="text-xl font-bold text-gray-900 mb-6">My Profile</h2>
          <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <div class="flex items-center gap-6 mb-8">
              <div class="w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-3xl font-bold">
                ${user?.name?.charAt(0) || 'U'}
              </div>
              <div>
                <h3 class="text-xl font-bold text-gray-900">${user?.name}</h3>
                <div class="text-blue-600 text-sm font-medium capitalize">${user?.role?.replace(/_/g,' ')}</div>
                ${user?.gender ? genderBadge(user.gender) : ''}
                <div class="text-gray-500 text-sm mt-1">${user?.area}, ${user?.city}</div>
              </div>
            </div>
            <div class="grid sm:grid-cols-2 gap-4 mb-6">
              ${[['Email',user?.email,'fa-envelope'],['Phone',user?.phone,'fa-phone'],['City',user?.city,'fa-map-marker-alt'],['Area',user?.area,'fa-location-dot']].map(([l,v,ic]) => `
                <div class="bg-gray-50 rounded-xl p-4">
                  <div class="text-xs text-gray-500 mb-1"><i class="fas ${ic} mr-1"></i>${l}</div>
                  <div class="font-semibold text-gray-900">${v || '—'}</div>
                </div>
              `).join('')}
            </div>
            ${user?.role === 'caretaker' ? `
              <div class="bg-green-50 rounded-xl p-5 mb-6">
                <h4 class="font-bold text-gray-900 mb-3">Earnings Summary</h4>
                <div class="grid grid-cols-3 gap-4">
                  <div class="text-center"><div class="text-lg font-bold text-gray-900">${rupee(user.totalEarnings)}</div><div class="text-xs text-gray-500">Net Earnings (90%)</div></div>
                  <div class="text-center"><div class="text-lg font-bold text-gray-900">${user.totalBookings}</div><div class="text-xs text-gray-500">Total Bookings</div></div>
                  <div class="text-center"><div class="text-lg font-bold text-gray-900">10%</div><div class="text-xs text-gray-500">Platform Fee</div></div>
                </div>
              </div>
            ` : ''}
            <div class="flex flex-col sm:flex-row gap-3">
              <button onclick="showPage('settings')" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl font-semibold text-sm transition">Edit Profile</button>
              <button onclick="changePassword()" class="flex-1 border border-gray-200 text-gray-700 hover:bg-gray-50 py-2.5 rounded-xl font-semibold text-sm transition">Change Password</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

async function changePassword() {
  const current = prompt('Current password:');
  const newPw = prompt('New password (min 6 chars):');
  if (!current || !newPw) return;
  const res = await API.post('/auth/change-password', { email: State.user?.email, currentPassword: current, newPassword: newPw });
  if (res.success) toast('Password changed successfully!', 'success');
  else toast(res.message, 'error');
}
window.changePassword = changePassword;

// ─────────────────────────────────────────────────────────────
// SETTINGS
// ─────────────────────────────────────────────────────────────
function renderSettings(el) {
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(familyLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(familyLinks())}
        <div class="max-w-2xl">
          <h2 class="text-xl font-bold text-gray-900 mb-6">Account Settings</h2>
          <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6">
            <div>
              <h3 class="font-bold text-gray-900 mb-4">Notifications</h3>
              ${[['Booking updates','Email & SMS'],['Health alerts','Push notifications'],['Emergency alerts','All channels'],['Payment receipts','Email']].map(([l,d]) => `
                <div class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
                  <div><div class="text-sm font-medium text-gray-900">${l}</div><div class="text-xs text-gray-500">${d}</div></div>
                  <label class="relative inline-flex items-center cursor-pointer"><input type="checkbox" checked class="sr-only peer"><div class="w-10 h-5 bg-gray-200 peer-checked:bg-blue-600 rounded-full peer-focus:ring-2 peer-focus:ring-blue-300 transition after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition peer-checked:after:translate-x-5"></div></label>
                </div>
              `).join('')}
            </div>
            <div>
              <h3 class="font-bold text-gray-900 mb-4">Security</h3>
              <button onclick="changePassword()" class="w-full text-left p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition flex items-center justify-between">
                <span class="text-sm font-medium text-gray-900">Change Password</span>
                <i class="fas fa-chevron-right text-gray-400 text-xs"></i>
              </button>
            </div>
            <div>
              <button onclick="logout()" class="w-full bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-3 rounded-xl transition flex items-center justify-center gap-2">
                <i class="fas fa-sign-out-alt"></i> Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// ADMIN DASHBOARD
// ─────────────────────────────────────────────────────────────
async function renderAdminDashboard(el) {
  const res = await API.get('/admin/dashboard');
  const d = res.data || {};
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <div class="bg-gradient-to-r from-gray-900 to-blue-900 text-white rounded-2xl p-6 mb-6">
          <h2 class="text-2xl font-poppins font-bold">Super Admin Dashboard</h2>
          <p class="text-gray-300 mt-1">CareConnect Platform Control Centre</p>
        </div>

        <!-- Revenue Commission Banner -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
          <div class="flex items-center gap-4 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center"><i class="fas fa-percent text-green-600"></i></div>
              <div>
                <div class="font-bold text-gray-900">Platform Commission: 10%</div>
                <div class="text-sm text-gray-500">On all caretaker bookings · Caretaker earns 90%</div>
              </div>
            </div>
            <div class="ml-auto flex gap-6">
              <div class="text-center"><div class="text-xl font-bold text-green-600">${rupee(d.revenue?.platformCommission || 0)}</div><div class="text-xs text-gray-500">Total Commission Earned</div></div>
              <div class="text-center"><div class="text-xl font-bold text-blue-600">${rupee(d.revenue?.caretakerEarnings || 0)}</div><div class="text-xs text-gray-500">Paid to Caretakers</div></div>
              <div class="text-center"><div class="text-xl font-bold text-gray-900">${rupee(d.revenue?.total || 0)}</div><div class="text-xs text-gray-500">Total Revenue</div></div>
            </div>
          </div>
        </div>

        <!-- Stats Grid -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          ${[
            ['fa-users','blue','Total Users',d.users?.total||0],
            ['fa-calendar-check','green','Total Bookings',d.bookings?.total||0],
            ['fa-id-card','orange','Pending KYC',d.verifications?.pendingKYC||0],
            ['fa-exclamation-triangle','red','Active Emergencies',d.emergencies?.active||0]
          ].map(([ic,col,l,v]) => `
            <div class="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div class="w-10 h-10 bg-${col}-100 rounded-xl flex items-center justify-center mb-3"><i class="fas ${ic} text-${col}-600"></i></div>
              <div class="text-2xl font-bold text-gray-900">${v}</div>
              <div class="text-sm text-gray-500 mt-1">${l}</div>
            </div>
          `).join('')}
        </div>

        <!-- Bookings by category -->
        <div class="grid lg:grid-cols-2 gap-6 mb-6">
          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 class="font-bold text-gray-900 mb-4">Bookings by Category</h3>
            <div class="space-y-3">
              ${[
                ['⏱ Hourly', d.bookings?.byCategory?.hourly || 0, 'blue'],
                ['📅 Short-term Daily', d.bookings?.byCategory?.short_term_daily || 0, 'green'],
                ['📆 Long-term Weekly', d.bookings?.byCategory?.long_term_weekly || 0, 'orange'],
                ['🗓 Long-term Monthly', d.bookings?.byCategory?.long_term_monthly || 0, 'purple']
              ].map(([l, n, c]) => `
                <div class="flex items-center gap-3">
                  <span class="text-sm text-gray-600 w-40">${l}</span>
                  <div class="flex-1 bg-gray-100 rounded-full h-2"><div class="bg-${c}-500 h-2 rounded-full" style="width:${Math.min(100, (n/Math.max(1,d.bookings?.total||1))*100)}%"></div></div>
                  <span class="text-sm font-bold text-gray-900 w-6 text-right">${n}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 class="font-bold text-gray-900 mb-4">Users Breakdown</h3>
            <div class="space-y-3">
              ${[
                ['👨‍👩‍👦 Families', d.users?.families || 0, 'blue'],
                ['🏥 Doctors', d.users?.doctors || 0, 'green'],
                ['👩 Caretakers', d.users?.caretakers || 0, 'purple'],
                ['🏠 Patients', d.users?.patients || 0, 'orange']
              ].map(([l, n, c]) => `
                <div class="flex items-center gap-3">
                  <span class="text-sm text-gray-600 w-32">${l}</span>
                  <div class="flex-1 bg-gray-100 rounded-full h-2"><div class="bg-${c}-500 h-2 rounded-full" style="width:${Math.min(100, (n/Math.max(1,d.users?.total||1))*100)}%"></div></div>
                  <span class="text-sm font-bold text-gray-900 w-6 text-right">${n}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <!-- Quick admin actions -->
        <div class="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 class="font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            ${[
              ['fa-id-card','orange','KYC Approvals','admin-kyc'],
              ['fa-stethoscope','green','Doctor Approvals','admin-doctors'],
              ['fa-chart-line','blue','Revenue Report','admin-revenue'],
              ['fa-box-open','purple','Package Pricing','admin-packages']
            ].map(([ic,col,l,p]) => `
              <button onclick="showPage('${p}')" class="flex flex-col items-center gap-2 p-4 bg-${col}-50 hover:bg-${col}-100 rounded-xl transition">
                <i class="fas ${ic} text-${col}-600 text-xl"></i>
                <span class="text-xs font-medium text-gray-700 text-center">${l}</span>
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// ADMIN USERS
// ─────────────────────────────────────────────────────────────
async function renderAdminUsers(el) {
  const res = await API.get('/admin/users');
  const users = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">User Management</h2>
          <div class="flex gap-2">
            <select onchange="filterAdminUsers(this.value)" class="px-3 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500 outline-none">
              <option value="">All Roles</option>
              <option value="super_admin">Admin</option>
              <option value="family_member">Family</option>
              <option value="caretaker">Caretaker</option>
              <option value="doctor">Doctor</option>
              <option value="patient">Patient</option>
            </select>
          </div>
        </div>
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-sm" id="users-table">
              <thead class="bg-gray-50 border-b border-gray-100">
                <tr>${['Name','Email','Role','City','Verified','Status','Actions'].map(h=>`<th class="text-left py-3 px-4 text-gray-500 font-medium text-xs">${h}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${users.map(u => `
                  <tr class="border-b border-gray-50 hover:bg-gray-50" id="user-row-${u.id}">
                    <td class="py-3 px-4">
                      <div class="flex items-center gap-2">
                        <div class="w-8 h-8 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">${u.name?.charAt(0)}</div>
                        <span class="font-medium text-gray-900">${u.name}</span>
                      </div>
                    </td>
                    <td class="py-3 px-4 text-gray-600">${u.email}</td>
                    <td class="py-3 px-4"><span class="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full capitalize">${u.role?.replace(/_/g,' ')}</span></td>
                    <td class="py-3 px-4 text-gray-600">${u.city}</td>
                    <td class="py-3 px-4">${u.isVerified ? '<i class="fas fa-check-circle text-green-500"></i>' : '<i class="fas fa-times-circle text-red-400"></i>'}</td>
                    <td class="py-3 px-4">${u.isActive ? '<span class="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">Active</span>' : '<span class="px-2 py-0.5 bg-red-100 text-red-700 text-xs rounded-full">Inactive</span>'}</td>
                    <td class="py-3 px-4">
                      <div class="flex gap-2">
                        <button onclick="toggleUser('${u.id}')" title="Toggle" class="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"><i class="fas fa-toggle-on"></i></button>
                        <button onclick="adminResetPassword('${u.id}','${u.name}')" title="Reset Password" class="p-1.5 text-gray-500 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition"><i class="fas fa-key"></i></button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

async function toggleUser(id) {
  const res = await API.put('/admin/users/' + id + '/toggle', {});
  if (res.success) { toast(res.message, 'success'); showPage('admin-users'); }
}
window.toggleUser = toggleUser;

async function adminResetPassword(id, name) {
  const newPw = prompt(`Reset password for ${name}:\nEnter new password (min 6 chars):`);
  if (!newPw || newPw.length < 6) { toast('Password must be at least 6 characters', 'warning'); return; }
  const res = await API.post('/admin/users/' + id + '/reset-password', { newPassword: newPw });
  if (res.success) toast('Password reset for ' + name + '!', 'success');
  else toast(res.message, 'error');
}
window.adminResetPassword = adminResetPassword;

function filterAdminUsers(role) { showPage('admin-users'); }
window.filterAdminUsers = filterAdminUsers;

// ─────────────────────────────────────────────────────────────
// ADMIN KYC
// ─────────────────────────────────────────────────────────────
async function renderAdminKYC(el) {
  const res = await API.get('/admin/kyc?status=all');
  const list = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-6">Caretaker KYC Approvals</h2>
        <div class="space-y-4">
          ${list.map(ct => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div class="flex items-center gap-4">
                  <div class="w-12 h-12 bg-gradient-to-br from-${ct.gender==='female'?'pink':'blue'}-400 to-${ct.gender==='female'?'rose':'indigo'}-600 rounded-2xl flex items-center justify-center text-white font-bold">${ct.name?.charAt(0)}</div>
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-bold text-gray-900">${ct.name}</span>
                      ${genderBadge(ct.gender)}
                    </div>
                    <div class="text-sm text-gray-500">${ct.email} · ${ct.phone}</div>
                    <div class="text-xs text-gray-400">${ct.area}, ${ct.city} · ${ct.experience} yrs exp</div>
                    <div class="flex flex-wrap gap-1 mt-1">
                      ${(ct.skills||[]).map(s=>`<span class="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">${s.replace(/_/g,' ')}</span>`).join('')}
                    </div>
                  </div>
                </div>
                <div class="flex items-center gap-3">
                  ${badge(ct.kycStatus)}
                  ${ct.kycStatus === 'pending' ? `
                    <button onclick="updateKYC('${ct.id}','approved')" class="bg-green-500 hover:bg-green-600 text-white text-xs px-4 py-2 rounded-xl font-semibold transition">Approve</button>
                    <button onclick="updateKYC('${ct.id}','rejected')" class="bg-red-500 hover:bg-red-600 text-white text-xs px-4 py-2 rounded-xl font-semibold transition">Reject</button>
                  ` : ''}
                </div>
              </div>
            </div>
          `).join('') || '<div class="text-center py-8 text-gray-400">No KYC submissions</div>'}
        </div>
      </div>
    </div>
  </div>`;
}

async function updateKYC(id, status) {
  const res = await API.put('/admin/kyc/' + id, { status });
  if (res.success) { toast('KYC ' + status + '!', 'success'); showPage('admin-kyc'); }
  else toast(res.message, 'error');
}
window.updateKYC = updateKYC;

// ─────────────────────────────────────────────────────────────
// ADMIN BOOKINGS
// ─────────────────────────────────────────────────────────────
async function renderAdminBookings(el) {
  const res = await API.get('/bookings?limit=50');
  const data = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-4">All Bookings</h2>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          ${[['All',data.length,'gray'],['Pending',data.filter(b=>b.status==='pending').length,'yellow'],['Ongoing',data.filter(b=>['accepted','ongoing'].includes(b.status)).length,'green'],['Completed',data.filter(b=>b.status==='completed').length,'blue']].map(([l,n,c])=>`
            <div class="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center"><div class="text-2xl font-bold text-${c}-600">${n}</div><div class="text-xs text-gray-500">${l}</div></div>
          `).join('')}
        </div>
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-gray-50 border-b border-gray-100">
                <tr>${['ID','Caretaker','Category','Status','Amount','Commission','Caretaker Gets','Date'].map(h=>`<th class="text-left py-3 px-4 text-gray-500 font-medium text-xs">${h}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${data.map(b => `
                  <tr class="border-b border-gray-50 hover:bg-gray-50">
                    <td class="py-2.5 px-4 font-mono text-xs text-gray-400">${b.id}</td>
                    <td class="py-2.5 px-4">
                      <div class="font-medium text-gray-900">${b.caretakerName}</div>
                      ${b.caretakerGender ? genderBadge(b.caretakerGender) : ''}
                    </td>
                    <td class="py-2.5 px-4 text-xs">${bookingCategoryLabel(b.bookingCategory)}</td>
                    <td class="py-2.5 px-4">${badge(b.status)}</td>
                    <td class="py-2.5 px-4 font-semibold">${rupee(b.totalAmount)}</td>
                    <td class="py-2.5 px-4 text-red-600 font-semibold">-${rupee(b.commissionAmount)}</td>
                    <td class="py-2.5 px-4 text-green-600 font-semibold">${rupee(b.caretakerEarnings)}</td>
                    <td class="py-2.5 px-4 text-gray-500">${fmtDate(b.startDate)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// ADMIN REVENUE
// ─────────────────────────────────────────────────────────────
async function renderAdminRevenue(el) {
  const res = await API.get('/admin/analytics/revenue');
  const d = res.data || {};
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-6">Revenue & Commission Analytics</h2>

        <!-- Commission breakdown -->
        <div class="bg-gradient-to-r from-green-600 to-teal-700 text-white rounded-2xl p-6 mb-6">
          <div class="grid grid-cols-3 gap-6 text-center">
            <div>
              <div class="text-3xl font-bold">${rupee(d.total || 0)}</div>
              <div class="text-green-200 text-sm mt-1">Total Gross Revenue</div>
            </div>
            <div>
              <div class="text-3xl font-bold">${rupee(d.totalCommission || 0)}</div>
              <div class="text-green-200 text-sm mt-1">Platform Commission (10%)</div>
            </div>
            <div>
              <div class="text-3xl font-bold">${rupee(d.totalCaretakerEarnings || 0)}</div>
              <div class="text-green-200 text-sm mt-1">Paid to Caretakers (90%)</div>
            </div>
          </div>
        </div>

        <!-- Monthly breakdown -->
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h3 class="font-bold text-gray-900 mb-4">Monthly Breakdown</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead><tr class="border-b border-gray-100">${['Month','Gross Revenue','Platform 10%','Caretaker 90%'].map(h=>`<th class="text-left py-2 px-3 text-gray-500 font-medium text-xs">${h}</th>`).join('')}</tr></thead>
              <tbody>
                ${Object.entries(d.monthly || {}).map(([m, v]) => `
                  <tr class="border-b border-gray-50">
                    <td class="py-2.5 px-3 font-medium text-gray-700">${m}</td>
                    <td class="py-2.5 px-3 font-bold text-gray-900">${rupee(v.gross || v)}</td>
                    <td class="py-2.5 px-3 text-red-600 font-semibold">${rupee(v.commission || 0)}</td>
                    <td class="py-2.5 px-3 text-green-600 font-semibold">${rupee(v.caretakerEarnings || 0)}</td>
                  </tr>
                `).join('') || '<tr><td colspan="4" class="py-4 text-center text-gray-400">No revenue data</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 class="font-bold text-gray-900 mb-4">Revenue by Plan</h3>
          <div class="grid grid-cols-3 gap-4">
            ${[['Basic',d.byPlan?.basic,'blue'],['Premium',d.byPlan?.premium,'green'],['Emergency',d.byPlan?.emergency,'red']].map(([l,v,c])=>`
              <div class="bg-${c}-50 rounded-xl p-5 text-center border border-${c}-100">
                <div class="text-xl font-bold text-${c}-600">${rupee(v||0)}</div>
                <div class="text-xs text-gray-600 mt-1">${l} Plan</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────────
// ADMIN DOCTORS
// ─────────────────────────────────────────────────────────────
async function renderAdminDoctors(el) {
  const res = await API.get('/admin/doctor-approvals?status=all');
  const docs = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-6">Doctor Approvals</h2>
        <div class="space-y-4">
          ${docs.map(d => `
            <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div class="font-bold text-gray-900">${d.name}</div>
                  <div class="text-blue-600 text-sm">${d.specialization}</div>
                  <div class="text-gray-500 text-sm">${d.qualification} · ${d.hospitalName}</div>
                  <div class="text-gray-400 text-xs">License: ${d.licenseNumber} · Fee: ${rupee(d.consultationFee)}</div>
                </div>
                <div class="flex items-center gap-3">
                  ${badge(d.approvalStatus)}
                  ${d.approvalStatus === 'pending' ? `
                    <button onclick="updateDoctorApproval('${d.id}','approved')" class="bg-green-500 hover:bg-green-600 text-white text-xs px-4 py-2 rounded-xl font-semibold transition">Approve</button>
                    <button onclick="updateDoctorApproval('${d.id}','rejected')" class="bg-red-500 hover:bg-red-600 text-white text-xs px-4 py-2 rounded-xl font-semibold transition">Reject</button>
                  ` : ''}
                </div>
              </div>
            </div>
          `).join('') || '<div class="text-center py-8 text-gray-400">No pending doctor approvals</div>'}
        </div>
      </div>
    </div>
  </div>`;
}

async function updateDoctorApproval(id, status) {
  const res = await API.put('/admin/doctor-approvals/' + id, { status });
  if (res.success) { toast('Doctor ' + status + '!', 'success'); showPage('admin-doctors'); }
}
window.updateDoctorApproval = updateDoctorApproval;

// ─────────────────────────────────────────────────────────────
// ADMIN PACKAGE PRICING
// ─────────────────────────────────────────────────────────────
async function renderAdminPackages(el) {
  const res = await API.get('/admin/packages');
  const plans = res.data || [];
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-xl font-bold text-gray-900">Package Pricing Management</h2>
          <button onclick="addNewPlan()" class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition"><i class="fas fa-plus"></i> Add Plan</button>
        </div>

        <!-- Commission info -->
        <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-center gap-3">
          <i class="fas fa-info-circle text-blue-500"></i>
          <div class="text-sm text-blue-800">
            <strong>Commission Setting:</strong> CareConnect takes <strong>10%</strong> on all caretaker bookings. This is fixed and separate from subscription plans.
            <button onclick="editCommission()" class="ml-2 underline hover:no-underline">Edit Commission Rate</button>
          </div>
        </div>

        <div class="grid sm:grid-cols-3 gap-6">
          ${plans.map(p => `
            <div class="bg-white rounded-2xl shadow-sm border-2 ${p.isActive ? 'border-blue-300' : 'border-gray-200'} p-6">
              <div class="flex items-start justify-between mb-4">
                <div>
                  <div class="font-bold text-gray-900 text-lg">${p.name}</div>
                  <span class="text-xs px-2 py-0.5 rounded-full ${p.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}">${p.isActive ? 'Active' : 'Inactive'}</span>
                </div>
                <div class="text-2xl font-poppins font-bold text-blue-600">${rupee(p.price)}</div>
              </div>
              <div class="text-sm text-gray-500 mb-3">Duration: ${p.duration}</div>
              <ul class="space-y-1 mb-4">
                ${(p.features||[]).map(f=>`<li class="text-xs text-gray-600 flex items-center gap-1"><i class="fas fa-check text-green-500 flex-shrink-0"></i>${f}</li>`).join('')}
              </ul>
              <div class="flex gap-2">
                <button onclick="editPlan('${p.id}','${p.name.replace(/'/g,'')}',${p.price},'${p.duration}',${JSON.stringify(p.features||[])})" class="flex-1 border border-blue-200 text-blue-600 hover:bg-blue-50 py-2 rounded-xl text-sm font-medium transition"><i class="fas fa-edit mr-1"></i>Edit</button>
                <button onclick="togglePlan('${p.id}',${!p.isActive})" class="px-3 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl text-sm transition"><i class="fas fa-toggle-${p.isActive ? 'on text-green' : 'off text-gray'}-500"></i></button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  </div>`;
}

// ── Modal helpers ────────────────────────────────────────────
function showModal(html) {
  let overlay = document.getElementById('global-modal');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'global-modal';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.45);padding:1rem';
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = `<div class="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-fade-in" onclick="event.stopPropagation()">${html}</div>`;
  overlay.style.display = 'flex';
}
function closeModal() {
  const m = document.getElementById('global-modal');
  if (m) m.style.display = 'none';
}
window.closeModal = closeModal;
window.showModal = showModal;

async function editPlan(id, name, price, duration, features) {
  const featStr = Array.isArray(features) ? features.join('\n') : '';
  showModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-bold text-gray-900">Edit Plan: ${name}</h3>
        <button onclick="closeModal()" class="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><i class="fas fa-times"></i></button>
      </div>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Plan Name</label>
          <input id="ep-name" type="text" value="${name}" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Price (₹)</label>
          <input id="ep-price" type="number" value="${price}" min="1" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Duration</label>
          <select id="ep-duration" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="1 month" ${duration==='1 month'?'selected':''}>1 Month</option>
            <option value="3 months" ${duration==='3 months'?'selected':''}>3 Months</option>
            <option value="6 months" ${duration==='6 months'?'selected':''}>6 Months</option>
            <option value="12 months" ${duration==='12 months'?'selected':''}>12 Months</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Features (one per line)</label>
          <textarea id="ep-features" rows="4" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Feature 1\nFeature 2">${featStr}</textarea>
        </div>
      </div>
      <div class="flex gap-3 mt-6">
        <button onclick="closeModal()" class="flex-1 border border-gray-200 text-gray-600 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
        <button onclick="savePlan('${id}')" class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-sm font-medium transition">Save Changes</button>
      </div>
    </div>`);
}
window.editPlan = editPlan;

async function savePlan(id) {
  const name = document.getElementById('ep-name')?.value?.trim();
  const price = parseFloat(document.getElementById('ep-price')?.value || '0');
  const duration = document.getElementById('ep-duration')?.value;
  const featRaw = document.getElementById('ep-features')?.value || '';
  const features = featRaw.split('\n').map(f => f.trim()).filter(Boolean);
  if (!name || !price) { toast('Name and price are required', 'error'); return; }
  const res = await API.put('/admin/packages/' + id, { name, price, duration, features });
  if (res.success) { closeModal(); toast('Plan updated successfully!', 'success'); showPage('admin-packages'); }
  else toast(res.message || 'Update failed', 'error');
}
window.savePlan = savePlan;

async function togglePlan(id, isActive) {
  const res = await API.put('/admin/packages/' + id, { isActive });
  if (res.success) { toast('Plan ' + (isActive ? 'activated' : 'deactivated') + '!', 'success'); showPage('admin-packages'); }
  else toast(res.message, 'error');
}
window.togglePlan = togglePlan;

async function addNewPlan() {
  showModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-bold text-gray-900">Add New Plan</h3>
        <button onclick="closeModal()" class="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><i class="fas fa-times"></i></button>
      </div>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Plan Name *</label>
          <input id="np-name" type="text" placeholder="e.g. Gold Care" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Plan Type *</label>
          <select id="np-type" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="basic">Basic</option>
            <option value="premium">Premium</option>
            <option value="emergency">Emergency</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Price (₹) *</label>
          <input id="np-price" type="number" placeholder="e.g. 2999" min="1" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Duration</label>
          <select id="np-duration" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="1 month">1 Month</option>
            <option value="3 months">3 Months</option>
            <option value="6 months">6 Months</option>
            <option value="12 months">12 Months</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Features (one per line)</label>
          <textarea id="np-features" rows="3" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Up to 10 bookings/month\n24/7 support\nHealth monitoring"></textarea>
        </div>
      </div>
      <div class="flex gap-3 mt-6">
        <button onclick="closeModal()" class="flex-1 border border-gray-200 text-gray-600 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 transition">Cancel</button>
        <button onclick="createNewPlan()" class="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-xl text-sm font-medium transition"><i class="fas fa-plus mr-1"></i>Create Plan</button>
      </div>
    </div>`);
}
window.addNewPlan = addNewPlan;

async function createNewPlan() {
  const name = document.getElementById('np-name')?.value?.trim();
  const type = document.getElementById('np-type')?.value;
  const price = parseFloat(document.getElementById('np-price')?.value || '0');
  const duration = document.getElementById('np-duration')?.value;
  const featRaw = document.getElementById('np-features')?.value || '';
  const features = featRaw.split('\n').map(f => f.trim()).filter(Boolean);
  if (!name || !price) { toast('Name and price are required', 'error'); return; }
  const res = await API.post('/admin/packages', { name, type, price, duration, features });
  if (res.success) { closeModal(); toast('Plan created successfully!', 'success'); showPage('admin-packages'); }
  else toast(res.message || 'Creation failed', 'error');
}
window.createNewPlan = createNewPlan;

async function editCommission() {
  // Load current commission stats
  const res = await API.get('/admin/commission');
  const d = res.data || {};
  showModal(`
    <div class="p-6">
      <div class="flex items-center justify-between mb-4">
        <h3 class="text-lg font-bold text-gray-900">Commission Settings</h3>
        <button onclick="closeModal()" class="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400"><i class="fas fa-times"></i></button>
      </div>
      <div class="bg-blue-50 rounded-xl p-4 mb-4">
        <div class="text-center">
          <div class="text-4xl font-bold text-blue-600 mb-1">${d.commissionPercent || '10%'}</div>
          <div class="text-sm text-blue-700">Current Platform Commission Rate</div>
        </div>
      </div>
      <div class="space-y-3 mb-4">
        <div class="flex justify-between items-center py-2 border-b border-gray-100">
          <span class="text-sm text-gray-600">Total Commission Earned</span>
          <span class="font-semibold text-green-600">${rupee(d.totalCommissionEarned || 0)}</span>
        </div>
        <div class="flex justify-between items-center py-2 border-b border-gray-100">
          <span class="text-sm text-gray-600">Total Caretaker Payouts</span>
          <span class="font-semibold text-blue-600">${rupee(d.totalCaretakerPayouts || 0)}</span>
        </div>
        <div class="flex justify-between items-center py-2">
          <span class="text-sm text-gray-600">Caretaker Earnings Rate</span>
          <span class="font-semibold text-gray-800">90% of booking value</span>
        </div>
      </div>
      <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
        <p class="text-xs text-amber-800"><i class="fas fa-info-circle mr-1"></i>
          The 10% commission applies to all caretaker bookings. Subscription plan payments (Basic, Premium, Emergency) are 100% platform revenue.
        </p>
      </div>
      <div>
        <label class="block text-sm font-medium text-gray-700 mb-1">Commission Rate (%)</label>
        <div class="flex gap-2">
          <input id="comm-rate" type="number" value="10" min="1" max="30" class="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <button onclick="closeModal();toast('Commission rate changes require a redeployment. Contact tech team.','warning')" class="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition">Request Change</button>
        </div>
        <p class="text-xs text-gray-400 mt-1">Rate changes require code update + redeployment.</p>
      </div>
      <button onclick="closeModal()" class="w-full mt-4 border border-gray-200 text-gray-600 py-2 rounded-xl text-sm font-medium hover:bg-gray-50 transition">Close</button>
    </div>`);
}
window.editCommission = editCommission;

// ─────────────────────────────────────────────────────────────
// ADMIN MAP
// ─────────────────────────────────────────────────────────────
async function renderAdminMap(el) {
  el.innerHTML = `
  <div class="max-w-screen-xl mx-auto px-4 py-6">
    <div class="flex gap-6">
      ${sidebar(adminLinks())}
      <div class="flex-1 min-w-0">
        ${mobileNav(adminLinks())}
        <h2 class="text-xl font-bold text-gray-900 mb-4">GIS Platform Map</h2>
        <div class="flex flex-wrap gap-3 mb-4">
          <span class="flex items-center gap-1 text-sm"><div class="w-3 h-3 rounded-full bg-blue-500"></div>Caretaker (Lady)</span>
          <span class="flex items-center gap-1 text-sm"><div class="w-3 h-3 rounded-full bg-indigo-500"></div>Caretaker (Gentleman)</span>
          <span class="flex items-center gap-1 text-sm"><div class="w-3 h-3 rounded-full bg-red-500"></div>Patient</span>
          <span class="flex items-center gap-1 text-sm"><div class="w-3 h-3 rounded-full bg-green-400"></div>Available</span>
          <span class="flex items-center gap-1 text-sm"><div class="w-3 h-3 rounded-full bg-gray-400"></div>Busy</span>
        </div>
        <div id="admin-map" class="w-full rounded-2xl overflow-hidden shadow-sm border border-gray-200" style="height:500px"></div>
      </div>
    </div>
  </div>`;

  setTimeout(async () => {
    if (!window.L) return;
    const map = L.map('admin-map').setView([19.0760, 72.8777], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    const res = await API.get('/admin/map/locations');
    if (res.success) {
      res.data.caretakers.forEach(ct => {
        const color = ct.gender === 'female' ? '#ec4899' : '#3b82f6';
        const avail = ct.isAvailable ? '#22c55e' : '#9ca3af';
        L.circleMarker([ct.lat, ct.lng], { color: avail, radius: 12, fillColor: color, fillOpacity: 0.85, weight: 2 })
          .addTo(map)
          .bindPopup(`<strong>${ct.name}</strong><br>${ct.gender === 'female' ? '👩 Lady' : '👨 Gentleman'}<br>⭐ ${ct.rating}<br>📍 ${ct.area}<br>${ct.isAvailable ? '✅ Available' : '❌ Busy'}<br>Bookings: ${ct.totalBookings || 0}`);
      });
      res.data.patients.forEach(pt => {
        L.circleMarker([pt.lat, pt.lng], { color: '#dc2626', radius: 12, fillColor: '#ef4444', fillOpacity: 0.85, weight: 2 })
          .addTo(map).bindPopup(`<strong>${pt.name}</strong><br>🏠 Patient<br>📍 ${pt.address}`);
      });
    }
  }, 400);
}

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    const ls = document.getElementById('loading-screen');
    const ma = document.getElementById('main-app');
    if (ls) ls.style.opacity = '0';
    if (ls) setTimeout(() => ls && ls.remove(), 400);
    if (ma) ma.classList.remove('hidden');
    initAuth();
  }, 1200);
});

// Expose global functions
Object.assign(window, {
  login, logout, register, forgotPassword, resetPassword, verifyOTP,
  toggleNotifications, markAllRead, toggleUserMenu, toggleMobileMenu, closeMobileMenu,
  showPage, loadCaretakers
});
