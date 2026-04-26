/**
 * CareConnect - Frontend Application
 * Complete SPA with role-based dashboards
 */

// ── State Management ─────────────────────────────────────────────────────
const State = {
  user: null,
  token: null,
  currentPage: 'landing',
  notifications: [],
  charts: {},

  setUser(user, token) {
    this.user = user;
    this.token = token;
    localStorage.setItem('cc_user', JSON.stringify(user));
    localStorage.setItem('cc_token', token);
  },
  clearUser() {
    this.user = null;
    this.token = null;
    localStorage.removeItem('cc_user');
    localStorage.removeItem('cc_token');
  },
  loadFromStorage() {
    try {
      const u = localStorage.getItem('cc_user');
      const t = localStorage.getItem('cc_token');
      if (u && t) { this.user = JSON.parse(u); this.token = t; }
    } catch {}
  }
};

// ── API Helper ───────────────────────────────────────────────────────────
const API = {
  base: '/api',
  async request(method, path, data) {
    const opts = {
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    if (State.token) opts.headers['Authorization'] = `Bearer ${State.token}`;
    if (data) opts.body = JSON.stringify(data);
    try {
      const res = await fetch(`${this.base}${path}`, opts);
      return await res.json();
    } catch(e) {
      return { success: false, message: 'Network error. Please try again.' };
    }
  },
  get: (p) => API.request('GET', p),
  post: (p, d) => API.request('POST', p, d),
  put: (p, d) => API.request('PUT', p, d),
  delete: (p) => API.request('DELETE', p)
};

// ── Toast Notifications ──────────────────────────────────────────────────
function toast(message, type = 'success', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: 'fa-check-circle text-green-500', error: 'fa-times-circle text-red-500', warning: 'fa-exclamation-triangle text-yellow-500', info: 'fa-info-circle text-blue-500' };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fas ${icons[type] || icons.info} text-lg mt-0.5 flex-shrink-0"></i><div class="flex-1"><p class="text-sm font-semibold text-gray-800">${message}</p></div><button onclick="this.parentElement.remove()" class="text-gray-400 hover:text-gray-600 ml-2"><i class="fas fa-times text-sm"></i></button>`;
  container.appendChild(t);
  setTimeout(() => { if (t.parentNode) t.style.opacity = '0'; setTimeout(() => t.remove(), 300); }, duration);
}

// ── Modal ────────────────────────────────────────────────────────────────
function openModal(title, content, footerBtns = '') {
  closeModal();
  const overlay = document.createElement('div');
  overlay.id = 'global-modal';
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3 class="text-lg font-bold text-gray-900">${title}</h3><button onclick="closeModal()" class="p-1 hover:bg-gray-100 rounded-lg"><i class="fas fa-times text-gray-500"></i></button></div>
      <div class="modal-body">${content}</div>
      ${footerBtns ? `<div class="modal-footer">${footerBtns}</div>` : ''}
    </div>`;
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}
function closeModal() { document.getElementById('global-modal')?.remove(); }

// ── Navigation ───────────────────────────────────────────────────────────
function showPage(page, params = {}) {
  State.currentPage = page;
  // Destroy old charts
  Object.values(State.charts).forEach(c => { try { c.destroy(); } catch {} });
  State.charts = {};

  const content = document.getElementById('page-content');
  if (!content) return;

  const pages = {
    landing: renderLanding,
    login: renderLogin,
    register: renderRegister,
    'forgot-password': renderForgotPassword,
    dashboard: renderDashboard,
    caretakers: renderCaretakers,
    doctors: renderDoctors,
    bookings: renderBookings,
    'new-booking': renderNewBooking,
    health: renderHealthMonitoring,
    emergency: renderEmergency,
    medicines: renderMedicines,
    payments: renderPayments,
    reviews: renderReviews,
    admin: renderAdminPanel,
    map: renderMapView,
    profile: renderProfile,
    settings: renderSettings,
    notifications: renderNotificationsPage
  };

  const renderer = pages[page];
  if (renderer) {
    content.innerHTML = `<div class="page">${renderer(params)}</div>`;
    if (typeof window[`init_${page.replace(/-/g,'_')}`] === 'function') {
      window[`init_${page.replace(/-/g,'_')}`](params);
    }
  } else {
    content.innerHTML = '<div class="p-8 text-center text-gray-500">Page not found</div>';
  }
}

function navigateTo(page) { showPage(page); }

// ── Auth Helpers ─────────────────────────────────────────────────────────
function updateNavForAuth() {
  const pub = document.getElementById('nav-public');
  const auth = document.getElementById('nav-auth');
  if (State.user) {
    pub && (pub.style.display = 'none');
    auth && (auth.style.display = 'flex');
    const initials = State.user.name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2);
    const el = document.getElementById('nav-avatar');
    if (el) el.textContent = initials;
    const elName = document.getElementById('nav-username');
    if (elName) elName.textContent = State.user.name.split(' ')[0];
    const elRole = document.getElementById('nav-role');
    if (elRole) elRole.textContent = formatRole(State.user.role);
    const dn = document.getElementById('dropdown-name');
    if (dn) dn.textContent = State.user.name;
    const de = document.getElementById('dropdown-email');
    if (de) de.textContent = State.user.email;
    loadNotificationBadge();
  } else {
    pub && (pub.style.display = '');
    auth && (auth.style.display = 'none');
  }
}

function formatRole(role) {
  const map = { super_admin: 'Super Admin', doctor: 'Doctor', caretaker: 'Caretaker', family_member: 'Family Member', patient: 'Patient' };
  return map[role] || role;
}

function getRoleColor(role) {
  const map = { super_admin: '#581c87', doctor: '#1e40af', caretaker: '#065f46', family_member: '#c2410c', patient: '#374151' };
  return map[role] || '#374151';
}

async function loadNotificationBadge() {
  if (!State.user) return;
  const res = await API.get(`/notifications?userId=${State.user.id}&unread=true`);
  if (res.success && res.unreadCount > 0) {
    const badge = document.getElementById('notif-badge');
    if (badge) { badge.textContent = res.unreadCount > 9 ? '9+' : res.unreadCount; badge.classList.remove('hidden'); }
  }
}

function toggleUserMenu() {
  const d = document.getElementById('user-dropdown');
  if (d) d.classList.toggle('hidden');
}
function toggleNotifications() {
  const p = document.getElementById('notifications-panel');
  if (p) { p.classList.toggle('hidden'); if (!p.classList.contains('hidden')) loadNotificationsPanel(); }
  document.getElementById('user-dropdown')?.classList.add('hidden');
}
function toggleMobileMenu() {
  document.getElementById('mobile-menu')?.classList.remove('hidden');
}
function closeMobileMenu() {
  document.getElementById('mobile-menu')?.classList.add('hidden');
}

async function loadNotificationsPanel() {
  if (!State.user) return;
  const res = await API.get(`/notifications?userId=${State.user.id}`);
  const list = document.getElementById('notifications-list');
  if (!list) return;
  if (!res.success || !res.data?.length) {
    list.innerHTML = '<div class="p-6 text-center text-gray-400 text-sm">No notifications</div>';
    return;
  }
  const typeIcons = { booking: 'fa-calendar', payment: 'fa-credit-card', emergency: 'fa-exclamation-triangle', health: 'fa-heart-pulse', medicine: 'fa-pills', system: 'fa-bell' };
  list.innerHTML = res.data.slice(0, 10).map(n => `
    <div class="notif-item ${n.isRead ? '' : 'unread'}" onclick="markNotifRead('${n.id}', this)">
      <div class="flex items-start gap-3">
        <div class="w-8 h-8 rounded-full notif-icon-${n.type} flex items-center justify-center flex-shrink-0 mt-0.5">
          <i class="fas ${typeIcons[n.type] || 'fa-bell'} text-xs"></i>
        </div>
        <div class="flex-1 min-w-0">
          <p class="text-sm font-semibold text-gray-900">${n.title}</p>
          <p class="text-xs text-gray-500 mt-0.5 line-clamp-2">${n.message}</p>
          <p class="text-xs text-gray-400 mt-1">${timeAgo(n.createdAt)}</p>
        </div>
      </div>
    </div>`).join('');
}

async function markNotifRead(id, el) {
  await API.put(`/notifications/${id}/read`);
  el?.classList.remove('unread');
  loadNotificationBadge();
}

async function markAllRead() {
  if (!State.user) return;
  await API.put('/notifications/mark-all-read', { userId: State.user.id });
  document.getElementById('notif-badge')?.classList.add('hidden');
  loadNotificationsPanel();
}

function logout() {
  State.clearUser();
  updateNavForAuth();
  showPage('landing');
  toast('Logged out successfully', 'info');
}

// ── Utility Functions ────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatCurrency(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function starRating(rating) {
  return Array.from({ length: 5 }, (_, i) =>
    `<i class="fas fa-star ${i < Math.round(rating) ? 'text-yellow-400' : 'text-gray-200'}" style="font-size:.8rem"></i>`
  ).join('');
}

function statusBadge(status) {
  return `<span class="badge badge-${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>`;
}

function getVitalStatus(type, value) {
  if (type === 'bp') {
    const sys = parseInt(value.split('/')[0]);
    if (sys > 140) return 'danger'; if (sys > 130) return 'warning'; return 'normal';
  }
  if (type === 'sugar') { if (value > 180) return 'danger'; if (value > 140) return 'warning'; return 'normal'; }
  if (type === 'pulse') { if (value > 100 || value < 50) return 'danger'; if (value > 90) return 'warning'; return 'normal'; }
  if (type === 'spo2') { if (value < 95) return 'danger'; if (value < 97) return 'warning'; return 'normal'; }
  return 'normal';
}

function getSidebarLinks() {
  const role = State.user?.role;
  const allLinks = {
    super_admin: [
      { label: 'Dashboard', icon: 'fa-gauge', page: 'dashboard' },
      { label: 'Users', icon: 'fa-users', page: 'admin', section: 'users' },
      { label: 'KYC Verification', icon: 'fa-id-card', page: 'admin', section: 'kyc' },
      { label: 'Doctor Approvals', icon: 'fa-user-md', page: 'admin', section: 'doctors' },
      { label: 'Bookings', icon: 'fa-calendar-check', page: 'bookings' },
      { label: 'Payments & Revenue', icon: 'fa-chart-bar', page: 'payments' },
      { label: 'Emergency Logs', icon: 'fa-exclamation-triangle', page: 'emergency' },
      { label: 'Reviews', icon: 'fa-star', page: 'reviews' },
      { label: 'Map View', icon: 'fa-map', page: 'map' },
      { label: 'Notifications', icon: 'fa-bell', page: 'notifications' }
    ],
    doctor: [
      { label: 'Dashboard', icon: 'fa-gauge', page: 'dashboard' },
      { label: 'My Patients', icon: 'fa-hospital-user', page: 'health' },
      { label: 'Health Logs', icon: 'fa-heart-pulse', page: 'health' },
      { label: 'Emergency Alerts', icon: 'fa-exclamation-triangle', page: 'emergency' },
      { label: 'Medicines', icon: 'fa-pills', page: 'medicines' },
      { label: 'Notifications', icon: 'fa-bell', page: 'notifications' }
    ],
    caretaker: [
      { label: 'Dashboard', icon: 'fa-gauge', page: 'dashboard' },
      { label: 'My Bookings', icon: 'fa-calendar', page: 'bookings' },
      { label: 'Health Logs', icon: 'fa-heart-pulse', page: 'health' },
      { label: 'Medicine Reminders', icon: 'fa-pills', page: 'medicines' },
      { label: 'Emergency', icon: 'fa-exclamation-triangle', page: 'emergency' },
      { label: 'Notifications', icon: 'fa-bell', page: 'notifications' }
    ],
    family_member: [
      { label: 'Dashboard', icon: 'fa-gauge', page: 'dashboard' },
      { label: 'Find Caretakers', icon: 'fa-search', page: 'caretakers' },
      { label: 'Find Doctors', icon: 'fa-stethoscope', page: 'doctors' },
      { label: 'My Bookings', icon: 'fa-calendar', page: 'bookings' },
      { label: 'Health Monitoring', icon: 'fa-heart-pulse', page: 'health' },
      { label: 'Medicines', icon: 'fa-pills', page: 'medicines' },
      { label: 'Emergency', icon: 'fa-exclamation-triangle', page: 'emergency' },
      { label: 'Payments', icon: 'fa-credit-card', page: 'payments' },
      { label: 'Reviews', icon: 'fa-star', page: 'reviews' },
      { label: 'Notifications', icon: 'fa-bell', page: 'notifications' }
    ],
    patient: [
      { label: 'Dashboard', icon: 'fa-gauge', page: 'dashboard' },
      { label: 'My Health', icon: 'fa-heart-pulse', page: 'health' },
      { label: 'Medicines', icon: 'fa-pills', page: 'medicines' },
      { label: 'Emergency SOS', icon: 'fa-exclamation-triangle', page: 'emergency' },
      { label: 'Notifications', icon: 'fa-bell', page: 'notifications' }
    ]
  };
  return allLinks[role] || [];
}

function renderSidebar(activePage) {
  const links = getSidebarLinks();
  return `<div class="sidebar" id="main-sidebar">
    <div class="py-4">
      <div class="px-4 py-3 mb-2">
        <div class="flex items-center gap-3">
          <div class="profile-avatar" style="width:44px;height:44px;font-size:1.1rem;background:linear-gradient(135deg,#60a5fa,#a78bfa)">
            ${State.user?.name.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2)}
          </div>
          <div>
            <div class="text-white font-semibold text-sm">${State.user?.name || ''}</div>
            <div class="text-blue-200 text-xs">${formatRole(State.user?.role || '')}</div>
          </div>
        </div>
      </div>
      ${links.map(l => `
        <a class="sidebar-link ${activePage === l.page ? 'active' : ''}" onclick="showPage('${l.page}')">
          <i class="fas ${l.icon}"></i>
          <span>${l.label}</span>
        </a>`).join('')}
      <div class="border-t border-white/10 mt-4 pt-4">
        <a class="sidebar-link" onclick="showPage('profile')"><i class="fas fa-user"></i><span>My Profile</span></a>
        <a class="sidebar-link text-red-300 hover:text-red-100" onclick="logout()"><i class="fas fa-sign-out-alt"></i><span>Logout</span></a>
      </div>
    </div>
  </div>`;
}

// ════════════════════════════════════════════════════════════════════════
// PAGES
// ════════════════════════════════════════════════════════════════════════

