/**
 * Layar 8 (Manajemen User, Tipe Sales B2B/B2C & Mapping Sales -> SPV)
 * Layar 9 (Setup Master KPI B2B/B2C/ALL + Target & Bobot Individu 100% Live Validator)
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  /* =========================================================================
   * LAYAR 8: MANAJEMEN USER & MAPPING (SALES MANAGER)
   * ========================================================================= */
  function renderUsersManagement(container) {
    const U = NS.utils;
    let users = [];
    let filterRole = 'ALL';
    let filterType = 'ALL';
    let search = '';

    async function load() {
      container.innerHTML = '<div class="skeleton" style="height:260px"></div>';
      const res = await NS.api.call('admin.users.list', {});
      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div>' +
          '<button type="button" id="btn-retry-users" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-users').addEventListener('click', load);
        return;
      }
      users = res.data.users || [];
      paint();
    }

    function openUserModal(existing) {
      const isEdit = Boolean(existing);
      const spvList = users.filter(function (u) { return u.role === 'SPV' && u.is_active; });
      const u = existing || {
        user_id: '',
        name: '',
        email: '',
        role: 'SALES',
        sales_type: 'B2B',
        spv_id: spvList[0] ? spvList[0].user_id : '',
        is_active: true,
      };

      NS.app.openModal({
        title: isEdit ? 'Edit Pengguna — ' + u.name : 'Tambah Pengguna Baru',
        bodyHtml:
          '<form id="user-modal-form" novalidate>' +
            '<div id="user-modal-err"></div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="u-name">Nama lengkap</label>' +
              '<input id="u-name" class="input" type="text" value="' + U.esc(u.name) + '" placeholder="Contoh: Raka Pratama" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="u-email">Email aktif</label>' +
              '<input id="u-email" class="input" type="email" value="' + U.esc(u.email) + '" placeholder="raka@company.com" required />' +
              '<span class="form-hint">Digunakan untuk login dan menerima kode OTP saat lupa password.</span>' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="u-pass">' + (isEdit ? 'Ganti password (opsional, kosongkan jika tetap)' : 'Password awal (minimal 8 karakter)') + '</label>' +
              '<input id="u-pass" class="input" type="text" placeholder="' + (isEdit ? 'Biarkan kosong jika tidak diganti' : 'Contoh: Sales2026!') + '" />' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label class="form-label" for="u-role">Role</label>' +
                '<select id="u-role" class="select">' +
                  '<option value="SALES"' + (u.role === 'SALES' ? ' selected' : '') + '>Sales</option>' +
                  '<option value="SPV"' + (u.role === 'SPV' ? ' selected' : '') + '>SPV</option>' +
                  '<option value="MANAGER"' + (u.role === 'MANAGER' ? ' selected' : '') + '>Sales Manager</option>' +
                '</select>' +
              '</div>' +
              '<div class="form-group" id="grp-sales-type">' +
                '<label class="form-label" for="u-stype">Tipe Sales</label>' +
                '<select id="u-stype" class="select">' +
                  '<option value="B2B"' + (u.sales_type === 'B2B' ? ' selected' : '') + '>Sales B2B</option>' +
                  '<option value="B2C"' + (u.sales_type === 'B2C' ? ' selected' : '') + '>Sales B2C</option>' +
                  '<option value="ALL"' + (u.sales_type === 'ALL' ? ' selected' : '') + '>B2B &amp; B2C (Khusus SPV)</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="form-group" id="grp-spv-map">' +
              '<label class="form-label" for="u-spv">Mapping ke SPV Atasan</label>' +
              '<select id="u-spv" class="select">' +
                '<option value="">-- Pilih SPV --</option>' +
                spvList.map(function (s) {
                  return '<option value="' + U.esc(s.user_id) + '"' + (u.spv_id === s.user_id ? ' selected' : '') + '>' + U.esc(s.name) + ' (' + U.esc(s.sales_type) + ')</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            (isEdit
              ? '<div class="form-group">' +
                  '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:600">' +
                    '<input id="u-active" type="checkbox" style="width:20px;height:20px"' + (u.is_active ? ' checked' : '') + ' />' +
                    '<span>Akun aktif (dapat login &amp; muncul di monitoring)</span>' +
                  '</label>' +
                  '<span class="form-hint">Menonaktifkan akun menghentikan akses login tanpa menghapus histori KPI.</span>' +
                '</div>'
              : '') +
          '</form>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
          '<button type="button" id="btn-save-user" class="btn btn-primary">' + (isEdit ? 'Simpan perubahan' : 'Tambah pengguna') + '</button>',
        onMount: function (modalEl) {
          const roleEl = modalEl.querySelector('#u-role');
          const stypeGrp = modalEl.querySelector('#grp-sales-type');
          const stypeEl = modalEl.querySelector('#u-stype');
          const spvGrp = modalEl.querySelector('#grp-spv-map');

          function syncRoleFields() {
            const r = roleEl.value;
            spvGrp.style.display = r === 'SALES' ? 'block' : 'none';
            stypeGrp.style.display = r === 'MANAGER' ? 'none' : 'block';
            const allOpt = stypeEl.querySelector('option[value="ALL"]');
            if (allOpt) allOpt.disabled = r === 'SALES';
            if (r === 'SALES' && stypeEl.value === 'ALL') stypeEl.value = 'B2B';
          }
          roleEl.addEventListener('change', syncRoleFields);
          syncRoleFields();

          modalEl.querySelector('#btn-save-user').addEventListener('click', async function (e) {
            const btn = e.currentTarget;
            const errBox = modalEl.querySelector('#user-modal-err');
            errBox.innerHTML = '';

            const payload = {
              user_id: u.user_id,
              name: modalEl.querySelector('#u-name').value.trim(),
              email: modalEl.querySelector('#u-email').value.trim(),
              password: modalEl.querySelector('#u-pass').value,
              role: roleEl.value,
              sales_type: roleEl.value === 'MANAGER' ? 'ALL' : stypeEl.value,
              spv_id: roleEl.value === 'SALES' ? modalEl.querySelector('#u-spv').value : '',
              is_active: isEdit ? modalEl.querySelector('#u-active').checked : true,
            };

            btn.disabled = true;
            btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyimpan...';

            const res = await NS.api.call('admin.users.save', payload);
            if (!res.ok) {
              btn.disabled = false;
              btn.textContent = isEdit ? 'Simpan perubahan' : 'Tambah pengguna';
              errBox.innerHTML = '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div></div>';
              return;
            }
            NS.app.closeModal();
            NS.app.toast(res.data.message, 'success');
            load();
          });
        },
      });
    }

    function paint() {
      const userMap = {};
      users.forEach(function (u) { userMap[u.user_id] = u; });

      const visible = users.filter(function (u) {
        if (filterRole !== 'ALL' && u.role !== filterRole) return false;
        if (filterType !== 'ALL' && u.sales_type !== filterType) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (u.name.toLowerCase().indexOf(q) === -1 && u.email.toLowerCase().indexOf(q) === -1) return false;
        }
        return true;
      });

      const tableRows = visible.map(function (u) {
        const spvName = u.spv_id && userMap[u.spv_id] ? userMap[u.spv_id].name : '-';
        return (
          '<tr>' +
            '<td><strong>' + U.esc(u.name) + '</strong><div class="text-xs text-muted">' + U.esc(u.email) + '</div></td>' +
            '<td><span class="badge badge-neutral">' + U.esc(U.roleLabel(u.role)) + '</span></td>' +
            '<td>' + U.salesTypeBadge(u.sales_type) + '</td>' +
            '<td>' + U.esc(spvName) + '</td>' +
            '<td>' + (u.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-red">Nonaktif</span>') + '</td>' +
            '<td><button type="button" class="btn btn-secondary btn-sm btn-edit-user" data-uid="' + U.esc(u.user_id) + '">Edit</button></td>' +
          '</tr>'
        );
      }).join('');

      const mobileCards = visible.map(function (u) {
        const spvName = u.spv_id && userMap[u.spv_id] ? userMap[u.spv_id].name : '-';
        return (
          '<div class="stack-card">' +
            '<div class="stack-card-head">' +
              '<div>' +
                '<strong>' + U.esc(u.name) + '</strong>' +
                '<div class="text-xs text-muted">' + U.esc(u.email) + '</div>' +
                '<div class="stack-card-meta">' +
                  '<span class="badge badge-neutral">' + U.esc(U.roleLabel(u.role)) + '</span>' +
                  U.salesTypeBadge(u.sales_type) +
                  (u.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-red">Nonaktif</span>') +
                '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-secondary btn-sm btn-edit-user" data-uid="' + U.esc(u.user_id) + '">Edit</button>' +
            '</div>' +
            (u.role === 'SALES' ? '<div class="text-xs text-muted">SPV Atasan: <strong>' + U.esc(spvName) + '</strong></div>' : '') +
          '</div>'
        );
      }).join('');

      container.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-row">' +
            '<div class="filters-wrap">' +
              '<select id="f-role" class="filter-select" aria-label="Filter role">' +
                '<option value="ALL"' + (filterRole === 'ALL' ? ' selected' : '') + '>Semua Role</option>' +
                '<option value="SALES"' + (filterRole === 'SALES' ? ' selected' : '') + '>Sales</option>' +
                '<option value="SPV"' + (filterRole === 'SPV' ? ' selected' : '') + '>SPV</option>' +
                '<option value="MANAGER"' + (filterRole === 'MANAGER' ? ' selected' : '') + '>Sales Manager</option>' +
              '</select>' +
              '<select id="f-type" class="filter-select" aria-label="Filter tipe sales">' +
                '<option value="ALL"' + (filterType === 'ALL' ? ' selected' : '') + '>Semua Tipe (B2B &amp; B2C)</option>' +
                '<option value="B2B"' + (filterType === 'B2B' ? ' selected' : '') + '>B2B</option>' +
                '<option value="B2C"' + (filterType === 'B2C' ? ' selected' : '') + '>B2C</option>' +
              '</select>' +
              '<input id="f-search-user" class="input" type="search" value="' + U.esc(search) + '" placeholder="Cari nama / email..." style="max-width:220px;min-height:40px" />' +
            '</div>' +
            '<button type="button" id="btn-add-user" class="btn btn-primary btn-sm">+ Tambah pengguna</button>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="desktop-only table-wrap">' +
            '<table class="table">' +
              '<thead><tr><th>Nama &amp; Email</th><th>Role</th><th>Tipe Sales</th><th>SPV Atasan</th><th>Status</th><th>Aksi</th></tr></thead>' +
              '<tbody>' + (tableRows || '<tr><td colspan="6" class="text-muted">Tidak ada pengguna sesuai filter.</td></tr>') + '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="mobile-only">' + (mobileCards || '<p class="text-muted text-sm">Tidak ada pengguna sesuai filter.</p>') + '</div>' +
        '</div>';

      container.querySelector('#f-role').addEventListener('change', function (e) { filterRole = e.target.value; paint(); });
      container.querySelector('#f-type').addEventListener('change', function (e) { filterType = e.target.value; paint(); });
      container.querySelector('#f-search-user').addEventListener('input', function (e) {
        search = e.target.value;
        paint();
        const el = container.querySelector('#f-search-user');
        if (el) { el.focus(); el.setSelectionRange(search.length, search.length); }
      });
      container.querySelector('#btn-add-user').addEventListener('click', function () { openUserModal(null); });
      container.querySelectorAll('.btn-edit-user').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const u = users.find(function (x) { return x.user_id === btn.getAttribute('data-uid'); });
          if (u) openUserModal(u);
        });
      });
    }

    load();
  }

  /* =========================================================================
   * LAYAR 9: SETUP MASTER KPI & TARGET INDIVIDU (B2B & B2C)
   * ========================================================================= */
  function renderKpiAndTargetSetup(container, state) {
    const U = NS.utils;
    let activeTab = 'targets'; // 'targets' | 'master'
    let kpis = [];
    let users = [];
    let periodMonth = state.todayWib.slice(0, 7);
    let userTypeFilter = 'ALL';
    let selectedUserId = '';
    let draftRows = []; // [{ kpi_id, enabled, weight_pct, target_daily, target_weekly, target_monthly }]

    async function loadInitial() {
      container.innerHTML = '<div class="skeleton" style="height:280px"></div>';
      const [kpiRes, userRes] = await Promise.all([
        NS.api.call('admin.kpi.list', {}),
        NS.api.call('admin.users.list', {}),
      ]);

      if (!kpiRes.ok || !userRes.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc((!kpiRes.ok ? kpiRes.error : userRes.error)) + '</p></div>' +
          '<button type="button" id="btn-retry-kpi" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-kpi').addEventListener('click', loadInitial);
        return;
      }

      kpis = kpiRes.data.kpis || [];
      users = (userRes.data.users || []).filter(function (u) {
        return (u.role === 'SALES' || u.role === 'SPV') && u.is_active;
      });
      if (!selectedUserId && users.length) selectedUserId = users[0].user_id;

      await loadTargetsForSelectedUser();
    }

    async function loadTargetsForSelectedUser() {
      if (!selectedUserId) {
        draftRows = [];
        paint();
        return;
      }
      const res = await NS.api.call('admin.targets.get', {
        periodMonth: periodMonth,
        userId: selectedUserId,
      });

      const existing = (res.ok && res.data.targets) || [];
      const userObj = users.find(function (u) { return u.user_id === selectedUserId; });
      const uType = userObj ? userObj.sales_type : 'ALL';

      // Tampilkan hanya KPI aktif yang cocok dengan tipe user (B2B/B2C/ALL)
      const eligibleKpis = kpis.filter(function (k) {
        if (!k.is_active || U.isOmzetKpiName(k.kpi_name)) return false;
        if (uType === 'ALL' || k.sales_type_scope === 'ALL') return true;
        return k.sales_type_scope === uType;
      });

      draftRows = eligibleKpis.map(function (k) {
        const match = existing.find(function (t) { return t.kpi_id === k.kpi_id; });
        return {
          kpi_id: k.kpi_id,
          kpi_name: k.kpi_name,
          sales_type_scope: k.sales_type_scope,
          unit_type: k.unit_type,
          unit_label: k.unit_label,
          enabled: Boolean(match),
          target_daily: match ? String(match.target_daily) : '',
          target_weekly: match ? String(match.target_weekly) : '',
          target_monthly: match ? String(match.target_monthly) : '',
        };
      });

      paint();
    }

    function openKpiModal(existing) {
      const isEdit = Boolean(existing);
      const k = existing || {
        kpi_id: '',
        kpi_name: '',
        sales_type_scope: 'ALL',
        unit_type: 'NUMBER',
        unit_label: 'Unit',
        is_active: true,
      };

      NS.app.openModal({
        title: isEdit ? 'Edit Poin KPI' : 'Tambah Poin KPI Baru',
        bodyHtml:
          '<form id="kpi-modal-form" novalidate>' +
            '<div id="kpi-modal-err"></div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="k-name">Nama Poin KPI</label>' +
              '<input id="k-name" class="input" type="text" value="' + U.esc(k.kpi_name) + '" placeholder="Contoh: Omzet Penjualan / Company Visit" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="k-scope">Berlaku untuk Tipe Sales</label>' +
              '<select id="k-scope" class="select">' +
                '<option value="ALL"' + (k.sales_type_scope === 'ALL' ? ' selected' : '') + '>Semua (B2B &amp; B2C)</option>' +
                '<option value="B2B"' + (k.sales_type_scope === 'B2B' ? ' selected' : '') + '>Khusus Sales B2B</option>' +
                '<option value="B2C"' + (k.sales_type_scope === 'B2C' ? ' selected' : '') + '>Khusus Sales B2C</option>' +
              '</select>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="form-group">' +
                '<label class="form-label" for="k-unit-type">Format Satuan</label>' +
                '<select id="k-unit-type" class="select">' +
                  '<option value="CURRENCY"' + (k.unit_type === 'CURRENCY' ? ' selected' : '') + '>Rupiah (Rp)</option>' +
                  '<option value="NUMBER"' + (k.unit_type === 'NUMBER' ? ' selected' : '') + '>Angka / Jumlah</option>' +
                '</select>' +
              '</div>' +
              '<div class="form-group">' +
                '<label class="form-label" for="k-unit-label">Label Satuan</label>' +
                '<input id="k-unit-label" class="input" type="text" value="' + U.esc(k.unit_label) + '" placeholder="Rp / Visit / Closing" />' +
              '</div>' +
            '</div>' +
            (isEdit
              ? '<label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:600">' +
                  '<input id="k-active" type="checkbox" style="width:20px;height:20px"' + (k.is_active ? ' checked' : '') + ' />' +
                  '<span>Poin KPI aktif</span>' +
                '</label>'
              : '') +
          '</form>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
          '<button type="button" id="btn-save-kpi" class="btn btn-primary">' + (isEdit ? 'Simpan perubahan' : 'Tambah KPI') + '</button>',
        onMount: function (modalEl) {
          modalEl.querySelector('#k-unit-type').addEventListener('change', function (e) {
            const lbl = modalEl.querySelector('#k-unit-label');
            if (e.target.value === 'CURRENCY' && (!lbl.value || lbl.value === 'Unit')) lbl.value = 'Rp';
            if (e.target.value === 'NUMBER' && lbl.value === 'Rp') lbl.value = 'Unit';
          });

          modalEl.querySelector('#btn-save-kpi').addEventListener('click', async function (e) {
            const btn = e.currentTarget;
            const errBox = modalEl.querySelector('#kpi-modal-err');
            errBox.innerHTML = '';
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyimpan...';

            const res = await NS.api.call('admin.kpi.save', {
              kpi_id: k.kpi_id,
              kpi_name: modalEl.querySelector('#k-name').value.trim(),
              sales_type_scope: modalEl.querySelector('#k-scope').value,
              unit_type: modalEl.querySelector('#k-unit-type').value,
              unit_label: modalEl.querySelector('#k-unit-label').value.trim(),
              is_active: isEdit ? modalEl.querySelector('#k-active').checked : true,
            });
            if (!res.ok) {
              btn.disabled = false;
              btn.textContent = isEdit ? 'Simpan perubahan' : 'Tambah KPI';
              errBox.innerHTML = '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div></div>';
              return;
            }
            NS.app.closeModal();
            NS.app.toast(res.data.message, 'success');
            loadInitial();
          });
        },
      });
    }

    function updateValidationBar() {
      const enabledItems = draftRows.filter(function (r) { return r.enabled; });
      const check = NS.engine.validateTargetSetup(enabledItems);
      const bar = container.querySelector('#weight-validation-status');
      const saveBtn = container.querySelector('#btn-save-targets');
      if (!bar || !saveBtn) return;

      if (check.valid) {
        bar.innerHTML = '<span class="badge badge-green">' + enabledItems.length + ' poin KPI aktif &mdash; Siap disimpan</span>';
        saveBtn.disabled = false;
      } else {
        bar.innerHTML = '<span class="badge badge-red">' + U.esc(check.error) + '</span>';
        saveBtn.disabled = true;
      }
    }

    function paint() {
      const months = U.getMonthOptions(state.todayWib.slice(0, 7), 6);
      const filteredUsers = users.filter(function (u) {
        if (userTypeFilter === 'ALL') return true;
        return u.sales_type === userTypeFilter;
      });
      if (filteredUsers.length && !filteredUsers.some(function (u) { return u.user_id === selectedUserId; })) {
        selectedUserId = filteredUsers[0].user_id;
        loadTargetsForSelectedUser();
        return;
      }

      const selectedUser = users.find(function (u) { return u.user_id === selectedUserId; });
      let tabBodyHtml = '';

      if (activeTab === 'master') {
        tabBodyHtml =
          '<div class="card">' +
            '<div class="card-header">' +
              '<div><h2 class="card-title">Daftar Master Poin KPI</h2><p class="card-subtitle">Atur poin KPI khusus B2B, khusus B2C, atau berlaku untuk keduanya.</p></div>' +
              '<button type="button" id="btn-add-kpi" class="btn btn-primary btn-sm">+ Tambah poin KPI</button>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>Nama KPI</th><th>Cakupan Tipe</th><th>Satuan</th><th>Status</th><th>Aksi</th></tr></thead>' +
                '<tbody>' +
                  kpis.map(function (k) {
                    return (
                      '<tr>' +
                        '<td><strong>' + U.esc(k.kpi_name) + '</strong></td>' +
                        '<td>' + U.salesTypeBadge(k.sales_type_scope) + '</td>' +
                        '<td>' + (k.unit_type === 'CURRENCY' ? 'Rupiah (' + U.esc(k.unit_label) + ')' : 'Angka (' + U.esc(k.unit_label) + ')') + '</td>' +
                        '<td>' + (k.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-neutral">Nonaktif</span>') + '</td>' +
                        '<td><button type="button" class="btn btn-secondary btn-sm btn-edit-kpi" data-kid="' + U.esc(k.kpi_id) + '">Edit</button></td>' +
                      '</tr>'
                    );
                  }).join('') +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>';
      } else {
        const editorRowsHtml = draftRows.map(function (r, idx) {
          const dis = !r.enabled ? ' disabled style="opacity:0.45"' : '';
          return (
            '<tr>' +
              '<td><input type="checkbox" class="tgt-chk" data-idx="' + idx + '" style="width:20px;height:20px"' + (r.enabled ? ' checked' : '') + ' /></td>' +
              '<td><strong>' + U.esc(r.kpi_name) + '</strong><div class="mt-2">' + U.salesTypeBadge(r.sales_type_scope) + ' <span class="text-xs text-muted">' + U.esc(r.unit_label) + '</span></div></td>' +
              '<td><input type="number" min="1" class="input tabular tgt-field" data-idx="' + idx + '" data-field="target_daily" value="' + U.esc(r.target_daily) + '" placeholder="Target Daily" style="min-width:130px"' + dis + ' /></td>' +
              '<td><input type="number" min="1" class="input tabular tgt-field" data-idx="' + idx + '" data-field="target_weekly" value="' + U.esc(r.target_weekly) + '" placeholder="Target Weekly" style="min-width:130px"' + dis + ' /></td>' +
              '<td><input type="number" min="1" class="input tabular tgt-field" data-idx="' + idx + '" data-field="target_monthly" value="' + U.esc(r.target_monthly) + '" placeholder="Target Monthly" style="min-width:140px"' + dis + ' /></td>' +
            '</tr>'
          );
        }).join('');

        tabBodyHtml =
          '<div class="card mb-3">' +
            '<div class="toolbar-row">' +
              '<div class="filters-wrap">' +
                '<div>' +
                  '<label class="form-label text-xs" for="tgt-month">Periode Bulan</label>' +
                  '<select id="tgt-month" class="filter-select">' +
                    months.map(function (m) {
                      return '<option value="' + m.value + '"' + (m.value === periodMonth ? ' selected' : '') + '>' + U.esc(m.label) + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>' +
                '<div>' +
                  '<label class="form-label text-xs" for="tgt-utype">Filter Tipe</label>' +
                  '<select id="tgt-utype" class="filter-select">' +
                    '<option value="ALL"' + (userTypeFilter === 'ALL' ? ' selected' : '') + '>Semua (B2B &amp; B2C)</option>' +
                    '<option value="B2B"' + (userTypeFilter === 'B2B' ? ' selected' : '') + '>Khusus B2B</option>' +
                    '<option value="B2C"' + (userTypeFilter === 'B2C' ? ' selected' : '') + '>Khusus B2C</option>' +
                  '</select>' +
                '</div>' +
                '<div>' +
                  '<label class="form-label text-xs" for="tgt-user">Pilih Karyawan (Sales / SPV)</label>' +
                  '<select id="tgt-user" class="filter-select" style="min-width:220px">' +
                    filteredUsers.map(function (u) {
                      return '<option value="' + U.esc(u.user_id) + '"' + (u.user_id === selectedUserId ? ' selected' : '') + '>' + U.esc(u.name) + ' — ' + U.roleLabel(u.role) + ' ' + u.sales_type + '</option>';
                    }).join('') +
                  '</select>' +
                '</div>' +
              '</div>' +
              '<button type="button" id="btn-copy-prev" class="btn btn-secondary btn-sm">' + U.ICONS.copy + ' Salin setup dari bulan lalu</button>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div>' +
                '<h2 class="card-title">Atur Target KPI — ' + U.esc(selectedUser ? selectedUser.name : '-') + '</h2>' +
                '<p class="card-subtitle">Tipe ' + (selectedUser ? U.salesTypeBadge(selectedUser.sales_type) : '') + ' &bull; Weekly B2B = Senin–Sabtu, Weekly B2C = Senin–Minggu (tanpa bobot %, rata-rata setara).</p>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>Aktif</th><th>Poin KPI</th><th>Target Daily</th><th>Target Weekly</th><th>Target Monthly</th></tr></thead>' +
                '<tbody>' + (editorRowsHtml || '<tr><td colspan="5" class="text-muted">Belum ada Master KPI aktif untuk tipe sales ini.</td></tr>') + '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +
          '<div class="sticky-action-bar">' +
            '<div id="weight-validation-status"></div>' +
            '<button type="button" id="btn-save-targets" class="btn btn-primary" disabled>Simpan target KPI</button>' +
          '</div>';
      }

      container.innerHTML =
        '<div class="toolbar">' +
          '<div class="segmented" role="tablist">' +
            '<button type="button" class="segmented-btn' + (activeTab === 'targets' ? ' active' : '') + '" data-ktab="targets">Target Individu</button>' +
            '<button type="button" class="segmented-btn' + (activeTab === 'master' ? ' active' : '') + '" data-ktab="master">Master Poin KPI (' + kpis.length + ')</button>' +
          '</div>' +
        '</div>' +
        tabBodyHtml;

      container.querySelectorAll('[data-ktab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-ktab');
          paint();
        });
      });

      if (activeTab === 'master') {
        container.querySelector('#btn-add-kpi').addEventListener('click', function () { openKpiModal(null); });
        container.querySelectorAll('.btn-edit-kpi').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const k = kpis.find(function (x) { return x.kpi_id === btn.getAttribute('data-kid'); });
            if (k) openKpiModal(k);
          });
        });
      } else {
        container.querySelector('#tgt-month').addEventListener('change', function (e) {
          periodMonth = e.target.value;
          loadTargetsForSelectedUser();
        });
        container.querySelector('#tgt-utype').addEventListener('change', function (e) {
          userTypeFilter = e.target.value;
          paint();
        });
        container.querySelector('#tgt-user').addEventListener('change', function (e) {
          selectedUserId = e.target.value;
          loadTargetsForSelectedUser();
        });

        container.querySelector('#btn-copy-prev').addEventListener('click', function () {
          const prevM = U.getPreviousMonth(periodMonth);
          NS.app.openModal({
            title: 'Salin Setup Target dari Bulan Lalu',
            bodyHtml:
              '<p class="text-sm">Salin seluruh konfigurasi bobot &amp; target bulan <strong>' + U.esc(U.formatMonthId(prevM)) + '</strong> ke <strong>' + U.esc(U.formatMonthId(periodMonth)) + '</strong> untuk karyawan yang belum memiliki target?</p>' +
              '<p class="text-xs text-muted mt-2">Target karyawan yang sudah diisi pada bulan ini tidak akan ditimpa.</p>',
            footerHtml:
              '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
              '<button type="button" id="btn-confirm-copy" class="btn btn-primary">Ya, Salin sekarang</button>',
            onMount: function (modalEl) {
              modalEl.querySelector('#btn-confirm-copy').addEventListener('click', async function (e) {
                const btn = e.currentTarget;
                btn.disabled = true;
                btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyalin...';
                const res = await NS.api.call('admin.targets.copyPrevious', { periodMonth: periodMonth });
                NS.app.closeModal();
                if (!res.ok) {
                  NS.app.toast(res.error, 'error');
                  return;
                }
                NS.app.toast(res.data.message, 'success');
                loadTargetsForSelectedUser();
              });
            },
          });
        });

        container.querySelectorAll('.tgt-chk').forEach(function (chk) {
          chk.addEventListener('change', function () {
            const idx = Number(chk.getAttribute('data-idx'));
            draftRows[idx].enabled = chk.checked;
            paint();
          });
        });

        container.querySelectorAll('.tgt-field').forEach(function (inp) {
          inp.addEventListener('input', function () {
            const idx = Number(inp.getAttribute('data-idx'));
            const field = inp.getAttribute('data-field');
            draftRows[idx][field] = inp.value;
            updateValidationBar();
          });
        });

        container.querySelector('#btn-save-targets').addEventListener('click', async function (e) {
          const btn = e.currentTarget;
          const items = draftRows
            .filter(function (r) { return r.enabled; })
            .map(function (r) {
              return {
                kpi_id: r.kpi_id,
                target_daily: Number(r.target_daily),
                target_weekly: Number(r.target_weekly),
                target_monthly: Number(r.target_monthly),
              };
            });

          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyimpan...';

          const res = await NS.api.call('admin.targets.save', {
            periodMonth: periodMonth,
            userId: selectedUserId,
            items: items,
          });
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Simpan target KPI';
            NS.app.toast(res.error, 'error');
            return;
          }
          btn.textContent = 'Simpan target KPI';
          NS.app.toast(res.data.message, 'success');
          updateValidationBar();
        });

        updateValidationBar();
      }
    }

    loadInitial();
  }

  NS.viewsAdmin = {
    renderUsersManagement: renderUsersManagement,
    renderKpiAndTargetSetup: renderKpiAndTargetSetup,
  };
})(window);
