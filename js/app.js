/**
 * Main App Router, Responsive Layout Shell (Desktop Sidebar + Mobile Bottom Nav),
 * Global Modal & Toast Manager, dan Keyboard Accessibility.
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  const state = {
    user: null,
    todayWib: NS.utils.getTodayWibClient(),
    refDate: NS.utils.getTodayWibClient(),
    route: 'dashboard',
    routeParams: null,
    period: 'monthly',
    periodMonth: '',
    pendingCount: 0,
  };

  function getNavItems(role) {
    const I = NS.utils.ICONS;
    const leads = { id: 'leads', label: 'Leads', mobileLabel: 'Leads', icon: I.users };
    if (role === 'SALES') {
      return [
        { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: I.dashboard },
        { id: 'input', label: 'Input Pencapaian', mobileLabel: 'Input KPI', icon: I.plusCircle, cta: true },
        { id: 'history', label: 'Riwayat & Status', mobileLabel: 'Riwayat', icon: I.clock },
        leads,
      ];
    }
    if (role === 'SPV') {
      return [
        { id: 'dashboard', label: 'Dashboard Tim & Sales', mobileLabel: 'Dashboard', icon: I.dashboard },
        { id: 'my-kpi', label: 'KPI Pribadi Saya', mobileLabel: 'KPI Saya', icon: I.users },
        { id: 'input', label: 'Input Pencapaian', mobileLabel: 'Input KPI', icon: I.plusCircle, cta: true },
        { id: 'approval', label: 'Inbox Approval', mobileLabel: 'Approval', icon: I.checkSquare, badge: true },
        { id: 'history', label: 'Riwayat Saya', mobileLabel: 'Riwayat', icon: I.clock, desktopOnly: true },
        leads,
      ];
    }
    // MANAGER
    return [
      { id: 'dashboard', label: 'Dashboard & Leaderboard', mobileLabel: 'Dashboard', icon: I.dashboard },
      { id: 'approval', label: 'Inbox Approval SPV', mobileLabel: 'Approval', icon: I.checkSquare, badge: true },
      { id: 'kpi-setup', label: 'Master KPI & Target', mobileLabel: 'KPI & Target', icon: I.sliders },
      { id: 'users', label: 'Manajemen User', mobileLabel: 'Tim & User', icon: I.users },
      leads,
    ];
  }

  function getPageTitle(route, role) {
    const map = {
      dashboard: role === 'MANAGER' ? 'Dashboard Tim Sales' : role === 'SPV' ? 'Dashboard Tim & Report Per Sales' : 'Dashboard Performa Saya',
      'my-kpi': 'KPI Pribadi Saya',
      input: 'Input Pencapaian KPI',
      history: 'Riwayat Input & Status Backdate',
      team: 'Dashboard Tim & Report Per Sales',
      approval: role === 'MANAGER' ? 'Inbox Approval SPV' : 'Inbox Approval Tim Sales',
      'kpi-setup': 'Master KPI & Target Individu',
      users: 'Manajemen User & Mapping',
      leads: 'Leads',
    };
    return map[route] || 'Sales KPI Monitoring';
  }

  function toast(message, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.innerHTML =
      '<span>' + NS.utils.esc(message) + '</span>' +
      '<button type="button" aria-label="Tutup notifikasi" style="color:#fff;padding:4px">' + NS.utils.ICONS.close + '</button>';
    el.querySelector('button').addEventListener('click', function () { el.remove(); });
    root.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 4200);
  }

  function openModal(opts) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML =
      '<div class="modal-backdrop" id="active-modal-backdrop" role="dialog" aria-modal="true" aria-label="' + NS.utils.esc(opts.title || '') + '">' +
        '<div class="modal-panel">' +
          '<div class="modal-head">' +
            '<h2>' + NS.utils.esc(opts.title || '') + '</h2>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-close-modal aria-label="Tutup modal">' + NS.utils.ICONS.close + '</button>' +
          '</div>' +
          '<div class="modal-body">' + (opts.bodyHtml || '') + '</div>' +
          (opts.footerHtml ? '<div class="modal-foot">' + opts.footerHtml + '</div>' : '') +
        '</div>' +
      '</div>';

    const backdrop = root.querySelector('#active-modal-backdrop');
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeModal();
    });
    root.querySelectorAll('[data-close-modal]').forEach(function (b) {
      b.addEventListener('click', closeModal);
    });
    if (opts.onMount) opts.onMount(root);
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (root) root.innerHTML = '';
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  function updatePendingBadge(count) {
    state.pendingCount = Number(count || 0);
    document.querySelectorAll('[data-pending-badge]').forEach(function (el) {
      if (state.pendingCount > 0) {
        el.textContent = String(state.pendingCount);
        el.style.display = 'inline-flex';
      } else {
        el.style.display = 'none';
      }
    });
  }

  function renderShell() {
    const U = NS.utils;
    const root = document.getElementById('app');
    const u = state.user;
    const navItems = getNavItems(u.role);
    const mobileItems = navItems.filter(function (i) { return !i.desktopOnly; });
    const isDemo = NS.api.isDemoMode();

    const sidebarNavHtml = navItems.map(function (it) {
      const active = state.route === it.id ? ' active' : '';
      const badgeHtml = it.badge
        ? '<span class="sidebar-badge" data-pending-badge style="display:' + (state.pendingCount > 0 ? 'inline-flex' : 'none') + '">' + state.pendingCount + '</span>'
        : '';
      return '<button type="button" class="sidebar-item' + active + '" data-nav="' + it.id + '">' + it.icon + '<span>' + U.esc(it.label) + '</span>' + badgeHtml + '</button>';
    }).join('');

    const bottomNavHtml = mobileItems.map(function (it) {
      const active = state.route === it.id ? ' active' : '';
      const ctaCls = it.cta ? ' cta-nav' : '';
      const badgeHtml = it.badge
        ? '<span class="nav-badge" data-pending-badge style="display:' + (state.pendingCount > 0 ? 'inline-flex' : 'none') + '">' + state.pendingCount + '</span>'
        : '';
      return '<button type="button" class="bottom-nav-item' + active + ctaCls + '" data-nav="' + it.id + '">' + it.icon + '<span>' + U.esc(it.mobileLabel) + '</span>' + badgeHtml + '</button>';
    }).join('');

    root.innerHTML =
      '<div class="app-shell">' +
        '<aside class="sidebar" aria-label="Navigasi utama">' +
          '<div class="sidebar-brand">' +
            '<img src="assets/pemmz-icon.png" alt="Logo PEMMZ" class="brand-icon-img" style="width:38px;height:38px" />' +
            '<div class="sidebar-brand-text"><strong style="color:var(--primary);letter-spacing:0.04em">PEMMZ</strong><span>Sales KPI Monitoring</span></div>' +
          '</div>' +
          '<nav class="sidebar-nav">' + sidebarNavHtml + '</nav>' +
          '<div class="sidebar-footer">' +
            '<div class="user-profile-box">' +
              '<strong>' + U.esc(u.name) + '</strong>' +
              '<span>' + U.esc(U.roleLabel(u.role)) + ' &bull; ' + U.esc(u.sales_type) + '</span>' +
            '</div>' +
            '<button type="button" id="btn-logout-desktop" class="btn btn-secondary btn-sm btn-block">' + U.ICONS.logout + ' Keluar</button>' +
          '</div>' +
        '</aside>' +
        '<div class="main-wrap">' +
          (isDemo
            ? '<div class="mode-banner">' +
                '<span><strong>Mode Simulasi Lokal</strong> &mdash; Data contoh tersimpan di browser Anda. Siap disambungkan ke Google Sheets kapan saja.</span>' +
                '<div class="flex-gap">' +
                  '<button type="button" id="btn-reset-demo" class="btn btn-secondary btn-sm" style="min-height:30px;font-size:12px">Reset data demo</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<header class="top-header">' +
            '<div class="header-left">' +
              '<img src="assets/pemmz-icon.png" alt="Logo PEMMZ" class="brand-icon-img" />' +
              '<div class="header-title-wrap">' +
                '<h1 class="header-title">' + U.esc(getPageTitle(state.route, u.role)) + '</h1>' +
                '<p class="header-sub">' + U.esc(u.name) + ' &bull; ' + U.esc(U.roleLabel(u.role)) + ' ' + U.salesTypeBadge(u.sales_type) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="header-right">' +
              '<span class="date-chip">' + U.ICONS.calendar + ' Hari H (WIB): ' + U.formatDateId(state.todayWib) + '</span>' +
              (u.role === 'SPV'
                ? '<button type="button" id="btn-mobile-hist" class="btn btn-ghost btn-sm mobile-only" aria-label="Riwayat Saya">' + U.ICONS.clock + '</button>'
                : '') +
              '<button type="button" id="btn-logout-mobile" class="btn btn-ghost btn-sm hide-desktop" aria-label="Keluar">' + U.ICONS.logout + '</button>' +
            '</div>' +
          '</header>' +
          '<main id="page-content" class="page-content"></main>' +
        '</div>' +
        '<nav class="bottom-nav" aria-label="Navigasi mobile">' + bottomNavHtml + '</nav>' +
      '</div>';

    root.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav'));
      });
    });

    const mobHist = root.querySelector('#btn-mobile-hist');
    if (mobHist) mobHist.addEventListener('click', function () { navigate('history'); });

    const logoutHandler = async function () {
      await NS.api.call('auth.logout', {});
      NS.api.clearToken();
      state.user = null;
      toast('Anda telah keluar.', 'info');
      renderLogin();
    };
    root.querySelector('#btn-logout-desktop').addEventListener('click', logoutHandler);
    root.querySelector('#btn-logout-mobile').addEventListener('click', logoutHandler);

    const resetDemoBtn = root.querySelector('#btn-reset-demo');
    if (resetDemoBtn) {
      resetDemoBtn.addEventListener('click', function () {
        NS.mockApi.resetDb();
        NS.api.clearToken();
        state.user = null;
        toast('Data simulasi berhasil dikembalikan ke awal.', 'success');
        renderLogin();
      });
    }

    renderCurrentView();
  }

  function renderCurrentView() {
    const content = document.getElementById('page-content');
    if (!content || !state.user) return;
    const role = state.user.role;

    if (state.route === 'dashboard') {
      if (role === 'MANAGER' || role === 'SPV') {
        NS.viewsTeam.renderTeamDashboard(content, state);
      } else {
        NS.viewsSales.renderPersonalDashboard(content, state);
      }
    } else if (state.route === 'my-kpi') {
      NS.viewsSales.renderPersonalDashboard(content, state);
    } else if (state.route === 'input') {
      NS.viewsSales.renderInputForm(content, state, state.routeParams);
    } else if (state.route === 'history') {
      NS.viewsSales.renderMyHistory(content, state);
    } else if (state.route === 'team') {
      NS.viewsTeam.renderTeamDashboard(content, state);
    } else if (state.route === 'approval') {
      NS.viewsTeam.renderApprovalInbox(content, state);
    } else if (state.route === 'users') {
      NS.viewsAdmin.renderUsersManagement(content, state);
    } else if (state.route === 'leads') {
      NS.viewsLeads.render(content, state);
    } else if (state.route === 'kpi-setup') {
      NS.viewsAdmin.renderKpiAndTargetSetup(content, state);
    } else {
      navigate('dashboard');
    }
  }

  function navigate(route, params) {
    state.route = route;
    state.routeParams = params || null;
    renderShell();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderLogin() {
    const root = document.getElementById('app');
    NS.viewsAuth.renderAuth(root);
  }

  function onLoginSuccess(user, todayWib) {
    state.user = user;
    state.todayWib = todayWib || NS.utils.getTodayWibClient();
    state.refDate = state.todayWib;
    state.periodMonth = state.todayWib.slice(0, 7);
    state.route = 'dashboard';
    state.routeParams = null;
    toast('Selamat datang, ' + user.name + '!', 'success');
    renderShell();
  }

  function handleUnauthorized(msg) {
    state.user = null;
    toast(msg || 'Sesi login Anda telah berakhir. Silakan masuk kembali.', 'warning');
    renderLogin();
  }

  async function init() {
    const token = NS.api.getToken();
    if (!token) {
      renderLogin();
      return;
    }
    const res = await NS.api.call('auth.me', {});
    if (!res.ok) {
      NS.api.clearToken();
      renderLogin();
      return;
    }
    state.user = res.data.user;
    state.todayWib = res.data.todayWib || NS.utils.getTodayWibClient();
    state.refDate = state.todayWib;
    state.periodMonth = state.todayWib.slice(0, 7);
    state.route = 'dashboard';
    renderShell();
  }

  NS.app = {
    init: init,
    navigate: navigate,
    onLoginSuccess: onLoginSuccess,
    handleUnauthorized: handleUnauthorized,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    updatePendingBadge: updatePendingBadge,
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
