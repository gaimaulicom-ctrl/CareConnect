/**
 * CareConnect - Elderly & Patient Care Management System
 * Main Hono Application Entry Point
 * Production-ready, scalable edge deployment on Cloudflare Pages
 */

import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { secureHeaders } from 'hono/secure-headers'
import { serveStatic } from 'hono/cloudflare-workers'

// Import route handlers
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import caretakerRoutes from './routes/caretakers'
import doctorRoutes from './routes/doctors'
import bookingRoutes from './routes/bookings'
import healthRoutes from './routes/health'
import emergencyRoutes from './routes/emergency'
import medicineRoutes from './routes/medicines'
import paymentRoutes from './routes/payments'
import reviewRoutes from './routes/reviews'
import adminRoutes from './routes/admin'
import notificationRoutes from './routes/notifications'
import dashboardRoutes from './routes/dashboard'

const app = new Hono()

// ─── Global Middleware ─────────────────────────────────────────────────────
app.use('*', logger())
app.use('*', secureHeaders())
app.use('/api/*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposeHeaders: ['X-Total-Count'],
}))

// ─── Static Assets ─────────────────────────────────────────────────────────
app.use('/static/*', serveStatic({ root: './public' }))

// ─── API Routes ────────────────────────────────────────────────────────────
app.route('/api/auth', authRoutes)
app.route('/api/users', userRoutes)
app.route('/api/caretakers', caretakerRoutes)
app.route('/api/doctors', doctorRoutes)
app.route('/api/bookings', bookingRoutes)
app.route('/api/health', healthRoutes)
app.route('/api/emergency', emergencyRoutes)
app.route('/api/medicines', medicineRoutes)
app.route('/api/payments', paymentRoutes)
app.route('/api/reviews', reviewRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/notifications', notificationRoutes)
app.route('/api/dashboard', dashboardRoutes)

// ─── Health Check ──────────────────────────────────────────────────────────
app.get('/api/health-check', (c) => c.json({
  status: 'ok',
  service: 'CareConnect API',
  version: '1.0.0',
  timestamp: new Date().toISOString(),
  environment: 'production'
}))

// ─── Main SPA Route ────────────────────────────────────────────────────────
app.get('*', (c) => {
  return c.html(getHTML())
})

function getHTML(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CareConnect - Elderly & Patient Care Management</title>
  <meta name="description" content="Connecting families with trusted caretakers, doctors, and emergency services for elderly care." />
  
  <!-- Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Poppins:wght@600;700;800&display=swap" rel="stylesheet" />
  
  <!-- Icons -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css" />
  
  <!-- Tailwind CSS -->
  <script src="https://cdn.tailwindcss.com"></script>
  
  <!-- Chart.js -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
  
  <!-- Leaflet Maps -->
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

  <!-- FullCalendar -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/fullcalendar@6.1.9/index.global.min.css" />
  <script src="https://cdn.jsdelivr.net/npm/fullcalendar@6.1.9/index.global.min.js"></script>

  <!-- Axios -->
  <script src="https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js"></script>

  <!-- SweetAlert2 -->
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>

  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            primary: { 50:'#eff6ff',100:'#dbeafe',200:'#bfdbfe',300:'#93c5fd',400:'#60a5fa',500:'#3b82f6',600:'#2563eb',700:'#1d4ed8',800:'#1e40af',900:'#1e3a8a' },
            care: { 50:'#f0fdf4',100:'#dcfce7',200:'#bbf7d0',300:'#86efac',400:'#4ade80',500:'#22c55e',600:'#16a34a',700:'#15803d',800:'#166534',900:'#14532d' },
            warm: { 50:'#fff7ed',100:'#ffedd5',200:'#fed7aa',300:'#fdba74',400:'#fb923c',500:'#f97316',600:'#ea580c',700:'#c2410c',800:'#9a3412',900:'#7c2d12' },
            emergency: { 50:'#fff1f2',100:'#ffe4e6',500:'#ef4444',600:'#dc2626',700:'#b91c1c' }
          },
          fontFamily: { inter: ['Inter','sans-serif'], poppins: ['Poppins','sans-serif'] }
        }
      }
    }
  </script>
  <link rel="stylesheet" href="/static/styles.css" />