// ── LANDING PAGE ─────────────────────────────────────────────────────────
function renderLanding() {
  return `
  <div>
    <!-- Hero -->
    <section class="hero-gradient hero-pattern min-h-screen flex items-center relative overflow-hidden" style="padding-top:4rem">
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div class="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div class="absolute bottom-0 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl"></div>
      </div>
      <div class="max-w-screen-xl mx-auto px-6 py-20 w-full">
        <div class="grid md:grid-cols-2 gap-16 items-center">
          <div class="text-white animate-fade-in">
            <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 mb-6">
              <span class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              <span class="text-sm font-medium text-blue-200">Trusted by 10,000+ Families Across India</span>
            </div>
            <h1 class="text-5xl md:text-6xl font-poppins font-bold leading-tight mb-6">
              Care for Your<br/>Loved Ones,<br/><span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-cyan-300">Simplified.</span>
            </h1>
            <p class="text-lg text-blue-200 mb-8 leading-relaxed max-w-lg">
              Connect with verified caretakers (aaya), consult specialist doctors, track health vitals, and get instant emergency support — all in one platform.
            </p>
            <div class="flex flex-wrap gap-4 mb-10">
              <button onclick="showPage('register')" class="btn btn-primary btn-lg text-base shadow-2xl">
                <i class="fas fa-user-plus"></i> Get Started Free
              </button>
              <button onclick="showPage('login')" class="btn btn-lg text-white bg-white/10 border border-white/20 hover:bg-white/20 text-base">
                <i class="fas fa-sign-in-alt"></i> Sign In
              </button>
            </div>
            <div class="flex flex-wrap gap-6">
              <div class="flex items-center gap-2 text-blue-200 text-sm"><i class="fas fa-shield-alt text-green-400"></i> KYC-Verified Caretakers</div>
              <div class="flex items-center gap-2 text-blue-200 text-sm"><i class="fas fa-lock text-green-400"></i> Secure & Encrypted</div>
              <div class="flex items-center gap-2 text-blue-200 text-sm"><i class="fas fa-headset text-green-400"></i> 24/7 Emergency Support</div>
            </div>
          </div>
          <div class="hidden md:flex justify-center animate-float">
            <div class="relative">
              <div class="w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-3xl backdrop-blur-sm border border-white/10 flex items-center justify-center">
                <i class="fas fa-heart-pulse text-white/30" style="font-size:10rem"></i>
              </div>
              <!-- Floating cards -->
              <div class="absolute -top-4 -right-8 bg-white rounded-2xl p-4 shadow-2xl w-48">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <i class="fas fa-check text-green-600"></i>
                  </div>
                  <div>
                    <div class="text-xs text-gray-500">Booking Status</div>
                    <div class="text-sm font-bold text-gray-900">Active ✓</div>
                  </div>
                </div>
              </div>
              <div class="absolute -bottom-4 -left-8 bg-white rounded-2xl p-4 shadow-2xl w-52">
                <div class="flex items-center gap-2 mb-2">
                  <i class="fas fa-heart-pulse text-red-500"></i>
                  <span class="text-xs font-bold text-gray-700">Live Vitals</span>
                </div>
                <div class="flex gap-3 text-xs">
                  <div><span class="font-bold text-gray-900">128/80</span><div class="text-gray-400">BP</div></div>
                  <div><span class="font-bold text-gray-900">130</span><div class="text-gray-400">Sugar</div></div>
                  <div><span class="font-bold text-gray-900">75</span><div class="text-gray-400">Pulse</div></div>
                </div>
              </div>
              <div class="absolute top-1/2 -right-12 bg-red-500 text-white rounded-xl p-3 shadow-xl">
                <i class="fas fa-exclamation-triangle text-lg"></i>
                <div class="text-xs font-bold mt-1">SOS</div>
              </div>
            </div>
          </div>
        </div>
        <!-- Stats bar -->
        <div class="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 border-t border-white/10 pt-12">
          ${[['500+','Verified Caretakers'],['200+','Specialist Doctors'],['10K+','Families Served'],['99.9%','Uptime SLA']].map(([n,l]) =>
            `<div class="text-center"><div class="text-3xl font-poppins font-bold text-white">${n}</div><div class="text-blue-300 text-sm mt-1">${l}</div></div>`
          ).join('')}
        </div>
      </div>
    </section>

    <!-- Features -->
    <section id="features" class="py-20 bg-white">
      <div class="max-w-screen-xl mx-auto px-6">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">Everything You Need for Complete Care</h2>
          <p class="text-gray-500 text-lg max-w-2xl mx-auto">A comprehensive platform designed to make elderly care management seamless, safe, and stress-free.</p>
        </div>
        <div class="grid md:grid-cols-3 gap-8">
          ${[
            ['fa-magnifying-glass','bg-blue-100 text-blue-600','Smart Matching Engine','AI-powered matching of caretakers based on location, skills, availability, and patient needs.'],
            ['fa-calendar-check','bg-green-100 text-green-600','Flexible Booking','Book caretakers by the hour, day, or month with instant calendar scheduling and management.'],
            ['fa-map-location-dot','bg-orange-100 text-orange-600','Live GPS Tracking','Real-time caretaker location tracking with geo-fencing alerts if they leave the assigned area.'],
            ['fa-heart-pulse','bg-red-100 text-red-600','Health Monitoring','Daily vitals logging (BP, sugar, pulse) with trend graphs, history, and AI-based predictions.'],
            ['fa-exclamation-triangle','bg-red-100 text-red-600','Emergency SOS','One-touch SOS button instantly notifies family, doctor, and nearest caretakers with location.'],
            ['fa-video','bg-purple-100 text-purple-600','Video Consultations','HD video calls with specialist doctors. View call history and schedule follow-ups easily.'],
            ['fa-pills','bg-indigo-100 text-indigo-600','Medicine Reminders','Smart medication scheduling with timely reminders for patients and caretakers alike.'],
            ['fa-credit-card','bg-teal-100 text-teal-600','Secure Payments','Integrated Razorpay with UPI, cards, wallets. Subscription plans for continuous care.'],
            ['fa-star','bg-yellow-100 text-yellow-600','Ratings & Reviews','Transparent review system for caretakers and doctors with admin moderation.']
          ].map(([icon,cls,title,desc]) => `
            <div class="card p-7 text-center hover:border-blue-200">
              <div class="feature-icon ${cls} mx-auto mb-4"><i class="fas ${icon} text-xl"></i></div>
              <h3 class="font-bold text-gray-900 text-lg mb-2">${title}</h3>
              <p class="text-gray-500 text-sm leading-relaxed">${desc}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section id="how-it-works" class="py-20 bg-gray-50">
      <div class="max-w-screen-xl mx-auto px-6">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">How CareConnect Works</h2>
          <p class="text-gray-500 text-lg">Get started in minutes</p>
        </div>
        <div class="grid md:grid-cols-4 gap-8 relative">
          <div class="hidden md:block absolute top-10 left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200"></div>
          ${[
            ['1','fa-user-plus','Register & Verify','Create your account, select your role, and verify with OTP.'],
            ['2','fa-search','Find & Match','Browse verified caretakers or doctors filtered by skills and location.'],
            ['3','fa-calendar-check','Book & Schedule','Choose booking type, schedule, and pay securely via Razorpay.'],
            ['4','fa-heart-pulse','Monitor & Stay Safe','Track vitals, get reminders, and use SOS for emergencies.']
          ].map(([n,icon,title,desc]) => `
            <div class="text-center relative">
              <div class="w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg relative z-10">
                <i class="fas ${icon} text-white text-2xl"></i>
                <div class="absolute -top-2 -right-2 w-7 h-7 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">${n}</div>
              </div>
              <h3 class="font-bold text-gray-900 text-lg mb-2">${title}</h3>
              <p class="text-gray-500 text-sm">${desc}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Pricing -->
    <section id="pricing" class="py-20 bg-white">
      <div class="max-w-screen-xl mx-auto px-6">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">Simple, Transparent Pricing</h2>
          <p class="text-gray-500 text-lg">Choose the plan that fits your care needs</p>
        </div>
        <div class="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          ${[
            ['Basic','₹999/month','bg-gray-50','text-gray-700','fa-seedling',['Up to 2 patients','5 caretaker bookings/mo','Health log access','Basic alerts','Email support']],
            ['Premium','₹2,999/month','bg-blue-600','text-white','fa-star',['Up to 5 patients','Unlimited bookings','Video consultations','Live GPS tracking','Priority support','AI health insights']],
            ['Emergency','₹4,999/month','bg-gray-900','text-white','fa-shield-alt',['All Premium features','24/7 emergency response','Dedicated case manager','Fall detection alerts','Ambulance coordination','Family dashboards']]
          ].map(([name, price, bg, txt, icon, features], i) => `
            <div class="pricing-card ${i === 1 ? 'featured' : ''}">
              <div class="text-center mb-6">
                <div class="w-12 h-12 ${i === 1 ? 'bg-white/20' : 'bg-blue-100'} rounded-xl flex items-center justify-center mx-auto mb-3">
                  <i class="fas ${icon} ${i === 1 ? 'text-white' : 'text-blue-600'} text-xl"></i>
                </div>
                <h3 class="text-xl font-poppins font-bold ${i === 1 ? 'text-white' : 'text-gray-900'}">${name}</h3>
                <div class="text-3xl font-poppins font-bold mt-2 ${i === 1 ? 'text-white' : 'text-blue-600'}">${price}</div>
              </div>
              <ul class="space-y-3 mb-8">
                ${features.map(f => `<li class="flex items-center gap-2 text-sm ${i === 1 ? 'text-blue-100' : 'text-gray-600'}"><i class="fas fa-check ${i === 1 ? 'text-green-300' : 'text-green-500'} w-4"></i>${f}</li>`).join('')}
              </ul>
              <button onclick="showPage('register')" class="btn w-full ${i === 1 ? 'bg-white text-blue-600 hover:bg-blue-50' : 'btn-primary'}">Get Started</button>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="py-20 hero-gradient">
      <div class="max-w-screen-xl mx-auto px-6 text-center text-white">
        <div class="animate-heartbeat inline-block mb-6"><i class="fas fa-heart text-red-400 text-4xl"></i></div>
        <h2 class="text-4xl font-poppins font-bold mb-4">Start Caring Better Today</h2>
        <p class="text-blue-200 text-lg mb-8 max-w-xl mx-auto">Join thousands of families who trust CareConnect for their loved ones' care.</p>
        <div class="flex justify-center gap-4 flex-wrap">
          <button onclick="showPage('register')" class="btn btn-lg bg-white text-blue-700 hover:bg-blue-50 shadow-xl">
            <i class="fas fa-rocket"></i> Start Free Trial
          </button>
          <button onclick="demoLogin('family_member')" class="btn btn-lg bg-white/10 border border-white/20 text-white hover:bg-white/20">
            <i class="fas fa-play"></i> Try Demo
          </button>
        </div>
        <div class="flex justify-center gap-6 mt-8 flex-wrap">
          ${[['family_member','Family'],['doctor','Doctor'],['caretaker','Caretaker'],['super_admin','Admin']].map(([r,l]) =>
            `<button onclick="demoLogin('${r}')" class="text-blue-200 hover:text-white text-sm underline underline-offset-2 transition">Demo as ${l}</button>`
          ).join('')}
        </div>
      </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-900 text-gray-400 py-12">
      <div class="max-w-screen-xl mx-auto px-6">
        <div class="grid md:grid-cols-4 gap-8 mb-10">
          <div>
            <div class="flex items-center gap-2 mb-4">
              <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center"><i class="fas fa-heart-pulse text-white text-sm"></i></div>
              <span class="text-white font-poppins font-bold text-lg">CareConnect</span>
            </div>
            <p class="text-sm leading-relaxed">India's most trusted elderly care management platform. Serving Mumbai, Thane, Navi Mumbai & beyond.</p>
          </div>
          ${[
            ['Services',['Find Caretakers','Consult Doctors','Emergency SOS','Health Monitoring']],
            ['Company',['About Us','Privacy Policy','Terms of Service','Contact']],
            ['Support',['Help Center','API Docs','Status','Careers']]
          ].map(([h,links]) => `
            <div>
              <h4 class="text-white font-semibold mb-4">${h}</h4>
              <ul class="space-y-2 text-sm">${links.map(l=>`<li><a class="hover:text-white cursor-pointer transition">${l}</a></li>`).join('')}</ul>
            </div>`).join('')}
        </div>
        <div class="border-t border-gray-800 pt-8 flex flex-wrap justify-between items-center gap-4">
          <p class="text-sm">© 2024 CareConnect. All rights reserved. Made with ❤️ in Mumbai, India.</p>
          <div class="flex gap-4">
            ${['fa-facebook','fa-twitter','fa-instagram','fa-linkedin'].map(i=>`<a class="w-9 h-9 bg-gray-800 hover:bg-blue-600 rounded-lg flex items-center justify-center cursor-pointer transition"><i class="fab ${i} text-sm text-gray-400 hover:text-white"></i></a>`).join('')}
          </div>
        </div>
      </div>
    </footer>
  </div>`;
}

// ── LOGIN PAGE ────────────────────────────────────────────────────────────
function renderLogin() {
  return `
  <div class="auth-container">
    <div class="auth-card">
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
          <i class="fas fa-heart-pulse text-white text-2xl"></i>
        </div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Welcome Back</h1>
        <p class="text-gray-500 text-sm mt-1">Sign in to CareConnect</p>
      </div>
      <form id="login-form" onsubmit="handleLogin(event)">
        <div class="space-y-5">
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <div class="relative">
              <i class="fas fa-envelope absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
              <input type="email" id="login-email" class="form-control pl-10" placeholder="you@example.com" value="family@careconnect.in" required />
            </div>
          </div>
          <div class="form-group">
            <div class="flex items-center justify-between">
              <label class="form-label">Password</label>
              <button type="button" onclick="showPage('forgot-password')" class="text-xs text-blue-600 hover:text-blue-700 font-medium">Forgot password?</button>
            </div>
            <div class="relative">
              <i class="fas fa-lock absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm"></i>
              <input type="password" id="login-password" class="form-control pl-10" placeholder="Enter your password" value="family123" required />
              <button type="button" onclick="togglePassword('login-password')" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <i class="fas fa-eye text-sm"></i>
              </button>
            </div>
          </div>
          <button type="submit" id="login-btn" class="btn btn-primary w-full btn-lg">
            <i class="fas fa-sign-in-alt"></i> Sign In
          </button>
        </div>
      </form>
      <div class="mt-6">
        <div class="relative"><div class="absolute inset-0 flex items-center"><div class="w-full border-t border-gray-200"></div></div><div class="relative flex justify-center text-xs text-gray-400 bg-white px-3">Quick Demo Login</div></div>
        <div class="grid grid-cols-2 gap-2 mt-3">
          ${[['family_member','Family','fa-users'],['doctor','Doctor','fa-stethoscope'],['caretaker','Caretaker','fa-user-nurse'],['super_admin','Admin','fa-shield']].map(([r,l,i]) =>
            `<button onclick="demoLogin('${r}')" class="btn btn-ghost text-xs border border-gray-200 hover:border-blue-300 hover:bg-blue-50 rounded-lg py-2">
              <i class="fas ${i} text-blue-500"></i>${l}
            </button>`
          ).join('')}
        </div>
      </div>
      <p class="text-center text-sm text-gray-500 mt-6">
        Don't have an account? <button onclick="showPage('register')" class="text-blue-600 font-semibold hover:text-blue-700">Register here</button>
      </p>
    </div>
  </div>`;
}

// ── REGISTER PAGE ─────────────────────────────────────────────────────────
function renderRegister() {
  return `
  <div class="auth-container">
    <div class="auth-card" style="max-width:520px">
      <div class="text-center mb-7">
        <div class="w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
          <i class="fas fa-heart-pulse text-white text-xl"></i>
        </div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Create Account</h1>
        <p class="text-gray-500 text-sm">Join CareConnect today</p>
      </div>
      <form id="register-form" onsubmit="handleRegister(event)">
        <div class="grid grid-cols-2 gap-4">
          <div class="form-group col-span-2">
            <label class="form-label">Full Name</label>
            <input type="text" id="reg-name" class="form-control" placeholder="Priya Sharma" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" id="reg-email" class="form-control" placeholder="priya@example.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Phone</label>
            <input type="tel" id="reg-phone" class="form-control" placeholder="9876543210" required />
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" id="reg-password" class="form-control" placeholder="Min 6 characters" required minlength="6" />
          </div>
          <div class="form-group">
            <label class="form-label">I am a...</label>
            <select id="reg-role" class="form-control form-select" required>
              <option value="">Select Role</option>
              <option value="family_member">Family Member</option>
              <option value="patient">Patient</option>
              <option value="caretaker">Caretaker (Aaya)</option>
              <option value="doctor">Doctor</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">City</label>
            <select id="reg-city" class="form-control form-select">
              <option>Mumbai</option><option>Thane</option><option>Navi Mumbai</option><option>Pune</option><option>Delhi</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Area / Locality</label>
            <input type="text" id="reg-area" class="form-control" placeholder="Andheri West" />
          </div>
        </div>
        <div class="flex items-start gap-3 mt-5">
          <input type="checkbox" id="reg-terms" class="mt-1 w-4 h-4 text-blue-600 rounded" required />
          <label for="reg-terms" class="text-sm text-gray-600">I agree to the <a class="text-blue-600 font-medium">Terms of Service</a> and <a class="text-blue-600 font-medium">Privacy Policy</a></label>
        </div>
        <button type="submit" id="reg-btn" class="btn btn-primary w-full btn-lg mt-5">
          <i class="fas fa-user-plus"></i> Create Account
        </button>
      </form>
      <p class="text-center text-sm text-gray-500 mt-5">
        Already have an account? <button onclick="showPage('login')" class="text-blue-600 font-semibold hover:text-blue-700">Sign in</button>
      </p>
    </div>
  </div>`;
}

// ── FORGOT PASSWORD ───────────────────────────────────────────────────────
function renderForgotPassword() {
  return `
  <div class="auth-container">
    <div class="auth-card">
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4"><i class="fas fa-lock-open text-orange-600 text-2xl"></i></div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Reset Password</h1>
        <p class="text-gray-500 text-sm mt-1">We'll send an OTP to your registered email</p>
      </div>
      <div id="fp-step1">
        <div class="form-group mb-5">
          <label class="form-label">Email Address</label>
          <input type="email" id="fp-email" class="form-control" placeholder="your@email.com" />
        </div>
        <button onclick="sendResetOTP()" class="btn btn-primary w-full">Send OTP</button>
      </div>
      <div id="fp-step2" class="hidden">
        <div class="space-y-4">
          <div class="form-group">
            <label class="form-label">Enter OTP</label>
            <input type="text" id="fp-otp" class="form-control text-center text-2xl tracking-widest" placeholder="000000" maxlength="6" />
          </div>
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input type="password" id="fp-newpw" class="form-control" placeholder="Enter new password" />
          </div>
          <button onclick="resetPassword()" class="btn btn-primary w-full">Reset Password</button>
        </div>
      </div>
      <p class="text-center text-sm text-gray-500 mt-6"><button onclick="showPage('login')" class="text-blue-600 font-semibold">← Back to Login</button></p>
    </div>
  </div>`;
}

// ── DASHBOARD (Role-based) ─────────────────────────────────────────────────
function renderDashboard() {
  if (!State.user) { showPage('login'); return ''; }
  const role = State.user.role;
  return `
  <div class="dashboard-layout">
    ${renderSidebar('dashboard')}
    <div class="dashboard-content" id="dashboard-main">
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Good ${getTimeOfDay()}, ${State.user.name.split(' ')[0]}! 👋</h1>
          <p class="text-gray-500 text-sm mt-1">${new Date().toLocaleDateString('en-IN', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
        </div>
        <div class="flex items-center gap-3">
          ${role !== 'patient' ? `<span class="badge badge-role-${role}">${formatRole(role)}</span>` : ''}
          <button onclick="showPage('notifications')" class="btn btn-ghost btn-sm border border-gray-200">
            <i class="fas fa-bell text-gray-500"></i> Alerts
          </button>
        </div>
      </div>
      <div id="dashboard-body">
        <div class="flex justify-center py-12"><div class="skeleton w-full h-64 rounded-2xl"></div></div>
      </div>
    </div>
  </div>`;
}

function getTimeOfDay() {
  const h = new Date().getHours();
  if (h < 12) return 'morning'; if (h < 17) return 'afternoon'; return 'evening';
}

async function init_dashboard() {
  if (!State.user) return;
  const role = State.user.role;
  const body = document.getElementById('dashboard-body');
  if (!body) return;

  if (role === 'super_admin') await loadAdminDashboard(body);
  else if (role === 'family_member') await loadFamilyDashboard(body);
  else if (role === 'doctor') await loadDoctorDashboard(body);
  else if (role === 'caretaker') await loadCaretakerDashboard(body);
  else if (role === 'patient') await loadPatientDashboard(body);
}

async function loadFamilyDashboard(body) {
  const res = await API.get(`/dashboard/family/${State.user.id}`);
  if (!res.success) { body.innerHTML = '<p class="text-red-500">Error loading dashboard</p>'; return; }
  const d = res.data;
  body.innerHTML = `
    <!-- Stats -->
    <div class="stats-grid">
      ${[
        ['fa-calendar-check','bg-blue-100 text-blue-600','Active Bookings', d.summary.activeBookings, 'text-blue-600'],
        ['fa-clock','bg-yellow-100 text-yellow-600','Pending Bookings', d.summary.pendingBookings, 'text-yellow-600'],
        ['fa-rupee-sign','bg-green-100 text-green-600','Total Spent', formatCurrency(d.summary.totalSpent), 'text-green-600'],
        ['fa-bell','bg-red-100 text-red-600','New Notifications', d.summary.unreadNotifications, 'text-red-600']
      ].map(([icon,cls,label,val,vc]) => `
        <div class="card-stat">
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm text-gray-500">${label}</span>
            <div class="stat-icon ${cls}"><i class="fas ${icon}"></i></div>
          </div>
          <div class="text-2xl font-bold ${vc}">${val}</div>
        </div>`).join('')}
    </div>

    <!-- Patient Health Cards -->
    <div class="grid md:grid-cols-2 gap-6 mb-6">
      ${d.patients.map(ph => ph.patient ? `
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-3">
              <div class="profile-avatar" style="width:48px;height:48px;font-size:1.2rem">${ph.patient.name.charAt(0)}</div>
              <div>
                <div class="font-bold text-gray-900">${ph.patient.name}</div>
                <div class="text-sm text-gray-500">Age ${ph.patient.age} · ${ph.patient.bloodGroup}</div>
              </div>
            </div>
            <button onclick="showPage('health')" class="btn btn-primary btn-sm"><i class="fas fa-heart-pulse"></i> Vitals</button>
          </div>
          ${ph.latestLog ? `
            <div class="grid grid-cols-4 gap-3">
              ${[
                ['fa-heart','BP',ph.latestLog.bp,'bp'],
                ['fa-droplet','Sugar',ph.latestLog.sugar+' mg/dL','sugar'],
                ['fa-pulse','Pulse',ph.latestLog.pulse+' bpm','pulse'],
                ['fa-lungs','SpO2',(ph.latestLog.oxygenSaturation||'--')+'%','spo2']
              ].map(([icon,label,val,type]) => {
                const vs = ph.latestLog ? getVitalStatus(type, type==='bp'?ph.latestLog.bp:type==='sugar'?ph.latestLog.sugar:type==='pulse'?ph.latestLog.pulse:ph.latestLog.oxygenSaturation) : 'normal';
                return `<div class="vital-card vital-${vs} text-center">
                  <i class="fas ${icon} vital-icon text-sm"></i>
                  <div class="vital-value" style="font-size:1rem">${val}</div>
                  <div class="vital-label">${label}</div>
                </div>`;
              }).join('')}
            </div>
            <p class="text-xs text-gray-400 mt-3">Updated: ${ph.latestLog.date}</p>` : '<p class="text-sm text-gray-400">No health logs yet</p>'}
        </div>` : '').join('')}
    </div>

    <div class="grid md:grid-cols-2 gap-6">
      <!-- Recent Bookings -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-900">Recent Bookings</h3>
          <button onclick="showPage('bookings')" class="text-blue-600 text-sm hover:text-blue-700">View all →</button>
        </div>
        ${d.recentBookings.length ? d.recentBookings.map(b => `
          <div class="flex items-center gap-3 py-3 border-b border-gray-100 last:border-0">
            <div class="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center"><i class="fas fa-user-nurse text-blue-500 text-sm"></i></div>
            <div class="flex-1">
              <div class="text-sm font-semibold text-gray-900">${b.caretakerName}</div>
              <div class="text-xs text-gray-500">${b.patientName} · ${b.type} · ${b.startDate}</div>
            </div>
            ${statusBadge(b.status)}
          </div>`).join('') : '<p class="text-gray-400 text-sm">No bookings yet. <button onclick="showPage(\'caretakers\')" class="text-blue-600">Find caretakers →</button></p>'}
        <button onclick="showPage('new-booking')" class="btn btn-primary w-full mt-4 btn-sm"><i class="fas fa-plus"></i> Book Caretaker</button>
      </div>

      <!-- Notifications -->
      <div class="card p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-900">Recent Alerts</h3>
          <button onclick="showPage('notifications')" class="text-blue-600 text-sm hover:text-blue-700">View all →</button>
        </div>
        ${d.notifications.length ? d.notifications.map(n => `
          <div class="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
            <div class="w-8 h-8 rounded-full notif-icon-${n.type} flex items-center justify-center flex-shrink-0">
              <i class="fas fa-bell text-xs"></i>
            </div>
            <div>
              <div class="text-sm font-semibold text-gray-900">${n.title}</div>
              <div class="text-xs text-gray-500">${n.message}</div>
              <div class="text-xs text-gray-400 mt-0.5">${timeAgo(n.createdAt)}</div>
            </div>
          </div>`).join('') : '<p class="text-gray-400 text-sm">No new notifications</p>'}
      </div>
    </div>

    <!-- Quick Actions -->
    <div class="card p-6 mt-6">
      <h3 class="font-bold text-gray-900 mb-4">Quick Actions</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        ${[
          ['fa-search','Find Caretaker','caretakers','bg-blue-50 text-blue-600'],
          ['fa-stethoscope','Consult Doctor','doctors','bg-green-50 text-green-600'],
          ['fa-exclamation-triangle','Emergency SOS','emergency','bg-red-50 text-red-600'],
          ['fa-heart-pulse','View Health','health','bg-purple-50 text-purple-600']
        ].map(([icon,label,page,cls]) => `
          <button onclick="showPage('${page}')" class="flex flex-col items-center gap-2 p-4 ${cls} rounded-xl hover:opacity-80 transition">
            <i class="fas ${icon} text-xl"></i>
            <span class="text-sm font-semibold">${label}</span>
          </button>`).join('')}
      </div>
    </div>`;
}

async function loadAdminDashboard(body) {
  const res = await API.get('/admin/dashboard');
  if (!res.success) { body.innerHTML = '<p class="text-red-500">Error</p>'; return; }
  const d = res.data;
  body.innerHTML = `
    <div class="stats-grid mb-6">
      ${[
        ['fa-users','bg-blue-100 text-blue-600','Total Users', d.users.total, 'text-blue-600'],
        ['fa-calendar-check','bg-green-100 text-green-600','Active Bookings', d.bookings.ongoing, 'text-green-600'],
        ['fa-rupee-sign','bg-purple-100 text-purple-600','Total Revenue', formatCurrency(d.revenue.total), 'text-purple-600'],
        ['fa-exclamation-triangle','bg-red-100 text-red-600','Emergencies', d.emergencies.total, 'text-red-600'],
        ['fa-id-card','bg-yellow-100 text-yellow-600','Pending KYC', d.verifications.pendingKYC, 'text-yellow-600'],
        ['fa-user-md','bg-indigo-100 text-indigo-600','Pending Doctors', d.verifications.pendingDoctors, 'text-indigo-600'],
        ['fa-chart-line','bg-teal-100 text-teal-600','This Month Revenue', formatCurrency(d.revenue.thisMonth), 'text-teal-600'],
        ['fa-star','bg-orange-100 text-orange-600','Pending Reviews', d.verifications.pendingReviews, 'text-orange-600']
      ].map(([icon,cls,label,val,vc]) => `
        <div class="card-stat">
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm text-gray-500">${label}</span>
            <div class="stat-icon ${cls}"><i class="fas ${icon}"></i></div>
          </div>
          <div class="text-2xl font-bold ${vc}">${val}</div>
        </div>`).join('')}
    </div>

    <div class="grid md:grid-cols-3 gap-6 mb-6">
      <!-- User Distribution -->
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">User Distribution</h3>
        <div class="chart-container" style="height:200px">
          <canvas id="users-chart"></canvas>
        </div>
      </div>
      <!-- Booking Status -->
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">Booking Status</h3>
        <div class="chart-container" style="height:200px">
          <canvas id="bookings-chart"></canvas>
        </div>
      </div>
      <!-- Recent Activity -->
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">Recent Activity</h3>
        <div class="space-y-3">
          ${d.recentActivity.map(a => `
            <div class="flex items-start gap-3">
              <div class="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
              <div>
                <p class="text-sm text-gray-800">${a.message}</p>
                <p class="text-xs text-gray-400">${a.time}</p>
              </div>
            </div>`).join('')}
        </div>
      </div>
    </div>

    <!-- Quick Admin Actions -->
    <div class="card p-6">
      <h3 class="font-bold text-gray-900 mb-4">Admin Quick Actions</h3>
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4">
        ${[
          ['fa-id-card','KYC Verify','admin','bg-yellow-50 text-yellow-600'],
          ['fa-user-md','Doctor Approvals','admin','bg-blue-50 text-blue-600'],
          ['fa-star','Moderate Reviews','reviews','bg-purple-50 text-purple-600'],
          ['fa-map','GIS Map','map','bg-green-50 text-green-600'],
          ['fa-chart-bar','Analytics','payments','bg-indigo-50 text-indigo-600']
        ].map(([i,l,p,c]) => `
          <button onclick="showPage('${p}')" class="flex flex-col items-center gap-2 p-4 ${c} rounded-xl hover:opacity-80 transition">
            <i class="fas ${i} text-xl"></i><span class="text-xs font-semibold text-center">${l}</span>
          </button>`).join('')}
      </div>
    </div>`;

  // Charts
  setTimeout(() => {
    const uc = document.getElementById('users-chart');
    if (uc) State.charts['users'] = new Chart(uc, {
      type: 'doughnut',
      data: {
        labels: ['Doctors','Caretakers','Families','Patients'],
        datasets: [{ data: [d.users.doctors, d.users.caretakers, d.users.families, d.users.patients], backgroundColor: ['#3b82f6','#22c55e','#f97316','#8b5cf6'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
    });

    const bc = document.getElementById('bookings-chart');
    if (bc) State.charts['bookings'] = new Chart(bc, {
      type: 'doughnut',
      data: {
        labels: ['Ongoing','Pending','Completed','Cancelled'],
        datasets: [{ data: [d.bookings.ongoing, d.bookings.pending, d.bookings.completed, d.bookings.cancelled], backgroundColor: ['#22c55e','#f97316','#3b82f6','#ef4444'], borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } } }
    });
  }, 100);
}

async function loadDoctorDashboard(body) {
  const res = await API.get(`/dashboard/doctor/${State.user.id}`);
  if (!res.success) { body.innerHTML = '<p class="text-red-500">Error</p>'; return; }
  const d = res.data;
  body.innerHTML = `
    <div class="stats-grid mb-6">
      ${[
        ['fa-hospital-user','bg-blue-100 text-blue-600','My Patients', d.summary.totalPatients, 'text-blue-600'],
        ['fa-exclamation-triangle','bg-red-100 text-red-600','Health Alerts', d.summary.healthAlerts, 'text-red-600'],
        ['fa-video','bg-green-100 text-green-600','Today\'s Consultations', d.summary.consultationsToday, 'text-green-600'],
        ['fa-file-medical','bg-yellow-100 text-yellow-600','Pending Reports', d.summary.pendingReports, 'text-yellow-600']
      ].map(([icon,cls,label,val,vc]) => `
        <div class="card-stat">
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm text-gray-500">${label}</span>
            <div class="stat-icon ${cls}"><i class="fas ${icon}"></i></div>
          </div>
          <div class="text-2xl font-bold ${vc}">${val}</div>
        </div>`).join('')}
    </div>
    <div class="card p-6 mb-6">
      <h3 class="font-bold text-gray-900 mb-4">My Patients</h3>
      ${d.patients.map(p => `
        <div class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
          <div class="flex items-center gap-3">
            <div class="profile-avatar" style="width:40px;height:40px;font-size:1rem">${p.name.charAt(0)}</div>
            <div>
              <div class="font-semibold text-gray-900 text-sm">${p.name}</div>
              <div class="text-xs text-gray-500">Age ${p.age} · ${p.bloodGroup} · ${p.gender}</div>
              ${p.latestVitals ? `<div class="text-xs text-gray-400 mt-0.5">BP: ${p.latestVitals.bp} · Sugar: ${p.latestVitals.sugar} · Last: ${p.latestVitals.date}</div>` : ''}
            </div>
          </div>
          <div class="flex gap-2">
            <button onclick="showPage('health')" class="btn btn-primary btn-sm"><i class="fas fa-chart-line"></i> Vitals</button>
          </div>
        </div>`).join('')}
    </div>
    <div class="card p-6">
      <h3 class="font-bold text-gray-900 mb-4">Health Alerts</h3>
      ${d.alerts.length ? d.alerts.map(l => `
        <div class="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl mb-2">
          <i class="fas fa-exclamation-triangle text-red-500"></i>
          <div>
            <div class="text-sm font-semibold text-gray-900">Patient ${l.patientId} - ${l.date}</div>
            <div class="text-xs text-gray-600">BP: ${l.bp} · Sugar: ${l.sugar} · SpO2: ${l.oxygenSaturation||'N/A'}%</div>
          </div>
        </div>`).join('') : '<p class="text-green-600 text-sm flex items-center gap-2"><i class="fas fa-check-circle"></i> All patients vitals are normal</p>'}
    </div>`;
}

async function loadCaretakerDashboard(body) {
  const res = await API.get(`/dashboard/caretaker/${State.user.id}`);
  if (!res.success) { body.innerHTML = '<p class="text-red-500">Error</p>'; return; }
  const d = res.data;
  body.innerHTML = `
    <div class="stats-grid mb-6">
      ${[
        ['fa-calendar-day','bg-blue-100 text-blue-600',"Today's Shifts", d.summary.todayShifts, 'text-blue-600'],
        ['fa-clock','bg-yellow-100 text-yellow-600','Pending Requests', d.summary.pendingRequests, 'text-yellow-600'],
        ['fa-check-circle','bg-green-100 text-green-600','Completed Jobs', d.summary.completedJobs, 'text-green-600'],
        ['fa-rupee-sign','bg-purple-100 text-purple-600','Total Earnings', formatCurrency(d.summary.totalEarnings), 'text-purple-600']
      ].map(([icon,cls,label,val,vc]) => `
        <div class="card-stat">
          <div class="flex items-center justify-between mb-3">
            <span class="text-sm text-gray-500">${label}</span>
            <div class="stat-icon ${cls}"><i class="fas ${icon}"></i></div>
          </div>
          <div class="text-2xl font-bold ${vc}">${val}</div>
        </div>`).join('')}
    </div>
    <div class="grid md:grid-cols-2 gap-6">
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">Today's Schedule</h3>
        ${d.todaySchedule.length ? d.todaySchedule.map(b => `
          <div class="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-3">
            <div class="font-semibold text-gray-900">${b.patientName || 'Patient'}</div>
            <div class="text-sm text-gray-500">Age ${b.patientAge || 'N/A'} · ${b.address || ''}</div>
            <div class="flex items-center gap-2 mt-2">
              <i class="fas fa-clock text-blue-500 text-xs"></i>
              <span class="text-xs text-gray-600">${b.startTime||'All day'} ${b.endTime ? '- '+b.endTime : ''}</span>
              ${statusBadge(b.status)}
            </div>
          </div>`) .join('') : '<p class="text-gray-400 text-sm">No shifts today</p>'}
      </div>
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">Pending Requests</h3>
        ${d.pendingBookings.length ? d.pendingBookings.map(b => `
          <div class="border border-yellow-200 bg-yellow-50 rounded-xl p-4 mb-3">
            <div class="font-semibold text-gray-900">${b.patientName||'Patient'}</div>
            <div class="text-sm text-gray-500">${b.type} booking · ${b.startDate}</div>
            <div class="flex gap-2 mt-3">
              <button onclick="updateBookingStatus('${b.id}','accepted')" class="btn btn-success btn-sm flex-1"><i class="fas fa-check"></i> Accept</button>
              <button onclick="updateBookingStatus('${b.id}','cancelled')" class="btn btn-danger btn-sm"><i class="fas fa-times"></i></button>
            </div>
          </div>`) .join('') : '<p class="text-gray-400 text-sm">No pending requests</p>'}
      </div>
    </div>
    ${d.medicineReminders.length ? `
    <div class="card p-6 mt-6">
      <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-pills text-purple-500 mr-2"></i>Medicine Reminders</h3>
      <div class="grid md:grid-cols-3 gap-4">
        ${d.medicineReminders.map(m => `
          <div class="med-card">
            <div class="flex items-center justify-between mb-2">
              <span class="font-semibold text-sm text-gray-900">${m.name}</span>
              <i class="fas fa-pills text-purple-400"></i>
            </div>
            <div class="text-xs text-gray-500 mb-2">${m.dosage} · ${m.patientName}</div>
            <div class="flex flex-wrap gap-1">
              ${m.times.map(t => `<span class="med-time-chip">${t}</span>`).join('')}
            </div>
          </div>`).join('')}
      </div>
    </div>` : ''}`;
}

async function loadPatientDashboard(body) {
  const res = await API.get(`/dashboard/patient/${State.user.id}`);
  if (!res.success) { body.innerHTML = '<p class="text-red-500">Patient profile not set up</p>'; return; }
  const d = res.data;
  body.innerHTML = `
    <div class="grid md:grid-cols-2 gap-6 mb-6">
      <!-- Vitals -->
      <div class="card p-6">
        <h3 class="font-bold text-gray-900 mb-4">My Latest Vitals</h3>
        ${d.latestVitals ? `
          <div class="grid grid-cols-2 gap-3">
            ${[
              ['fa-heart','BP',d.latestVitals.bp,'bp'],
              ['fa-droplet','Sugar',d.latestVitals.sugar+' mg/dL','sugar'],
              ['fa-pulse','Pulse',d.latestVitals.pulse+' bpm','pulse'],
              ['fa-lungs','SpO2',(d.latestVitals.oxygenSaturation||'--')+'%','spo2']
            ].map(([icon,label,val,type]) => {
              const vs = getVitalStatus(type, type==='bp'?d.latestVitals.bp:type==='sugar'?d.latestVitals.sugar:type==='pulse'?d.latestVitals.pulse:d.latestVitals.oxygenSaturation);
              return `<div class="vital-card vital-${vs}">
                <i class="fas ${icon} vital-icon"></i>
                <div class="vital-value">${val}</div>
                <div class="vital-label">${label}</div>
              </div>`;
            }).join('')}
          </div>` : '<p class="text-gray-400 text-sm">No vitals recorded yet</p>'}
      </div>
      <!-- SOS Panel -->
      <div class="emergency-banner">
        <h3 class="font-bold text-xl mb-2">Emergency SOS</h3>
        <p class="text-red-200 text-sm mb-6">Press the SOS button to instantly alert your doctor, caretaker, and family.</p>
        <div class="flex items-center justify-center">
          <button class="sos-btn" onclick="triggerEmergency()">
            <i class="fas fa-exclamation-triangle"></i>
          </button>
        </div>
        <p class="text-center text-red-200 text-xs mt-4">Tap once to trigger emergency</p>
      </div>
    </div>
    <!-- Medicines -->
    ${d.medicines.length ? `
    <div class="card p-6 mb-6">
      <h3 class="font-bold text-gray-900 mb-4">My Medicines</h3>
      <div class="grid md:grid-cols-3 gap-4">
        ${d.medicines.map(m => `
          <div class="med-card">
            <div class="font-semibold text-gray-900 mb-1">${m.name}</div>
            <div class="text-xs text-gray-500 mb-2">${m.dosage} · ${m.frequency.replace('_',' ')}</div>
            <div class="flex flex-wrap gap-1">${m.times.map(t=>`<span class="med-time-chip">${t}</span>`).join('')}</div>
          </div>`).join('')}
      </div>
    </div>` : ''}`;
}

// ── CARETAKERS PAGE ───────────────────────────────────────────────────────
function renderCaretakers() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('caretakers')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Find Caretakers</h1>
        <button onclick="showPage('map')" class="btn btn-outline btn-sm"><i class="fas fa-map"></i> Map View</button>
      </div>

      <!-- Filters -->
      <div class="card p-5 mb-6">
        <div class="grid md:grid-cols-5 gap-4">
          <input type="text" id="ct-search" class="form-control" placeholder="Search by name or area..." oninput="filterCaretakers()" />
          <select id="ct-skill" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">All Skills</option>
            <option value="elder_care">Elder Care</option>
            <option value="dementia_care">Dementia Care</option>
            <option value="bedridden_care">Bedridden Care</option>
            <option value="post_surgery">Post Surgery</option>
            <option value="diabetes_care">Diabetes Care</option>
            <option value="medication_management">Medication Mgmt</option>
          </select>
          <select id="ct-city" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">All Cities</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Thane">Thane</option>
            <option value="Navi Mumbai">Navi Mumbai</option>
          </select>
          <select id="ct-available" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">Any Availability</option>
            <option value="true">Available Now</option>
            <option value="false">Not Available</option>
          </select>
          <button onclick="filterCaretakers()" class="btn btn-primary"><i class="fas fa-search"></i> Search</button>
        </div>
      </div>

      <div id="caretakers-list" class="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div class="col-span-full flex justify-center py-8"><div class="skeleton w-full h-64 rounded-2xl"></div></div>
      </div>
    </div>
  </div>`;
}

async function init_caretakers() { await filterCaretakers(); }

async function filterCaretakers() {
  const search = document.getElementById('ct-search')?.value || '';
  const skill = document.getElementById('ct-skill')?.value || '';
  const city = document.getElementById('ct-city')?.value || '';
  const available = document.getElementById('ct-available')?.value || '';

  let query = `/caretakers?`;
  if (search) query += `search=${search}&`;
  if (skill) query += `skill=${skill}&`;
  if (city) query += `city=${city}&`;
  if (available) query += `available=${available}&`;

  const res = await API.get(query);
  const container = document.getElementById('caretakers-list');
  if (!container) return;

  if (!res.success || !res.data.length) {
    container.innerHTML = `<div class="col-span-full text-center py-12 text-gray-400">
      <i class="fas fa-search text-4xl mb-3 block"></i>
      <p>No caretakers found matching your criteria</p>
    </div>`;
    return;
  }

  container.innerHTML = res.data.map(ct => `
    <div class="caretaker-card" onclick="openCaretakerModal('${ct.id}')">
      <div class="flex items-start gap-4 mb-4">
        <div class="profile-avatar">${ct.name.split(' ').map(w=>w[0]).join('').substring(0,2)}</div>
        <div class="flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="font-bold text-gray-900">${ct.name}</h3>
            ${ct.isKYCVerified ? '<span class="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium"><i class="fas fa-shield-check mr-1"></i>KYC Verified</span>' : ''}
          </div>
          <div class="flex items-center gap-1 mt-1">
            <span class="availability-dot ${ct.isAvailable ? 'available' : 'unavailable'}"></span>
            <span class="text-xs ${ct.isAvailable ? 'text-green-600' : 'text-red-500'} font-medium">${ct.isAvailable ? 'Available Now' : 'Not Available'}</span>
          </div>
          <div class="flex items-center gap-1 mt-1">
            ${starRating(ct.rating)}
            <span class="text-xs text-gray-500 ml-1">${ct.rating} (${ct.totalReviews} reviews)</span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2 mb-4">
        ${ct.skills.slice(0,3).map(s=>`<span class="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">${s.replace(/_/g,' ')}</span>`).join('')}
        ${ct.skills.length > 3 ? `<span class="bg-gray-100 text-gray-500 text-xs px-2 py-1 rounded-full">+${ct.skills.length-3}</span>` : ''}
      </div>

      <div class="grid grid-cols-3 gap-3 mb-4 text-center">
        <div class="bg-gray-50 rounded-xl p-2"><div class="text-sm font-bold text-gray-900">₹${ct.hourlyRate}</div><div class="text-xs text-gray-500">/ hour</div></div>
        <div class="bg-gray-50 rounded-xl p-2"><div class="text-sm font-bold text-gray-900">₹${ct.dailyRate}</div><div class="text-xs text-gray-500">/ day</div></div>
        <div class="bg-gray-50 rounded-xl p-2"><div class="text-sm font-bold text-gray-900">${ct.experience}yr</div><div class="text-xs text-gray-500">exp.</div></div>
      </div>

      <div class="flex items-center gap-2 text-xs text-gray-500 mb-4">
        <i class="fas fa-map-marker-alt text-gray-400"></i>
        <span>${ct.area}, ${ct.city}</span>
        <span class="mx-1">·</span>
        <i class="fas fa-language text-gray-400"></i>
        <span>${ct.languages?.slice(0,2).join(', ') || 'Hindi'}</span>
      </div>

      <div class="flex gap-2">
        <button onclick="event.stopPropagation();bookCaretaker('${ct.id}')" class="btn btn-primary btn-sm flex-1" ${!ct.isAvailable ? 'disabled style="opacity:.5;cursor:not-allowed"' : ''}>
          <i class="fas fa-calendar-plus"></i> Book Now
        </button>
        <button onclick="event.stopPropagation();openCaretakerModal('${ct.id}')" class="btn btn-ghost btn-sm border border-gray-200">
          <i class="fas fa-eye"></i>
        </button>
      </div>
    </div>`).join('');
}

async function openCaretakerModal(id) {
  const res = await API.get(`/caretakers/${id}`);
  if (!res.success) return;
  const ct = res.data;
  openModal(`${ct.name} — Caretaker Profile`, `
    <div class="flex items-center gap-4 mb-6">
      <div class="profile-avatar text-2xl">${ct.name.split(' ').map(w=>w[0]).join('').substring(0,2)}</div>
      <div>
        <h3 class="text-lg font-bold">${ct.name}</h3>
        <div class="flex items-center gap-2 mt-1">${starRating(ct.rating)} <span class="text-sm text-gray-500">${ct.rating} (${ct.totalReviews})</span></div>
        <span class="text-sm ${ct.isAvailable ? 'text-green-600' : 'text-red-500'} font-medium">${ct.isAvailable ? '● Available' : '● Not Available'}</span>
      </div>
    </div>
    <div class="bg-gray-50 rounded-xl p-4 mb-4 text-sm text-gray-700">${ct.bio}</div>
    <div class="grid grid-cols-2 gap-4 mb-4">
      <div><div class="text-xs text-gray-500 mb-1">Skills</div><div class="flex flex-wrap gap-1">${ct.skills.map(s=>`<span class="bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded-full">${s.replace(/_/g,' ')}</span>`).join('')}</div></div>
      <div><div class="text-xs text-gray-500 mb-1">Languages</div><div class="flex flex-wrap gap-1">${ct.languages?.map(l=>`<span class="bg-green-50 text-green-700 text-xs px-2 py-1 rounded-full">${l}</span>`).join('') || 'N/A'}</div></div>
    </div>
    <div class="grid grid-cols-3 gap-3 mb-4 text-center">
      <div class="bg-blue-50 rounded-xl p-3"><div class="font-bold text-blue-700">₹${ct.hourlyRate}/hr</div><div class="text-xs text-gray-500">Hourly Rate</div></div>
      <div class="bg-green-50 rounded-xl p-3"><div class="font-bold text-green-700">₹${ct.dailyRate}/day</div><div class="text-xs text-gray-500">Daily Rate</div></div>
      <div class="bg-purple-50 rounded-xl p-3"><div class="font-bold text-purple-700">₹${ct.monthlyRate}/mo</div><div class="text-xs text-gray-500">Monthly Rate</div></div>
    </div>
    <div class="flex flex-wrap gap-2">${ct.certifications?.map(c=>`<span class="bg-yellow-50 text-yellow-700 border border-yellow-200 text-xs px-2 py-1 rounded-full"><i class="fas fa-certificate mr-1"></i>${c}</span>`).join('') || ''}</div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Close</button>
     <button onclick="closeModal();bookCaretaker('${ct.id}')" class="btn btn-primary" ${!ct.isAvailable?'disabled':''}><i class="fas fa-calendar-plus"></i> Book Now</button>`);
}

function bookCaretaker(id) { showPage('new-booking', { caretakerId: id }); }

// ── DOCTORS PAGE ──────────────────────────────────────────────────────────
function renderDoctors() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('doctors')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Specialist Doctors</h1>
      <div class="card p-5 mb-6">
        <div class="grid md:grid-cols-3 gap-4">
          <input type="text" id="doc-search" class="form-control" placeholder="Search by name or specialization..." oninput="loadDoctors()" />
          <select id="doc-spec" class="form-control form-select" onchange="loadDoctors()">
            <option value="">All Specializations</option>
            <option>Geriatric Medicine</option><option>Neurology</option><option>Cardiology</option>
            <option>Orthopedics</option><option>Endocrinology</option><option>General Medicine</option>
          </select>
          <button onclick="loadDoctors()" class="btn btn-primary"><i class="fas fa-search"></i> Search</button>
        </div>
      </div>
      <div id="doctors-list" class="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div class="col-span-full skeleton h-64 rounded-2xl"></div>
      </div>
    </div>
  </div>`;
}
async function init_doctors() { await loadDoctors(); }
async function loadDoctors() {
  const search = document.getElementById('doc-search')?.value || '';
  const spec = document.getElementById('doc-spec')?.value || '';
  let q = `/doctors?approved=true`;
  if (search) q += `&search=${search}`;
  if (spec) q += `&specialization=${encodeURIComponent(spec)}`;
  const res = await API.get(q);
  const c = document.getElementById('doctors-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="col-span-full text-center py-12 text-gray-400"><i class="fas fa-stethoscope text-4xl mb-3 block"></i><p>No doctors found</p></div>'; return; }
  c.innerHTML = res.data.map(d => `
    <div class="caretaker-card">
      <div class="flex items-start gap-4 mb-4">
        <div class="profile-avatar" style="background:linear-gradient(135deg,#1e40af,#4f46e5)">${d.name.split(' ').filter((_,i)=>i>0).map(w=>w[0]).join('').substring(0,2)||d.name.charAt(0)}</div>
        <div class="flex-1">
          <h3 class="font-bold text-gray-900">${d.name}</h3>
          <div class="text-sm text-blue-600 font-medium">${d.specialization}</div>
          <div class="text-xs text-gray-500 mt-0.5">${d.qualification}</div>
          <div class="flex items-center gap-1 mt-1">${starRating(d.rating)}<span class="text-xs text-gray-500 ml-1">${d.rating||0} (${d.totalReviews||0})</span></div>
        </div>
      </div>
      <div class="bg-blue-50 rounded-xl p-3 mb-4 text-sm">
        <div class="flex items-center gap-2 mb-1"><i class="fas fa-hospital text-blue-500 text-xs"></i><span class="text-gray-700 font-medium">${d.hospitalName}</span></div>
        <div class="flex items-center gap-2"><i class="fas fa-map-marker-alt text-blue-500 text-xs"></i><span class="text-gray-500">${d.area}, ${d.city}</span></div>
      </div>
      <div class="flex items-center justify-between mb-4">
        <div><div class="text-xs text-gray-500">Consultation Fee</div><div class="text-lg font-bold text-green-600">₹${d.consultationFee}</div></div>
        <div class="text-right"><div class="text-xs text-gray-500">Available Slots</div><div class="text-xs text-gray-700 mt-0.5">${d.availableSlots?.join(' · ') || 'N/A'}</div></div>
      </div>
      <div class="flex gap-2">
        <button onclick="consultDoctor('${d.id}')" class="btn btn-primary btn-sm flex-1"><i class="fas fa-video"></i> Consult Now</button>
        <button onclick="reviewDoctor('${d.id}','${d.name}')" class="btn btn-ghost btn-sm border border-gray-200"><i class="fas fa-star text-yellow-400"></i></button>
      </div>
    </div>`).join('');
}

function consultDoctor(id) {
  openModal('Video Consultation', `
    <div class="text-center py-6">
      <div class="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <i class="fas fa-video text-blue-600 text-3xl"></i>
      </div>
      <h3 class="font-bold text-gray-900 text-lg mb-2">Start Video Consultation</h3>
      <p class="text-gray-500 text-sm mb-6">You'll be connected via secure WebRTC video call. Make sure your camera and microphone are enabled.</p>
      <div class="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-left">
        <p class="text-sm text-yellow-800 font-medium"><i class="fas fa-info-circle mr-2"></i>Demo Mode</p>
        <p class="text-xs text-yellow-700 mt-1">In production, this integrates with Agora.io or WebRTC for live HD video consultations.</p>
      </div>
    </div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
     <button onclick="closeModal();toast('Connecting to doctor...','info')" class="btn btn-primary"><i class="fas fa-video"></i> Join Call</button>`);
}

function reviewDoctor(id, name) {
  openModal(`Review ${name}`, `
    <div class="space-y-4">
      <div class="form-group">
        <label class="form-label">Your Rating</label>
        <div class="flex gap-2" id="star-selector">
          ${[1,2,3,4,5].map(n=>`<button type="button" onclick="selectStar(${n})" class="text-3xl text-gray-200 hover:text-yellow-400 transition star-btn" data-val="${n}">★</button>`).join('')}
        </div>
        <input type="hidden" id="review-rating" value="0" />
      </div>
      <div class="form-group">
        <label class="form-label">Your Review</label>
        <textarea id="review-comment" class="form-control" rows="3" placeholder="Share your experience with this doctor..."></textarea>
      </div>
    </div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
     <button onclick="submitReview('${id}','doctor')" class="btn btn-primary"><i class="fas fa-paper-plane"></i> Submit Review</button>`);
}

// ── BOOKINGS PAGE ─────────────────────────────────────────────────────────
function renderBookings() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('bookings')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Bookings</h1>
        ${State.user.role === 'family_member' ? `<button onclick="showPage('new-booking')" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> New Booking</button>` : ''}
      </div>
      <!-- Filter tabs -->
      <div class="flex gap-2 mb-6 flex-wrap">
        ${['all','pending','accepted','ongoing','completed','cancelled'].map(s => `
          <button onclick="loadBookings('${s}')" class="px-4 py-2 rounded-full text-sm font-medium transition ${s==='all'?'bg-blue-600 text-white':'bg-white border border-gray-200 text-gray-600 hover:border-blue-300'}" id="tab-${s}">${s.charAt(0).toUpperCase()+s.slice(1)}</button>`).join('')}
      </div>
      <div id="bookings-list" class="space-y-4">
        <div class="skeleton h-32 rounded-2xl"></div>
      </div>
    </div>
  </div>`;
}
async function init_bookings() { await loadBookings('all'); }
async function loadBookings(status = 'all') {
  // Update tab styles
  document.querySelectorAll('[id^="tab-"]').forEach(el => { el.className = 'px-4 py-2 rounded-full text-sm font-medium transition bg-white border border-gray-200 text-gray-600 hover:border-blue-300'; });
  const activeTab = document.getElementById(`tab-${status}`);
  if (activeTab) activeTab.className = 'px-4 py-2 rounded-full text-sm font-medium transition bg-blue-600 text-white';

  let q = '/bookings?';
  if (status !== 'all') q += `status=${status}&`;
  if (State.user.role === 'family_member') q += `familyMemberId=${State.user.id}&`;
  if (State.user.role === 'caretaker') q += `caretakerId=${State.user.id}&`;

  const res = await API.get(q);
  const c = document.getElementById('bookings-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="card p-12 text-center text-gray-400"><i class="fas fa-calendar text-4xl mb-3 block"></i><p>No bookings found</p></div>'; return; }

  c.innerHTML = res.data.map(b => `
    <div class="card p-5">
      <div class="flex items-start justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <i class="fas fa-user-nurse text-blue-500 text-lg"></i>
          </div>
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="font-bold text-gray-900">${b.caretakerName}</h3>
              ${statusBadge(b.status)}
            </div>
            <div class="text-sm text-gray-500 mt-0.5">Patient: ${b.patientName} · ${b.type.charAt(0).toUpperCase()+b.type.slice(1)} Booking</div>
            <div class="flex items-center gap-3 mt-1 text-xs text-gray-400">
              <span><i class="fas fa-calendar mr-1"></i>${b.startDate} ${b.endDate !== b.startDate ? '→ '+b.endDate : ''}</span>
              ${b.startTime ? `<span><i class="fas fa-clock mr-1"></i>${b.startTime}${b.endTime?' - '+b.endTime:''}</span>` : ''}
            </div>
          </div>
        </div>
        <div class="text-right flex-shrink-0">
          <div class="text-lg font-bold text-gray-900">${formatCurrency(b.totalAmount)}</div>
          <div class="text-xs ${b.isPaid ? 'text-green-600' : 'text-orange-500'} font-medium">${b.isPaid ? '✓ Paid' : 'Unpaid'}</div>
        </div>
      </div>
      ${b.notes ? `<div class="bg-gray-50 rounded-xl p-3 mt-3 text-sm text-gray-600"><i class="fas fa-sticky-note text-gray-400 mr-2"></i>${b.notes}</div>` : ''}
      <div class="flex gap-2 mt-4">
        ${b.status === 'pending' && State.user.role === 'caretaker' ? `
          <button onclick="updateBookingStatus('${b.id}','accepted')" class="btn btn-success btn-sm"><i class="fas fa-check"></i> Accept</button>
          <button onclick="updateBookingStatus('${b.id}','cancelled')" class="btn btn-danger btn-sm"><i class="fas fa-times"></i> Decline</button>` : ''}
        ${b.status === 'accepted' && State.user.role === 'caretaker' ? `
          <button onclick="updateBookingStatus('${b.id}','ongoing')" class="btn btn-primary btn-sm"><i class="fas fa-play"></i> Start</button>` : ''}
        ${b.status === 'ongoing' && State.user.role === 'caretaker' ? `
          <button onclick="updateBookingStatus('${b.id}','completed')" class="btn btn-success btn-sm"><i class="fas fa-check-circle"></i> Complete</button>` : ''}
        ${!b.isPaid && State.user.role === 'family_member' ? `
          <button onclick="initiatePayment('${b.id}',${b.totalAmount})" class="btn btn-success btn-sm"><i class="fas fa-credit-card"></i> Pay ${formatCurrency(b.totalAmount)}</button>` : ''}
        ${b.status === 'completed' && State.user.role === 'family_member' ? `
          <button onclick="reviewCaretaker('${b.caretakerId}','${b.caretakerName}')" class="btn btn-ghost btn-sm border border-gray-200"><i class="fas fa-star text-yellow-400"></i> Review</button>` : ''}
      </div>
    </div>`).join('');
}

// ── NEW BOOKING PAGE ──────────────────────────────────────────────────────
function renderNewBooking(params) {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('bookings')}
    <div class="dashboard-content" style="max-width:700px">
      <div class="flex items-center gap-3 mb-6">
        <button onclick="showPage('caretakers')" class="btn btn-ghost btn-sm"><i class="fas fa-arrow-left"></i></button>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Book a Caretaker</h1>
      </div>
      <div class="card p-8">
        <form id="booking-form" onsubmit="submitBooking(event)">
          <div class="space-y-6">
            <div class="form-group">
              <label class="form-label">Select Caretaker</label>
              <select id="book-caretaker" class="form-control form-select" required onchange="updateBookingCost()">
                <option value="">Loading caretakers...</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Select Patient</label>
              <select id="book-patient" class="form-control form-select" required>
                <option value="p001">Ramesh Kumar (Age 72)</option>
                <option value="p002">Kamla Devi (Age 68)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Booking Type</label>
              <div class="grid grid-cols-3 gap-3">
                ${['hourly','daily','monthly'].map(t => `
                  <label class="border-2 rounded-xl p-4 text-center cursor-pointer hover:border-blue-400 transition ${t==='daily'?'border-blue-500 bg-blue-50':'border-gray-200'}">
                    <input type="radio" name="book-type" value="${t}" class="hidden" ${t==='daily'?'checked':''} onchange="updateBookingCost()" />
                    <i class="fas ${t==='hourly'?'fa-hourglass-half':t==='daily'?'fa-calendar-day':'fa-calendar-alt'} text-xl mb-2 block ${t==='daily'?'text-blue-600':'text-gray-400'}"></i>
                    <div class="text-sm font-semibold ${t==='daily'?'text-blue-700':'text-gray-700'} capitalize">${t}</div>
                  </label>`).join('')}
              </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="form-group">
                <label class="form-label">Start Date</label>
                <input type="date" id="book-start" class="form-control" required oninput="updateBookingCost()" />
              </div>
              <div class="form-group">
                <label class="form-label">End Date</label>
                <input type="date" id="book-end" class="form-control" oninput="updateBookingCost()" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Address / Location</label>
              <input type="text" id="book-address" class="form-control" placeholder="Patient's address for care" />
            </div>
            <div class="form-group">
              <label class="form-label">Special Instructions</label>
              <textarea id="book-notes" class="form-control" rows="3" placeholder="Any special needs, medication details, or instructions for the caretaker..."></textarea>
            </div>

            <div id="booking-cost-card" class="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-5 hidden">
              <h4 class="font-bold text-gray-900 mb-3">Booking Summary</h4>
              <div class="space-y-2 text-sm" id="cost-breakdown"></div>
              <div class="border-t border-blue-200 mt-3 pt-3 flex items-center justify-between">
                <span class="font-bold text-gray-900">Total Amount</span>
                <span class="text-xl font-bold text-blue-700" id="cost-total">₹0</span>
              </div>
            </div>

            <button type="submit" class="btn btn-primary w-full btn-lg">
              <i class="fas fa-calendar-check"></i> Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>`;
}

async function init_new_booking(params) {
  const res = await API.get('/caretakers?available=true');
  const sel = document.getElementById('book-caretaker');
  if (sel && res.success) {
    sel.innerHTML = '<option value="">Select a caretaker</option>' +
      res.data.map(ct => `<option value="${ct.id}" data-hourly="${ct.hourlyRate}" data-daily="${ct.dailyRate}" data-monthly="${ct.monthlyRate}">${ct.name} — ₹${ct.dailyRate}/day (${ct.area})</option>`).join('');
    if (params?.caretakerId) { sel.value = params.caretakerId; updateBookingCost(); }
  }
  const today = new Date().toISOString().split('T')[0];
  const startEl = document.getElementById('book-start');
  const endEl = document.getElementById('book-end');
  if (startEl) startEl.value = today;
  if (endEl) endEl.value = today;

  // Handle booking type labels
  document.querySelectorAll('[name="book-type"]').forEach(el => {
    el.addEventListener('change', () => {
      document.querySelectorAll('[name="book-type"]').forEach(e => {
        const label = e.closest('label');
        label.className = 'border-2 rounded-xl p-4 text-center cursor-pointer hover:border-blue-400 transition border-gray-200';
        label.querySelectorAll('i,div').forEach(c => { c.className = c.tagName==='I' ? c.className.replace('text-blue-600','text-gray-400') : c.className.replace('text-blue-700','text-gray-700'); });
      });
      const selected = el.closest('label');
      selected.className = 'border-2 rounded-xl p-4 text-center cursor-pointer hover:border-blue-400 transition border-blue-500 bg-blue-50';
    });
  });
}

function updateBookingCost() {
  const sel = document.getElementById('book-caretaker');
  const type = document.querySelector('[name="book-type"]:checked')?.value;
  const start = document.getElementById('book-start')?.value;
  const end = document.getElementById('book-end')?.value;
  const card = document.getElementById('booking-cost-card');
  const breakdown = document.getElementById('cost-breakdown');
  const totalEl = document.getElementById('cost-total');
  if (!sel?.value || !type || !card) return;

  const opt = sel.options[sel.selectedIndex];
  const hourly = parseFloat(opt.dataset.hourly || 0);
  const daily = parseFloat(opt.dataset.daily || 0);
  const monthly = parseFloat(opt.dataset.monthly || 0);

  let total = 0, desc = '';
  if (type === 'daily' && start && end) {
    const days = Math.max(1, (new Date(end)-new Date(start))/86400000+1);
    total = days * daily;
    desc = `${days} day(s) × ₹${daily}/day`;
  } else if (type === 'monthly' && start && end) {
    const months = Math.max(1, Math.round((new Date(end)-new Date(start))/(30*86400000)));
    total = months * monthly;
    desc = `${months} month(s) × ₹${monthly}/month`;
  } else if (type === 'hourly') {
    total = 4 * hourly; desc = `4 hours × ₹${hourly}/hour (estimated)`;
  }

  card.classList.remove('hidden');
  breakdown.innerHTML = `<div class="flex justify-between text-gray-600"><span>Rate</span><span>${desc}</span></div>
    <div class="flex justify-between text-gray-600"><span>Platform fee (5%)</span><span>${formatCurrency(total*0.05)}</span></div>`;
  totalEl.textContent = formatCurrency(total * 1.05);
}

async function submitBooking(e) {
  e.preventDefault();
  const caretakerId = document.getElementById('book-caretaker').value;
  const patientId = document.getElementById('book-patient').value;
  const type = document.querySelector('[name="book-type"]:checked')?.value;
  const startDate = document.getElementById('book-start').value;
  const endDate = document.getElementById('book-end').value;
  const address = document.getElementById('book-address').value;
  const notes = document.getElementById('book-notes').value;

  if (!caretakerId || !patientId || !type || !startDate) { toast('Please fill all required fields', 'error'); return; }

  const res = await API.post('/bookings', { caretakerId, patientId, familyMemberId: State.user.id, type, startDate, endDate, address, notes });
  if (res.success) {
    toast('Booking created successfully!', 'success');
    showPage('bookings');
  } else {
    toast(res.message || 'Failed to create booking', 'error');
  }
}

// ── HEALTH MONITORING ─────────────────────────────────────────────────────
function renderHealthMonitoring() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('health')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Health Monitoring</h1>
        <button onclick="openAddVitalsModal()" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Log Vitals</button>
      </div>
      <!-- Patient selector -->
      <div class="card p-4 mb-6">
        <div class="flex items-center gap-4">
          <select id="health-patient-sel" class="form-control form-select max-w-xs" onchange="loadHealthData()">
            <option value="p001">Ramesh Kumar</option>
            <option value="p002">Kamla Devi</option>
          </select>
          <div class="flex gap-2">
            <button onclick="loadHealthData()" class="btn btn-primary btn-sm"><i class="fas fa-refresh"></i> Refresh</button>
          </div>
        </div>
      </div>

      <!-- Vitals cards -->
      <div id="vitals-summary" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6"></div>

      <!-- Charts -->
      <div class="grid md:grid-cols-2 gap-6 mb-6">
        <div class="card p-6">
          <h3 class="font-bold text-gray-900 mb-4">Blood Pressure (14 days)</h3>
          <div class="chart-container" style="height:220px"><canvas id="bp-chart"></canvas></div>
        </div>
        <div class="card p-6">
          <h3 class="font-bold text-gray-900 mb-4">Blood Sugar (14 days)</h3>
          <div class="chart-container" style="height:220px"><canvas id="sugar-chart"></canvas></div>
        </div>
      </div>
      <div class="grid md:grid-cols-2 gap-6 mb-6">
        <div class="card p-6">
          <h3 class="font-bold text-gray-900 mb-4">Pulse Rate (14 days)</h3>
          <div class="chart-container" style="height:220px"><canvas id="pulse-chart"></canvas></div>
        </div>
        <div class="card p-6" id="ai-insights-card">
          <h3 class="font-bold text-gray-900 mb-4">AI Health Insights</h3>
          <div id="ai-insights" class="text-sm text-gray-500">Loading insights...</div>
        </div>
      </div>

      <!-- Health Log Table -->
      <div class="card mb-6">
        <div class="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-bold text-gray-900">Health Log History</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="data-table" id="health-log-table">
            <thead><tr><th>Date</th><th>BP</th><th>Sugar (mg/dL)</th><th>Pulse</th><th>Temp (°F)</th><th>SpO2 (%)</th><th>Notes</th></tr></thead>
            <tbody id="health-log-body"><tr><td colspan="7" class="text-center text-gray-400 py-8">Loading...</td></tr></tbody>
          </table>
        </div>
      </div>
    </div>
  </div>`;
}

async function init_health() { await loadHealthData(); }
async function loadHealthData() {
  const patientId = document.getElementById('health-patient-sel')?.value || 'p001';
  const [logsRes, trendsRes] = await Promise.all([
    API.get(`/health?patientId=${patientId}&limit=14`),
    API.get(`/health/trends/${patientId}`)
  ]);

  if (logsRes.success && logsRes.data.length) {
    const latest = logsRes.data[0];
    const vs = document.getElementById('vitals-summary');
    if (vs) vs.innerHTML = [
      ['fa-heart','BP',latest.bp,'bp','#ef4444'],
      ['fa-droplet','Sugar',latest.sugar+' mg/dL','sugar','#f97316'],
      ['fa-pulse','Pulse',latest.pulse+' bpm','pulse','#8b5cf6'],
      ['fa-lungs','SpO2',(latest.oxygenSaturation||'N/A')+'%','spo2','#3b82f6'],
      ['fa-thermometer-half','Temp',(latest.temperature||'N/A')+'°F','normal','#22c55e'],
      ['fa-weight-scale','Weight',(latest.weight||'N/A')+' kg','normal','#64748b']
    ].map(([icon,label,val,type,color]) => {
      const vs = type!=='normal' ? getVitalStatus(type, type==='bp'?latest.bp:type==='sugar'?latest.sugar:type==='pulse'?latest.pulse:latest.oxygenSaturation) : 'normal';
      return `<div class="vital-card vital-${vs}">
        <i class="fas ${icon} vital-icon" style="color:${color}"></i>
        <div class="vital-value">${val}</div>
        <div class="vital-label">${label}</div>
      </div>`;
    }).join('');

    const tbody = document.getElementById('health-log-body');
    if (tbody) tbody.innerHTML = logsRes.data.map(l => `
      <tr>
        <td class="font-medium">${l.date}</td>
        <td><span class="font-semibold ${parseInt(l.bp)>140?'text-red-600':'text-gray-900'}">${l.bp}</span></td>
        <td><span class="${l.sugar>180?'text-red-600':l.sugar>140?'text-yellow-600':'text-green-600'} font-semibold">${l.sugar}</span></td>
        <td>${l.pulse}</td>
        <td>${l.temperature||'—'}</td>
        <td><span class="${l.oxygenSaturation&&l.oxygenSaturation<95?'text-red-600':'text-gray-900'}">${l.oxygenSaturation||'—'}</span></td>
        <td class="text-xs text-gray-500 max-w-xs truncate" title="${l.notes}">${l.notes||'—'}</td>
      </tr>`).join('');
  }

  if (trendsRes.success) {
    const t = trendsRes.data.trends;
    const chartDefaults = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { font: { size: 10 } } }, y: { ticks: { font: { size: 10 } } } } };

    // BP Chart
    const bpCtx = document.getElementById('bp-chart');
    if (bpCtx && t.labels?.length) {
      if (State.charts.bp) State.charts.bp.destroy();
      State.charts.bp = new Chart(bpCtx, {
        type: 'line',
        data: {
          labels: t.labels,
          datasets: [
            { label: 'Systolic', data: t.bp_systolic, borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,.1)', fill: true, tension: 0.4, pointRadius: 4 },
            { label: 'Diastolic', data: t.bp_diastolic, borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,.1)', fill: true, tension: 0.4, pointRadius: 4 }
          ]
        },
        options: { ...chartDefaults, plugins: { legend: { display: true, labels: { font: { size: 11 } } } } }
      });
    }

    // Sugar Chart
    const sgCtx = document.getElementById('sugar-chart');
    if (sgCtx && t.labels?.length) {
      if (State.charts.sugar) State.charts.sugar.destroy();
      State.charts.sugar = new Chart(sgCtx, {
        type: 'line',
        data: { labels: t.labels, datasets: [{ label: 'Sugar', data: t.sugar, borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,.1)', fill: true, tension: 0.4, pointRadius: 4, borderWidth: 2 }] },
        options: chartDefaults
      });
    }

    // Pulse Chart
    const puCtx = document.getElementById('pulse-chart');
    if (puCtx && t.labels?.length) {
      if (State.charts.pulse) State.charts.pulse.destroy();
      State.charts.pulse = new Chart(puCtx, {
        type: 'bar',
        data: { labels: t.labels, datasets: [{ label: 'Pulse', data: t.pulse, backgroundColor: 'rgba(139,92,246,.6)', borderColor: '#8b5cf6', borderWidth: 2, borderRadius: 6 }] },
        options: chartDefaults
      });
    }

    // AI insights
    const ai = document.getElementById('ai-insights');
    if (ai && trendsRes.data.prediction) {
      const p = trendsRes.data.prediction;
      const trendColor = p.sugarTrend === 'rising' ? 'text-red-600' : p.sugarTrend === 'falling' ? 'text-blue-600' : 'text-green-600';
      const trendIcon = p.sugarTrend === 'rising' ? 'fa-arrow-up' : p.sugarTrend === 'falling' ? 'fa-arrow-down' : 'fa-minus';
      ai.innerHTML = `
        <div class="space-y-4">
          <div class="bg-blue-50 rounded-xl p-4">
            <div class="flex items-center gap-2 mb-2">
              <i class="fas fa-robot text-blue-600"></i>
              <span class="font-semibold text-gray-900">Sugar Trend</span>
            </div>
            <p class="text-sm ${trendColor} font-medium"><i class="fas ${trendIcon} mr-1"></i>${p.sugarTrend.charAt(0).toUpperCase()+p.sugarTrend.slice(1)}</p>
            <p class="text-xs text-gray-600 mt-1">${p.recommendation}</p>
          </div>
          <div class="bg-green-50 rounded-xl p-4">
            <div class="flex items-center gap-2 mb-2">
              <i class="fas fa-brain text-green-600"></i>
              <span class="font-semibold text-gray-900">AI Recommendation</span>
            </div>
            <p class="text-sm text-gray-700">Based on ${trendsRes.data.totalLogs} health records analyzed</p>
            <ul class="text-xs text-gray-600 mt-2 space-y-1">
              <li>• Maintain consistent medication schedule</li>
              <li>• Light morning walks recommended</li>
              <li>• Monitor BP daily, consult doctor if >140/90</li>
            </ul>
          </div>
          <div class="bg-yellow-50 rounded-xl p-3 text-xs text-yellow-800">
            <i class="fas fa-info-circle mr-1"></i>AI predictions are indicative. Always consult your doctor.
          </div>
        </div>`;
    }
  }
}

function openAddVitalsModal() {
  openModal('Log Vitals', `
    <div class="grid grid-cols-2 gap-4">
      <div class="form-group col-span-2">
        <label class="form-label">Blood Pressure (mmHg)</label>
        <input type="text" id="v-bp" class="form-control" placeholder="e.g. 128/80" />
      </div>
      <div class="form-group">
        <label class="form-label">Blood Sugar (mg/dL)</label>
        <input type="number" id="v-sugar" class="form-control" placeholder="e.g. 130" />
      </div>
      <div class="form-group">
        <label class="form-label">Pulse (bpm)</label>
        <input type="number" id="v-pulse" class="form-control" placeholder="e.g. 75" />
      </div>
      <div class="form-group">
        <label class="form-label">Temperature (°F)</label>
        <input type="number" id="v-temp" class="form-control" placeholder="e.g. 98.6" step="0.1" />
      </div>
      <div class="form-group">
        <label class="form-label">SpO2 (%)</label>
        <input type="number" id="v-spo2" class="form-control" placeholder="e.g. 98" min="80" max="100" />
      </div>
      <div class="form-group">
        <label class="form-label">Weight (kg)</label>
        <input type="number" id="v-weight" class="form-control" placeholder="e.g. 70" step="0.5" />
      </div>
      <div class="form-group col-span-2">
        <label class="form-label">Notes / Observations</label>
        <textarea id="v-notes" class="form-control" rows="2" placeholder="Any observations or notes..."></textarea>
      </div>
    </div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
     <button onclick="submitVitals()" class="btn btn-primary"><i class="fas fa-save"></i> Save Vitals</button>`);
}

async function submitVitals() {
  const bp = document.getElementById('v-bp')?.value;
  const sugar = document.getElementById('v-sugar')?.value;
  const pulse = document.getElementById('v-pulse')?.value;
  if (!bp || !sugar || !pulse) { toast('BP, Sugar, and Pulse are required', 'error'); return; }

  const patientId = document.getElementById('health-patient-sel')?.value || 'p001';
  const res = await API.post('/health', {
    patientId, caretakerId: State.user.role === 'caretaker' ? State.user.id : undefined,
    bp, sugar: parseFloat(sugar), pulse: parseInt(pulse),
    temperature: document.getElementById('v-temp')?.value || undefined,
    oxygenSaturation: document.getElementById('v-spo2')?.value || undefined,
    weight: document.getElementById('v-weight')?.value || undefined,
    notes: document.getElementById('v-notes')?.value || ''
  });

  if (res.success) {
    closeModal();
    toast('Vitals logged successfully', 'success');
    if (res.alerts?.length) toast(`⚠️ Alert: ${res.alerts.join(', ')}`, 'warning', 6000);
    await loadHealthData();
  } else {
    toast(res.message || 'Failed to log vitals', 'error');
  }
}

// ── EMERGENCY PAGE ────────────────────────────────────────────────────────
function renderEmergency() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('emergency')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Emergency Center</h1>

      <!-- SOS Panel -->
      <div class="emergency-banner mb-6">
        <div class="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h2 class="text-xl font-bold text-white mb-1">🚨 Emergency SOS</h2>
            <p class="text-red-200 text-sm">One-touch alert to family, doctor, and nearest caretakers with GPS location.</p>
          </div>
          <button class="sos-btn" onclick="triggerEmergency()">
            <div class="font-bold text-xs leading-tight">SOS<br/>HELP</div>
          </button>
        </div>
      </div>

      <!-- Emergency Contacts -->
      <div class="card p-6 mb-6">
        <h3 class="font-bold text-gray-900 mb-4">Emergency Contacts</h3>
        <div class="grid md:grid-cols-3 gap-4">
          ${[
            ['fa-user-nurse','Caretaker','Sunita Devi','9876543213','bg-green-50 text-green-600'],
            ['fa-stethoscope','Doctor','Dr. Suresh Patel','9876543212','bg-blue-50 text-blue-600'],
            ['fa-phone','Ambulance','108 Emergency','108','bg-red-50 text-red-600']
          ].map(([icon,type,name,phone,cls]) => `
            <div class="flex items-center gap-4 ${cls} rounded-xl p-4 border">
              <div class="w-12 h-12 rounded-full ${cls} flex items-center justify-center">
                <i class="fas ${icon} text-xl"></i>
              </div>
              <div>
                <div class="text-xs font-medium opacity-70">${type}</div>
                <div class="font-bold text-gray-900 text-sm">${name}</div>
                <div class="text-sm font-medium">${phone}</div>
              </div>
            </div>`).join('')}
        </div>
      </div>

      <!-- Emergency Logs -->
      <div class="card">
        <div class="p-5 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-bold text-gray-900">Emergency Log History</h3>
          <button onclick="loadEmergencyLogs()" class="btn btn-ghost btn-sm"><i class="fas fa-refresh"></i></button>
        </div>
        <div id="emergency-logs" class="p-4">
          <div class="skeleton h-32 rounded-xl"></div>
        </div>
      </div>
    </div>
  </div>`;
}

async function init_emergency() { await loadEmergencyLogs(); }
async function loadEmergencyLogs() {
  const res = await API.get('/emergency');
  const c = document.getElementById('emergency-logs');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="py-8 text-center text-gray-400 text-sm">No emergency logs</div>'; return; }
  c.innerHTML = `<div class="space-y-4">` + res.data.map(e => `
    <div class="border rounded-xl p-4 ${e.status==='active'?'border-red-300 bg-red-50':e.status==='resolved'?'border-green-200 bg-green-50':'border-yellow-200 bg-yellow-50'}">
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-2">
          <i class="fas fa-exclamation-triangle ${e.status==='active'?'text-red-500':'text-yellow-500'}"></i>
          <span class="font-bold text-gray-900 capitalize">${e.type.replace(/_/g,' ')}</span>
          ${statusBadge(e.status)}
        </div>
        <span class="text-xs text-gray-400">${timeAgo(e.createdAt)}</span>
      </div>
      <p class="text-sm text-gray-700">${e.notes}</p>
      ${e.status==='resolved' && e.resolvedAt ? `<div class="text-xs text-green-600 mt-1">Resolved: ${formatDate(e.resolvedAt)}</div>` : ''}
      ${e.status==='active' ? `<div class="flex gap-2 mt-3">
        <button onclick="acknowledgeEmergency('${e.id}')" class="btn btn-success btn-sm">Acknowledge</button>
        <button onclick="resolveEmergency('${e.id}')" class="btn btn-primary btn-sm">Mark Resolved</button>
      </div>` : ''}
    </div>`).join('') + `</div>`;
}

async function triggerEmergency() {
  const confirmed = await Swal.fire({
    title: '🚨 Trigger Emergency SOS?',
    text: 'This will immediately notify your family, doctor, and nearest caretakers with your location.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes, Send SOS!',
    cancelButtonText: 'Cancel'
  });

  if (!confirmed.isConfirmed) return;

  const res = await API.post('/emergency/sos', {
    patientId: 'p001',
    triggeredBy: State.user?.id || 'u002',
    location: { lat: 19.0896, lng: 72.8495 },
    notes: 'Emergency SOS triggered by user'
  });

  if (res.success) {
    await Swal.fire({
      title: 'SOS Sent!',
      html: `<p>Emergency alert sent to <strong>${res.notified}</strong> contacts.</p><p class="text-sm text-gray-500 mt-2">Help is on the way. Stay calm.</p>`,
      icon: 'success',
      confirmButtonColor: '#22c55e'
    });
    if (State.currentPage === 'emergency') await loadEmergencyLogs();
  } else {
    toast(res.message || 'Failed to send SOS', 'error');
  }
}

async function acknowledgeEmergency(id) {
  const res = await API.put(`/emergency/${id}/acknowledge`);
  if (res.success) { toast('Emergency acknowledged', 'success'); await loadEmergencyLogs(); }
}
async function resolveEmergency(id) {
  const res = await API.put(`/emergency/${id}/resolve`, { notes: 'Resolved via dashboard' });
  if (res.success) { toast('Emergency resolved', 'success'); await loadEmergencyLogs(); }
}

// ── MEDICINES PAGE ────────────────────────────────────────────────────────
function renderMedicines() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('medicines')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Medicine Management</h1>
        <button onclick="openAddMedicineModal()" class="btn btn-primary btn-sm"><i class="fas fa-plus"></i> Add Medicine</button>
      </div>
      <div id="medicine-list" class="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        <div class="skeleton h-48 rounded-2xl"></div>
      </div>
    </div>
  </div>`;
}

