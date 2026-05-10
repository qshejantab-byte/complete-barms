<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>BarMS Pro — Bar Management System</title>
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="assets/css/main.css" />
  <link rel="stylesheet" href="assets/css/components.css" />
  <link rel="stylesheet" href="assets/css/responsive.css" />
</head>

<body>

  <!-- LOGIN -->
  <div class="login-wrap" id="loginWrap">
    <div class="login-card">
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <button class="btn btn-ghost btn-sm" onclick="toggleLangLogin()" id="loginLangBtn"
          style="font-weight:700;font-size:12px">🇫🇷 Français</button>
      </div>
      <div class="login-logo">
        <h1>🍺 BarMS pro</h1>
        <p id="loginSubtitle">Bar Management System — Rwanda 🇷🇼</p>
      </div>
      <div class="form-group">
        <label class="form-label" id="loginUserLabel">Username</label>
        <input class="form-input" id="loginUser" placeholder="Enter your username" value="" />
      </div>
      <div class="form-group">
        <label class="form-label" id="loginPassLabel">Password</label>
        <input class="form-input" type="password" id="loginPass" placeholder="Enter your password" value=""
          onkeydown="if(event.key==='Enter')doLogin()" />
      </div>
      <div id="loginErr" style="color:var(--red);font-size:12px;margin-bottom:10px;display:none">❌ <span
          id="loginErrMsg">Invalid credentials. Try again.</span></div>
      <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;font-size:15px"
        onclick="doLogin()" id="loginBtn">Sign In →</button>
    </div>
  </div>

  <!-- APP SHELL -->
  <div class="app" id="appShell" style="display:none">
    <!-- Mobile sidebar overlay -->
    <div class="sidebar-overlay" id="sidebarOverlay" onclick="closeSidebar()"></div>

    <!-- SIDEBAR -->
    <div class="sidebar">
      <div class="sb-logo">
        <h1>🍺 BarMS </h1>
        <p>RWANDA BAR MANAGEMENT</p>
      </div>
      <div class="sb-user" onclick="showUserAccessInfo()">
        <div class="sb-avatar" id="avatarTxt">OW</div>
        <div class="sb-user-info">
          <p id="sidebarName">Owner</p>
          <span id="sidebarRole">Owner</span>
        </div>
      </div>
      <div class="sidebar-nav">
        <div class="sb-section">
          <div class="sb-label">Main</div>
          <div class="nav-item active" id="nav-dashboard" onclick="showPage('dashboard')"><span
              class="nav-icon">📊</span> Dashboard</div>
          <div class="nav-item" id="nav-sales" onclick="showPage('sales')"><span class="nav-icon">🛒</span> Sales /
            Kugurisha</div>
          <div class="nav-item" id="nav-quicksale" onclick="showPage('quicksale')"><span class="nav-icon">⚡</span> Quick
            Sale</div>
        </div>
        <div class="sb-section">
          <div class="sb-label">Management</div>
          <div class="nav-item" id="nav-stock" onclick="showPage('stock')"><span class="nav-icon">📦</span> Stock
            Control</div>
          <div class="nav-item" id="nav-products" onclick="showPage('products')"><span class="nav-icon">📋</span>
            Products</div>
          <div class="nav-item" id="nav-expenses" onclick="showPage('expenses')"><span class="nav-icon">💸</span>
            Expenses</div>
          <div class="nav-item" id="nav-kitchen" onclick="showPage('kitchen')"><span class="nav-icon">🍳</span> Kitchen
          </div>
        </div>
        <div class="sb-section">
          <div class="sb-label">Reports & People</div>
          <div class="nav-item" id="nav-reports" onclick="showPage('reports')"><span class="nav-icon">📈</span> Reports
          </div>
          <div class="nav-item" id="nav-charts" onclick="showPage('charts')"><span class="nav-icon">📉</span> Charts
          </div>
          <div class="nav-item" id="nav-employees" onclick="showPage('employees')"><span class="nav-icon">👥</span>
            Employees</div>
          <div class="nav-item" id="nav-custdebts" onclick="showPage('custdebts')"><span class="nav-icon">💳</span>
            Customer Debts</div>
          <div class="nav-item" id="nav-voidreqs" onclick="showPage('voidreqs')" style="position:relative"><span
              class="nav-icon">🚫</span> Void Requests<span class="nav-badge" id="voidReqBadge"
              style="display:none">0</span></div>
          <div class="nav-item" id="nav-audit" onclick="showPage('audit')"><span class="nav-icon">📋</span> Audit Log
          </div>
          <div class="nav-item" id="nav-settings" onclick="showPage('settings')"><span class="nav-icon">⚙️</span>
            Settings</div>
        </div>
      </div>
      <div class="sb-bottom">
        <div class="nav-item-logout" onclick="doLogout()"><span class="nav-icon">🔓</span> Gusohoka / Logout</div>
      </div>
    </div>

    <!-- MAIN -->
    <div class="main">
      <!-- TOPBAR -->
      <div class="topbar">
        <div class="topbar-left" style="display:flex;align-items:center;gap:12px">
          <div class="hamburger" onclick="toggleSidebar()" id="hamburgerBtn">
            <span></span><span></span><span></span>
          </div>
          <div>
            <h2 id="pageTitle">Dashboard</h2>
            <p id="pageDate"></p>
          </div>
        </div>
        <div class="topbar-right" style="position:relative">
          <button class="btn btn-ghost btn-sm" onclick="showSummary()" data-i18n="endOfDay" id="topbarEndOfDay">📋 End
            of Day</button>
          <button class="btn btn-ghost btn-sm" onclick="showSearch()" data-i18n="search">🔍 Search</button>
          <button class="btn-icon" onclick="toggleNotif()" style="position:relative">
            🔔
            <span class="notif-dot" id="notifDot"></span>
          </button>
          <button class="btn btn-ghost btn-sm" onclick="toggleLanguage()" id="langBtn"
            style="font-weight:700;letter-spacing:.05em;min-width:52px">🇫🇷 FR</button>
          <button class="btn btn-primary btn-sm" onclick="showPage('quicksale')" data-i18n="quickSale">+ Quick
            Sale</button>

          <!-- NOTIF PANEL -->
          <div class="notif-panel" id="notifPanel">
            <div
              style="padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:13px;font-weight:700">Notifications</span>
              <span id="markAllReadBtn" style="font-size:11px;color:var(--gold);cursor:pointer"
                onclick="markAllRead()">Mark all read</span>
            </div>
            <div id="notifList"></div>
          </div>
        </div>
      </div>

      <!-- CONTENT — one PHP include per page -->
      <div class="content" id="mainContent">

        <?php include 'pages/dashboard.html'; ?>
        <?php include 'pages/sales.html'; ?>
        <?php include 'pages/quicksale.html'; ?>
        <?php include 'pages/stock.html'; ?>
        <?php include 'pages/products.html'; ?>
        <?php include 'pages/expenses.html'; ?>
        <?php include 'pages/kitchen.html'; ?>
        <?php include 'pages/reports.html'; ?>
        <?php include 'pages/charts.html'; ?>
        <?php include 'pages/employees.html'; ?>
        <?php include 'pages/settings.html'; ?>
        <?php include 'pages/custdebts.html'; ?>
        <?php include 'pages/voidreqs.html'; ?>
        <?php include 'pages/audit.html'; ?>

      </div><!-- /content -->
    </div><!-- /main -->
  </div><!-- /app -->

  <!-- MODAL -->
  <div class="overlay" id="modalOverlay">
    <div class="modal" id="modalBox">
      <div id="modalContent"></div>
      <button class="btn btn-ghost" style="margin-top:16px;width:100%;justify-content:center" onclick="closeModal()">✕
        Close</button>
    </div>
  </div>

  <!-- JS — load order matters: utils first, then api, auth, navigation, then page modules -->
  <script src="assets/js/utils.js"></script>
  <script src="assets/js/api.js"></script>
  <script src="assets/js/auth.js"></script>
  <script src="assets/js/navigation.js"></script>
  <script src="assets/js/dashboard.js"></script>
  <script src="assets/js/sales.js"></script>
  <script src="assets/js/stock.js"></script>
  <script src="assets/js/products.js"></script>
  <script src="assets/js/expenses.js"></script>
  <script src="assets/js/kitchen.js"></script>
  <script src="assets/js/reports.js"></script>
  <script src="assets/js/charts.js"></script>
  <script src="assets/js/employees.js"></script>
  <script src="assets/js/misc.js"></script>
  <script src="assets/js/settings.js"></script>

  <script>
    // ── INIT ──────────────────────────────────────────────────
    document.addEventListener('click', closeNotifOutside);
    document.getElementById('modalOverlay').addEventListener('click', function(e) {
      if (e.target === document.getElementById('modalOverlay')) closeModal();
    });
    document.querySelectorAll('.nav-item,.nav-item-logout').forEach(function(el) {
      el.addEventListener('click', function() { if (window.innerWidth <= 768) closeSidebar(); });
    });

    // Language (from localStorage)
    currentLang = localStorage.getItem('barms_lang') || 'en';
    applyLanguage();
    document.getElementById('pageDate').textContent = new Date().toLocaleDateString(
      currentLang === 'fr' ? 'fr-FR' : 'en-RW',
      { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }
    );

    // Periodic checks
    setInterval(checkLowStock, 60000);
    setInterval(runPeriodicFraudCheck, 300000);
  </script>

</body>
</html>
