// ============================================================
//  CareConnect – Full Frontend Application
//  Roles: super_admin | doctor | caretaker | family_member | patient
// ============================================================

// ── State ──────────────────────────────────────────────────
const State = {
  user: null,
  token: null,
  currentPage: 'landing',
  notifications: [],
  map: null,
};

// ── API Helper ──────────────────────────────────────────────
const API = {
  base: '/api',
  headers() {
    const h = { 'Content-Type': 'application/json' };
    if (State.token) h['Authorization'] = 'Bearer ' + State.token;
    return h;
  },
  async get(path) {
    const r = await fetch(this.base + path, { headers: this.headers() });
    return r.json();
  },
  async post(path, body) {
    const r = await fetch(this.base + path, { method: 'POST', headers: this.headers(), body: JSON.stringify(body) });
    return r.json();
  },
  async put(path, body) {
    const r = await fetch(this.base + path, { method: 'PUT', headers: this.headers(), body: JSON.stringify(body) });
    return r.json();
  },
  async del(path) {
    const r = await fetch(this.base + path, { method: 'DELETE', headers: this.headers() });
    return r.json();
  }
};

// ── Toast ───────────────────────────────────────────────────
function toast(msg, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
  const colors = { success: '#16a34a', error: '#dc2626', warning: '#f59e0b', info: '#2563eb' };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="fas ${icons[type] || icons.info}" style="color:${colors[type]};margin-top:2px"></i><div><div style="font-weight:600;font-size:.875rem">${msg}</div></div><button onclick="this.parentElement.remove()" style="background:none;border:none;cursor:pointer;margin-left:auto;color:#94a3b8;font-size:1.1rem">×</button>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

// ── Auth ────────────────────────────────────────────────────
async function login(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Logging in...';
  btn.disabled = true;
  try {
    const res = await API.post('/auth/login', { email, password });
    if (res.success) {
      State.token = res.data.token;
      State.user = res.data.user;
      localStorage.setItem('cc_token', State.token);
      localStorage.setItem('cc_user', JSON.stringify(State.user));
      initAuthUI();
      toast('Welcome back, ' + State.user.name + '!', 'success');
      routeToDashboard();
    } else {
      toast(res.message || 'Login failed', 'error');
      btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Login';
      btn.disabled = false;
    }
  } catch { toast('Network error. Try again.', 'error'); btn.innerHTML = '<i class="fas fa-sign-in-alt mr-2"></i>Login'; btn.disabled = false; }
}

async function register(e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('reg-name').value,
    email: document.getElementById('reg-email').value,
    phone: document.getElementById('reg-phone').value,
    password: document.getElementById('reg-password').value,
    role: document.getElementById('reg-role').value,
    city: document.getElementById('reg-city').value,
    area: document.getElementById('reg-area').value,
  };
  const btn = document.getElementById('reg-btn');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Registering...';
  btn.disabled = true;
  const res = await API.post('/auth/register', body);
  if (res.success) {
    toast('Registration successful! Please verify OTP.', 'success');
    showPage('login');
  } else {
    toast(res.message || 'Registration failed', 'error');
    btn.innerHTML = '<i class="fas fa-user-plus mr-2"></i>Create Account';
    btn.disabled = false;
  }
}

function logout() {
  State.user = null; State.token = null;
  localStorage.removeItem('cc_token');
  localStorage.removeItem('cc_user');
  document.getElementById('nav-public').classList.remove('hidden');
  document.getElementById('nav-auth').classList.add('hidden');
  showPage('landing');
  toast('Logged out successfully', 'info');
}

function routeToDashboard() {
  const role = State.user?.role;
  if (role === 'super_admin') showPage('admin-dashboard');
  else if (role === 'doctor') showPage('doctor-dashboard');
  else if (role === 'caretaker') showPage('caretaker-dashboard');
  else if (role === 'family_member') showPage('family-dashboard');
  else if (role === 'patient') showPage('patient-dashboard');
  else showPage('landing');
}

function initAuthUI() {
  if (!State.user) return;
  document.getElementById('nav-public').classList.add('hidden');
  document.getElementById('nav-auth').classList.remove('hidden');
  const initials = State.user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
  document.getElementById('nav-avatar').textContent = initials;
  document.getElementById('nav-username').textContent = State.user.name;
  document.getElementById('nav-role').textContent = State.user.role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  document.getElementById('dropdown-name').textContent = State.user.name;
  document.getElementById('dropdown-email').textContent = State.user.email;
  loadNotifications();
}

// ── Navigation ──────────────────────────────────────────────
function showPage(page) {
  State.currentPage = page;
  const content = document.getElementById('page-content');
  content.innerHTML = '<div class="flex items-center justify-center py-20"><div class="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>';
  closeAllPanels();
  window.scrollTo(0, 0);
  const pages = {
    'landing': renderLanding,
    'login': renderLogin,
    'register': renderRegister,
    'admin-dashboard': renderAdminDashboard,
    'doctor-dashboard': renderDoctorDashboard,
    'caretaker-dashboard': renderCaretakerDashboard,
    'family-dashboard': renderFamilyDashboard,
    'patient-dashboard': renderPatientDashboard,
    'caretakers-list': renderCaretakersList,
    'doctors-list': renderDoctorsList,
    'bookings': renderBookings,
    'health-logs': renderHealthLogs,
    'emergency': renderEmergency,
    'medicines': renderMedicines,
    'payments': renderPayments,
    'reviews': renderReviews,
    'map-view': renderMapView,
    'profile': renderProfile,
    'settings': renderSettings,
    'admin-users': renderAdminUsers,
    'admin-kyc': renderAdminKYC,
    'admin-doctors': renderAdminDoctors,
    'admin-analytics': renderAdminAnalytics,
    'video-consultation': renderVideoConsultation,
  };
  const fn = pages[page];
  if (fn) fn();
  else content.innerHTML = '<div class="text-center py-20 text-gray-500">Page not found</div>';
}

function navigateTo(page) { showPage(page); }
function closeAllPanels() {
  document.getElementById('user-dropdown').classList.add('hidden');
  document.getElementById('notifications-panel').classList.add('hidden');
}
function toggleUserMenu() { document.getElementById('user-dropdown').classList.toggle('hidden'); document.getElementById('notifications-panel').classList.add('hidden'); }
function toggleNotifications() { document.getElementById('notifications-panel').classList.toggle('hidden'); document.getElementById('user-dropdown').classList.add('hidden'); }
function toggleMobileMenu() { document.getElementById('mobile-menu').classList.toggle('hidden'); }
function closeMobileMenu() { document.getElementById('mobile-menu').classList.add('hidden'); }

async function loadNotifications() {
  if (!State.user) return;
  const res = await API.get('/notifications?userId=' + State.user.id);
  if (res.success) {
    State.notifications = res.data;
    const unread = res.unreadCount || 0;
    const badge = document.getElementById('notif-badge');
    if (unread > 0) { badge.textContent = unread; badge.classList.remove('hidden'); }
    else badge.classList.add('hidden');
    renderNotificationsList();
  }
}

function renderNotificationsList() {
  const list = document.getElementById('notifications-list');
  if (!list) return;
  const icons = { booking: 'fa-calendar-check notif-icon-booking', health: 'fa-heart-pulse notif-icon-health', payment: 'fa-credit-card notif-icon-payment', emergency: 'fa-exclamation-triangle notif-icon-emergency', medicine: 'fa-pills notif-icon-medicine', system: 'fa-bell notif-icon-system' };
  list.innerHTML = State.notifications.length ? State.notifications.slice(0, 8).map(n => `
    <div class="notif-item ${n.isRead ? '' : 'unread'}" onclick="markRead('${n.id}')">
      <div class="flex items-start gap-3">
        <div class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${icons[n.type] || icons.system}">
          <i class="fas ${icons[n.type]?.split(' ')[0] || 'fa-bell'} text-xs"></i>
        </div>
        <div class="flex-1 min-w-0">
          <div class="text-sm font-semibold text-gray-800">${n.title}</div>
          <div class="text-xs text-gray-500 mt-0.5 line-clamp-2">${n.message}</div>
          <div class="text-xs text-gray-400 mt-1">${timeAgo(n.createdAt)}</div>
        </div>
      </div>
    </div>`).join('') : '<div class="p-6 text-center text-gray-400 text-sm">No notifications</div>';
}

async function markRead(id) {
  await API.put('/notifications/' + id + '/read', {});
  const n = State.notifications.find(n => n.id === id);
  if (n) n.isRead = true;
  renderNotificationsList();
}

async function markAllRead() {
  if (!State.user) return;
  await API.put('/notifications/mark-all-read', { userId: State.user.id });
  State.notifications.forEach(n => n.isRead = true);
  document.getElementById('notif-badge').classList.add('hidden');
  renderNotificationsList();
  toast('All notifications marked as read', 'success');
}

// ── Helpers ──────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return mins + 'm ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}
function fmt(n) { return new Intl.NumberFormat('en-IN').format(n); }
function fmtCurrency(n) { return '₹' + fmt(n); }
function badge(status) {
  return `<span class="badge badge-${status}">${status.charAt(0).toUpperCase()+status.slice(1)}</span>`;
}
function stars(rating) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += `<i class="fas fa-star star ${i <= rating ? '' : 'empty'}"></i>`;
  return `<div class="stars">${s}</div>`;
}
function roleBadge(role) {
  const labels = { super_admin: 'Super Admin', doctor: 'Doctor', caretaker: 'Caretaker', family_member: 'Family Member', patient: 'Patient' };
  return `<span class="badge badge-role-${role}">${labels[role] || role}</span>`;
}
function skillChip(skill) {
  const labels = { elder_care: 'Elder Care', bedridden_care: 'Bedridden Care', dementia_care: 'Dementia Care', post_surgery: 'Post Surgery', diabetes_care: 'Diabetes Care', medication_management: 'Medication Mgmt', physiotherapy_assist: 'Physiotherapy', wound_care: 'Wound Care', palliative_care: 'Palliative Care' };
  return `<span style="background:#dbeafe;color:#1e40af;padding:.2rem .6rem;border-radius:999px;font-size:.7rem;font-weight:600">${labels[skill] || skill}</span>`;
}