</head>
<body class="font-inter bg-gray-50 text-gray-900">
  <div id="app">
    <!-- Loading Screen -->
    <div id="loading-screen" class="fixed inset-0 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center z-50">
      <div class="text-center text-white">
        <div class="relative mb-6">
          <div class="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mx-auto animate-pulse">
            <i class="fas fa-heart-pulse text-4xl text-blue-300"></i>
          </div>
          <div class="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-green-400 flex items-center justify-center animate-bounce">
            <i class="fas fa-plus text-white text-xs"></i>
          </div>
        </div>
        <h1 class="text-3xl font-poppins font-bold mb-2">CareConnect</h1>
        <p class="text-blue-300 text-sm mb-6">Elderly & Patient Care Management</p>
        <div class="flex justify-center gap-1">
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:0ms"></div>
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:150ms"></div>
          <div class="w-2 h-2 bg-blue-300 rounded-full animate-bounce" style="animation-delay:300ms"></div>
        </div>
      </div>
    </div>

    <!-- Main App Container -->
    <div id="main-app" class="hidden">

      <!-- Navigation -->
      <nav id="main-nav" class="bg-white shadow-sm border-b border-gray-200 fixed top-0 left-0 right-0 z-40">
        <div class="max-w-screen-xl mx-auto px-4">
          <div class="flex items-center justify-between h-16">
            <!-- Logo -->
            <div class="flex items-center gap-3 cursor-pointer" onclick="navigateTo('landing')">
              <div class="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg flex items-center justify-center">
                <i class="fas fa-heart-pulse text-white text-sm"></i>
              </div>
              <span class="text-xl font-poppins font-bold text-gray-900">Care<span class="text-blue-600">Connect</span></span>
            </div>
            
            <!-- Desktop Nav Links (logged out) -->
            <div id="nav-public" class="hidden md:flex items-center gap-6">
              <a href="#features" class="text-gray-600 hover:text-blue-600 transition text-sm font-medium">Features</a>
              <a href="#how-it-works" class="text-gray-600 hover:text-blue-600 transition text-sm font-medium">How It Works</a>
              <a href="#pricing" class="text-gray-600 hover:text-blue-600 transition text-sm font-medium">Pricing</a>
              <button onclick="showPage('login')" class="text-gray-600 hover:text-blue-600 transition text-sm font-medium">Login</button>
              <button onclick="showPage('register')" class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition">Get Started</button>
            </div>

            <!-- Authenticated Nav -->
            <div id="nav-auth" class="hidden flex items-center gap-3">
              <!-- Emergency Button -->
              <button onclick="triggerEmergency()" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 animate-pulse-slow transition">
                <i class="fas fa-exclamation-triangle"></i>
                <span class="hidden sm:inline">SOS</span>
              </button>

              <!-- Notifications -->
              <button onclick="toggleNotifications()" class="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
                <i class="fas fa-bell text-lg"></i>
                <span id="notif-badge" class="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center hidden">3</span>
              </button>

              <!-- User Menu -->
              <div class="relative" id="user-menu-container">
                <button onclick="toggleUserMenu()" class="flex items-center gap-2 p-1.5 hover:bg-gray-100 rounded-lg transition">
                  <div id="nav-avatar" class="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-sm font-bold">A</div>
                  <div class="hidden sm:block text-left">
                    <div id="nav-username" class="text-sm font-semibold text-gray-800">Admin</div>
                    <div id="nav-role" class="text-xs text-gray-500">Super Admin</div>
                  </div>
                  <i class="fas fa-chevron-down text-gray-400 text-xs hidden sm:block"></i>
                </button>

                <div id="user-dropdown" class="hidden absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-50">
                  <div class="px-4 py-3 border-b border-gray-100">
                    <div id="dropdown-name" class="font-semibold text-gray-800 text-sm">Admin User</div>
                    <div id="dropdown-email" class="text-xs text-gray-500">admin@careconnect.in</div>
                  </div>
                  <a onclick="showPage('profile')" class="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
                    <i class="fas fa-user w-4 text-gray-400"></i> My Profile
                  </a>
                  <a onclick="showPage('settings')" class="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer">
                    <i class="fas fa-cog w-4 text-gray-400"></i> Settings
                  </a>
                  <div class="border-t border-gray-100 mt-1 pt-1">
                    <a onclick="logout()" class="flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 cursor-pointer">
                      <i class="fas fa-sign-out-alt w-4"></i> Logout
                    </a>
                  </div>
                </div>
              </div>

              <!-- Mobile Menu -->
              <button onclick="toggleMobileMenu()" class="md:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                <i class="fas fa-bars text-lg"></i>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <!-- Mobile Side Menu -->
      <div id="mobile-menu" class="hidden fixed inset-0 z-50 md:hidden">
        <div class="absolute inset-0 bg-black/50" onclick="closeMobileMenu()"></div>
        <div id="mobile-sidebar" class="absolute left-0 top-0 bottom-0 w-72 bg-white shadow-xl flex flex-col">
          <div class="p-4 border-b border-gray-100 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <div class="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg flex items-center justify-center">
                <i class="fas fa-heart-pulse text-white text-xs"></i>
              </div>
              <span class="font-poppins font-bold text-gray-900">CareConnect</span>
            </div>
            <button onclick="closeMobileMenu()" class="p-1 hover:bg-gray-100 rounded-lg">
              <i class="fas fa-times text-gray-500"></i>
            </button>
          </div>
          <div id="mobile-nav-links" class="flex-1 overflow-y-auto p-4 space-y-1"></div>
        </div>
      </div>

      <!-- Notifications Panel -->
      <div id="notifications-panel" class="hidden fixed top-16 right-4 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-40 max-h-96 overflow-hidden flex flex-col">
        <div class="p-4 border-b border-gray-100 flex items-center justify-between">
          <h3 class="font-semibold text-gray-900">Notifications</h3>
          <button onclick="markAllRead()" class="text-xs text-blue-600 hover:text-blue-700">Mark all read</button>
        </div>
        <div id="notifications-list" class="overflow-y-auto flex-1"></div>
      </div>

      <!-- Main Content Area -->
      <main class="pt-16 min-h-screen" id="page-content">
        <!-- Pages are rendered here dynamically -->
      </main>

    </div>
  </div>

  <script src="/static/app.js"></script>
</body>
</html>`
}

export default app