async function init_medicines() {
  const res = await API.get('/medicines?patientId=p001&active=true');
  const c = document.getElementById('medicine-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="col-span-full card p-12 text-center text-gray-400"><i class="fas fa-pills text-4xl mb-3 block"></i><p>No medicines added yet</p></div>'; return; }
  c.innerHTML = res.data.map(m => `
    <div class="med-card card p-5">
      <div class="flex items-center justify-between mb-3">
        <div class="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
          <i class="fas fa-pills text-purple-600"></i>
        </div>
        <span class="text-xs ${m.isActive?'text-green-600 bg-green-50':'text-gray-400 bg-gray-50'} px-2 py-1 rounded-full font-medium">${m.isActive?'Active':'Inactive'}</span>
      </div>
      <h3 class="font-bold text-gray-900 mb-1">${m.name}</h3>
      <div class="text-sm text-gray-500 mb-3">${m.dosage} · ${m.frequency.replace(/_/g,' ')}</div>
      <div class="flex flex-wrap gap-1 mb-3">
        ${m.times.map(t=>`<span class="med-time-chip">${t}</span>`).join('')}
      </div>
      <div class="text-xs text-gray-400 mb-4">
        <span><i class="fas fa-calendar mr-1"></i>${m.startDate} to ${m.endDate||'Ongoing'}</span>
      </div>
      <button onclick="deactivateMedicine('${m.id}')" class="btn btn-ghost btn-sm border border-gray-200 w-full text-red-500 hover:bg-red-50">
        <i class="fas fa-trash-alt"></i> Remove
      </button>
    </div>`).join('');
}