// ── LANDING PAGE ─────────────────────────────────────────────
function renderLanding() {
  document.getElementById('page-content').innerHTML = `
  <div class="page">
    <!-- Hero -->
    <section class="hero-gradient hero-pattern text-white py-24 px-4">
      <div class="max-w-5xl mx-auto text-center">
        <div class="inline-flex items-center gap-2 bg-white/10 backdrop-blur rounded-full px-4 py-1.5 text-sm mb-6 border border-white/20">
          <span class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
          Trusted by 5000+ families across Mumbai & Thane
        </div>
        <h1 class="text-5xl md:text-6xl font-poppins font-bold mb-6 leading-tight">
          Expert Care for Your <br><span style="background:linear-gradient(90deg,#60a5fa,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent">Loved Ones</span>
        </h1>
        <p class="text-xl text-blue-200 mb-10 max-w-2xl mx-auto">Connect with verified caretakers, consult specialist doctors, and monitor your patient's health — all from one platform.</p>
        <div class="flex flex-wrap justify-center gap-4">
          <button onclick="showPage('register')" class="btn btn-lg" style="background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;box-shadow:0 8px 24px rgba(22,163,74,.4)">
            <i class="fas fa-user-plus"></i> Get Started Free
          </button>
          <button onclick="showPage('caretakers-list')" class="btn btn-lg" style="background:rgba(255,255,255,.1);color:#fff;border:2px solid rgba(255,255,255,.3)">
            <i class="fas fa-search"></i> Browse Caretakers
          </button>
        </div>
        <!-- Quick stats -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-3xl mx-auto">
          ${[['5000+','Families Served'],['500+','Verified Caretakers'],['150+','Expert Doctors'],['98%','Satisfaction Rate']].map(([v,l])=>`
          <div class="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/15">
            <div class="text-3xl font-poppins font-bold text-white">${v}</div>
            <div class="text-sm text-blue-200 mt-1">${l}</div>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Features -->
    <section id="features" class="py-20 px-4 bg-white">
      <div class="max-w-6xl mx-auto">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">Everything You Need</h2>
          <p class="text-gray-500 text-lg max-w-xl mx-auto">A complete care management ecosystem built for India's elderly care needs.</p>
        </div>
        <div class="grid md:grid-cols-3 gap-6">
          ${[
            ['fa-user-nurse','#3b82f6','Smart Matching','AI-powered caretaker matching based on location, skills & availability.'],
            ['fa-calendar-check','#16a34a','Easy Booking','Hourly, daily or monthly bookings with instant confirmation.'],
            ['fa-map-marker-alt','#f97316','Live Tracking','Real-time GPS tracking of caretakers with geo-fence alerts.'],
            ['fa-heart-pulse','#ef4444','Health Monitoring','Daily vital logs — BP, sugar, pulse — with trend graphs.'],
            ['fa-exclamation-triangle','#dc2626','SOS Emergency','One-click SOS alert notifies family, doctor & nearby caretakers.'],
            ['fa-video','#7c3aed','Video Consult','WebRTC-based video consultation with specialist doctors.'],
            ['fa-pills','#0891b2','Medicine Reminders','Smart medication scheduling with caretaker reminders.'],
            ['fa-credit-card','#059669','Secure Payments','Razorpay integration — UPI, cards, wallets. Subscription plans.'],
            ['fa-star','#f59e0b','Ratings & Reviews','Transparent rating system for all caretakers and doctors.'],
          ].map(([icon, color, title, desc]) => `
          <div class="card p-6">
            <div class="feature-icon mb-4" style="background:${color}18;color:${color}"><i class="fas ${icon}"></i></div>
            <h3 class="font-bold text-gray-900 text-lg mb-2">${title}</h3>
            <p class="text-gray-500 text-sm leading-relaxed">${desc}</p>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- How it works -->
    <section id="how-it-works" class="py-20 px-4 bg-gray-50">
      <div class="max-w-4xl mx-auto">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">How It Works</h2>
          <p class="text-gray-500 text-lg">Get started in 3 simple steps</p>
        </div>
        <div class="grid md:grid-cols-3 gap-8">
          ${[['1','Register & Profile','Create your account, add patient details and required care needs.','fa-user-plus','#2563eb'],
             ['2','Find & Book','Browse verified caretakers, check profiles, ratings and book instantly.','fa-search','#16a34a'],
             ['3','Monitor & Relax','Track health, get alerts, and communicate — all in one dashboard.','fa-shield-alt','#7c3aed']].map(([num,title,desc,icon,color])=>`
          <div class="text-center">
            <div class="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style="background:${color}18;color:${color}">
              <i class="fas ${icon} text-2xl"></i>
            </div>
            <div class="w-8 h-8 rounded-full flex items-center justify-center mx-auto mb-3" style="background:${color};color:#fff;font-weight:700">${num}</div>
            <h3 class="font-bold text-gray-900 text-lg mb-2">${title}</h3>
            <p class="text-gray-500 text-sm">${desc}</p>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Pricing -->
    <section id="pricing" class="py-20 px-4 bg-white">
      <div class="max-w-5xl mx-auto">
        <div class="text-center mb-14">
          <h2 class="text-4xl font-poppins font-bold text-gray-900 mb-4">Simple Pricing</h2>
          <p class="text-gray-500 text-lg">Choose a plan that fits your family's needs</p>
        </div>
        <div class="grid md:grid-cols-3 gap-6 items-start">
          ${[
            {plan:'Basic',price:'₹999',period:'/month',color:'#64748b',features:['Up to 1 Patient','Health Log Tracking','Medicine Reminders','Emergency SOS','Email Support'],cta:'Get Basic'},
            {plan:'Premium',price:'₹2,999',period:'/month',color:'#2563eb',features:['Up to 3 Patients','All Basic Features','Video Consultations','Live GPS Tracking','Priority Support','Health Trend Reports'],cta:'Get Premium',featured:true},
            {plan:'Emergency',price:'₹499',period:'/incident',color:'#dc2626',features:['Instant SOS Dispatch','24/7 Emergency Response','Ambulance Coordination','Doctor on Call','Incident Reports'],cta:'Get Emergency'},
          ].map(p=>`
          <div class="pricing-card ${p.featured?'featured':''}">
            ${p.featured?'<div class="text-center mb-4"><span style="background:#2563eb;color:#fff;padding:.25rem 1rem;border-radius:999px;font-size:.75rem;font-weight:700">MOST POPULAR</span></div>':''}
            <div class="text-center mb-6">
              <h3 class="text-xl font-bold text-gray-900 mb-2">${p.plan}</h3>
              <div class="text-4xl font-poppins font-bold" style="color:${p.color}">${p.price}<span class="text-base font-normal text-gray-400">${p.period}</span></div>
            </div>
            <ul class="space-y-3 mb-8">
              ${p.features.map(f=>`<li class="flex items-center gap-2 text-sm text-gray-600"><i class="fas fa-check-circle" style="color:${p.color}"></i>${f}</li>`).join('')}
            </ul>
            <button onclick="showPage('register')" class="btn w-full" style="background:${p.color};color:#fff">${p.cta}</button>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="py-20 px-4" style="background:linear-gradient(135deg,#1e3a8a,#2563eb)">
      <div class="max-w-2xl mx-auto text-center text-white">
        <i class="fas fa-heart-pulse text-5xl mb-6 animate-heartbeat" style="color:#93c5fd"></i>
        <h2 class="text-4xl font-poppins font-bold mb-4">Start Caring Today</h2>
        <p class="text-blue-200 text-lg mb-8">Join thousands of families who trust CareConnect for their loved ones.</p>
        <button onclick="showPage('register')" class="btn btn-lg" style="background:#fff;color:#1d4ed8">
          <i class="fas fa-rocket"></i> Get Started — It's Free
        </button>
      </div>
    </section>

    <!-- Footer -->
    <footer class="bg-gray-900 text-gray-400 py-10 px-4">
      <div class="max-w-6xl mx-auto grid md:grid-cols-4 gap-8 mb-8">
        <div>
          <div class="flex items-center gap-2 mb-3">
            <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center"><i class="fas fa-heart-pulse text-white text-xs"></i></div>
            <span class="text-white font-poppins font-bold">CareConnect</span>
          </div>
          <p class="text-sm leading-relaxed">Trusted elderly care platform serving Mumbai, Thane & Navi Mumbai.</p>
        </div>
        <div><h4 class="text-white font-semibold mb-3">Services</h4><ul class="space-y-2 text-sm">${['Home Care','Doctor Consult','Emergency SOS','Medicine Reminder'].map(s=>`<li>${s}</li>`).join('')}</ul></div>
        <div><h4 class="text-white font-semibold mb-3">Company</h4><ul class="space-y-2 text-sm">${['About Us','Careers','Blog','Contact'].map(s=>`<li>${s}</li>`).join('')}</ul></div>
        <div><h4 class="text-white font-semibold mb-3">Contact</h4><ul class="space-y-2 text-sm">
          <li><i class="fas fa-phone mr-2"></i>1800-CARE-123</li>
          <li><i class="fas fa-envelope mr-2"></i>support@careconnect.in</li>
          <li><i class="fas fa-map-marker-alt mr-2"></i>Mumbai, Maharashtra</li>
        </ul></div>
      </div>
      <div class="border-t border-gray-800 pt-6 text-center text-sm">© 2024 CareConnect. All rights reserved. Made with ❤️ for India's elderly.</div>
    </footer>
  </div>`;
}

// ── LOGIN PAGE ───────────────────────────────────────────────
function renderLogin() {
  document.getElementById('page-content').innerHTML = `
  <div class="auth-container">
    <div class="auth-card">
      <div class="text-center mb-8">
        <div class="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <i class="fas fa-heart-pulse text-white text-2xl"></i>
        </div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Welcome Back</h1>
        <p class="text-gray-500 mt-1">Sign in to CareConnect</p>
      </div>

      <!-- Demo Credentials -->
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:1rem;margin-bottom:1.5rem">
        <p class="text-xs font-bold text-blue-700 mb-2"><i class="fas fa-key mr-1"></i>DEMO CREDENTIALS</p>
        <div class="grid grid-cols-1 gap-1">
          ${[
            ['Super Admin','admin@careconnect.in','admin123'],
            ['Family Member','family@careconnect.in','family123'],
            ['Doctor','doctor@careconnect.in','doctor123'],
            ['Caretaker','caretaker@careconnect.in','care123'],
            ['Patient','patient@careconnect.in','patient123'],
          ].map(([role,email,pass])=>`
          <button onclick="fillLogin('${email}','${pass}')" class="text-left px-3 py-1.5 rounded-lg hover:bg-blue-100 transition text-xs">
            <span class="font-bold text-blue-800">${role}:</span>
            <span class="text-blue-600">${email}</span>
          </button>`).join('')}
        </div>
      </div>

      <form onsubmit="login(event)">
        <div class="form-group mb-4">
          <label class="form-label">Email Address</label>
          <input id="login-email" type="email" class="form-control" placeholder="you@example.com" required />
        </div>
        <div class="form-group mb-6">
          <label class="form-label">Password</label>
          <div class="relative">
            <input id="login-password" type="password" class="form-control pr-12" placeholder="••••••••" required />
            <button type="button" onclick="togglePwd('login-password')" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <i class="fas fa-eye"></i>
            </button>
          </div>
        </div>
        <button id="login-btn" type="submit" class="btn btn-primary w-full btn-lg">
          <i class="fas fa-sign-in-alt"></i> Login
        </button>
      </form>

      <div class="mt-6 text-center">
        <a onclick="showPage('register')" class="text-sm text-blue-600 hover:text-blue-700 cursor-pointer font-medium">
          Don't have an account? <strong>Register →</strong>
        </a>
      </div>
    </div>
  </div>`;
}

function fillLogin(email, pass) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = pass;
}
function togglePwd(id) {
  const el = document.getElementById(id);
  el.type = el.type === 'password' ? 'text' : 'password';
}

// ── REGISTER PAGE ────────────────────────────────────────────
function renderRegister() {
  document.getElementById('page-content').innerHTML = `
  <div class="auth-container py-8">
    <div class="auth-card" style="max-width:520px">
      <div class="text-center mb-6">
        <div class="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <i class="fas fa-user-plus text-white text-2xl"></i>
        </div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Create Account</h1>
        <p class="text-gray-500 mt-1">Join CareConnect today</p>
      </div>
      <form onsubmit="register(event)">
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div class="form-group"><label class="form-label">Full Name *</label><input id="reg-name" type="text" class="form-control" placeholder="Priya Sharma" required /></div>
          <div class="form-group"><label class="form-label">Phone *</label><input id="reg-phone" type="tel" class="form-control" placeholder="9876543210" required /></div>
        </div>
        <div class="form-group mb-4"><label class="form-label">Email *</label><input id="reg-email" type="email" class="form-control" placeholder="you@example.com" required /></div>
        <div class="form-group mb-4">
          <label class="form-label">I am a *</label>
          <select id="reg-role" class="form-control form-select" required>
            <option value="">Select Role</option>
            <option value="family_member">Family Member (booking caretaker)</option>
            <option value="caretaker">Caretaker (Aaya)</option>
            <option value="doctor">Doctor</option>
            <option value="patient">Patient</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div class="form-group"><label class="form-label">City</label><select id="reg-city" class="form-control form-select"><option>Mumbai</option><option>Thane</option><option>Navi Mumbai</option><option>Pune</option></select></div>
          <div class="form-group"><label class="form-label">Area</label><input id="reg-area" type="text" class="form-control" placeholder="Bandra West" /></div>
        </div>
        <div class="form-group mb-6">
          <label class="form-label">Password *</label>
          <input id="reg-password" type="password" class="form-control" placeholder="Min. 6 characters" required minlength="6" />
        </div>
        <button id="reg-btn" type="submit" class="btn btn-success w-full btn-lg"><i class="fas fa-user-plus"></i> Create Account</button>
      </form>
      <div class="mt-5 text-center">
        <a onclick="showPage('login')" class="text-sm text-blue-600 cursor-pointer font-medium">Already have an account? <strong>Login →</strong></a>
      </div>
    </div>
  </div>`;
}

// ── ADMIN DASHBOARD ──────────────────────────────────────────
async function renderAdminDashboard() {
  const res = await API.get('/admin/dashboard');
  const d = res.data;
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${adminSidebar('dashboard')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Admin Dashboard</h1>
          <p class="text-gray-500 text-sm mt-1">CareConnect Control Center — Mumbai/Thane Region</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="badge badge-approved"><i class="fas fa-circle text-green-500 mr-1" style="font-size:.5rem"></i>System Operational</span>
          <button onclick="showPage('map-view')" class="btn btn-outline btn-sm"><i class="fas fa-map mr-1"></i>Live Map</button>
        </div>
      </div>

      <!-- Stats Grid -->
      <div class="stats-grid">
        ${[
          {icon:'fa-users',color:'#2563eb',bg:'#eff6ff',label:'Total Users',value:d.users.total,sub:'+'+d.users.newThisMonth+' this month'},
          {icon:'fa-user-nurse',color:'#16a34a',bg:'#f0fdf4',label:'Caretakers',value:d.users.caretakers,sub:'Active on platform'},
          {icon:'fa-user-doctor',color:'#7c3aed',bg:'#faf5ff',label:'Doctors',value:d.users.doctors,sub:'Verified specialists'},
          {icon:'fa-calendar-check',color:'#f97316',bg:'#fff7ed',label:'Total Bookings',value:d.bookings.total,sub:d.bookings.ongoing+' ongoing'},
          {icon:'fa-indian-rupee-sign',color:'#059669',bg:'#ecfdf5',label:'Total Revenue',value:fmtCurrency(d.revenue.total),sub:fmtCurrency(d.revenue.thisMonth)+' this month'},
          {icon:'fa-exclamation-triangle',color:'#dc2626',bg:'#fff1f2',label:'Active Emergencies',value:d.emergencies.active,sub:d.emergencies.total+' total'},
          {icon:'fa-id-card',color:'#0891b2',bg:'#f0f9ff',label:'Pending KYC',value:d.verifications.pendingKYC,sub:'Awaiting verification'},
          {icon:'fa-clock',color:'#9333ea',bg:'#fdf4ff',label:'Pending Doctors',value:d.verifications.pendingDoctors,sub:'Awaiting approval'},
        ].map(s=>`
        <div class="card-stat">
          <div class="flex items-center justify-between mb-3">
            <div class="stat-icon" style="background:${s.bg};color:${s.color}"><i class="fas ${s.icon}"></i></div>
            <i class="fas fa-arrow-trend-up text-green-400 text-sm"></i>
          </div>
          <div class="text-2xl font-poppins font-bold text-gray-900 mb-1">${s.value}</div>
          <div class="text-sm font-medium text-gray-600">${s.label}</div>
          <div class="text-xs text-gray-400 mt-1">${s.sub}</div>
        </div>`).join('')}
      </div>

      <div class="grid md:grid-cols-2 gap-6 mb-6">
        <!-- Bookings Chart -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-chart-pie mr-2 text-blue-600"></i>Booking Status</h3>
          <canvas id="bookingChart" height="200"></canvas>
        </div>
        <!-- Revenue Chart -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-chart-line mr-2 text-green-600"></i>Monthly Revenue</h3>
          <canvas id="revenueChart" height="200"></canvas>
        </div>
      </div>

      <div class="grid md:grid-cols-2 gap-6">
        <!-- Recent Activity -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-activity mr-2 text-purple-600"></i>Recent Activity</h3>
          <div class="space-y-3">
            ${d.recentActivity.map(a=>`
            <div class="flex items-start gap-3 p-3 rounded-xl bg-gray-50">
              <div class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style="background:#dbeafe;color:#1d4ed8">
                <i class="fas fa-bell text-xs"></i>
              </div>
              <div>
                <div class="text-sm font-medium text-gray-800">${a.message}</div>
                <div class="text-xs text-gray-400">${a.time}</div>
              </div>
            </div>`).join('')}
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-bolt mr-2 text-yellow-500"></i>Quick Actions</h3>
          <div class="grid grid-cols-2 gap-3">
            ${[
              {icon:'fa-id-card',color:'#0891b2',label:'Review KYC',page:'admin-kyc'},
              {icon:'fa-user-doctor',color:'#7c3aed',label:'Approve Doctors',page:'admin-doctors'},
              {icon:'fa-users',color:'#2563eb',label:'Manage Users',page:'admin-users'},
              {icon:'fa-chart-bar',color:'#16a34a',label:'Analytics',page:'admin-analytics'},
              {icon:'fa-map-marked-alt',color:'#f97316',label:'Live Map',page:'map-view'},
              {icon:'fa-exclamation-triangle',color:'#dc2626',label:'Emergencies',page:'emergency'},
            ].map(a=>`
            <button onclick="showPage('${a.page}')" class="p-4 rounded-xl border-2 border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition text-left">
              <i class="fas ${a.icon} mb-2 text-lg" style="color:${a.color}"></i>
              <div class="text-sm font-semibold text-gray-700">${a.label}</div>
            </button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;

  // Draw charts
  setTimeout(() => {
    drawPieChart('bookingChart', ['Pending','Ongoing','Completed','Cancelled'],
      [d.bookings.pending, d.bookings.ongoing, d.bookings.completed, d.bookings.cancelled],
      ['#f97316','#3b82f6','#16a34a','#ef4444']);
    drawBarChart('revenueChart', ['Jan','Feb','Mar','Apr'],
      [18000, 25000, 32000, d.revenue.thisMonth], '#2563eb');
  }, 100);
}

function adminSidebar(active) {
  const links = [
    {id:'dashboard',icon:'fa-gauge',label:'Dashboard',page:'admin-dashboard'},
    {id:'users',icon:'fa-users',label:'Users',page:'admin-users'},
    {id:'kyc',icon:'fa-id-card',label:'KYC Verification',page:'admin-kyc'},
    {id:'doctors',icon:'fa-user-doctor',label:'Doctor Approvals',page:'admin-doctors'},
    {id:'bookings',icon:'fa-calendar-check',label:'Bookings',page:'bookings'},
    {id:'payments',icon:'fa-credit-card',label:'Payments',page:'payments'},
    {id:'analytics',icon:'fa-chart-bar',label:'Analytics',page:'admin-analytics'},
    {id:'emergency',icon:'fa-exclamation-triangle',label:'Emergencies',page:'emergency'},
    {id:'map',icon:'fa-map-marked-alt',label:'Live Map',page:'map-view'},
    {id:'reviews',icon:'fa-star',label:'Reviews',page:'reviews'},
  ];
  return `
  <div class="sidebar">
    <div class="pt-4 pb-2">
      <div class="px-5 mb-4">
        <div class="flex items-center gap-3 p-3 rounded-xl bg-white/10">
          <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">${State.user?.name?.[0]||'A'}</div>
          <div><div class="text-sm font-bold text-white">${State.user?.name||'Admin'}</div><div class="text-xs text-blue-200">Super Admin</div></div>
        </div>
      </div>
      <div class="sidebar-section">Main Menu</div>
      ${links.map(l=>`
      <a onclick="showPage('${l.page}')" class="sidebar-link ${active===l.id?'active':''}">
        <i class="fas ${l.icon}"></i>${l.label}
      </a>`).join('')}
      <div class="sidebar-section mt-4">Account</div>
      <a onclick="logout()" class="sidebar-link" style="color:rgba(255,100,100,.8)"><i class="fas fa-sign-out-alt"></i>Logout</a>
    </div>
  </div>`;
}

// ── FAMILY DASHBOARD ─────────────────────────────────────────
async function renderFamilyDashboard() {
  const res = await API.get('/dashboard/family/' + State.user.id);
  const d = res.data;
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${roleSidebar('family_member','home')}
    <div class="dashboard-content">
      <div class="flex flex-wrap items-center justify-between mb-6 gap-3">
        <div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Family Dashboard</h1>
          <p class="text-gray-500 text-sm mt-1">Welcome back, ${State.user.name}</p>
        </div>
        <button onclick="triggerEmergency()" class="btn btn-danger btn-lg animate-pulse-slow">
          <i class="fas fa-exclamation-triangle"></i> SOS Emergency
        </button>
      </div>

      <!-- Summary Cards -->
      <div class="stats-grid mb-6">
        ${[
          {icon:'fa-calendar-check',color:'#2563eb',bg:'#eff6ff',label:'Active Bookings',value:d.summary.activeBookings},
          {icon:'fa-clock',color:'#f97316',bg:'#fff7ed',label:'Pending Requests',value:d.summary.pendingBookings},
          {icon:'fa-indian-rupee-sign',color:'#16a34a',bg:'#f0fdf4',label:'Total Spent',value:fmtCurrency(d.summary.totalSpent)},
          {icon:'fa-bell',color:'#7c3aed',bg:'#faf5ff',label:'Unread Alerts',value:d.summary.unreadNotifications},
        ].map(s=>`
        <div class="card-stat">
          <div class="stat-icon mb-3" style="background:${s.bg};color:${s.color}"><i class="fas ${s.icon}"></i></div>
          <div class="text-2xl font-bold text-gray-900">${s.value}</div>
          <div class="text-sm text-gray-500 mt-1">${s.label}</div>
        </div>`).join('')}
      </div>

      <!-- Patients Health -->
      ${d.patients.length ? `
      <div class="card p-5 mb-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-gray-900"><i class="fas fa-heart-pulse mr-2 text-red-500"></i>Patient Health Status</h3>
          <button onclick="showPage('health-logs')" class="btn btn-outline btn-sm">View All Logs</button>
        </div>
        <div class="grid md:grid-cols-2 gap-4">
          ${d.patients.map(({patient:p, latestLog:l})=>`
          <div class="p-4 rounded-xl border border-gray-100 bg-gray-50">
            <div class="flex items-center justify-between mb-3">
              <div>
                <div class="font-semibold text-gray-900">${p.name}</div>
                <div class="text-xs text-gray-500">${p.age} yrs • ${p.gender} • ${p.bloodGroup}</div>
              </div>
              <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center"><i class="fas fa-user text-blue-600"></i></div>
            </div>
            ${l ? `
            <div class="grid grid-cols-3 gap-2 mt-2">
              <div class="vital-card ${getVitalClass('bp',l.bp)}">
                <div class="vital-icon">🩸</div>
                <div class="vital-value text-base">${l.bp}</div>
                <div class="vital-label">BP</div>
              </div>
              <div class="vital-card ${getVitalClass('sugar',l.sugar)}">
                <div class="vital-icon">🧪</div>
                <div class="vital-value text-base">${l.sugar}</div>
                <div class="vital-label">Sugar</div>
              </div>
              <div class="vital-card ${getVitalClass('pulse',l.pulse)}">
                <div class="vital-icon">💓</div>
                <div class="vital-value text-base">${l.pulse}</div>
                <div class="vital-label">Pulse</div>
              </div>
            </div>
            <div class="text-xs text-gray-400 mt-2">Last updated: ${l.date}</div>` : '<div class="text-xs text-gray-400">No logs yet</div>'}
          </div>`).join('')}
        </div>
      </div>` : ''}

      <!-- Recent Bookings & Quick Actions -->
      <div class="grid md:grid-cols-2 gap-6">
        <div class="card p-5">
          <div class="flex items-center justify-between mb-4">
            <h3 class="font-bold text-gray-900"><i class="fas fa-calendar mr-2 text-blue-600"></i>Recent Bookings</h3>
            <button onclick="showPage('bookings')" class="btn btn-outline btn-sm">View All</button>
          </div>
          ${d.recentBookings.length ? d.recentBookings.map(b=>`
          <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50 mb-2">
            <div>
              <div class="font-semibold text-sm text-gray-800">${b.caretakerName}</div>
              <div class="text-xs text-gray-500">${b.type} • ${b.startDate}</div>
            </div>
            <div class="text-right">
              ${badge(b.status)}
              <div class="text-xs font-bold text-gray-700 mt-1">${fmtCurrency(b.totalAmount)}</div>
            </div>
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-4">No bookings yet</div>'}
        </div>

        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-bolt mr-2 text-yellow-500"></i>Quick Actions</h3>
          <div class="grid grid-cols-2 gap-3">
            ${[
              {icon:'fa-search',color:'#2563eb',label:'Find Caretaker',page:'caretakers-list'},
              {icon:'fa-user-doctor',color:'#7c3aed',label:'Book Doctor',page:'doctors-list'},
              {icon:'fa-heart-pulse',color:'#ef4444',label:'Health Logs',page:'health-logs'},
              {icon:'fa-pills',color:'#0891b2',label:'Medicines',page:'medicines'},
              {icon:'fa-calendar-check',color:'#16a34a',label:'My Bookings',page:'bookings'},
              {icon:'fa-map-marker-alt',color:'#f97316',label:'Track Caretaker',page:'map-view'},
            ].map(a=>`
            <button onclick="showPage('${a.page}')" class="p-4 rounded-xl border-2 border-gray-100 hover:border-blue-200 hover:bg-blue-50 transition text-left">
              <i class="fas ${a.icon} mb-2 text-xl" style="color:${a.color}"></i>
              <div class="text-xs font-semibold text-gray-700">${a.label}</div>
            </button>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ── DOCTOR DASHBOARD ─────────────────────────────────────────
async function renderDoctorDashboard() {
  const res = await API.get('/dashboard/doctor/' + State.user.id);
  const d = res.data;
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${roleSidebar('doctor','home')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Doctor Dashboard</h1>
          <p class="text-gray-500 text-sm mt-1">Dr. ${State.user.name} — Patient Care Overview</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="toast('Video consultation feature active','info')">
          <i class="fas fa-video mr-1"></i>Start Consultation
        </button>
      </div>

      <div class="stats-grid mb-6">
        ${[
          {icon:'fa-users',color:'#2563eb',bg:'#eff6ff',label:'My Patients',value:d.summary.totalPatients},
          {icon:'fa-triangle-exclamation',color:'#dc2626',bg:'#fff1f2',label:'Health Alerts',value:d.summary.healthAlerts},
          {icon:'fa-video',color:'#7c3aed',bg:'#faf5ff',label:'Consultations Today',value:d.summary.consultationsToday},
          {icon:'fa-file-medical',color:'#f97316',bg:'#fff7ed',label:'Pending Reports',value:d.summary.pendingReports},
        ].map(s=>`
        <div class="card-stat">
          <div class="stat-icon mb-3" style="background:${s.bg};color:${s.color}"><i class="fas ${s.icon}"></i></div>
          <div class="text-2xl font-bold text-gray-900">${s.value}</div>
          <div class="text-sm text-gray-500 mt-1">${s.label}</div>
        </div>`).join('')}
      </div>

      <div class="grid md:grid-cols-3 gap-6">
        <!-- Patients List -->
        <div class="md:col-span-2 card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-users mr-2 text-blue-600"></i>My Patients</h3>
          ${d.patients.length ? d.patients.map(p=>`
          <div class="flex items-center justify-between p-4 rounded-xl border border-gray-100 mb-3 hover:bg-gray-50 transition">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center font-bold text-blue-700">${p.name[0]}</div>
              <div>
                <div class="font-semibold text-gray-900">${p.name}</div>
                <div class="text-xs text-gray-500">${p.age} yrs • ${p.bloodGroup} • ${p.medicalHistory.slice(0,2).join(', ')}</div>
              </div>
            </div>
            ${p.latestVitals ? `
            <div class="flex gap-3 text-xs">
              <span class="bg-blue-50 text-blue-700 px-2 py-1 rounded-lg font-bold">BP: ${p.latestVitals.bp}</span>
              <span class="bg-purple-50 text-purple-700 px-2 py-1 rounded-lg font-bold">Sugar: ${p.latestVitals.sugar}</span>
            </div>` : '<span class="text-xs text-gray-400">No logs</span>'}
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-6">No patients assigned</div>'}
        </div>

        <!-- Alerts -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-triangle-exclamation mr-2 text-red-500"></i>Health Alerts</h3>
          ${d.alerts.length ? d.alerts.map(a=>`
          <div class="p-3 rounded-xl bg-red-50 border border-red-100 mb-3">
            <div class="text-xs font-bold text-red-700 mb-1">🚨 Abnormal Vitals</div>
            <div class="text-xs text-red-600">BP: ${a.bp} | Sugar: ${a.sugar} | Pulse: ${a.pulse}</div>
            <div class="text-xs text-gray-400 mt-1">${a.date}</div>
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-4">No alerts today</div>'}
          <button onclick="showPage('health-logs')" class="btn btn-outline btn-sm w-full mt-2">View All Logs</button>
        </div>
      </div>
    </div>
  </div>`;
}

// ── CARETAKER DASHBOARD ──────────────────────────────────────
async function renderCaretakerDashboard() {
  const res = await API.get('/dashboard/caretaker/' + State.user.id);
  const d = res.data;
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${roleSidebar('caretaker','home')}
    <div class="dashboard-content">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-poppins font-bold text-gray-900">Caretaker Dashboard</h1>
          <p class="text-gray-500 text-sm">${State.user.name} — Today's Schedule</p>
        </div>
        <button onclick="toggleAvailability()" class="btn btn-success btn-sm"><i class="fas fa-toggle-on mr-1"></i>I'm Available</button>
      </div>

      <div class="stats-grid mb-6">
        ${[
          {icon:'fa-calendar-day',color:'#2563eb',bg:'#eff6ff',label:"Today's Shifts",value:d.summary.todayShifts},
          {icon:'fa-clock',color:'#f97316',bg:'#fff7ed',label:'Pending Requests',value:d.summary.pendingRequests},
          {icon:'fa-check-circle',color:'#16a34a',bg:'#f0fdf4',label:'Completed Jobs',value:d.summary.completedJobs},
          {icon:'fa-indian-rupee-sign',color:'#059669',bg:'#ecfdf5',label:'Total Earnings',value:fmtCurrency(d.summary.totalEarnings)},
        ].map(s=>`
        <div class="card-stat">
          <div class="stat-icon mb-3" style="background:${s.bg};color:${s.color}"><i class="fas ${s.icon}"></i></div>
          <div class="text-2xl font-bold text-gray-900">${s.value}</div>
          <div class="text-sm text-gray-500 mt-1">${s.label}</div>
        </div>`).join('')}
      </div>

      <div class="grid md:grid-cols-2 gap-6">
        <!-- Today's schedule -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-calendar-day mr-2 text-blue-600"></i>Today's Schedule</h3>
          ${d.todaySchedule.length ? d.todaySchedule.map(b=>`
          <div class="p-4 rounded-xl bg-blue-50 border border-blue-100 mb-3">
            <div class="flex justify-between items-start">
              <div>
                <div class="font-bold text-gray-900">${b.patientName}</div>
                <div class="text-xs text-gray-500">${b.patientAge} yrs • ${b.address}</div>
                <div class="text-xs text-blue-700 mt-1 font-semibold">${b.startTime||'08:00'} - ${b.endTime||'20:00'}</div>
              </div>
              ${badge(b.status)}
            </div>
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-6">No shifts today</div>'}
        </div>

        <!-- Medicine Reminders -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-pills mr-2 text-purple-600"></i>Medicine Reminders</h3>
          ${d.medicineReminders.length ? d.medicineReminders.map(m=>`
          <div class="med-card mb-3">
            <div class="flex justify-between items-start mb-2">
              <div class="font-semibold text-sm text-gray-900">${m.name}</div>
              <span class="med-time-chip">${m.times.join(', ')}</span>
            </div>
            <div class="text-xs text-gray-500">${m.dosage} • ${m.frequency.replace('_',' ')} • Patient: ${m.patientName}</div>
            <button onclick="toast('Medicine marked as given!','success')" class="btn btn-success btn-sm mt-2 w-full"><i class="fas fa-check mr-1"></i>Mark as Given</button>
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-4">No reminders right now</div>'}
        </div>

        <!-- Pending Booking Requests -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-clock mr-2 text-orange-500"></i>Pending Requests</h3>
          ${d.pendingBookings.length ? d.pendingBookings.map(b=>`
          <div class="p-4 rounded-xl border border-gray-100 mb-3">
            <div class="flex justify-between items-center">
              <div>
                <div class="font-semibold text-sm text-gray-900">${b.patientName}</div>
                <div class="text-xs text-gray-500">${b.type} • ${b.startDate} • ${fmtCurrency(b.totalAmount)}</div>
              </div>
              <div class="flex gap-2">
                <button onclick="updateBookingStatus('${b.id}','accepted')" class="btn btn-success btn-sm"><i class="fas fa-check"></i></button>
                <button onclick="updateBookingStatus('${b.id}','cancelled')" class="btn btn-danger btn-sm"><i class="fas fa-times"></i></button>
              </div>
            </div>
          </div>`).join('') : '<div class="text-sm text-gray-400 text-center py-4">No pending requests</div>'}
        </div>

        <!-- Log Health Vitals -->
        <div class="card p-5">
          <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-heart-pulse mr-2 text-red-500"></i>Log Patient Vitals</h3>
          <form onsubmit="submitHealthLog(event)">
            <div class="grid grid-cols-2 gap-3 mb-3">
              <div class="form-group"><label class="form-label text-xs">BP (systolic/diastolic)</label><input name="bp" class="form-control" placeholder="120/80" required /></div>
              <div class="form-group"><label class="form-label text-xs">Blood Sugar (mg/dL)</label><input name="sugar" type="number" class="form-control" placeholder="110" required /></div>
              <div class="form-group"><label class="form-label text-xs">Pulse (bpm)</label><input name="pulse" type="number" class="form-control" placeholder="72" required /></div>
              <div class="form-group"><label class="form-label text-xs">Temp (°F)</label><input name="temperature" type="number" step="0.1" class="form-control" placeholder="98.6" /></div>
              <div class="form-group"><label class="form-label text-xs">O₂ Saturation (%)</label><input name="oxygenSaturation" type="number" class="form-control" placeholder="98" /></div>
              <div class="form-group"><label class="form-label text-xs">Weight (kg)</label><input name="weight" type="number" step="0.1" class="form-control" placeholder="70" /></div>
            </div>
            <div class="form-group mb-3"><label class="form-label text-xs">Notes</label><textarea name="notes" class="form-control" rows="2" placeholder="Patient's condition today..."></textarea></div>
            <button type="submit" class="btn btn-primary w-full btn-sm"><i class="fas fa-save mr-1"></i>Save Vitals</button>
          </form>
        </div>
      </div>
    </div>
  </div>`;
}

// ── PATIENT DASHBOARD ─────────────────────────────────────────
async function renderPatientDashboard() {
  const res = await API.get('/dashboard/patient/' + State.user.id);
  const d = res.data;
  if (!d.patient) { document.getElementById('page-content').innerHTML = '<div class="text-center py-20">Patient profile not found. <button onclick="showPage(\'family-dashboard\')" class="btn btn-primary btn-sm ml-2">Go to Family Dashboard</button></div>'; return; }
  const p = d.patient;
  const l = d.latestVitals;
  document.getElementById('page-content').innerHTML = `
  <div class="page p-4 max-w-4xl mx-auto">
    <!-- Header -->
    <div class="emergency-banner mb-6">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-xl font-bold mb-1">Hello, ${p.name} 👋</h1>
          <p class="text-red-200 text-sm">${p.age} years • ${p.bloodGroup} • ${p.gender}</p>
        </div>
        <button onclick="triggerEmergency()" class="sos-btn"><i class="fas fa-exclamation-triangle"></i></button>
      </div>
    </div>

    <!-- Vitals -->
    ${l ? `
    <div class="card p-5 mb-5">
      <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-heart-pulse mr-2 text-red-500"></i>Latest Vitals — ${l.date}</h3>
      <div class="grid grid-cols-3 md:grid-cols-5 gap-3">
        <div class="vital-card ${getVitalClass('bp',l.bp)}"><div class="vital-icon">🩸</div><div class="vital-value">${l.bp}</div><div class="vital-label">Blood Pressure</div></div>
        <div class="vital-card ${getVitalClass('sugar',l.sugar)}"><div class="vital-icon">🧪</div><div class="vital-value">${l.sugar}</div><div class="vital-label">Sugar mg/dL</div></div>
        <div class="vital-card ${getVitalClass('pulse',l.pulse)}"><div class="vital-icon">💓</div><div class="vital-value">${l.pulse}</div><div class="vital-label">Pulse bpm</div></div>
        ${l.temperature ? `<div class="vital-card"><div class="vital-icon">🌡️</div><div class="vital-value">${l.temperature}°</div><div class="vital-label">Temperature</div></div>` : ''}
        ${l.oxygenSaturation ? `<div class="vital-card ${l.oxygenSaturation<95?'vital-danger':l.oxygenSaturation<97?'vital-warning':'vital-normal'}"><div class="vital-icon">💨</div><div class="vital-value">${l.oxygenSaturation}%</div><div class="vital-label">O₂ Saturation</div></div>` : ''}
      </div>
      ${l.notes ? `<div class="mt-3 p-3 bg-gray-50 rounded-xl text-sm text-gray-600"><i class="fas fa-sticky-note mr-2 text-gray-400"></i>${l.notes}</div>` : ''}
    </div>` : ''}

    <!-- Care Team & Medicines -->
    <div class="grid md:grid-cols-2 gap-5 mb-5">
      <div class="card p-5">
        <h3 class="font-bold text-gray-900 mb-3"><i class="fas fa-stethoscope mr-2 text-blue-600"></i>My Care Team</h3>
        ${d.doctor ? `
        <div class="flex items-center gap-3 p-3 rounded-xl bg-blue-50 mb-3">
          <div class="w-10 h-10 bg-blue-200 rounded-full flex items-center justify-center font-bold text-blue-700">Dr</div>
          <div>
            <div class="font-semibold text-sm">${d.doctor.name}</div>
            <div class="text-xs text-gray-500">${d.doctor.specialization}</div>
            <div class="text-xs text-blue-600">${d.doctor.phone}</div>
          </div>
        </div>` : '<div class="text-xs text-gray-400 mb-2">No doctor assigned</div>'}
        ${d.caretaker ? `
        <div class="flex items-center gap-3 p-3 rounded-xl bg-green-50">
          <div class="w-10 h-10 bg-green-200 rounded-full flex items-center justify-center font-bold text-green-700">C</div>
          <div>
            <div class="font-semibold text-sm">${d.caretaker.name}</div>
            <div class="text-xs text-gray-500">Caretaker • ⭐ ${d.caretaker.rating}</div>
            <div class="text-xs text-green-600">${d.caretaker.phone}</div>
          </div>
        </div>` : '<div class="text-xs text-gray-400">No caretaker assigned</div>'}
      </div>

      <div class="card p-5">
        <h3 class="font-bold text-gray-900 mb-3"><i class="fas fa-pills mr-2 text-purple-600"></i>My Medicines</h3>
        ${d.medicines.length ? d.medicines.map(m=>`
        <div class="med-card mb-2">
          <div class="flex justify-between items-center">
            <div>
              <div class="font-semibold text-sm">${m.name}</div>
              <div class="text-xs text-gray-500">${m.dosage}</div>
            </div>
            <div class="flex gap-1">${m.times.map(t=>`<span class="med-time-chip">${t}</span>`).join('')}</div>
          </div>
        </div>`).join('') : '<div class="text-sm text-gray-400">No medicines prescribed</div>'}
      </div>
    </div>
  </div>`;
}

// ── CARETAKERS LIST ──────────────────────────────────────────
async function renderCaretakersList() {
  const res = await API.get('/caretakers');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-6xl mx-auto">
    <div class="flex flex-wrap items-center justify-between mb-6 gap-3">
      <div>
        <h1 class="text-2xl font-poppins font-bold text-gray-900">Find Caretakers</h1>
        <p class="text-gray-500 text-sm">${list.length} verified caretakers available</p>
      </div>
      <button onclick="showPage('map-view')" class="btn btn-outline btn-sm"><i class="fas fa-map mr-1"></i>Map View</button>
    </div>

    <!-- Filters -->
    <div class="card p-4 mb-6">
      <div class="grid md:grid-cols-4 gap-3">
        <div class="form-group"><label class="form-label text-xs">Search</label>
          <input id="ct-search" class="form-control" placeholder="Name or area..." oninput="filterCaretakers()" /></div>
        <div class="form-group"><label class="form-label text-xs">Skill</label>
          <select id="ct-skill" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">All Skills</option>
            <option value="elder_care">Elder Care</option>
            <option value="dementia_care">Dementia Care</option>
            <option value="bedridden_care">Bedridden Care</option>
            <option value="post_surgery">Post Surgery</option>
            <option value="diabetes_care">Diabetes Care</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label text-xs">Availability</label>
          <select id="ct-avail" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">Any</option>
            <option value="true">Available Now</option>
            <option value="false">Booked</option>
          </select>
        </div>
        <div class="form-group"><label class="form-label text-xs">Min Rating</label>
          <select id="ct-rating" class="form-control form-select" onchange="filterCaretakers()">
            <option value="">Any</option>
            <option value="4">4+ Stars</option>
            <option value="4.5">4.5+ Stars</option>
          </select>
        </div>
      </div>
    </div>

    <div id="caretakers-grid" class="grid md:grid-cols-2 lg:grid-cols-3 gap-5"></div>
  </div>`;

  window._allCaretakers = list;
  renderCaretakersGrid(list);
}

function filterCaretakers() {
  let list = window._allCaretakers || [];
  const search = document.getElementById('ct-search')?.value.toLowerCase();
  const skill = document.getElementById('ct-skill')?.value;
  const avail = document.getElementById('ct-avail')?.value;
  const rating = parseFloat(document.getElementById('ct-rating')?.value);
  if (search) list = list.filter(c => c.name.toLowerCase().includes(search) || c.area.toLowerCase().includes(search));
  if (skill) list = list.filter(c => c.skills.includes(skill));
  if (avail) list = list.filter(c => c.isAvailable === (avail === 'true'));
  if (rating) list = list.filter(c => c.rating >= rating);
  renderCaretakersGrid(list);
}

function renderCaretakersGrid(list) {
  const grid = document.getElementById('caretakers-grid');
  if (!grid) return;
  grid.innerHTML = list.length ? list.map(ct => `
  <div class="caretaker-card" onclick="openCaretakerModal('${ct.id}')">
    <div class="flex items-start gap-3 mb-3">
      <div class="profile-avatar w-14 h-14 text-xl">${ct.name[0]}</div>
      <div class="flex-1">
        <div class="font-bold text-gray-900">${ct.name}</div>
        <div class="text-xs text-gray-500">${ct.city} • ${ct.area}</div>
        <div class="flex items-center gap-2 mt-1">
          ${stars(Math.round(ct.rating))}
          <span class="text-xs text-gray-500">${ct.rating} (${ct.totalReviews})</span>
        </div>
      </div>
      <div>
        <span class="availability-dot ${ct.isAvailable ? 'available' : 'unavailable'}"></span>
        <span class="text-xs ${ct.isAvailable ? 'text-green-600' : 'text-red-500'} font-medium">${ct.isAvailable ? 'Available' : 'Busy'}</span>
      </div>
    </div>
    <div class="flex flex-wrap gap-1 mb-3">${ct.skills.map(skillChip).join('')}</div>
    <div class="flex justify-between items-center text-sm border-t border-gray-100 pt-3">
      <div>
        <span class="font-bold text-blue-700">${fmtCurrency(ct.dailyRate)}</span>
        <span class="text-gray-400 text-xs">/day</span>
      </div>
      <div class="text-xs text-gray-500">${ct.experience} yrs exp</div>
      ${ct.isKYCVerified ? '<span class="badge badge-approved text-xs"><i class="fas fa-shield-halved mr-1"></i>KYC ✓</span>' : '<span class="badge badge-pending text-xs">KYC Pending</span>'}
    </div>
  </div>`).join('') : '<div class="col-span-3 text-center py-16 text-gray-400"><i class="fas fa-search text-4xl mb-3 block"></i>No caretakers found</div>';
}

async function openCaretakerModal(id) {
  const res = await API.get('/caretakers/' + id);
  const ct = res.data;
  if (!ct) return;
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
  <div class="modal">
    <div class="modal-header">
      <div class="flex items-center gap-3">
        <div class="profile-avatar">${ct.name[0]}</div>
        <div>
          <h2 class="text-xl font-bold text-gray-900">${ct.name}</h2>
          <div class="flex items-center gap-2">${stars(Math.round(ct.rating))}<span class="text-sm text-gray-500">${ct.rating} (${ct.totalReviews} reviews)</span></div>
        </div>
      </div>
      <button onclick="this.closest('.modal-overlay').remove()" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">✕</button>
    </div>
    <div class="modal-body">
      <div class="grid grid-cols-3 gap-3 mb-4">
        <div class="text-center p-3 bg-blue-50 rounded-xl">
          <div class="font-bold text-blue-700">${fmtCurrency(ct.hourlyRate)}</div><div class="text-xs text-gray-500">Per Hour</div>
        </div>
        <div class="text-center p-3 bg-green-50 rounded-xl">
          <div class="font-bold text-green-700">${fmtCurrency(ct.dailyRate)}</div><div class="text-xs text-gray-500">Per Day</div>
        </div>
        <div class="text-center p-3 bg-purple-50 rounded-xl">
          <div class="font-bold text-purple-700">${fmtCurrency(ct.monthlyRate)}</div><div class="text-xs text-gray-500">Per Month</div>
        </div>
      </div>
      <p class="text-sm text-gray-600 mb-4">${ct.bio}</p>
      <div class="mb-4"><div class="font-semibold text-sm text-gray-700 mb-2">Skills</div><div class="flex flex-wrap gap-1">${ct.skills.map(skillChip).join('')}</div></div>
      <div class="mb-4"><div class="font-semibold text-sm text-gray-700 mb-2">Certifications</div><div class="flex flex-wrap gap-1">${ct.certifications.map(c=>`<span class="badge badge-approved">${c}</span>`).join('')}</div></div>
      <div class="mb-4"><div class="font-semibold text-sm text-gray-700 mb-2">Languages</div><span class="text-sm text-gray-600">${ct.languages.join(', ')}</span></div>
      ${ct.isKYCVerified ? '<div class="flex items-center gap-2 p-3 bg-green-50 rounded-xl text-sm text-green-700"><i class="fas fa-shield-halved"></i><strong>KYC Verified</strong> — Identity documents verified</div>' : '<div class="p-3 bg-yellow-50 rounded-xl text-sm text-yellow-700"><i class="fas fa-clock mr-1"></i>KYC verification in progress</div>'}
    </div>
    <div class="modal-footer">
      <button onclick="this.closest('.modal-overlay').remove()" class="btn btn-ghost">Cancel</button>
      ${State.user ? `<button onclick="this.closest('.modal-overlay').remove();openBookingModal('${ct.id}','${ct.name}')" class="btn btn-primary"><i class="fas fa-calendar-plus mr-1"></i>Book Now</button>` : `<button onclick="showPage('login')" class="btn btn-primary">Login to Book</button>`}
    </div>
  </div>`;
  document.body.appendChild(modal);
}

function openBookingModal(caretakerId, caretakerName) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
  <div class="modal">
    <div class="modal-header"><h2 class="text-xl font-bold">Book ${caretakerName}</h2><button onclick="this.closest('.modal-overlay').remove()" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">✕</button></div>
    <div class="modal-body">
      <form onsubmit="submitBooking(event,'${caretakerId}')">
        <div class="form-group mb-3">
          <label class="form-label">Booking Type</label>
          <select name="type" class="form-control form-select" required>
            <option value="hourly">Hourly</option>
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div class="form-group"><label class="form-label">Start Date</label><input name="startDate" type="date" class="form-control" required /></div>
          <div class="form-group"><label class="form-label">End Date</label><input name="endDate" type="date" class="form-control" /></div>
        </div>
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div class="form-group"><label class="form-label">Start Time</label><input name="startTime" type="time" class="form-control" /></div>
          <div class="form-group"><label class="form-label">End Time</label><input name="endTime" type="time" class="form-control" /></div>
        </div>
        <div class="form-group mb-3"><label class="form-label">Address</label><input name="address" class="form-control" placeholder="Patient's address" /></div>
        <div class="form-group mb-4"><label class="form-label">Special Notes</label><textarea name="notes" class="form-control" rows="2" placeholder="Any special requirements..."></textarea></div>
        <button type="submit" class="btn btn-primary w-full"><i class="fas fa-calendar-check mr-1"></i>Confirm Booking</button>
      </form>
    </div>
  </div>`;
  document.body.appendChild(modal);
}

async function submitBooking(e, caretakerId) {
  e.preventDefault();
  const form = e.target;
  const body = {
    caretakerId, patientId: 'p001', familyMemberId: State.user.id,
    type: form.type.value, startDate: form.startDate.value,
    endDate: form.endDate.value || form.startDate.value,
    startTime: form.startTime.value, endTime: form.endTime.value,
    address: form.address.value, notes: form.notes.value
  };
  const res = await API.post('/bookings', body);
  form.closest('.modal-overlay').remove();
  if (res.success) { toast('Booking created! Total: ' + fmtCurrency(res.data.totalAmount), 'success'); showPage('bookings'); }
  else toast(res.message || 'Booking failed', 'error');
}

// ── DOCTORS LIST ──────────────────────────────────────────────
async function renderDoctorsList() {
  const res = await API.get('/doctors?approved=true');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Specialist Doctors</h1>
      <p class="text-gray-500 text-sm">${list.length} verified doctors available for consultation</p></div>
    </div>
    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      ${list.map(doc=>`
      <div class="caretaker-card">
        <div class="flex items-start gap-3 mb-3">
          <div class="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">Dr</div>
          <div class="flex-1">
            <div class="font-bold text-gray-900">${doc.name}</div>
            <div class="text-xs text-blue-600 font-medium">${doc.specialization}</div>
            <div class="text-xs text-gray-500">${doc.hospitalName}</div>
            <div class="flex items-center gap-1 mt-1">${stars(Math.round(doc.rating))}<span class="text-xs text-gray-500">${doc.rating} (${doc.totalReviews})</span></div>
          </div>
        </div>
        <div class="text-xs text-gray-500 mb-2">${doc.qualification}</div>
        <div class="text-xs text-gray-500 mb-3"><i class="fas fa-map-marker-alt mr-1"></i>${doc.area}, ${doc.city}</div>
        <div class="border-t border-gray-100 pt-3 flex justify-between items-center">
          <div><span class="font-bold text-purple-700">${fmtCurrency(doc.consultationFee)}</span><span class="text-xs text-gray-400"> /consult</span></div>
          <button onclick="toast('Video call with ${doc.name} initiated!','success')" class="btn btn-primary btn-sm"><i class="fas fa-video mr-1"></i>Consult</button>
        </div>
      </div>`).join('')}
    </div>
  </div>`;
}

// ── BOOKINGS PAGE ─────────────────────────────────────────────
async function renderBookings() {
  const q = State.user?.role === 'caretaker' ? '?caretakerId=' + State.user.id : '?familyMemberId=' + State.user.id;
  const res = await API.get('/bookings' + q);
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Bookings</h1>
      <p class="text-gray-500 text-sm">${list.length} total bookings</p></div>
      ${State.user?.role === 'family_member' ? `<button onclick="showPage('caretakers-list')" class="btn btn-primary btn-sm"><i class="fas fa-plus mr-1"></i>New Booking</button>` : ''}
    </div>
    <!-- Status filter tabs -->
    <div class="flex gap-2 mb-5 flex-wrap">
      ${['all','pending','accepted','ongoing','completed','cancelled'].map(s=>`
      <button onclick="filterBookingsByStatus('${s}')" id="tab-${s}" class="btn btn-sm ${s==='all'?'btn-primary':'btn-ghost'} tab-btn">${s.charAt(0).toUpperCase()+s.slice(1)}</button>`).join('')}
    </div>
    <div class="table-wrapper">
      <table class="data-table">
        <thead><tr>
          <th>Patient</th><th>Caretaker</th><th>Type</th><th>Period</th><th>Amount</th><th>Status</th><th>Actions</th>
        </tr></thead>
        <tbody id="bookings-tbody">
          ${list.length ? list.map(b=>`
          <tr id="row-${b.id}">
            <td><div class="font-semibold text-sm">${b.patientName||'-'}</div></td>
            <td><div class="font-semibold text-sm">${b.caretakerName||'-'}</div></td>
            <td><span class="capitalize text-sm">${b.type}</span></td>
            <td><div class="text-xs text-gray-600">${b.startDate}${b.endDate&&b.endDate!==b.startDate?' → '+b.endDate:''}</div></td>
            <td><div class="font-bold text-sm">${fmtCurrency(b.totalAmount)}</div><div class="text-xs ${b.isPaid?'text-green-600':'text-red-500'}">${b.isPaid?'Paid':'Unpaid'}</div></td>
            <td>${badge(b.status)}</td>
            <td>
              <div class="flex gap-1">
                ${b.status==='pending'&&State.user?.role==='caretaker'?`<button onclick="updateBookingStatus('${b.id}','accepted')" class="btn btn-success btn-sm" title="Accept"><i class="fas fa-check"></i></button><button onclick="updateBookingStatus('${b.id}','cancelled')" class="btn btn-danger btn-sm" title="Decline"><i class="fas fa-times"></i></button>`:''}
                ${b.status==='accepted'?`<button onclick="updateBookingStatus('${b.id}','ongoing')" class="btn btn-primary btn-sm">Start</button>`:''}
                ${b.status==='ongoing'?`<button onclick="updateBookingStatus('${b.id}','completed')" class="btn btn-success btn-sm">Complete</button>`:''}
                ${!b.isPaid&&b.status!=='cancelled'?`<button onclick="simulatePayment('${b.id}')" class="btn btn-sm" style="background:#f97316;color:#fff"><i class="fas fa-credit-card mr-1"></i>Pay</button>`:''}
              </div>
            </td>
          </tr>`).join('') : '<tr><td colspan="7" class="text-center py-10 text-gray-400">No bookings found</td></tr>'}
        </tbody>
      </table>
    </div>
  </div>`;
  window._allBookings = list;
}

function filterBookingsByStatus(status) {
  document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('btn-primary'); b.classList.add('btn-ghost'); });
  document.getElementById('tab-' + status)?.classList.replace('btn-ghost','btn-primary');
  const list = status === 'all' ? window._allBookings : (window._allBookings||[]).filter(b => b.status === status);
  const tbody = document.getElementById('bookings-tbody');
  if (tbody) tbody.innerHTML = list.map(b=>`<tr><td>${b.patientName||'-'}</td><td>${b.caretakerName||'-'}</td><td>${b.type}</td><td class="text-xs">${b.startDate}</td><td>${fmtCurrency(b.totalAmount)}</td><td>${badge(b.status)}</td><td>${b.isPaid?'<span class="text-green-600 text-xs">Paid</span>':'<span class="text-red-500 text-xs">Unpaid</span>'}</td></tr>`).join('') || '<tr><td colspan="7" class="text-center py-8 text-gray-400">No bookings</td></tr>';
}

async function updateBookingStatus(id, status) {
  const res = await API.put('/bookings/' + id + '/status', { status });
  if (res.success) { toast('Booking ' + status, 'success'); showPage('bookings'); }
  else toast(res.message, 'error');
}

async function simulatePayment(bookingId) {
  const res = await API.post('/payments/create-order', { bookingId, userId: State.user.id, amount: 1500 });
  if (res.success) {
    const vres = await API.post('/payments/verify', { paymentId: res.data.paymentId, method: 'upi' });
    if (vres.success) { toast('Payment successful via UPI!', 'success'); showPage('bookings'); }
  }
}

// ── HEALTH LOGS ────────────────────────────────────────────────
async function renderHealthLogs() {
  const patientId = 'p001';
  const [logsRes, trendsRes, summaryRes] = await Promise.all([
    API.get('/health?patientId=' + patientId),
    API.get('/health/trends/' + patientId),
    API.get('/health/summary/' + patientId)
  ]);
  const logs = logsRes.data || [];
  const trends = trendsRes.data?.trends;
  const summary = summaryRes.data;

  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-6xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Health Monitoring</h1>
      <p class="text-gray-500 text-sm">Patient vitals history & trend analysis</p></div>
      <button onclick="openLogVitalsModal()" class="btn btn-primary btn-sm"><i class="fas fa-plus mr-1"></i>Log Vitals</button>
    </div>

    <!-- Summary Cards -->
    ${summary ? `
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div class="vital-card"><div class="vital-icon">🩸</div><div class="vital-value">${summary.latest.bp}</div><div class="vital-label">Latest BP</div></div>
      <div class="vital-card"><div class="vital-icon">🧪</div><div class="vital-value">${summary.latest.sugar}</div><div class="vital-label">Latest Sugar</div></div>
      <div class="vital-card"><div class="vital-icon">💓</div><div class="vital-value">${summary.latest.pulse}</div><div class="vital-label">Latest Pulse</div></div>
      <div class="vital-card vital-normal"><div class="vital-icon">📊</div><div class="vital-value">${summary.totalLogs}</div><div class="vital-label">Total Logs</div></div>
    </div>` : ''}

    <!-- Trend Charts -->
    <div class="grid md:grid-cols-2 gap-5 mb-6">
      <div class="card p-5">
        <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-chart-line mr-2 text-blue-600"></i>Blood Pressure (14 days)</h3>
        <canvas id="bpChart" height="200"></canvas>
      </div>
      <div class="card p-5">
        <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-chart-line mr-2 text-orange-500"></i>Blood Sugar (14 days)</h3>
        <canvas id="sugarChart" height="200"></canvas>
      </div>
    </div>

    <!-- Logs Table -->
    <div class="table-wrapper">
      <div class="flex items-center justify-between p-4 border-b border-gray-100">
        <h3 class="font-bold text-gray-900">Vital Logs History</h3>
        <span class="text-xs text-gray-500">${logs.length} records</span>
      </div>
      <table class="data-table">
        <thead><tr><th>Date</th><th>BP</th><th>Sugar</th><th>Pulse</th><th>Temp</th><th>O₂ Sat</th><th>Notes</th></tr></thead>
        <tbody>
          ${logs.map(l=>`
          <tr>
            <td class="text-sm font-medium">${l.date}</td>
            <td><span class="${getBPColorClass(l.bp)} px-2 py-0.5 rounded-lg text-xs font-bold">${l.bp}</span></td>
            <td><span class="${getSugarColorClass(l.sugar)} px-2 py-0.5 rounded-lg text-xs font-bold">${l.sugar}</span></td>
            <td>${l.pulse}</td>
            <td>${l.temperature ? l.temperature+'°F' : '-'}</td>
            <td>${l.oxygenSaturation ? l.oxygenSaturation+'%' : '-'}</td>
            <td class="text-xs text-gray-500 max-w-xs truncate">${l.notes||'-'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;

  if (trends && trends.labels.length) {
    setTimeout(() => {
      new Chart(document.getElementById('bpChart'), { type:'line', data:{ labels:trends.labels.map(d=>d.substring(5)), datasets:[
        {label:'Systolic',data:trends.bp_systolic,borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,.1)',tension:.4,fill:true},
        {label:'Diastolic',data:trends.bp_diastolic,borderColor:'#3b82f6',backgroundColor:'rgba(59,130,246,.1)',tension:.4,fill:true}
      ]}, options:{responsive:true,plugins:{legend:{position:'top'}},scales:{y:{beginAtZero:false}}} });
      new Chart(document.getElementById('sugarChart'), { type:'line', data:{ labels:trends.labels.map(d=>d.substring(5)), datasets:[
        {label:'Blood Sugar (mg/dL)',data:trends.sugar,borderColor:'#f97316',backgroundColor:'rgba(249,115,22,.1)',tension:.4,fill:true}
      ]}, options:{responsive:true,plugins:{legend:{position:'top'}},scales:{y:{beginAtZero:false}}} });
    }, 100);
  }
}

function openLogVitalsModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
  <div class="modal">
    <div class="modal-header"><h2 class="text-xl font-bold">Log Patient Vitals</h2><button onclick="this.closest('.modal-overlay').remove()" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">✕</button></div>
    <div class="modal-body">
      <form onsubmit="submitHealthLog(event)">
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div class="form-group"><label class="form-label">BP *</label><input name="bp" class="form-control" placeholder="120/80" required /></div>
          <div class="form-group"><label class="form-label">Sugar (mg/dL) *</label><input name="sugar" type="number" class="form-control" placeholder="110" required /></div>
          <div class="form-group"><label class="form-label">Pulse (bpm) *</label><input name="pulse" type="number" class="form-control" placeholder="72" required /></div>
          <div class="form-group"><label class="form-label">Temperature (°F)</label><input name="temperature" type="number" step="0.1" class="form-control" placeholder="98.6" /></div>
          <div class="form-group"><label class="form-label">O₂ Saturation (%)</label><input name="oxygenSaturation" type="number" class="form-control" placeholder="98" /></div>
          <div class="form-group"><label class="form-label">Weight (kg)</label><input name="weight" type="number" step="0.1" class="form-control" placeholder="70" /></div>
        </div>
        <div class="form-group mb-4"><label class="form-label">Notes</label><textarea name="notes" class="form-control" rows="2" placeholder="Patient's condition..."></textarea></div>
        <button type="submit" class="btn btn-primary w-full"><i class="fas fa-save mr-1"></i>Save Vitals</button>
      </form>
    </div>
  </div>`;
  document.body.appendChild(modal);
}

async function submitHealthLog(e) {
  e.preventDefault();
  const form = e.target;
  const body = {
    patientId: 'p001', caretakerId: State.user?.id,
    bp: form.bp.value, sugar: form.sugar.value,
    pulse: form.pulse.value, temperature: form.temperature?.value,
    oxygenSaturation: form.oxygenSaturation?.value,
    weight: form.weight?.value, notes: form.notes?.value
  };
  const res = await API.post('/health', body);
  const overlay = form.closest('.modal-overlay');
  if (overlay) overlay.remove();
  if (res.success) {
    if (res.alerts?.length) toast('⚠️ Alert: ' + res.alerts[0], 'warning');
    else toast('Vitals logged successfully!', 'success');
    showPage('health-logs');
  } else toast(res.message, 'error');
}

// ── EMERGENCY ────────────────────────────────────────────────
async function renderEmergency() {
  const res = await API.get('/emergency');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Emergency Center</h1>
      <p class="text-gray-500 text-sm">SOS alerts and emergency management</p></div>
    </div>

    <!-- SOS Panel -->
    <div class="emergency-banner mb-6">
      <div class="flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-bold mb-1">🚨 Emergency SOS</h2>
          <p class="text-red-200 text-sm">Press the SOS button to instantly alert all emergency contacts — family, doctor & nearest caretakers.</p>
        </div>
        <button onclick="triggerEmergency()" class="sos-btn flex-shrink-0">
          <i class="fas fa-exclamation-triangle text-2xl"></i>
        </button>
      </div>
    </div>

    <!-- Emergency Logs -->
    <div class="card p-5">
      <h3 class="font-bold text-gray-900 mb-4"><i class="fas fa-history mr-2 text-red-500"></i>Emergency History (${list.length})</h3>
      ${list.length ? list.map(e=>`
      <div class="p-4 rounded-xl border ${e.status==='active'?'border-red-200 bg-red-50':e.status==='acknowledged'?'border-yellow-200 bg-yellow-50':'border-green-100 bg-green-50'} mb-3">
        <div class="flex items-start justify-between">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="font-bold text-sm capitalize">${e.type.replace('_',' ')}</span>
              ${badge(e.status)}
            </div>
            <div class="text-xs text-gray-500">${e.notes}</div>
            <div class="text-xs text-gray-400 mt-1">${new Date(e.createdAt).toLocaleString('en-IN')} • ${e.notifiedContacts.length} contacts notified</div>
            ${e.resolvedAt ? `<div class="text-xs text-green-600 mt-1">✓ Resolved: ${new Date(e.resolvedAt).toLocaleString('en-IN')}</div>` : ''}
          </div>
          ${e.status==='active'?`<button onclick="resolveEmergency('${e.id}')" class="btn btn-success btn-sm">Resolve</button>`:
            e.status==='acknowledged'?`<button onclick="resolveEmergency('${e.id}')" class="btn btn-primary btn-sm">Mark Resolved</button>`:''}
        </div>
      </div>`).join('') : '<div class="text-center py-8 text-gray-400"><i class="fas fa-check-circle text-3xl mb-2 block text-green-400"></i>No emergency alerts. Stay safe!</div>'}
    </div>
  </div>`;
}

async function triggerEmergency() {
  const result = await Swal.fire({
    title: '🚨 Trigger SOS Alert?',
    text: 'This will immediately notify all your emergency contacts — doctor, caretakers and family members.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#dc2626',
    cancelButtonColor: '#64748b',
    confirmButtonText: 'Yes, Send SOS!',
    cancelButtonText: 'Cancel'
  });
  if (!result.isConfirmed) return;
  const res = await API.post('/emergency/sos', {
    patientId: 'p001',
    triggeredBy: State.user?.id || 'u002',
    location: { lat: 19.0760, lng: 72.8777 },
    notes: 'SOS triggered via app'
  });
  if (res.success) {
    toast(`🚨 SOS sent! ${res.notified} contacts notified.`, 'error');
    loadNotifications();
  } else toast('Failed to send SOS', 'error');
}

async function resolveEmergency(id) {
  const res = await API.put('/emergency/' + id + '/resolve', { notes: 'Resolved via dashboard' });
  if (res.success) { toast('Emergency resolved', 'success'); showPage('emergency'); }
}

// ── MEDICINES ────────────────────────────────────────────────
async function renderMedicines() {
  const res = await API.get('/medicines?patientId=p001');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Medicine Tracker</h1>
      <p class="text-gray-500 text-sm">${list.filter(m=>m.isActive).length} active prescriptions</p></div>
      <button onclick="openAddMedicineModal()" class="btn btn-primary btn-sm"><i class="fas fa-plus mr-1"></i>Add Medicine</button>
    </div>
    <div class="grid md:grid-cols-2 gap-4">
      ${list.map(m=>`
      <div class="med-card ${m.isActive?'':'opacity-60'}">
        <div class="flex items-start justify-between mb-3">
          <div>
            <div class="font-bold text-gray-900">${m.name}</div>
            <div class="text-xs text-gray-500">${m.dosage} • ${m.frequency.replace(/_/g,' ')}</div>
          </div>
          <div class="flex items-center gap-2">
            ${m.isActive?'<span class="badge badge-approved">Active</span>':'<span class="badge badge-cancelled">Inactive</span>'}
            ${State.user?.role!=='patient'?`<button onclick="deleteMedicine('${m.id}')" class="p-1 hover:bg-red-100 rounded text-red-400"><i class="fas fa-trash-alt text-xs"></i></button>`:''}
          </div>
        </div>
        <div class="flex flex-wrap gap-1 mb-3">
          ${m.times.map(t=>`<span class="med-time-chip"><i class="fas fa-clock mr-1"></i>${t}</span>`).join('')}
        </div>
        <div class="flex items-center justify-between text-xs text-gray-400">
          <span>${m.startDate} → ${m.endDate||'Ongoing'}</span>
          <span>Dr. prescribed</span>
        </div>
        ${m.isActive?`
        <div class="flex gap-2 mt-3">
          <button onclick="toast('${m.name} marked as taken!','success')" class="btn btn-success btn-sm flex-1"><i class="fas fa-check mr-1"></i>Taken</button>
          <button onclick="toast('${m.name} skipped','warning')" class="btn btn-ghost btn-sm flex-1">Skip</button>
        </div>`:''}
      </div>`).join('')}
    </div>
  </div>`;
}

function openAddMedicineModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
  <div class="modal">
    <div class="modal-header"><h2 class="text-xl font-bold">Add Medicine</h2><button onclick="this.closest('.modal-overlay').remove()" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">✕</button></div>
    <div class="modal-body">
      <form onsubmit="submitMedicine(event)">
        <div class="form-group mb-3"><label class="form-label">Medicine Name *</label><input name="name" class="form-control" placeholder="e.g. Metformin 500mg" required /></div>
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div class="form-group"><label class="form-label">Dosage *</label><input name="dosage" class="form-control" placeholder="1 tablet" required /></div>
          <div class="form-group"><label class="form-label">Frequency</label>
            <select name="frequency" class="form-control form-select">
              <option value="once_daily">Once Daily</option>
              <option value="twice_daily">Twice Daily</option>
              <option value="thrice_daily">Thrice Daily</option>
              <option value="as_needed">As Needed</option>
            </select>
          </div>
        </div>
        <div class="form-group mb-3"><label class="form-label">Times (comma separated)</label><input name="times" class="form-control" placeholder="08:00,20:00" /></div>
        <div class="grid grid-cols-2 gap-3 mb-4">
          <div class="form-group"><label class="form-label">Start Date</label><input name="startDate" type="date" class="form-control" /></div>
          <div class="form-group"><label class="form-label">End Date</label><input name="endDate" type="date" class="form-control" /></div>
        </div>
        <button type="submit" class="btn btn-primary w-full"><i class="fas fa-pills mr-1"></i>Add Medicine</button>
      </form>
    </div>
  </div>`;
  document.body.appendChild(modal);
}

async function submitMedicine(e) {
  e.preventDefault();
  const form = e.target;
  const body = {
    patientId: 'p001', name: form.name.value, dosage: form.dosage.value,
    frequency: form.frequency.value,
    times: form.times.value ? form.times.value.split(',').map(t=>t.trim()) : ['08:00'],
    startDate: form.startDate.value || new Date().toISOString().split('T')[0],
    endDate: form.endDate.value, prescribedBy: State.user?.id
  };
  const res = await API.post('/medicines', body);
  form.closest('.modal-overlay').remove();
  if (res.success) { toast('Medicine added!', 'success'); showPage('medicines'); }
  else toast(res.message, 'error');
}

async function deleteMedicine(id) {
  const res = await API.del('/medicines/' + id);
  if (res.success) { toast('Medicine removed', 'info'); showPage('medicines'); }
}

// ── PAYMENTS ────────────────────────────────────────────────
async function renderPayments() {
  const res = await API.get('/payments?userId=' + (State.user?.id || 'u002'));
  const list = res.data || [];
  const statsRes = await API.get('/payments/stats/revenue');
  const stats = statsRes.data;
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Payments</h1>
      <p class="text-gray-500 text-sm">Transaction history & billing</p></div>
    </div>

    ${State.user?.role === 'super_admin' && stats ? `
    <div class="stats-grid mb-6">
      <div class="card-stat"><div class="stat-icon mb-3" style="background:#ecfdf5;color:#059669"><i class="fas fa-indian-rupee-sign"></i></div><div class="text-2xl font-bold">${fmtCurrency(stats.total)}</div><div class="text-sm text-gray-500">Total Revenue</div></div>
      <div class="card-stat"><div class="stat-icon mb-3" style="background:#eff6ff;color:#2563eb"><i class="fas fa-receipt"></i></div><div class="text-2xl font-bold">${stats.count}</div><div class="text-sm text-gray-500">Transactions</div></div>
      <div class="card-stat"><div class="stat-icon mb-3" style="background:#faf5ff;color:#7c3aed"><i class="fas fa-crown"></i></div><div class="text-2xl font-bold">${stats.plans.premium}</div><div class="text-sm text-gray-500">Premium Plans</div></div>
    </div>` : ''}

    <div class="table-wrapper">
      <table class="data-table">
        <thead><tr><th>ID</th><th>Description</th><th>Method</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
        <tbody>
          ${list.map(p=>`
          <tr>
            <td class="text-xs text-gray-400 font-mono">${p.id}</td>
            <td><div class="text-sm font-medium text-gray-800">${p.description}</div>${p.plan?`<span class="badge badge-approved text-xs">${p.plan} plan</span>`:''}</td>
            <td><span class="text-xs uppercase font-bold ${p.method==='upi'?'text-purple-600':p.method==='card'?'text-blue-600':'text-green-600'}">${p.method||'-'}</span></td>
            <td class="font-bold text-gray-900">${fmtCurrency(p.amount)}</td>
            <td>${badge(p.status)}</td>
            <td class="text-xs text-gray-500">${new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>

    <!-- Subscription Plans -->
    <div class="mt-8">
      <h3 class="text-xl font-poppins font-bold text-gray-900 mb-4">Upgrade Your Plan</h3>
      <div class="grid md:grid-cols-3 gap-4">
        ${[{name:'Basic',price:999,color:'#64748b',features:['1 Patient','Health Logs','Medicine Alerts','Email Support']},
           {name:'Premium',price:2999,color:'#2563eb',features:['3 Patients','Video Consult','GPS Tracking','Priority Support'],featured:true},
           {name:'Emergency',price:499,color:'#dc2626',features:['SOS Dispatch','24/7 Response','Doctor on Call']}].map(plan=>`
        <div class="card p-5 ${plan.featured?'border-2 border-blue-600':''} relative">
          ${plan.featured?'<div class="absolute -top-3 left-1/2 -translate-x-1/2"><span style="background:#2563eb;color:#fff;padding:.2rem .8rem;border-radius:999px;font-size:.7rem;font-weight:700">POPULAR</span></div>':''}
          <div class="text-center mb-4">
            <h4 class="font-bold text-gray-900">${plan.name}</h4>
            <div class="text-3xl font-poppins font-bold mt-2" style="color:${plan.color}">${fmtCurrency(plan.price)}<span class="text-sm font-normal text-gray-400">/mo</span></div>
          </div>
          <ul class="space-y-2 mb-4">${plan.features.map(f=>`<li class="text-sm text-gray-600 flex items-center gap-2"><i class="fas fa-check-circle" style="color:${plan.color}"></i>${f}</li>`).join('')}</ul>
          <button onclick="toast('${plan.name} plan selected! Proceeding to payment...','info')" class="btn w-full" style="background:${plan.color};color:#fff">Get ${plan.name}</button>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
}

// ── REVIEWS ──────────────────────────────────────────────────
async function renderReviews() {
  const res = await API.get('/reviews?moderated=true');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-5xl mx-auto">
    <div class="flex items-center justify-between mb-6">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Ratings & Reviews</h1>
      <p class="text-gray-500 text-sm">${list.length} verified reviews</p></div>
      <button onclick="openReviewModal()" class="btn btn-primary btn-sm"><i class="fas fa-star mr-1"></i>Write Review</button>
    </div>
    <div class="space-y-4">
      ${list.map(r=>`
      <div class="card p-5">
        <div class="flex items-start gap-4">
          <div class="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">${r.reviewerName[0]}</div>
          <div class="flex-1">
            <div class="flex items-center justify-between flex-wrap gap-2">
              <div>
                <div class="font-bold text-gray-900">${r.reviewerName}</div>
                <div class="text-xs text-gray-500">→ ${r.targetType === 'caretaker' ? 'Caretaker' : 'Doctor'} Review</div>
              </div>
              <div class="flex items-center gap-2">
                ${stars(r.rating)}
                <span class="text-sm font-bold text-gray-700">${r.rating}/5</span>
              </div>
            </div>
            <p class="text-sm text-gray-600 mt-2 leading-relaxed">"${r.comment}"</p>
            <div class="text-xs text-gray-400 mt-2">${new Date(r.createdAt).toLocaleDateString('en-IN')}</div>
          </div>
        </div>
      </div>`).join('')}
    </div>
  </div>`;
}

function openReviewModal() {
  if (!State.user) { showPage('login'); return; }
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
  <div class="modal">
    <div class="modal-header"><h2 class="text-xl font-bold">Write a Review</h2><button onclick="this.closest('.modal-overlay').remove()" class="p-2 hover:bg-gray-100 rounded-lg text-gray-400">✕</button></div>
    <div class="modal-body">
      <form onsubmit="submitReview(event)">
        <div class="form-group mb-3">
          <label class="form-label">Reviewing</label>
          <select name="targetType" class="form-control form-select">
            <option value="caretaker">Caretaker</option>
            <option value="doctor">Doctor</option>
          </select>
        </div>
        <div class="form-group mb-4">
          <label class="form-label">Rating</label>
          <div class="flex gap-2" id="star-picker">
            ${[1,2,3,4,5].map(n=>`<button type="button" onclick="setRating(${n})" class="text-3xl star-pick text-gray-300 hover:text-yellow-400 transition" data-val="${n}">★</button>`).join('')}
          </div>
          <input type="hidden" name="rating" id="rating-val" value="0" />
        </div>
        <div class="form-group mb-4"><label class="form-label">Your Review</label><textarea name="comment" class="form-control" rows="3" placeholder="Share your experience..." required></textarea></div>
        <button type="submit" class="btn btn-primary w-full">Submit Review</button>
      </form>
    </div>
  </div>`;
  document.body.appendChild(modal);
}

function setRating(val) {
  document.getElementById('rating-val').value = val;
  document.querySelectorAll('.star-pick').forEach(s => {
    s.style.color = parseInt(s.dataset.val) <= val ? '#fbbf24' : '#d1d5db';
  });
}

async function submitReview(e) {
  e.preventDefault();
  const form = e.target;
  const rating = parseInt(document.getElementById('rating-val').value);
  if (!rating) { toast('Please select a rating', 'error'); return; }
  const body = {
    reviewerId: State.user.id, reviewerName: State.user.name,
    targetId: form.targetType.value === 'caretaker' ? 'u004' : 'u003',
    targetType: form.targetType.value, rating, comment: form.comment.value
  };
  const res = await API.post('/reviews', body);
  form.closest('.modal-overlay').remove();
  if (res.success) { toast('Review submitted! Thank you.', 'success'); showPage('reviews'); }
  else toast(res.message, 'error');
}

// ── MAP VIEW ─────────────────────────────────────────────────
async function renderMapView() {
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6">
    <div class="flex items-center justify-between mb-5">
      <div><h1 class="text-2xl font-poppins font-bold text-gray-900">Live Map</h1>
      <p class="text-gray-500 text-sm">Real-time locations of caretakers & patients</p></div>
    </div>
    <div class="grid md:grid-cols-4 gap-5">
      <div class="md:col-span-3">
        <div id="care-map"></div>
      </div>
      <div>
        <div class="card p-4 mb-4">
          <h3 class="font-bold text-gray-900 mb-3 text-sm"><i class="fas fa-layer-group mr-2 text-blue-600"></i>Map Legend</h3>
          <div class="space-y-2 text-sm">
            <div class="flex items-center gap-2"><span style="width:12px;height:12px;background:#22c55e;border-radius:50%;display:inline-block"></span>Available Caretaker</div>
            <div class="flex items-center gap-2"><span style="width:12px;height:12px;background:#ef4444;border-radius:50%;display:inline-block"></span>Busy Caretaker</div>
            <div class="flex items-center gap-2"><span style="width:12px;height:12px;background:#3b82f6;border-radius:50%;display:inline-block"></span>Patient Location</div>
          </div>
        </div>
        <div class="card p-4">
          <h3 class="font-bold text-gray-900 mb-3 text-sm"><i class="fas fa-user-nurse mr-2 text-green-600"></i>Nearby Caretakers</h3>
          <div id="nearby-list" class="space-y-2 text-sm text-gray-500">Loading...</div>
        </div>
      </div>
    </div>
  </div>`;

  // Initialize Leaflet map
  setTimeout(async () => {
    const map = L.map('care-map').setView([19.0760, 72.8777], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors' }).addTo(map);

    const res = await API.get('/admin/map/locations');
    const data = res.data;

    const nearbyRes = await API.get('/caretakers/nearby?lat=19.0760&lng=72.8777&radius=15');
    const nearby = nearbyRes.data || [];

    const nearbyList = document.getElementById('nearby-list');
    if (nearbyList) {
      nearbyList.innerHTML = nearby.length ? nearby.map(ct=>`
      <div class="p-2 rounded-xl bg-gray-50 border border-gray-100">
        <div class="font-semibold text-gray-800 text-xs">${ct.name}</div>
        <div class="text-xs text-gray-400">${ct.distance} km away • ${ct.area}</div>
        <div class="text-xs ${ct.isAvailable?'text-green-600':'text-red-500'} font-medium">${ct.isAvailable?'Available':'Busy'}</div>
      </div>`).join('') : '<div class="text-xs text-gray-400">No caretakers nearby</div>';
    }

    // Add caretaker markers
    (data?.caretakers || []).forEach(ct => {
      const color = ct.isAvailable ? '#22c55e' : '#ef4444';
      const icon = L.divIcon({ html: `<div style="background:${color};color:#fff;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:.7rem;font-weight:700">${ct.name[0]}</div>`, iconSize:[32,32], className:'' });
      L.marker([ct.lat, ct.lng], { icon }).bindPopup(`<b>${ct.name}</b><br>${ct.area}<br>⭐ ${ct.rating}<br>${ct.isAvailable?'✅ Available':'❌ Busy'}`).addTo(map);
    });

    // Add patient markers
    (data?.patients || []).forEach(pt => {
      const icon = L.divIcon({ html: `<div style="background:#3b82f6;color:#fff;border-radius:50%;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);font-size:.7rem;font-weight:700">${pt.name[0]}</div>`, iconSize:[32,32], className:'' });
      L.marker([pt.lat, pt.lng], { icon }).bindPopup(`<b>${pt.name}</b><br>Patient<br>${pt.address}`).addTo(map);
    });
  }, 200);
}

// ── ADMIN PAGES ───────────────────────────────────────────────
async function renderAdminUsers() {
  const res = await API.get('/users');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${adminSidebar('users')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">User Management</h1>
      <div class="table-wrapper">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <input class="form-control w-64" placeholder="Search users..." oninput="filterUsersTable(this.value)" />
          <span class="text-sm text-gray-500">${list.length} users</span>
        </div>
        <table class="data-table" id="users-table">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>City</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            ${list.map(u=>`
            <tr>
              <td><div class="flex items-center gap-2"><div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs">${u.name[0]}</div><span class="font-medium text-sm">${u.name}</span></div></td>
              <td class="text-sm text-gray-600">${u.email}</td>
              <td>${roleBadge(u.role)}</td>
              <td class="text-sm text-gray-600">${u.city||'-'}</td>
              <td><span class="badge ${u.isActive?'badge-approved':'badge-cancelled'}">${u.isActive?'Active':'Inactive'}</span></td>
              <td class="text-xs text-gray-400">${new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
              <td>
                <button onclick="toast('User deactivated: ${u.name}','warning')" class="btn btn-ghost btn-sm text-red-500"><i class="fas fa-ban text-xs"></i></button>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </div>`;
}

function filterUsersTable(q) {
  document.querySelectorAll('#users-table tbody tr').forEach(row => {
    row.style.display = q ? row.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none' : '';
  });
}

async function renderAdminKYC() {
  const res = await API.get('/admin/kyc?status=pending');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${adminSidebar('kyc')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-2">KYC Verification</h1>
      <p class="text-gray-500 text-sm mb-6">${list.length} pending caretaker verifications</p>
      ${list.length ? list.map(ct=>`
      <div class="card p-5 mb-4">
        <div class="flex items-start justify-between flex-wrap gap-3">
          <div class="flex items-center gap-3">
            <div class="profile-avatar">${ct.name[0]}</div>
            <div>
              <div class="font-bold text-gray-900">${ct.name}</div>
              <div class="text-sm text-gray-500">${ct.email} • ${ct.phone}</div>
              <div class="text-xs text-gray-400">${ct.area}, ${ct.city}</div>
              <div class="flex flex-wrap gap-1 mt-2">${ct.skills.map(skillChip).join('')}</div>
            </div>
          </div>
          <div class="flex gap-2">
            <button onclick="processKYC('${ct.id}','approved')" class="btn btn-success btn-sm"><i class="fas fa-check mr-1"></i>Approve KYC</button>
            <button onclick="processKYC('${ct.id}','rejected')" class="btn btn-danger btn-sm"><i class="fas fa-times mr-1"></i>Reject</button>
          </div>
        </div>
      </div>`).join('') : '<div class="card p-10 text-center text-gray-400"><i class="fas fa-check-circle text-4xl mb-3 block text-green-400"></i>All KYC applications processed!</div>'}
    </div>
  </div>`;
}

async function processKYC(id, status) {
  const res = await API.put('/admin/kyc/' + id, { status });
  if (res.success) { toast('KYC ' + status, status === 'approved' ? 'success' : 'warning'); showPage('admin-kyc'); }
}

async function renderAdminDoctors() {
  const res = await API.get('/admin/doctor-approvals');
  const list = res.data || [];
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${adminSidebar('doctors')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-2">Doctor Approvals</h1>
      <p class="text-gray-500 text-sm mb-6">${list.length} pending doctor verifications</p>
      ${list.length ? list.map(doc=>`
      <div class="card p-5 mb-4">
        <div class="flex items-start justify-between flex-wrap gap-3">
          <div>
            <div class="font-bold text-gray-900">${doc.name}</div>
            <div class="text-sm text-blue-600 font-medium">${doc.specialization}</div>
            <div class="text-xs text-gray-500">${doc.qualification}</div>
            <div class="text-xs text-gray-400">${doc.hospitalName} • License: ${doc.licenseNumber}</div>
          </div>
          <div class="flex gap-2">
            <button onclick="approveDoctor('${doc.id}','approved')" class="btn btn-success btn-sm"><i class="fas fa-check mr-1"></i>Approve</button>
            <button onclick="approveDoctor('${doc.id}','rejected')" class="btn btn-danger btn-sm"><i class="fas fa-times mr-1"></i>Reject</button>
          </div>
        </div>
      </div>`).join('') : '<div class="card p-10 text-center text-gray-400"><i class="fas fa-check-circle text-4xl mb-3 block text-green-400"></i>No pending approvals!</div>'}
    </div>
  </div>`;
}

async function approveDoctor(id, status) {
  const res = await API.put('/admin/doctor-approvals/' + id, { status });
  if (res.success) { toast('Doctor ' + status, status === 'approved' ? 'success' : 'warning'); showPage('admin-doctors'); }
}

async function renderAdminAnalytics() {
  const res = await API.get('/admin/analytics/revenue');
  const data = res.data;
  document.getElementById('page-content').innerHTML = `
  <div class="dashboard-layout page">
    ${adminSidebar('analytics')}
    <div class="dashboard-content">
      <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Revenue Analytics</h1>
      <div class="stats-grid mb-6">
        <div class="card-stat"><div class="stat-icon mb-3" style="background:#ecfdf5;color:#059669"><i class="fas fa-indian-rupee-sign"></i></div><div class="text-2xl font-bold">${fmtCurrency(data.total)}</div><div class="text-sm text-gray-500">Total Revenue</div></div>
        <div class="card-stat"><div class="stat-icon mb-3" style="background:#eff6ff;color:#2563eb"><i class="fas fa-crown"></i></div><div class="text-2xl font-bold">${fmtCurrency(data.byPlan.premium)}</div><div class="text-sm text-gray-500">Premium Plan Revenue</div></div>
        <div class="card-stat"><div class="stat-icon mb-3" style="background:#faf5ff;color:#7c3aed"><i class="fas fa-shield-halved"></i></div><div class="text-2xl font-bold">${fmtCurrency(data.byPlan.basic)}</div><div class="text-sm text-gray-500">Basic Plan Revenue</div></div>
      </div>
      <div class="card p-5">
        <h3 class="font-bold text-gray-900 mb-4">Monthly Revenue Trend</h3>
        <canvas id="analyticsChart" height="120"></canvas>
      </div>
    </div>
  </div>`;
  setTimeout(() => {
    const months = Object.keys(data.monthly);
    const values = Object.values(data.monthly);
    drawBarChart('analyticsChart', months, values, '#2563eb');
  }, 100);
}

// ── PROFILE ──────────────────────────────────────────────────
async function renderProfile() {
  const u = State.user;
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-3xl mx-auto">
    <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">My Profile</h1>
    <div class="card p-6 mb-5">
      <div class="flex items-center gap-4 mb-6">
        <div class="profile-avatar text-3xl">${u.name[0]}</div>
        <div>
          <h2 class="text-xl font-bold text-gray-900">${u.name}</h2>
          <div class="text-sm text-gray-500">${u.email} • ${u.phone}</div>
          <div class="mt-1">${roleBadge(u.role)}</div>
        </div>
      </div>
      <form onsubmit="updateProfile(event)">
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div class="form-group"><label class="form-label">Full Name</label><input name="name" class="form-control" value="${u.name}" required /></div>
          <div class="form-group"><label class="form-label">Phone</label><input name="phone" class="form-control" value="${u.phone}" /></div>
          <div class="form-group"><label class="form-label">City</label><select name="city" class="form-control form-select"><option ${u.city==='Mumbai'?'selected':''}>Mumbai</option><option ${u.city==='Thane'?'selected':''}>Thane</option><option ${u.city==='Navi Mumbai'?'selected':''}>Navi Mumbai</option></select></div>
          <div class="form-group"><label class="form-label">Area</label><input name="area" class="form-control" value="${u.area||''}" /></div>
        </div>
        <button type="submit" class="btn btn-primary"><i class="fas fa-save mr-1"></i>Update Profile</button>
      </form>
    </div>
  </div>`;
}

async function updateProfile(e) {
  e.preventDefault();
  const form = e.target;
  const res = await API.put('/users/' + State.user.id, { name: form.name.value, phone: form.phone.value, city: form.city.value, area: form.area.value });
  if (res.success) { State.user.name = form.name.value; initAuthUI(); toast('Profile updated!', 'success'); }
  else toast(res.message, 'error');
}

function renderSettings() {
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-3xl mx-auto">
    <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-6">Settings</h1>
    <div class="card p-6 mb-4">
      <h3 class="font-bold text-gray-900 mb-4">Notification Preferences</h3>
      ${['Email Notifications','SMS Alerts','Push Notifications','Emergency Alerts','Medicine Reminders','Booking Updates'].map(item=>`
      <div class="flex items-center justify-between py-3 border-b border-gray-100">
        <span class="text-sm text-gray-700">${item}</span>
        <label class="relative inline-flex items-center cursor-pointer">
          <input type="checkbox" checked class="sr-only peer" />
          <div class="w-11 h-6 bg-gray-200 rounded-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:w-5 after:h-5 after:bg-white after:rounded-full after:transition-all peer-checked:after:translate-x-full"></div>
        </label>
      </div>`).join('')}
    </div>
    <div class="card p-6">
      <h3 class="font-bold text-gray-900 mb-4">Security</h3>
      <button onclick="toast('Password reset email sent!','success')" class="btn btn-outline btn-sm mb-3 block">Change Password</button>
      <button onclick="logout()" class="btn btn-danger btn-sm"><i class="fas fa-sign-out-alt mr-1"></i>Logout All Devices</button>
    </div>
  </div>`;
}

// ── SIDEBAR HELPERS ──────────────────────────────────────────
function roleSidebar(role, active) {
  const menus = {
    family_member: [
      {id:'home',icon:'fa-gauge',label:'Dashboard',page:'family-dashboard'},
      {id:'caretakers',icon:'fa-user-nurse',label:'Find Caretakers',page:'caretakers-list'},
      {id:'doctors',icon:'fa-user-doctor',label:'Doctors',page:'doctors-list'},
      {id:'bookings',icon:'fa-calendar-check',label:'Bookings',page:'bookings'},
      {id:'health',icon:'fa-heart-pulse',label:'Health Logs',page:'health-logs'},
      {id:'medicines',icon:'fa-pills',label:'Medicines',page:'medicines'},
      {id:'emergency',icon:'fa-exclamation-triangle',label:'Emergency SOS',page:'emergency'},
      {id:'video',icon:'fa-video',label:'Video Consult',page:'video-consultation'},
      {id:'map',icon:'fa-map-marker-alt',label:'Track Caretaker',page:'map-view'},
      {id:'payments',icon:'fa-credit-card',label:'Payments',page:'payments'},
      {id:'reviews',icon:'fa-star',label:'Reviews',page:'reviews'},
    ],
    doctor: [
      {id:'home',icon:'fa-gauge',label:'Dashboard',page:'doctor-dashboard'},
      {id:'health',icon:'fa-heart-pulse',label:'Patient Health',page:'health-logs'},
      {id:'video',icon:'fa-video',label:'Video Consultation',page:'video-consultation'},
      {id:'medicines',icon:'fa-pills',label:'Prescriptions',page:'medicines'},
      {id:'emergency',icon:'fa-exclamation-triangle',label:'Emergencies',page:'emergency'},
      {id:'reviews',icon:'fa-star',label:'My Reviews',page:'reviews'},
    ],
    caretaker: [
      {id:'home',icon:'fa-gauge',label:'Dashboard',page:'caretaker-dashboard'},
      {id:'bookings',icon:'fa-calendar-check',label:'My Bookings',page:'bookings'},
      {id:'health',icon:'fa-heart-pulse',label:'Log Vitals',page:'health-logs'},
      {id:'medicines',icon:'fa-pills',label:'Medicine Schedule',page:'medicines'},
      {id:'map',icon:'fa-map-marker-alt',label:'My Location',page:'map-view'},
      {id:'payments',icon:'fa-credit-card',label:'Earnings',page:'payments'},
      {id:'reviews',icon:'fa-star',label:'My Reviews',page:'reviews'},
    ],
    patient: [
      {id:'home',icon:'fa-gauge',label:'My Health',page:'patient-dashboard'},
      {id:'health',icon:'fa-heart-pulse',label:'Vitals',page:'health-logs'},
      {id:'medicines',icon:'fa-pills',label:'Medicines',page:'medicines'},
      {id:'emergency',icon:'fa-exclamation-triangle',label:'SOS Emergency',page:'emergency'},
    ]
  };
  const links = menus[role] || [];
  return `
  <div class="sidebar">
    <div class="pt-4 pb-2">
      <div class="px-5 mb-4">
        <div class="flex items-center gap-3 p-3 rounded-xl bg-white/10">
          <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white font-bold">${State.user?.name?.[0]||'U'}</div>
          <div><div class="text-sm font-bold text-white">${State.user?.name||'User'}</div><div class="text-xs text-blue-200 capitalize">${role.replace(/_/g,' ')}</div></div>
        </div>
      </div>
      <div class="sidebar-section">Navigation</div>
      ${links.map(l=>`<a onclick="showPage('${l.page}')" class="sidebar-link ${active===l.id?'active':''}"><i class="fas ${l.icon}"></i>${l.label}</a>`).join('')}
      <div class="sidebar-section mt-4">Account</div>
      <a onclick="showPage('profile')" class="sidebar-link"><i class="fas fa-user"></i>Profile</a>
      <a onclick="showPage('settings')" class="sidebar-link"><i class="fas fa-cog"></i>Settings</a>
      <a onclick="logout()" class="sidebar-link" style="color:rgba(255,100,100,.8)"><i class="fas fa-sign-out-alt"></i>Logout</a>
    </div>
  </div>`;
}

// ── VITAL HELPERS ─────────────────────────────────────────────
function getVitalClass(type, val) {
  if (type === 'bp') {
    const sys = parseInt((val||'120/80').split('/')[0]);
    if (sys > 140) return 'vital-danger';
    if (sys > 130) return 'vital-warning';
    return 'vital-normal';
  }
  if (type === 'sugar') {
    if (val > 180 || val < 70) return 'vital-danger';
    if (val > 140) return 'vital-warning';
    return 'vital-normal';
  }
  if (type === 'pulse') {
    if (val > 100 || val < 50) return 'vital-danger';
    if (val > 90) return 'vital-warning';
    return 'vital-normal';
  }
  return '';
}

function getBPColorClass(bp) {
  const sys = parseInt((bp||'').split('/')[0]);
  if (sys > 140) return 'bg-red-100 text-red-700';
  if (sys > 130) return 'bg-yellow-100 text-yellow-700';
  return 'bg-green-100 text-green-700';
}

function getSugarColorClass(val) {
  if (val > 180 || val < 70) return 'bg-red-100 text-red-700';
  if (val > 140) return 'bg-yellow-100 text-yellow-700';
  return 'bg-green-100 text-green-700';
}

// ── CHART HELPERS ─────────────────────────────────────────────
function drawPieChart(id, labels, data, colors) {
  const el = document.getElementById(id);
  if (!el) return;
  new Chart(el, { type: 'doughnut', data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: '#fff' }] }, options: { responsive: true, plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } }, cutout: '60%' } });
}

function drawBarChart(id, labels, data, color) {
  const el = document.getElementById(id);
  if (!el) return;
  new Chart(el, { type: 'bar', data: { labels, datasets: [{ label: 'Amount (₹)', data, backgroundColor: color + '90', borderColor: color, borderWidth: 2, borderRadius: 6 }] }, options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } } });
}

// ── DATE HELPERS ─────────────────────────────────────────────
function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' +
         d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

// ── VIDEO CONSULTATION PAGE ───────────────────────────────────
async function renderVideoConsultation() {
  document.getElementById('page-content').innerHTML = `
  <div class="page p-6 max-w-5xl mx-auto">
    <h1 class="text-2xl font-poppins font-bold text-gray-900 mb-2">Video Consultation</h1>
    <p class="text-gray-500 text-sm mb-6">Connect with doctors via secure video call</p>

    <!-- Call Area -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
      <!-- Video Frame -->
      <div class="lg:col-span-2">
        <div class="card p-4">
          <div id="video-area" class="bg-gray-900 rounded-xl overflow-hidden" style="height:360px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:1rem">
            <div class="text-center text-white">
              <div class="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4">
                <i class="fas fa-video text-4xl text-blue-400"></i>
              </div>
              <p class="text-lg font-semibold mb-1">Ready for consultation</p>
              <p class="text-sm text-gray-400">Select a doctor and start your call</p>
            </div>
          </div>
          <!-- Controls -->
          <div class="flex items-center justify-center gap-4 mt-4">
            <button id="btn-mic" onclick="toggleMic()" class="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 transition" title="Toggle Mic">
              <i class="fas fa-microphone"></i>
            </button>
            <button id="btn-cam" onclick="toggleCam()" class="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 transition" title="Toggle Camera">
              <i class="fas fa-video"></i>
            </button>
            <button id="btn-call" onclick="startCall()" class="w-14 h-14 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center text-white text-xl transition shadow-lg" title="Start Call">
              <i class="fas fa-phone"></i>
            </button>
            <button onclick="endCall()" class="w-12 h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center text-white transition" title="End Call">
              <i class="fas fa-phone-slash"></i>
            </button>
            <button onclick="toggleChat()" class="w-12 h-12 rounded-full bg-blue-100 hover:bg-blue-200 flex items-center justify-center text-blue-700 transition" title="Chat">
              <i class="fas fa-comments"></i>
            </button>
          </div>
        </div>
      </div>

      <!-- Doctor List -->
      <div class="card p-4">
        <h3 class="font-bold text-gray-900 mb-3">Available Doctors</h3>
        <div id="video-doctor-list" class="space-y-3">
          <div class="skeleton h-16 rounded-xl"></div>
          <div class="skeleton h-16 rounded-xl"></div>
          <div class="skeleton h-16 rounded-xl"></div>
        </div>
      </div>
    </div>

    <!-- Call History -->
    <div class="card p-5">
      <h3 class="font-bold text-gray-900 mb-4">Consultation History</h3>
      <div class="space-y-3">
        ${[
          { doctor: 'Dr. Priya Iyer', spec: 'Cardiologist', date: '22 Apr 2026', duration: '18 min', status: 'completed' },
          { doctor: 'Dr. Arun Mehta', spec: 'General Physician', date: '15 Apr 2026', duration: '12 min', status: 'completed' },
          { doctor: 'Dr. Seema Rao', spec: 'Neurologist', date: '8 Apr 2026', duration: '25 min', status: 'completed' },
          { doctor: 'Dr. Priya Iyer', spec: 'Cardiologist', date: '1 Apr 2026', duration: '—', status: 'missed' },
        ].map(h => `
        <div class="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">${h.doctor.split(' ')[1][0]}</div>
            <div>
              <div class="font-semibold text-gray-900 text-sm">${h.doctor}</div>
              <div class="text-xs text-gray-500">${h.spec} • ${h.date}</div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs text-gray-500">${h.duration}</div>
            <span class="badge ${h.status === 'completed' ? 'badge-completed' : 'badge-cancelled'}">${h.status}</span>
          </div>
          ${h.status === 'completed' ? `<button onclick="toast('Prescription downloaded','success')" class="ml-3 btn btn-outline btn-sm"><i class="fas fa-download mr-1"></i>Rx</button>` : ''}
        </div>`).join('')}
      </div>
    </div>
  </div>`;

  // Load doctors for video
  const res = await API.get('/doctors?approved=true');
  const docs = res.data || [];
  document.getElementById('video-doctor-list').innerHTML = docs.slice(0, 4).map(d => `
  <div onclick="selectDoctorForCall('${d.id}','${d.name}')" class="flex items-center gap-3 p-3 rounded-xl border-2 border-gray-100 hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition">
    <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold flex-shrink-0">${d.name[0]}</div>
    <div class="flex-1 min-w-0">
      <div class="font-semibold text-gray-900 text-sm truncate">${d.name}</div>
      <div class="text-xs text-gray-500 truncate">${d.specialization}</div>
      <div class="flex items-center gap-1 mt-0.5">
        <span class="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
        <span class="text-xs text-green-600">Online</span>
      </div>
    </div>
    <span class="text-xs text-gray-400">₹${d.consultationFee}</span>
  </div>`).join('') || '<p class="text-gray-400 text-sm text-center py-4">No doctors available</p>';
}

let selectedDoctor = null;
function selectDoctorForCall(id, name) {
  selectedDoctor = { id, name };
  document.querySelectorAll('#video-doctor-list > div').forEach(el => el.classList.remove('border-blue-500','bg-blue-50'));
  toast(`Selected ${name} for consultation`, 'info');
}
function startCall() {
  if (!selectedDoctor) { toast('Please select a doctor first', 'warning'); return; }
  document.getElementById('video-area').innerHTML = `
    <div class="w-full h-full bg-gradient-to-br from-blue-900 to-indigo-900 flex items-center justify-center relative">
      <div class="text-center text-white">
        <div class="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-4 animate-pulse">
          <span class="text-3xl font-bold">${selectedDoctor.name[0]}</span>
        </div>
        <p class="text-lg font-bold">${selectedDoctor.name}</p>
        <p class="text-sm text-blue-300 mb-4">Connecting...</p>
        <div class="flex justify-center gap-1">
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:0ms"></div>
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:150ms"></div>
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:300ms"></div>
        </div>
      </div>
      <div class="absolute bottom-4 right-4 w-24 h-18 bg-gray-800 rounded-lg border-2 border-white/30 flex items-center justify-center text-white text-xs">You</div>
    </div>`;
  toast('Connecting to ' + selectedDoctor.name + '...', 'info');
  setTimeout(() => { toast('Connected! Video consultation started (WebRTC/Agora integration ready)', 'success'); }, 2000);
}
function endCall() {
  document.getElementById('video-area').innerHTML = `
    <div class="text-center text-white">
      <i class="fas fa-phone-slash text-4xl text-gray-400 mb-3 block"></i>
      <p class="text-gray-400">Call ended</p>
    </div>`;
  toast('Call ended', 'info');
  selectedDoctor = null;
}
let micOn = true, camOn = true;
function toggleMic() {
  micOn = !micOn;
  const btn = document.getElementById('btn-mic');
  btn.innerHTML = `<i class="fas fa-microphone${micOn ? '' : '-slash'}"></i>`;
  btn.className = `w-12 h-12 rounded-full ${micOn ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-red-100 text-red-600'} flex items-center justify-center transition`;
  toast('Microphone ' + (micOn ? 'on' : 'off'), 'info');
}
function toggleCam() {
  camOn = !camOn;
  const btn = document.getElementById('btn-cam');
  btn.innerHTML = `<i class="fas fa-video${camOn ? '' : '-slash'}"></i>`;
  btn.className = `w-12 h-12 rounded-full ${camOn ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-red-100 text-red-600'} flex items-center justify-center transition`;
  toast('Camera ' + (camOn ? 'on' : 'off'), 'info');
}
function toggleChat() {
  toast('Chat panel: In a real app, this opens a real-time chat (Socket.io/Firebase)', 'info');
}

// ── MISC ──────────────────────────────────────────────────────
async function toggleAvailability() {
  toast('Availability updated!', 'success');
}

// ── INIT ──────────────────────────────────────────────────────
async function init() {
  // Check saved session
  const savedToken = localStorage.getItem('cc_token');
  const savedUser = localStorage.getItem('cc_user');
  if (savedToken && savedUser) {
    try {
      State.token = savedToken;
      State.user = JSON.parse(savedUser);
      initAuthUI();
    } catch { localStorage.clear(); }
  }

  // Hide loading screen
  setTimeout(() => {
    document.getElementById('loading-screen').style.opacity = '0';
    setTimeout(() => {
      document.getElementById('loading-screen').style.display = 'none';
      document.getElementById('main-app').classList.remove('hidden');
      if (State.user) routeToDashboard();
      else showPage('landing');
    }, 400);
  }, 1800);

  // Close dropdowns on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#user-menu-container')) document.getElementById('user-dropdown').classList.add('hidden');
    if (!e.target.closest('#notifications-panel') && !e.target.closest('[onclick="toggleNotifications()"]')) document.getElementById('notifications-panel').classList.add('hidden');
  });
}

init();