function openAddMedicineModal() {
  openModal('Add Medicine', `
    <div class="space-y-4">
      <div class="form-group"><label class="form-label">Medicine Name</label><input type="text" id="med-name" class="form-control" placeholder="e.g. Metformin 500mg" /></div>
      <div class="grid grid-cols-2 gap-4">
        <div class="form-group"><label class="form-label">Dosage</label><input type="text" id="med-dosage" class="form-control" placeholder="e.g. 1 tablet" /></div>
        <div class="form-group"><label class="form-label">Frequency</label>
          <select id="med-freq" class="form-control form-select">
            <option value="once_daily">Once Daily</option>
            <option value="twice_daily">Twice Daily</option>
            <option value="thrice_daily">Thrice Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
      </div>
      <div class="form-group"><label class="form-label">Reminder Times (comma separated)</label><input type="text" id="med-times" class="form-control" placeholder="e.g. 08:00, 20:00" /></div>
      <div class="grid grid-cols-2 gap-4">
        <div class="form-group"><label class="form-label">Start Date</label><input type="date" id="med-start" class="form-control" /></div>
        <div class="form-group"><label class="form-label">End Date</label><input type="date" id="med-end" class="form-control" /></div>
      </div>
    </div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
     <button onclick="submitMedicine()" class="btn btn-primary"><i class="fas fa-save"></i> Add Medicine</button>`);
}

async function submitMedicine() {
  const name = document.getElementById('med-name')?.value;
  const dosage = document.getElementById('med-dosage')?.value;
  const frequency = document.getElementById('med-freq')?.value;
  const timesStr = document.getElementById('med-times')?.value || '08:00';
  const times = timesStr.split(',').map(t => t.trim()).filter(Boolean);

  if (!name || !dosage) { toast('Name and dosage are required', 'error'); return; }

  const res = await API.post('/medicines', {
    patientId: 'p001', name, dosage, frequency, times,
    startDate: document.getElementById('med-start')?.value || new Date().toISOString().split('T')[0],
    endDate: document.getElementById('med-end')?.value || '',
    prescribedBy: State.user.id
  });
  if (res.success) { closeModal(); toast('Medicine added', 'success'); await init_medicines(); }
  else toast(res.message || 'Failed to add medicine', 'error');
}

async function deactivateMedicine(id) {
  const res = await API.delete(`/medicines/${id}`);
  if (res.success) { toast('Medicine removed', 'success'); await init_medicines(); }
}

// ── PAYMENTS PAGE ─────────────────────────────────────────────────────────
function renderPayments() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('payments')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Payments & Billing</h1>

      <!-- Subscription Plans -->
      <div class="card p-6 mb-6">
        <h3 class="font-bold text-gray-900 mb-4">Your Subscription Plan</h3>
        <div class="grid md:grid-cols-3 gap-4">
          ${[['basic','Basic','₹999/mo','Up to 2 patients · 5 bookings'],['premium','Premium','₹2,999/mo','Unlimited · GPS · Video'],['emergency','Emergency','₹4,999/mo','24/7 Response · All features']].map(([id,name,price,desc]) => `
            <div class="border-2 ${id==='premium'?'border-blue-500 bg-blue-50':'border-gray-200'} rounded-xl p-4 cursor-pointer hover:border-blue-400 transition" onclick="subscribePlan('${id}',${id==='basic'?999:id==='premium'?2999:4999})">
              <div class="font-bold text-gray-900">${name}</div>
              <div class="text-xl font-bold ${id==='premium'?'text-blue-600':'text-gray-700'} mt-1">${price}</div>
              <div class="text-xs text-gray-500 mt-1">${desc}</div>
              ${id==='premium'?'<div class="mt-2 text-xs text-blue-600 font-medium">✓ Current Plan</div>':''}
            </div>`).join('')}
        </div>
      </div>

      <!-- Transaction History -->
      <div class="card">
        <div class="p-5 border-b border-gray-100"><h3 class="font-bold text-gray-900">Transaction History</h3></div>
        <div id="transactions-list" class="p-4"><div class="skeleton h-48 rounded-xl"></div></div>
      </div>
    </div>
  </div>`;
}

async function init_payments() {
  const res = await API.get(`/payments?userId=${State.user.id}`);
  const c = document.getElementById('transactions-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="py-8 text-center text-gray-400 text-sm">No transactions yet</div>'; return; }
  c.innerHTML = `<div class="overflow-x-auto"><table class="data-table">
    <thead><tr><th>Date</th><th>Description</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
    <tbody>${res.data.map(p => `
      <tr>
        <td class="text-sm">${formatDate(p.createdAt)}</td>
        <td class="text-sm font-medium max-w-xs">${p.description}</td>
        <td><span class="text-xs bg-gray-100 px-2 py-1 rounded-full uppercase font-semibold">${p.method}</span></td>
        <td class="font-bold ${p.status==='completed'?'text-green-700':'text-gray-900'}">${formatCurrency(p.amount)}</td>
        <td>${statusBadge(p.status)}</td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

async function subscribePlan(plan, amount) {
  const res = await API.post('/payments/create-order', { amount, userId: State.user.id, plan, description: `${plan.charAt(0).toUpperCase()+plan.slice(1)} Plan Subscription` });
  if (res.success) {
    openModal('Complete Payment', `
      <div class="text-center">
        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4"><i class="fas fa-credit-card text-green-600 text-2xl"></i></div>
        <h3 class="font-bold text-lg mb-1">Pay ${formatCurrency(amount)}</h3>
        <p class="text-gray-500 text-sm mb-6">for ${plan} plan subscription</p>
        <div class="grid grid-cols-3 gap-3 mb-6">
          ${['UPI','Card','Wallet'].map(m=>`<div class="border-2 border-gray-200 hover:border-blue-400 rounded-xl p-3 cursor-pointer transition text-center" onclick="selectPayMethod(this,'${m.toLowerCase()}')">
            <i class="fas ${m==='UPI'?'fa-mobile-alt':m==='Card'?'fa-credit-card':'fa-wallet'} text-xl mb-1 text-gray-500 block"></i>
            <span class="text-xs font-medium text-gray-700">${m}</span>
          </div>`).join('')}
        </div>
        <div class="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-800">
          <i class="fas fa-info-circle mr-1"></i>Demo mode: Razorpay integration active. No real charge.
        </div>
      </div>`,
      `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
       <button onclick="completePayment('${res.data.paymentId}')" class="btn btn-success"><i class="fas fa-check"></i> Pay Now</button>`);
  }
}

function selectPayMethod(el, method) {
  document.querySelectorAll('.modal [class*="border-2"]').forEach(e => e.classList.replace('border-blue-400', 'border-gray-200'));
  el.classList.replace('border-gray-200', 'border-blue-400');
}

async function completePayment(paymentId) {
  const res = await API.post('/payments/verify', { paymentId, method: 'upi' });
  if (res.success) { closeModal(); toast('Payment successful! 🎉', 'success'); await init_payments(); }
  else toast(res.message || 'Payment failed', 'error');
}

async function initiatePayment(bookingId, amount) {
  const res = await API.post('/payments/create-order', { amount, userId: State.user.id, bookingId, description: 'Caretaker Booking Payment' });
  if (res.success) await completePayment(res.data.paymentId);
}

// ── REVIEWS PAGE ──────────────────────────────────────────────────────────
function renderReviews() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('reviews')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Reviews & Ratings</h1>
      <div class="space-y-4" id="reviews-list"><div class="skeleton h-32 rounded-2xl"></div></div>
    </div>
  </div>`;
}

async function init_reviews() {
  const res = await API.get('/reviews?moderated=true');
  const c = document.getElementById('reviews-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="card p-12 text-center text-gray-400"><i class="fas fa-star text-4xl mb-3 block"></i><p>No reviews yet</p></div>'; return; }
  c.innerHTML = res.data.map(r => `
    <div class="card p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700">${r.reviewerName.charAt(0)}</div>
          <div>
            <div class="font-semibold text-gray-900">${r.reviewerName}</div>
            <div class="flex items-center gap-1">${starRating(r.rating)}<span class="text-xs text-gray-500 ml-1">${r.rating}/5</span></div>
          </div>
        </div>
        <div class="text-right">
          <span class="badge ${r.targetType === 'caretaker' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}">${r.targetType}</span>
          <div class="text-xs text-gray-400 mt-1">${timeAgo(r.createdAt)}</div>
        </div>
      </div>
      <p class="text-sm text-gray-700 mt-3 leading-relaxed">"${r.comment}"</p>
      ${State.user.role === 'super_admin' ? `
        <div class="flex gap-2 mt-3">
          <button onclick="moderateReview('${r.id}',false)" class="btn btn-danger btn-sm"><i class="fas fa-trash"></i> Remove</button>
        </div>` : ''}
    </div>`).join('');
}

function selectStar(val) {
  document.getElementById('review-rating').value = val;
  document.querySelectorAll('.star-btn').forEach(b => {
    b.style.color = parseInt(b.dataset.val) <= val ? '#fbbf24' : '#e5e7eb';
  });
}

async function submitReview(targetId, targetType) {
  const rating = parseInt(document.getElementById('review-rating')?.value || 0);
  const comment = document.getElementById('review-comment')?.value;
  if (!rating) { toast('Please select a rating', 'error'); return; }

  const res = await API.post('/reviews', { reviewerId: State.user.id, reviewerName: State.user.name, targetId, targetType, rating, comment });
  if (res.success) { closeModal(); toast('Review submitted!', 'success'); }
  else toast(res.message || 'Failed to submit review', 'error');
}

function reviewCaretaker(id, name) {
  openModal(`Review ${name}`, `
    <div class="space-y-4">
      <div class="form-group"><label class="form-label">Your Rating</label>
        <div class="flex gap-2" id="star-selector">
          ${[1,2,3,4,5].map(n=>`<button type="button" onclick="selectStar(${n})" class="text-3xl text-gray-200 hover:text-yellow-400 transition star-btn" data-val="${n}">★</button>`).join('')}
        </div>
        <input type="hidden" id="review-rating" value="0" />
      </div>
      <div class="form-group"><label class="form-label">Comment</label>
        <textarea id="review-comment" class="form-control" rows="3" placeholder="Share your experience..."></textarea>
      </div>
    </div>`,
    `<button onclick="closeModal()" class="btn btn-ghost">Cancel</button>
     <button onclick="submitReview('${id}','caretaker')" class="btn btn-primary"><i class="fas fa-paper-plane"></i> Submit</button>`);
}

// ── ADMIN PANEL ───────────────────────────────────────────────────────────
function renderAdminPanel() {
  if (!State.user || State.user.role !== 'super_admin') { showPage('dashboard'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('admin')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Admin Panel</h1>
      <!-- Admin tabs -->
      <div class="flex gap-2 mb-6 flex-wrap">
        ${[['users','Users'],['kyc','KYC Verify'],['doctors','Doctor Approval'],['complaints','Complaints']].map(([id,label]) => `
          <button onclick="showAdminTab('${id}')" class="px-4 py-2 rounded-full text-sm font-medium transition bg-white border border-gray-200 text-gray-600 hover:border-blue-300" id="admin-tab-${id}">${label}</button>`).join('')}
      </div>
      <div id="admin-content"></div>
    </div>
  </div>`;
}

async function init_admin() { await showAdminTab('users'); }

async function showAdminTab(tab) {
  document.querySelectorAll('[id^="admin-tab-"]').forEach(el => { el.className = 'px-4 py-2 rounded-full text-sm font-medium transition bg-white border border-gray-200 text-gray-600 hover:border-blue-300'; });
  const active = document.getElementById(`admin-tab-${tab}`);
  if (active) active.className = 'px-4 py-2 rounded-full text-sm font-medium transition bg-blue-600 text-white';

  const c = document.getElementById('admin-content');
  if (!c) return;

  if (tab === 'users') {
    const res = await API.get('/users');
    if (!res.success) { c.innerHTML = '<p class="text-red-500">Error loading users</p>'; return; }
    c.innerHTML = `<div class="table-wrapper">
      <table class="data-table">
        <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
        <tbody>${res.data.map(u => `
          <tr>
            <td class="font-semibold text-gray-900">${u.name}</td>
            <td class="text-sm">${u.email}</td>
            <td class="text-sm">${u.phone}</td>
            <td><span class="badge badge-role-${u.role}">${formatRole(u.role)}</span></td>
            <td><span class="text-xs font-medium ${u.isActive?'text-green-600':'text-red-500'}">${u.isActive?'Active':'Inactive'}</span></td>
            <td class="text-sm text-gray-500">${formatDate(u.createdAt)}</td>
            <td><button onclick="deactivateUser('${u.id}')" class="btn btn-ghost btn-sm text-red-500"><i class="fas fa-ban"></i></button></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`;
  } else if (tab === 'kyc') {
    const res = await API.get('/admin/kyc?status=pending');
    c.innerHTML = res.data?.length ? `<div class="space-y-4">` + res.data.map(ct => `
      <div class="card p-5">
        <div class="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div class="font-bold text-gray-900">${ct.name}</div>
            <div class="text-sm text-gray-500">${ct.email} · ${ct.phone}</div>
            <div class="text-sm text-gray-500 mt-1"><i class="fas fa-map-marker-alt mr-1 text-gray-400"></i>${ct.area}, ${ct.city}</div>
            <div class="flex flex-wrap gap-1 mt-2">${ct.skills?.map(s=>`<span class="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">${s.replace(/_/g,' ')}</span>`).join('')}</div>
          </div>
          <div class="flex gap-2">
            <button onclick="approveKYC('${ct.id}','approved')" class="btn btn-success btn-sm"><i class="fas fa-check"></i> Approve</button>
            <button onclick="approveKYC('${ct.id}','rejected')" class="btn btn-danger btn-sm"><i class="fas fa-times"></i> Reject</button>
          </div>
        </div>
      </div>`).join('') + `</div>` : '<div class="card p-12 text-center text-gray-400"><i class="fas fa-id-card text-4xl mb-3 block"></i><p>No pending KYC submissions</p></div>';
  } else if (tab === 'doctors') {
    const res = await API.get('/admin/doctor-approvals');
    c.innerHTML = res.data?.length ? `<div class="space-y-4">` + res.data.map(d => `
      <div class="card p-5">
        <div class="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div class="font-bold text-gray-900">${d.name}</div>
            <div class="text-sm text-blue-600 font-medium">${d.specialization}</div>
            <div class="text-sm text-gray-500">${d.qualification} · ${d.licenseNumber}</div>
            <div class="text-sm text-gray-500 mt-1"><i class="fas fa-hospital mr-1 text-gray-400"></i>${d.hospitalName}</div>
          </div>
          <div class="flex gap-2">
            <button onclick="approveDoctor('${d.id}','approved')" class="btn btn-success btn-sm"><i class="fas fa-check"></i> Approve</button>
            <button onclick="approveDoctor('${d.id}','rejected')" class="btn btn-danger btn-sm"><i class="fas fa-times"></i> Reject</button>
          </div>
        </div>
      </div>`).join('') + `</div>` : '<div class="card p-12 text-center text-gray-400"><i class="fas fa-stethoscope text-4xl mb-3 block"></i><p>No pending doctor approvals</p></div>';
  } else if (tab === 'complaints') {
    const res = await API.get('/admin/complaints');
    c.innerHTML = `<div class="table-wrapper"><table class="data-table">
      <thead><tr><th>ID</th><th>Subject</th><th>Priority</th><th>Status</th><th>Date</th></tr></thead>
      <tbody>${res.data?.map(cp=>`
        <tr>
          <td class="text-xs text-gray-400">${cp.id}</td>
          <td class="font-medium">${cp.subject}</td>
          <td><span class="badge ${cp.priority==='high'?'bg-red-100 text-red-700':cp.priority==='medium'?'bg-yellow-100 text-yellow-700':'bg-gray-100 text-gray-700'}">${cp.priority}</span></td>
          <td>${statusBadge(cp.status)}</td>
          <td class="text-sm text-gray-500">${formatDate(cp.createdAt)}</td>
        </tr>`).join('')}
      </tbody>
    </table></div>`;
  }
}

async function approveKYC(id, status) {
  const res = await API.put(`/admin/kyc/${id}`, { status });
  if (res.success) { toast(`KYC ${status}`, 'success'); showAdminTab('kyc'); }
}
async function approveDoctor(id, status) {
  const res = await API.put(`/admin/doctor-approvals/${id}`, { status });
  if (res.success) { toast(`Doctor ${status}`, 'success'); showAdminTab('doctors'); }
}
async function deactivateUser(id) {
  const res = await API.delete(`/users/${id}`);
  if (res.success) { toast('User deactivated', 'success'); showAdminTab('users'); }
}
async function moderateReview(id, flag) {
  const res = await API.put(`/reviews/${id}/moderate`, { isModerated: flag });
  if (res.success) { toast('Review updated', 'success'); init_reviews(); }
}

// ── MAP VIEW ──────────────────────────────────────────────────────────────
function renderMapView() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('map')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">GIS Map View</h1>
        <div class="flex gap-2">
          <span class="flex items-center gap-1.5 text-sm"><span class="w-3 h-3 bg-blue-500 rounded-full"></span>Caretakers</span>
          <span class="flex items-center gap-1.5 text-sm"><span class="w-3 h-3 bg-red-500 rounded-full"></span>Patients</span>
        </div>
      </div>
      <div id="care-map" style="height:500px;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0"></div>
      <div class="card p-5 mt-6">
        <h3 class="font-bold text-gray-900 mb-4">Nearest Available Caretakers</h3>
        <div id="nearby-list" class="grid md:grid-cols-3 gap-4"></div>
      </div>
    </div>
  </div>`;
}

async function init_map() {
  const res = await API.get('/admin/map/locations');
  const nearby = await API.get('/caretakers/nearby?lat=19.0760&lng=72.8777&radius=20');

  // Init Leaflet map
  const map = L.map('care-map').setView([19.0760, 72.8777], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);

  if (res.success) {
    // Caretaker markers
    res.data.caretakers?.forEach(ct => {
      if (!ct.lat || !ct.lng) return;
      const icon = L.divIcon({ html: `<div style="width:36px;height:36px;background:${ct.isAvailable?'#3b82f6':'#94a3b8'};border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:14px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.2);font-weight:bold">${ct.name.charAt(0)}</div>`, className: '', iconSize: [36,36] });
      L.marker([ct.lat, ct.lng], { icon }).addTo(map).bindPopup(`
        <div style="padding:8px;min-width:180px">
          <strong>${ct.name}</strong><br/>
          <span style="color:${ct.isAvailable?'#22c55e':'#ef4444'};font-size:12px">${ct.isAvailable?'● Available':'● Unavailable'}</span><br/>
          <span style="font-size:12px;color:#6b7280">${ct.area}</span>
        </div>`);
    });

    // Patient markers
    res.data.patients?.forEach(pt => {
      if (!pt.lat || !pt.lng) return;
      const icon = L.divIcon({ html: `<div style="width:36px;height:36px;background:#ef4444;border-radius:50%;display:flex;align-items:center;justify-content:center;color:white;font-size:14px;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.2);font-weight:bold">${pt.name.charAt(0)}</div>`, className: '', iconSize: [36,36] });
      L.marker([pt.lat, pt.lng], { icon }).addTo(map).bindPopup(`<div style="padding:8px"><strong>${pt.name}</strong><br/><span style="font-size:12px;color:#6b7280">Patient</span></div>`);
    });
  }

  // Nearby caretakers list
  const nc = document.getElementById('nearby-list');
  if (nc && nearby.success && nearby.data?.length) {
    nc.innerHTML = nearby.data.slice(0,3).map(ct => `
      <div class="caretaker-card" style="padding:1rem">
        <div class="flex items-center gap-3 mb-2">
          <div class="profile-avatar" style="width:40px;height:40px;font-size:1rem">${ct.name.charAt(0)}</div>
          <div>
            <div class="font-semibold text-gray-900 text-sm">${ct.name}</div>
            <div class="text-xs text-gray-500">${ct.area}</div>
          </div>
        </div>
        <div class="flex items-center justify-between text-xs">
          <span class="text-green-600 font-medium"><i class="fas fa-location-arrow mr-1"></i>${ct.distance} km away</span>
          <span class="text-gray-600">₹${ct.dailyRate}/day</span>
        </div>
        <button onclick="bookCaretaker('${ct.id}')" class="btn btn-primary btn-sm w-full mt-3">Book Now</button>
      </div>`).join('');
  }
}

// ── NOTIFICATIONS PAGE ────────────────────────────────────────────────────
function renderNotificationsPage() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('notifications')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Notifications</h1>
        <button onclick="markAllRead()" class="btn btn-ghost btn-sm border border-gray-200">Mark all read</button>
      </div>
      <div id="notifs-page-list" class="space-y-3"><div class="skeleton h-24 rounded-2xl"></div></div>
    </div>
  </div>`;
}

async function init_notifications() {
  const res = await API.get(`/notifications?userId=${State.user.id}`);
  const c = document.getElementById('notifs-page-list');
  if (!c) return;
  if (!res.success || !res.data.length) { c.innerHTML = '<div class="card p-12 text-center text-gray-400"><i class="fas fa-bell-slash text-4xl mb-3 block"></i><p>No notifications</p></div>'; return; }
  const typeIcons = { booking:'fa-calendar',payment:'fa-credit-card',emergency:'fa-exclamation-triangle',health:'fa-heart-pulse',medicine:'fa-pills',system:'fa-bell' };
  c.innerHTML = res.data.map(n => `
    <div class="card p-4 ${!n.isRead?'border-l-4 border-blue-500':''}" onclick="markNotifReadPage('${n.id}',this)">
      <div class="flex items-start gap-4">
        <div class="w-10 h-10 notif-icon-${n.type} rounded-full flex items-center justify-center flex-shrink-0">
          <i class="fas ${typeIcons[n.type]||'fa-bell'} text-sm"></i>
        </div>
        <div class="flex-1">
          <div class="flex items-center justify-between gap-2">
            <h4 class="font-semibold text-gray-900 text-sm">${n.title}</h4>
            <span class="text-xs text-gray-400 flex-shrink-0">${timeAgo(n.createdAt)}</span>
          </div>
          <p class="text-sm text-gray-600 mt-0.5">${n.message}</p>
        </div>
      </div>
    </div>`).join('');
}

async function markNotifReadPage(id, el) {
  await API.put(`/notifications/${id}/read`);
  el?.classList.remove('border-l-4', 'border-blue-500');
  loadNotificationBadge();
}

// ── PROFILE PAGE ──────────────────────────────────────────────────────────
function renderProfile() {
  if (!State.user) { showPage('login'); return ''; }
  const u = State.user;
  return `
  <div class="dashboard-layout">
    ${renderSidebar('profile')}
    <div class="dashboard-content" style="max-width:600px">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">My Profile</h1>
      <div class="card p-8">
        <div class="flex items-center gap-6 mb-8">
          <div class="profile-avatar text-3xl">${u.name.split(' ').map(w=>w[0]).join('').substring(0,2)}</div>
          <div>
            <h2 class="text-xl font-bold text-gray-900">${u.name}</h2>
            <div class="flex items-center gap-2 mt-1">
              <span class="badge badge-role-${u.role}">${formatRole(u.role)}</span>
              ${u.isVerified ? '<span class="text-xs text-green-600 font-medium"><i class="fas fa-check-circle mr-1"></i>Verified</span>' : '<span class="text-xs text-yellow-600 font-medium"><i class="fas fa-exclamation-circle mr-1"></i>Unverified</span>'}
            </div>
          </div>
        </div>
        <div class="space-y-5">
          <div class="grid grid-cols-2 gap-4">
            <div class="form-group"><label class="form-label">Full Name</label><input type="text" class="form-control" value="${u.name}" id="profile-name" /></div>
            <div class="form-group"><label class="form-label">Phone</label><input type="tel" class="form-control" value="${u.phone||''}" id="profile-phone" /></div>
          </div>
          <div class="form-group"><label class="form-label">Email</label><input type="email" class="form-control" value="${u.email}" readonly style="background:#f8fafc" /></div>
          <div class="grid grid-cols-2 gap-4">
            <div class="form-group"><label class="form-label">City</label><input type="text" class="form-control" value="${u.city||''}" id="profile-city" /></div>
            <div class="form-group"><label class="form-label">Area</label><input type="text" class="form-control" value="${u.area||''}" id="profile-area" /></div>
          </div>
          <button onclick="updateProfile()" class="btn btn-primary w-full"><i class="fas fa-save"></i> Save Changes</button>
        </div>
      </div>
    </div>
  </div>`;
}

async function updateProfile() {
  const res = await API.put(`/users/${State.user.id}`, {
    name: document.getElementById('profile-name')?.value,
    phone: document.getElementById('profile-phone')?.value,
    city: document.getElementById('profile-city')?.value,
    area: document.getElementById('profile-area')?.value
  });
  if (res.success) {
    State.user = { ...State.user, ...res.data };
    localStorage.setItem('cc_user', JSON.stringify(State.user));
    toast('Profile updated!', 'success');
    updateNavForAuth();
  } else toast(res.message || 'Update failed', 'error');
}

// ── SETTINGS PAGE ─────────────────────────────────────────────────────────
function renderSettings() {
  if (!State.user) { showPage('login'); return ''; }
  return `
  <div class="dashboard-layout">
    ${renderSidebar('settings')}
    <div class="dashboard-content" style="max-width:600px">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Settings</h1>
      <div class="space-y-4">
        ${[
          ['fa-bell','bg-blue-100 text-blue-600','Notifications','Manage notification preferences','Customize'],
          ['fa-lock','bg-green-100 text-green-600','Privacy & Security','Change password, 2FA settings','Manage'],
          ['fa-map-marker-alt','bg-orange-100 text-orange-600','Location Settings','Manage GPS and geo-fencing','Configure'],
          ['fa-credit-card','bg-purple-100 text-purple-600','Payment Methods','Add/remove payment methods','Manage'],
          ['fa-language','bg-teal-100 text-teal-600','Language','English (Default)','Change'],
          ['fa-moon','bg-indigo-100 text-indigo-600','Theme','Light Mode (Default)','Toggle']
        ].map(([icon,cls,title,desc,btn]) => `
          <div class="card p-5 flex items-center gap-4">
            <div class="w-12 h-12 ${cls} rounded-xl flex items-center justify-center flex-shrink-0">
              <i class="fas ${icon} text-lg"></i>
            </div>
            <div class="flex-1">
              <div class="font-semibold text-gray-900">${title}</div>
              <div class="text-sm text-gray-500">${desc}</div>
            </div>
            <button onclick="toast('Coming soon!','info')" class="btn btn-ghost btn-sm border border-gray-200">${btn}</button>
          </div>`).join('')}
        <div class="card p-5">
          <div class="flex items-center gap-4">
            <div class="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <i class="fas fa-sign-out-alt text-lg"></i>
            </div>
            <div class="flex-1">
              <div class="font-semibold text-gray-900">Logout</div>
              <div class="text-sm text-gray-500">Sign out from all devices</div>
            </div>
            <button onclick="logout()" class="btn btn-danger btn-sm">Logout</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ── AUTH HANDLERS ─────────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('login-btn');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const res = await API.post('/auth/login', { email, password });

  btn.disabled = false; btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';

  if (res.success) {
    State.setUser(res.data.user, res.data.token);
    updateNavForAuth();
    toast(`Welcome back, ${res.data.user.name.split(' ')[0]}!`, 'success');
    showPage('dashboard');
  } else {
    toast(res.message || 'Login failed', 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById('reg-btn');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Creating account...';

  const res = await API.post('/auth/register', {
    name: document.getElementById('reg-name').value,
    email: document.getElementById('reg-email').value,
    password: document.getElementById('reg-password').value,
    phone: document.getElementById('reg-phone').value,
    role: document.getElementById('reg-role').value,
    city: document.getElementById('reg-city').value,
    area: document.getElementById('reg-area').value
  });

  btn.disabled = false; btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';

  if (res.success) {
    State.setUser(res.data.user, res.data.token);
    updateNavForAuth();
    toast('Account created! Welcome to CareConnect!', 'success');
    showPage('dashboard');
  } else {
    toast(res.message || 'Registration failed', 'error');
  }
}

async function demoLogin(role) {
  const accounts = {
    super_admin: { email: 'admin@careconnect.in', password: 'admin123' },
    family_member: { email: 'family@careconnect.in', password: 'family123' },
    doctor: { email: 'doctor@careconnect.in', password: 'doctor123' },
    caretaker: { email: 'caretaker@careconnect.in', password: 'care123' },
    patient: { email: 'patient@careconnect.in', password: 'patient123' }
  };
  const acc = accounts[role];
  if (!acc) return;
  const res = await API.post('/auth/login', acc);
  if (res.success) {
    State.setUser(res.data.user, res.data.token);
    updateNavForAuth();
    toast(`Logged in as ${formatRole(role)}`, 'success');
    showPage('dashboard');
  } else toast('Demo login failed', 'error');
}

async function sendResetOTP() {
  const email = document.getElementById('fp-email')?.value;
  if (!email) { toast('Enter your email', 'error'); return; }
  const res = await API.post('/auth/forgot-password', { email });
  if (res.success) {
    document.getElementById('fp-step1').classList.add('hidden');
    document.getElementById('fp-step2').classList.remove('hidden');
    toast(`OTP sent to ${email} (Demo: ${res.data.otp})`, 'info', 8000);
  } else toast(res.message || 'Error', 'error');
}

async function resetPassword() {
  const email = document.getElementById('fp-email')?.value;
  const otp = document.getElementById('fp-otp')?.value;
  const newPassword = document.getElementById('fp-newpw')?.value;
  if (!otp || !newPassword) { toast('Fill all fields', 'error'); return; }
  const res = await API.post('/auth/reset-password', { email, otp, newPassword });
  if (res.success) { toast('Password reset! Please login.', 'success'); showPage('login'); }
  else toast(res.message || 'Error', 'error');
}

async function updateBookingStatus(bookingId, status) {
  const res = await API.put(`/bookings/${bookingId}/status`, { status });
  if (res.success) { toast(`Booking ${status}`, 'success'); await loadBookings('all'); }
  else toast(res.message || 'Error', 'error');
}

function togglePassword(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.type = el.type === 'password' ? 'text' : 'password';
}

// ── APP INIT ──────────────────────────────────────────────────────────────
async function initApp() {
  State.loadFromStorage();

  const loadingScreen = document.getElementById('loading-screen');
  const mainApp = document.getElementById('main-app');

  // Simulate loading
  await new Promise(r => setTimeout(r, 1800));

  if (loadingScreen) { loadingScreen.style.opacity = '0'; loadingScreen.style.transition = 'opacity 0.5s'; setTimeout(() => loadingScreen.remove(), 500); }
  if (mainApp) mainApp.classList.remove('hidden');

  updateNavForAuth();

  // Close dropdowns on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#user-menu-container')) document.getElementById('user-dropdown')?.classList.add('hidden');
    if (!e.target.closest('#notifications-panel') && !e.target.closest('[onclick*="toggleNotifications"]')) {
      if (!document.getElementById('notifications-panel')?.classList.contains('hidden') && !e.target.closest('[onclick*="toggleNotifications"]')) {
        // keep panel open if clicking inside
      }
    }
  });

  // Route based on auth state
  if (State.user) {
    showPage('dashboard');
  } else {
    showPage('landing');
  }
}

// Handle page-level init after rendering
const origShowPage = showPage;
window.showPage = function(page, params = {}) {
  origShowPage(page, params);
  // Call page init after render
  setTimeout(() => {
    const fnName = `init_${page.replace(/-/g,'_')}`;
    if (typeof window[fnName] === 'function') window[fnName](params);
  }, 50);
};

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
