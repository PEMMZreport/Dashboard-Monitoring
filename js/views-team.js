/**
 * Layar 5 & 7 (Dashboard Monitoring Tim & Report Per Sales — SPV & Sales Manager)
 *   - Menampilkan Service In / Out dengan Stok Terakhir di dalam kurung: In X · Out Y (Stok: Z)
 *   - Menampilkan Daftar Komplain & Nomor SRO pada Daily, Weekly, dan Monthly
 *   - Fitur khusus SPV: Modal "Atur Stok Awal Service" untuk Sales bawahannya
 * Layar 6 (Inbox Approval Backdate — termasuk detail Service In/Out & Komplain/SRO)
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  function openMemberDetailModal(member, periodLabel) {
    const U = NS.utils;
    const ops = member.service_ops || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0, complaints: [] };
    const uRange = member.user_date_range;
    const rangeText = uRange
      ? (uRange.start === uRange.end ? U.formatDayDateId(uRange.start) : U.formatDateId(uRange.start) + ' – ' + U.formatDateId(uRange.end))
      : '-';

    const rowsHtml = !member.kpis.length
      ? '<p class="text-sm text-muted">Belum ada target KPI yang diatur untuk bulan ini.</p>'
      : '<div class="kpi-list">' +
          member.kpis.map(function (k) {
            const width = Math.min(100, Math.max(0, k.achievement_pct));
            const exceed = k.achievement_pct >= 100;
            return (
              '<div class="kpi-item-card">' +
                '<div class="kpi-item-top">' +
                  '<span class="kpi-item-name">' + U.esc(k.kpi_name) + '</span>' +
                  '<span class="kpi-pct tabular' + (exceed ? ' exceed' : '') + '">' + U.esc(U.formatPercent(k.achievement_pct)) + '</span>' +
                '</div>' +
                '<div class="kpi-item-numbers">' +
                  '<span class="tabular"><strong>' + U.esc(U.formatKpiValue(k.actual, k.unit_type, k.unit_label)) + '</strong> / Target ' + U.esc(U.formatKpiValue(k.target, k.unit_type, k.unit_label)) + '</span>' +
                '</div>' +
                '<div class="progress-track"><div class="progress-fill' + (exceed ? ' exceed' : '') + '" style="width:' + width + '%"></div></div>' +
              '</div>'
            );
          }).join('') +
        '</div>';

    const opsDetailHtml =
      '<div class="card mt-3" style="background:var(--bg-page)">' +
        '<div class="flex-between mb-2">' +
          '<strong class="text-sm">Info Service &amp; Komplain (Tidak Mengubah Skor)</strong>' +
          '<span class="badge badge-neutral tabular">Stok Awal: ' + ops.initial_stock + '</span>' +
        '</div>' +
        '<p class="text-sm tabular" style="margin:0 0 8px">Service In: <strong>' + ops.service_in + '</strong> &bull; Service Out: <strong>' + ops.service_out + '</strong> &bull; <strong style="color:var(--primary)">(Stok: ' + ops.ending_stock + ')</strong></p>' +
        (!ops.complaints.length
          ? '<p class="text-xs text-muted" style="margin:0">Tidak ada komplain pada periode ini.</p>'
          : '<ul style="margin:0;padding-left:18px;font-size:12.5px">' +
              ops.complaints.map(function (c) {
                return '<li>' + U.esc(c.description) + ' — <strong>SRO: ' + U.esc(c.sro_no) + '</strong> (' + U.formatDateId(c.entry_date) + ')</li>';
              }).join('') +
            '</ul>') +
      '</div>';

    NS.app.openModal({
      title: 'Rincian KPI & Operasional — ' + member.name,
      bodyHtml:
        '<div class="flex-between mb-3">' +
          '<div class="flex-gap">' +
            '<span class="badge badge-neutral">' + U.esc(U.roleLabel(member.role)) + '</span>' +
            U.salesTypeBadge(member.sales_type) +
            U.statusColorBadge(member.status_color) +
          '</div>' +
          '<strong class="tabular" style="font-size:20px;color:var(--primary)">' + U.esc(U.formatPercent(member.total_score)) + '</strong>' +
        '</div>' +
        '<p class="text-xs text-muted mb-3">' +
          U.esc(periodLabel) + ' (' + U.esc(rangeText) + ') &bull; Hari terinput: <strong>' + member.submitted_days_count + ' / ' + member.expected_work_days + ' hari</strong> &bull; SPV: ' + U.esc(member.spv_name) +
        '</p>' +
        rowsHtml +
        opsDetailHtml,
      footerHtml: '<button type="button" class="btn btn-primary" data-close-modal>Tutup</button>',
    });
  }

  /* Modal Pengaturan Stok Awal Service (Diisi oleh SPV) */
  async function openInitialServiceStockModal(onSaved) {
    const U = NS.utils;
    NS.app.openModal({
      title: 'Atur Stok Awal Service',
      bodyHtml: '<div class="skeleton" style="height:180px"></div>',
      footerHtml: '<button type="button" class="btn btn-secondary" data-close-modal>Tutup</button>',
    });

    const res = await NS.api.call('spv.serviceStock.list', {});
    if (!res.ok) {
      NS.app.openModal({
        title: 'Atur Stok Awal Service',
        bodyHtml: '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div></div>',
        footerHtml: '<button type="button" class="btn btn-secondary" data-close-modal>Tutup</button>',
      });
      return;
    }

    const items = res.data.items || [];
    const rowsHtml = items.map(function (it) {
      return (
        '<tr>' +
          '<td><strong>' + U.esc(it.name) + '</strong><div class="mt-2"><span class="badge badge-neutral">' + U.esc(U.roleLabel(it.role)) + '</span> ' + U.salesTypeBadge(it.sales_type) + '</div></td>' +
          '<td><input type="number" min="0" step="1" class="input tabular stk-init-input" data-uid="' + U.esc(it.user_id) + '" data-in="' + it.total_service_in + '" data-out="' + it.total_service_out + '" value="' + U.esc(it.initial_service_stock) + '" style="max-width:110px" /></td>' +
          '<td class="tabular text-xs">+' + it.total_service_in + ' / -' + it.total_service_out + '</td>' +
          '<td class="tabular font-bold" id="stk-cur-' + U.esc(it.user_id) + '" style="color:var(--primary)">(' + it.current_stock + ')</td>' +
        '</tr>'
      );
    }).join('');

    NS.app.openModal({
      title: 'Atur Stok Awal Service (SPV)',
      bodyHtml:
        '<p class="text-sm text-muted mb-3">Masukkan saldo <strong>Stok Awal Service</strong> yang sudah ada sebelumnya. Rumus otomatis: <code>Stok Terakhir = Stok Awal + Service In - Service Out</code>.</p>' +
        '<div id="stk-modal-err"></div>' +
        '<div class="table-wrap">' +
          '<table class="table">' +
            '<thead><tr><th>Nama</th><th>Stok Awal</th><th>Mutasi In/Out</th><th>Stok Saat Ini</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
        '<button type="button" id="btn-save-init-stock" class="btn btn-primary">Simpan Stok Awal</button>',
      onMount: function (modalEl) {
        modalEl.querySelectorAll('.stk-init-input').forEach(function (inp) {
          inp.addEventListener('input', function () {
            const uid = inp.getAttribute('data-uid');
            const totIn = Number(inp.getAttribute('data-in') || 0);
            const totOut = Number(inp.getAttribute('data-out') || 0);
            const initVal = Number(inp.value || 0);
            const curCell = modalEl.querySelector('#stk-cur-' + uid);
            if (curCell) {
              const cur = (isNaN(initVal) ? 0 : initVal) + totIn - totOut;
              curCell.textContent = '(' + cur + ')';
              curCell.style.color = cur < 0 ? 'var(--red-text)' : 'var(--primary)';
            }
          });
        });

        modalEl.querySelector('#btn-save-init-stock').addEventListener('click', async function (e) {
          const btn = e.currentTarget;
          const errBox = modalEl.querySelector('#stk-modal-err');
          errBox.innerHTML = '';
          const payloadItems = [];
          let invalid = false;

          modalEl.querySelectorAll('.stk-init-input').forEach(function (inp) {
            const v = Number(inp.value);
            if (inp.value === '' || isNaN(v) || v < 0) invalid = true;
            payloadItems.push({ user_id: inp.getAttribute('data-uid'), initial_service_stock: v });
          });

          if (invalid) {
            errBox.innerHTML = '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">Stok Awal harus berupa angka 0 atau lebih.</p></div></div>';
            return;
          }

          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyimpan...';
          const saveRes = await NS.api.call('spv.serviceStock.save', { items: payloadItems });
          if (!saveRes.ok) {
            btn.disabled = false;
            btn.textContent = 'Simpan Stok Awal';
            errBox.innerHTML = '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(saveRes.error) + '</p></div></div>';
            return;
          }
          NS.app.closeModal();
          NS.app.toast(saveRes.data.message, 'success');
          if (onSaved) onSaved();
        });
      },
    });
  }

  /* =========================================================================
   * LAYAR 5 & 7: DASHBOARD MONITORING TIM & REPORT PER SALES (SPV & MANAGER)
   * ========================================================================= */
  function renderTeamDashboard(container, state) {
    const U = NS.utils;
    const E = NS.engine;
    const isManager = state.user.role === 'MANAGER';
    let period = state.period || 'monthly';
    let refDate = state.refDate || state.todayWib;
    let periodMonth = state.periodMonth || state.todayWib.slice(0, 7);
    let salesType = 'ALL';
    let spvId = '';
    let selectedUserId = '';
    let searchQuery = '';
    let lastData = null;

    function skeleton() {
      container.innerHTML =
        '<div class="grid-4 mb-4">' +
          '<div class="skeleton" style="height:88px"></div>'.repeat(4) +
        '</div>' +
        '<div class="skeleton" style="height:280px"></div>';
    }

    async function load() {
      skeleton();
      const res = await NS.api.call('dashboard.get', {
        period: period,
        periodMonth: periodMonth,
        refDate: refDate,
        salesType: salesType,
        spvId: spvId,
        userId: selectedUserId,
      });

      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div>' +
          '<button type="button" id="btn-retry-team" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-team').addEventListener('click', load);
        return;
      }

      lastData = res.data;
      if (NS.app.updatePendingBadge) NS.app.updatePendingBadge(res.data.pendingApprovalCount || 0);
      paint(res.data);
    }

    function getFilteredMembers(members) {
      if (!searchQuery.trim()) return members;
      const q = searchQuery.trim().toLowerCase();
      return members.filter(function (m) {
        return m.name.toLowerCase().indexOf(q) !== -1 || m.email.toLowerCase().indexOf(q) !== -1;
      });
    }

    function formatMemberInputStatusPlain(m) {
      if (period === 'daily') {
        if (m.is_holiday_ref_date) return 'Libur (Minggu)';
        return m.has_submitted_ref_date ? 'Sudah input' : 'Belum input';
      }
      return m.submitted_days_count + '/' + m.expected_work_days + ' hari';
    }

    function formatMemberInputStatusBadge(m) {
      if (period === 'daily') {
        if (m.is_holiday_ref_date) return '<span class="badge badge-neutral">Libur (Minggu)</span>';
        return m.has_submitted_ref_date
          ? '<span class="badge badge-green">Sudah input</span>'
          : '<span class="badge badge-red">Belum input</span>';
      }
      const full = m.expected_work_days > 0 && m.submitted_days_count >= m.expected_work_days;
      const cls = full ? 'badge-green' : m.submitted_days_count > 0 ? 'badge-neutral' : 'badge-yellow';
      return '<span class="badge ' + cls + ' tabular">' + m.submitted_days_count + ' / ' + m.expected_work_days + ' hari</span>';
    }

    function formatServiceCellPlain(m) {
      const ops = m.service_ops || { service_in: 0, service_out: 0, ending_stock: 0 };
      return 'In: ' + ops.service_in + ' | Out: ' + ops.service_out + ' (' + ops.ending_stock + ')';
    }

    function doExport(format) {
      if (!lastData) return;
      const members = getFilteredMembers(lastData.members || []);
      const suffix = period === 'monthly' ? periodMonth : refDate;

      if (selectedUserId && members.length === 1) {
        const m = members[0];
        const ops = m.service_ops || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaints: [] };
        const uRange = m.user_date_range || lastData.dateRange;
        const mRangeTxt = uRange.start === uRange.end ? U.formatDateId(uRange.start) : U.formatDateId(uRange.start) + ' - ' + U.formatDateId(uRange.end);
        const headers = ['Nama', 'Role', 'Tipe Sales', 'SPV', 'Periode', 'Rentang Tanggal', 'Kategori / Poin KPI', 'Target', 'Aktual / Keterangan', 'Pencapaian (%)'];
        const rows = m.kpis.map(function (k) {
          return [m.name, U.roleLabel(m.role), m.sales_type, m.spv_name, period.toUpperCase(), mRangeTxt, k.kpi_name, k.target, k.actual, k.achievement_pct];
        });
        rows.push([m.name, U.roleLabel(m.role), m.sales_type, m.spv_name, period.toUpperCase(), mRangeTxt, 'RATA-RATA SKOR KPI', '', '', m.total_score]);
        rows.push([m.name, U.roleLabel(m.role), m.sales_type, m.spv_name, period.toUpperCase(), mRangeTxt, 'SERVICE IN / OUT (STOK)', 'Stok Awal: ' + ops.initial_stock, formatServiceCellPlain(m), '-']);
        (ops.complaints || []).forEach(function (c, idx) {
          rows.push([m.name, U.roleLabel(m.role), m.sales_type, m.spv_name, period.toUpperCase(), c.entry_date, 'KOMPLAIN #' + (idx + 1) + ' (' + c.sro_no + ')', '-', c.description, '-']);
        });

        const safeName = m.name.replace(/\s+/g, '-');
        const fileBase = 'Report-Sales-' + safeName + '-' + period + '-' + suffix;
        if (format === 'excel') {
          U.exportToExcel(fileBase + '.xls', 'Report KPI ' + m.name + ' (' + mRangeTxt + ')', headers, rows);
        } else {
          U.exportToCsv(fileBase + '.csv', headers, rows);
        }
        NS.app.toast('Report ' + m.name + ' berhasil diunduh.', 'success');
        return;
      }

      const inputColTitle = period === 'daily' ? 'Status Input (' + U.formatDateId(lastData.refDate) + ')' : 'Hari Terinput';
      const headers = ['Rank', 'Nama', 'Role', 'Tipe Sales', 'SPV', inputColTitle, 'Rata-rata Skor KPI (%)', 'Status', 'Service In/Out (Stok)', 'Jumlah Komplain', 'Daftar SRO', 'Periode', 'Rentang Tanggal User'];

      const rows = members.map(function (m) {
        const ops = m.service_ops || { complaint_count: 0, complaints: [] };
        const sroList = (ops.complaints || []).map(function (c) { return c.sro_no + ': ' + c.description; }).join('; ');
        const uRange = m.user_date_range || lastData.dateRange;
        const mRangeTxt = uRange.start === uRange.end ? U.formatDateId(uRange.start) : U.formatDateId(uRange.start) + ' - ' + U.formatDateId(uRange.end);
        const statusTxt = m.status_color === 'GREEN' ? 'On Track (>=100%)' : m.status_color === 'YELLOW' ? 'Perlu Perhatian (70-99.9%)' : 'Di Bawah Target (<70%)';
        return [m.rank, m.name, U.roleLabel(m.role), m.sales_type, m.spv_name, formatMemberInputStatusPlain(m), m.total_score, statusTxt, formatServiceCellPlain(m), ops.complaint_count, sroList || '-', period.toUpperCase(), mRangeTxt];
      });

      const fileBase = (isManager ? 'Laporan-Tim-Sales' : 'Laporan-Tim-SPV') + '-' + salesType + '-' + period + '-' + suffix;
      if (format === 'excel') {
        U.exportToExcel(fileBase + '.xls', 'Laporan Performa Tim (' + period.toUpperCase() + ')', headers, rows);
      } else {
        U.exportToCsv(fileBase + '.csv', headers, rows);
      }
      NS.app.toast('Laporan tim berhasil diunduh.', 'success');
    }

    function buildTimeFilterControl(data) {
      const today = data.todayWib;
      if (period === 'daily') {
        const canNext = refDate < today;
        return (
          '<div class="filters-wrap">' +
            '<button type="button" id="btn-team-prev-day" class="btn btn-secondary btn-sm" aria-label="Hari sebelumnya">&larr;</button>' +
            '<input id="inp-team-daily-date" class="filter-select tabular" type="date" max="' + U.esc(today) + '" value="' + U.esc(refDate) + '" aria-label="Pilih tanggal Daily" />' +
            '<button type="button" id="btn-team-next-day" class="btn btn-secondary btn-sm"' + (!canNext ? ' disabled' : '') + ' aria-label="Hari berikutnya">&rarr;</button>' +
            (refDate !== today ? '<button type="button" id="btn-team-today" class="btn btn-ghost btn-sm" style="color:var(--primary)">Hari Ini</button>' : '') +
          '</div>'
        );
      }
      if (period === 'weekly') {
        const curMonday = E.getMondayOfWeek(refDate);
        const todayMonday = E.getMondayOfWeek(today);
        const canNextWeek = curMonday < todayMonday;
        const b2bR = data.b2bWeekRange || data.dateRange;
        const b2cR = data.b2cWeekRange || data.dateRange;
        let weekChipText = '';
        if (salesType === 'B2B') {
          weekChipText = U.formatDateId(b2bR.start) + ' – ' + U.formatDateId(b2bR.end) + ' (B2B Sen–Sab)';
        } else if (salesType === 'B2C') {
          weekChipText = U.formatDateId(b2cR.start) + ' – ' + U.formatDateId(b2cR.end) + ' (B2C Sen–Min)';
        } else {
          weekChipText = 'Minggu ' + U.formatDateId(b2cR.start) + ' – ' + U.formatDateId(b2cR.end) + ' (B2B Sen–Sab · B2C Sen–Min)';
        }
        return (
          '<div class="filters-wrap">' +
            '<button type="button" id="btn-team-prev-week" class="btn btn-secondary btn-sm">&larr; Minggu Lalu</button>' +
            '<span class="badge badge-neutral tabular" style="min-height:36px;padding:0 12px">' + U.esc(weekChipText) + '</span>' +
            '<button type="button" id="btn-team-next-week" class="btn btn-secondary btn-sm"' + (!canNextWeek ? ' disabled' : '') + '>Minggu Berikutnya &rarr;</button>' +
            (curMonday !== todayMonday ? '<button type="button" id="btn-team-this-week" class="btn btn-ghost btn-sm" style="color:var(--primary)">Minggu Ini</button>' : '') +
          '</div>'
        );
      }
      const months = U.getMonthOptions(today.slice(0, 7), 6);
      return (
        '<select id="sel-team-month" class="filter-select" aria-label="Pilih bulan">' +
          months.map(function (m) {
            return '<option value="' + m.value + '"' + (m.value === periodMonth ? ' selected' : '') + '>' + U.esc(m.label) + '</option>';
          }).join('') +
        '</select>'
      );
    }

    function paint(data) {
      const sum = data.teamSummary || { totalMembers: 0, complianceEligibleCount: 0, averageScore: 0, submittedTodayCount: 0, onTrackCount: 0, pendingApprovalCount: 0, serviceOps: null };
      const teamOps = sum.serviceOps || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0, complaints: [] };

      const periodLabel =
        period === 'daily'
          ? 'Daily'
          : period === 'weekly'
            ? (salesType === 'B2B' ? 'Weekly (B2B Senin–Sabtu)' : salesType === 'B2C' ? 'Weekly (B2C Senin–Minggu)' : 'Weekly (B2B Sen–Sab · B2C Sen–Min)')
            : 'Monthly (MTD)';

      const rangeText =
        period === 'daily'
          ? U.formatDayDateId(data.dateRange.start)
          : U.formatDateId(data.dateRange.start) + ' – ' + U.formatDateId(data.dateRange.end);

      const visibleMembers = getFilteredMembers(data.members || []);
      const eligibleDenom = sum.complianceEligibleCount !== undefined ? sum.complianceEligibleCount : sum.totalMembers;
      const complianceTitle = period === 'daily' ? 'Input Tanggal Terpilih' : 'Input Hari Ini';
      const complianceSub =
        period === 'daily'
          ? U.formatDayDateId(refDate) + (eligibleDenom < sum.totalMembers ? ' (B2B libur)' : '')
          : 'Kepatuhan lapor ' + U.formatDateId(data.todayWib);

      const spvQuickBar = !isManager
        ? '<div class="flex-between mb-3">' +
            '<div class="segmented" role="navigation" aria-label="Mode tampilan dashboard SPV">' +
              '<button type="button" class="segmented-btn active">Report Tim &amp; Per Sales</button>' +
              '<button type="button" id="btn-spv-go-personal" class="segmented-btn">KPI Pribadi Saya</button>' +
            '</div>' +
            '<div class="flex-gap">' +
              '<button type="button" id="btn-spv-init-stock" class="btn btn-secondary btn-sm">' + U.ICONS.sliders + ' Atur Stok Awal Service</button>' +
              (data.myPerformance && !data.myPerformance.is_holiday_today && !data.myPerformance.has_submitted_today
                ? '<button type="button" id="btn-spv-quick-input" class="btn btn-primary btn-sm">+ Input KPI Pribadi</button>'
                : '') +
            '</div>' +
          '</div>'
        : '';

      const summaryHtml =
        '<div class="grid-4 mb-4">' +
          '<div class="stat-card"><div class="stat-label">' + (selectedUserId ? 'Skor KPI Sales Terpilih' : 'Rata-rata Skor Tim') + '</div><div class="stat-value tabular">' + U.esc(U.formatPercent(sum.averageScore)) + '</div><div class="stat-sub">' + U.esc(rangeText) + '</div></div>' +
          '<div class="stat-card"><div class="stat-label">' + (isManager ? 'Tim On-Track (&ge;100%)' : 'Sales On-Track (&ge;100%)') + '</div><div class="stat-value tabular" style="color:var(--green-text)">' + sum.onTrackCount + ' / ' + sum.totalMembers + '</div><div class="stat-sub">Mencapai atau melampaui target</div></div>' +
          '<div class="stat-card"><div class="stat-label">' + U.esc(complianceTitle) + '</div><div class="stat-value tabular">' + sum.submittedTodayCount + ' / ' + eligibleDenom + '</div><div class="stat-sub">' + U.esc(complianceSub) + '</div></div>' +
          '<div class="stat-card"><div class="stat-label">' + (isManager ? 'Approval SPV Pending' : 'Approval Sales Pending') + '</div><div class="stat-value tabular" style="color:' + (sum.pendingApprovalCount > 0 ? 'var(--yellow-text)' : 'var(--text-primary)') + '">' + sum.pendingApprovalCount + '</div><div class="stat-sub"><button type="button" id="btn-jump-approval" style="color:var(--primary);font-weight:700;padding:0">Buka Inbox Approval &rarr;</button></div></div>' +
        '</div>';

      // Blok Ringkasan Service In/Out (Stok Terakhir dalam kurung) & Daftar Komplain/SRO Tim (Daily, Weekly, Monthly)
      const teamComplaintsListHtml = !teamOps.complaints.length
        ? '<p class="text-xs text-muted" style="margin:0">Tidak ada komplain pada periode ini.</p>'
        : '<div style="display:flex;flex-direction:column;gap:8px;max-height:175px;overflow-y:auto">' +
            teamOps.complaints.map(function (c, idx) {
              return (
                '<div style="padding:8px 10px;background:var(--bg-page);border:1px solid var(--border);border-radius:8px;font-size:12.5px">' +
                  '<div class="flex-between">' +
                    '<span><strong>' + (idx + 1) + '. ' + U.esc(c.description) + '</strong></span>' +
                    '<span class="badge badge-yellow tabular">SRO: ' + U.esc(c.sro_no) + '</span>' +
                  '</div>' +
                  '<div class="text-xs text-muted mt-2">' + U.esc(c.user_name) + ' (' + U.esc(c.sales_type) + ') &bull; ' + U.formatDateId(c.entry_date) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';

      const teamServiceOpsHtml =
        '<section class="grid-2 mb-4">' +
          '<div class="card">' +
            '<div class="flex-between mb-2">' +
              '<span class="text-xs font-bold text-muted">SERVICE IN &amp; SERVICE OUT (INFO — TIDAK MENGUBAH SKOR)</span>' +
              '<span class="badge badge-neutral tabular">Stok Awal: ' + teamOps.initial_stock + '</span>' +
            '</div>' +
            '<div class="tabular font-bold" style="font-size:22px;color:var(--text-primary)">' +
              'In: ' + teamOps.service_in + ' &bull; Out: ' + teamOps.service_out + ' ' +
              '<span style="color:var(--primary)">(Stok: ' + teamOps.ending_stock + ')</span>' +
            '</div>' +
            '<div class="flex-between mt-2">' +
              '<span class="text-xs text-muted">Angka di dalam kurung adalah stok service terakhir s/d akhir periode terpilih.</span>' +
              (!isManager ? '' : '<button type="button" id="btn-mgr-view-stock" class="btn btn-ghost btn-sm" style="min-height:28px;font-size:12px;color:var(--primary)">Lihat Stok Awal</button>') +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="flex-between mb-2">' +
              '<span class="text-xs font-bold text-muted">KOMPLAIN &amp; NOMOR SRO PERIODE INI</span>' +
              '<span class="badge ' + (teamOps.complaint_count > 0 ? 'badge-yellow' : 'badge-green') + ' tabular">' + teamOps.complaint_count + ' Komplain</span>' +
            '</div>' +
            teamComplaintsListHtml +
          '</div>' +
        '</section>';

      const inputColHeader = period === 'daily' ? 'Status Input' : 'Hari Terinput';

      let singleSalesReportHtml = '';
      if (selectedUserId && visibleMembers.length === 1) {
        const focused = visibleMembers[0];
        const fOps = focused.service_ops || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0 };
        const fRange = focused.user_date_range || data.dateRange;
        const fRangeTxt = fRange.start === fRange.end ? U.formatDayDateId(fRange.start) : U.formatDateId(fRange.start) + ' – ' + U.formatDateId(fRange.end);
        singleSalesReportHtml =
          '<div class="card mb-4">' +
            '<div class="card-header">' +
              '<div>' +
                '<div class="flex-gap">' +
                  '<h2 class="card-title">Report Rincian KPI — ' + U.esc(focused.name) + '</h2>' +
                  U.salesTypeBadge(focused.sales_type) +
                  U.statusColorBadge(focused.status_color) +
                '</div>' +
                '<p class="card-subtitle">' + U.esc(periodLabel) + ' (' + U.esc(fRangeTxt) + ') &bull; Service In ' + fOps.service_in + ' / Out ' + fOps.service_out + ' <strong>(Stok: ' + fOps.ending_stock + ')</strong> &bull; ' + fOps.complaint_count + ' Komplain</p>' +
              '</div>' +
              '<button type="button" id="btn-clear-selected-user" class="btn btn-secondary btn-sm">&larr; Tampilkan Semua Sales</button>' +
            '</div>' +
            (!focused.kpis.length
              ? '<p class="text-sm text-muted">Belum ada target KPI untuk bulan ini.</p>'
              : '<div class="kpi-list">' +
                  focused.kpis.map(function (k) {
                    const w = Math.min(100, Math.max(0, k.achievement_pct));
                    const ex = k.achievement_pct >= 100;
                    return (
                      '<div class="kpi-item-card">' +
                        '<div class="kpi-item-top">' +
                          '<span class="kpi-item-name">' + U.esc(k.kpi_name) + '</span>' +
                          '<span class="kpi-pct tabular' + (ex ? ' exceed' : '') + '">' + U.esc(U.formatPercent(k.achievement_pct)) + '</span>' +
                        '</div>' +
                        '<div class="kpi-item-numbers">' +
                          '<span class="tabular"><strong>' + U.esc(U.formatKpiValue(k.actual, k.unit_type, k.unit_label)) + '</strong> / Target ' + U.esc(U.formatKpiValue(k.target, k.unit_type, k.unit_label)) + '</span>' +
                        '</div>' +
                        '<div class="progress-track"><div class="progress-fill' + (ex ? ' exceed' : '') + '" style="width:' + w + '%"></div></div>' +
                      '</div>'
                    );
                  }).join('') +
                '</div>') +
          '</div>';
      }

      let listHtml = '';
      if (!visibleMembers.length) {
        listHtml =
          '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.users + '</div>' +
            '<h3>Tidak ditemukan data anggota tim</h3>' +
            '<p>' + (isManager ? 'Coba ubah filter tipe B2B/B2C, SPV, Sales, atau kata kunci pencarian Anda.' : 'Belum ada Sales yang di-mapping ke akun SPV Anda atau tidak sesuai filter.') + '</p>' +
            '<button type="button" id="btn-reset-filters" class="btn btn-secondary btn-sm">Reset filter</button>' +
          '</div>';
      } else {
        const tableRows = visibleMembers.map(function (m) {
          const rankClass = m.rank === 1 ? 'rank-1' : m.rank === 2 ? 'rank-2' : m.rank === 3 ? 'rank-3' : '';
          const mOps = m.service_ops || { service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0 };
          return (
            '<tr>' +
              '<td><span class="rank-circle ' + rankClass + '">' + m.rank + '</span></td>' +
              '<td><strong>' + U.esc(m.name) + '</strong><div class="text-xs text-muted">' + U.esc(m.email) + '</div></td>' +
              '<td>' + (isManager ? '<span class="badge badge-neutral">' + U.esc(U.roleLabel(m.role)) + '</span> ' : '') + U.salesTypeBadge(m.sales_type) + '</td>' +
              (isManager ? '<td>' + U.esc(m.spv_name) + '</td>' : '') +
              '<td>' + formatMemberInputStatusBadge(m) + '</td>' +
              '<td class="tabular text-sm">In ' + mOps.service_in + ' / Out ' + mOps.service_out + ' <strong style="color:var(--primary)">(' + mOps.ending_stock + ')</strong>' +
                (mOps.complaint_count > 0 ? '<div class="mt-2"><span class="badge badge-yellow">' + mOps.complaint_count + ' Komplain</span></div>' : '') +
              '</td>' +
              '<td class="tabular font-bold" style="font-size:15px">' + U.esc(U.formatPercent(m.total_score)) + '</td>' +
              '<td>' + U.statusColorBadge(m.status_color) + '</td>' +
              '<td><button type="button" class="btn btn-secondary btn-sm btn-member-detail" data-uid="' + U.esc(m.user_id) + '">Rincian</button></td>' +
            '</tr>'
          );
        }).join('');

        const mobileCards = visibleMembers.map(function (m) {
          const rankClass = m.rank === 1 ? 'rank-1' : m.rank === 2 ? 'rank-2' : m.rank === 3 ? 'rank-3' : '';
          const mOps = m.service_ops || { service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0 };
          return (
            '<div class="stack-card">' +
              '<div class="stack-card-head">' +
                '<div class="flex-gap">' +
                  '<span class="rank-circle ' + rankClass + '">' + m.rank + '</span>' +
                  '<div>' +
                    '<strong>' + U.esc(m.name) + '</strong>' +
                    '<div class="stack-card-meta">' +
                      (isManager ? '<span class="badge badge-neutral">' + U.esc(U.roleLabel(m.role)) + '</span>' : '') +
                      U.salesTypeBadge(m.sales_type) +
                      U.statusColorBadge(m.status_color) +
                    '</div>' +
                  '</div>' +
                '</div>' +
                '<strong class="tabular" style="font-size:18px;color:var(--primary)">' + U.esc(U.formatPercent(m.total_score)) + '</strong>' +
              '</div>' +
              '<div class="text-xs tabular mb-2">Service: In ' + mOps.service_in + ' / Out ' + mOps.service_out + ' <strong style="color:var(--primary)">(Stok: ' + mOps.ending_stock + ')</strong> &bull; ' + mOps.complaint_count + ' Komplain</div>' +
              '<div class="flex-between text-xs text-muted">' +
                '<span>' + (isManager ? 'SPV: ' + U.esc(m.spv_name) + ' &bull; ' : '') + formatMemberInputStatusPlain(m) + '</span>' +
                '<button type="button" class="btn btn-secondary btn-sm btn-member-detail" data-uid="' + U.esc(m.user_id) + '">Rincian</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');

        listHtml =
          '<div class="card">' +
            '<div class="card-header">' +
              '<div>' +
                '<h2 class="card-title">' + (isManager ? 'Leaderboard &amp; Report Per Sales' : 'Leaderboard &amp; Report Sales Bawahanku') + '</h2>' +
                '<p class="card-subtitle">' + U.esc(periodLabel) + ' (' + U.esc(rangeText) + ') — Kolom Service menampilkan stok terakhir di dalam kurung</p>' +
              '</div>' +
            '</div>' +
            '<div class="desktop-only table-wrap">' +
              '<table class="table">' +
                '<thead><tr>' +
                  '<th>#</th>' +
                  '<th>Nama</th><th>' + (isManager ? 'Role &amp; Tipe' : 'Tipe Sales') + '</th>' +
                  (isManager ? '<th>SPV</th>' : '') +
                  '<th>' + U.esc(inputColHeader) + '</th>' +
                  '<th>Service In/Out (Stok)</th>' +
                  '<th>Skor KPI</th>' +
                  '<th>Status</th>' +
                  '<th>Detail</th>' +
                '</tr></thead>' +
                '<tbody>' + tableRows + '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="mobile-only">' + mobileCards + '</div>' +
          '</div>';
      }

      const spvFilterHtml = isManager
        ? '<select id="sel-spv-filter" class="filter-select" aria-label="Filter SPV">' +
            '<option value="">Semua SPV</option>' +
            (data.spvOptions || []).map(function (s) {
              return '<option value="' + U.esc(s.user_id) + '"' + (s.user_id === spvId ? ' selected' : '') + '>SPV: ' + U.esc(s.name) + ' (' + U.esc(s.sales_type) + ')</option>';
            }).join('') +
          '</select>'
        : '';

      const memberOptions = data.memberOptions || [];
      const memberFilterHtml =
        '<select id="sel-member-filter" class="filter-select" aria-label="Pilih report per sales">' +
          '<option value="">' + (isManager ? 'Semua Anggota Tim (' + memberOptions.length + ')' : 'Semua Sales Bawahanku (' + memberOptions.length + ')') + '</option>' +
          memberOptions.map(function (m) {
            return '<option value="' + U.esc(m.user_id) + '"' + (m.user_id === selectedUserId ? ' selected' : '') + '>' + U.esc(m.name) + ' (' + U.esc(m.sales_type) + ')</option>';
          }).join('') +
        '</select>';

      const C = NS.charts;
      const analytics = data.analytics || {};
      const teamTrend = analytics.teamTrend || { mode: 'DAILY_SERIES', points: [] };
      const trendSub =
        period === 'monthly'
          ? 'Progres kumulatif (MTD) menuju target bulanan 100%'
          : period === 'weekly'
            ? 'Tren skor harian pada minggu terpilih (hari Minggu B2B libur)'
            : 'Tren skor harian 7 hari terakhir s/d ' + U.formatDateId(refDate);

      let chartsSectionHtml = '';
      if (C && (data.members || []).length > 0) {
        const rightComparisonHtml = isManager && !selectedUserId
          ? (function () {
              const segItems = (analytics.segmentComparison || [])
                .filter(function (s) { return s.memberCount > 0; })
                .map(function (s) {
                  return {
                    label: 'Tim Sales ' + s.segment,
                    sublabel: s.memberCount + ' orang',
                    value: s.avgScore,
                    color: s.segment === 'B2B' ? '#4338ca' : '#0f766e',
                    badgeHtml: U.salesTypeBadge(s.segment),
                  };
                });
              return segItems.length
                ? '<hr class="chart-divider" /><div class="text-xs font-bold text-muted">Perbandingan Rata-rata Skor Segmen</div>' + C.renderHorizontalBarChart(segItems)
                : '';
            })()
          : (function () {
              const memberBars = visibleMembers.slice(0, 6).map(function (m) {
                return {
                  label: m.name,
                  badgeHtml: U.salesTypeBadge(m.sales_type),
                  value: m.total_score,
                  color: m.total_score >= 100 ? '#16a34a' : m.total_score >= 70 ? '#d97706' : '#e11d48',
                };
              });
              return memberBars.length
                ? '<hr class="chart-divider" /><div class="text-xs font-bold text-muted">Perbandingan Skor per Sales</div>' + C.renderHorizontalBarChart(memberBars)
                : '';
            })();

        chartsSectionHtml =
          '<section class="charts-grid charts-grid-2">' +
            '<div class="chart-card">' +
              '<div class="chart-head">' +
                '<div><h2 class="card-title">' + (selectedUserId && visibleMembers[0] ? 'Grafik Tren — ' + U.esc(visibleMembers[0].name) : 'Grafik Tren Performa Tim') + '</h2><p class="card-subtitle">' + U.esc(trendSub) + '</p></div>' +
              '</div>' +
              C.renderTrendLineChart(teamTrend.points, { showSubmitCount: true, ariaLabel: 'Grafik tren skor tim sales' }) +
            '</div>' +
            '<div class="chart-card">' +
              '<div class="chart-head">' +
                '<div><h2 class="card-title">' + (isManager ? 'Distribusi Status &amp; Segmen' : 'Distribusi Status &amp; Perbandingan Sales') + '</h2><p class="card-subtitle">Komposisi status warna dan perbandingan performa</p></div>' +
              '</div>' +
              C.renderStatusDonutChart(analytics.statusDistribution) +
              rightComparisonHtml +
            '</div>' +
          '</section>';
      }

      container.innerHTML =
        spvQuickBar +
        '<div class="toolbar">' +
          '<div class="toolbar-row">' +
            '<div class="segmented" role="tablist" aria-label="Pilih periode">' +
              '<button type="button" class="segmented-btn' + (period === 'daily' ? ' active' : '') + '" data-period="daily">Daily</button>' +
              '<button type="button" class="segmented-btn' + (period === 'weekly' ? ' active' : '') + '" data-period="weekly">Weekly</button>' +
              '<button type="button" class="segmented-btn' + (period === 'monthly' ? ' active' : '') + '" data-period="monthly">Monthly</button>' +
            '</div>' +
            '<div class="filters-wrap">' +
              '<button type="button" id="btn-team-export-xls" class="btn btn-secondary btn-sm">' + U.ICONS.download + ' Export Excel</button>' +
              '<button type="button" id="btn-team-export-csv" class="btn btn-secondary btn-sm">CSV</button>' +
            '</div>' +
          '</div>' +
          '<div class="toolbar-row">' +
            buildTimeFilterControl(data) +
          '</div>' +
          '<div class="toolbar-row">' +
            '<div class="filters-wrap">' +
              '<div class="segmented" role="group" aria-label="Filter tipe sales">' +
                '<button type="button" class="segmented-btn' + (salesType === 'ALL' ? ' active' : '') + '" data-stype="ALL">Semua</button>' +
                '<button type="button" class="segmented-btn' + (salesType === 'B2B' ? ' active' : '') + '" data-stype="B2B">' + (period === 'weekly' ? 'B2B (Sen–Sab)' : 'B2B') + '</button>' +
                '<button type="button" class="segmented-btn' + (salesType === 'B2C' ? ' active' : '') + '" data-stype="B2C">' + (period === 'weekly' ? 'B2C (Sen–Min)' : 'B2C') + '</button>' +
              '</div>' +
              spvFilterHtml +
              memberFilterHtml +
            '</div>' +
            '<input id="inp-search-member" class="input" type="search" value="' + U.esc(searchQuery) + '" placeholder="Cari nama sales..." style="max-width:220px;min-height:40px" />' +
          '</div>' +
        '</div>' +
        summaryHtml +
        (data.salesReport ? NS.charts.renderSalesReport(data.salesReport, rangeText) : '') +
        teamServiceOpsHtml +
        chartsSectionHtml +
        singleSalesReportHtml +
        listHtml;

      const spvPersonalBtn = container.querySelector('#btn-spv-go-personal');
      if (spvPersonalBtn) spvPersonalBtn.addEventListener('click', function () { NS.app.navigate('my-kpi'); });
      const spvQuickInp = container.querySelector('#btn-spv-quick-input');
      if (spvQuickInp) spvQuickInp.addEventListener('click', function () { NS.app.navigate('input'); });
      const spvInitStockBtn = container.querySelector('#btn-spv-init-stock');
      if (spvInitStockBtn) spvInitStockBtn.addEventListener('click', function () { openInitialServiceStockModal(load); });
      const mgrInitStockBtn = container.querySelector('#btn-mgr-view-stock');
      if (mgrInitStockBtn) mgrInitStockBtn.addEventListener('click', function () { openInitialServiceStockModal(load); });

      container.querySelectorAll('[data-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          period = btn.getAttribute('data-period');
          state.period = period;
          load();
        });
      });

      container.querySelectorAll('[data-stype]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          salesType = btn.getAttribute('data-stype');
          selectedUserId = '';
          load();
        });
      });

      const dInp = container.querySelector('#inp-team-daily-date');
      if (dInp) {
        dInp.addEventListener('change', function (e) {
          if (e.target.value && e.target.value <= data.todayWib) {
            refDate = e.target.value;
            state.refDate = refDate;
            load();
          }
        });
      }
      const prevD = container.querySelector('#btn-team-prev-day');
      if (prevD) prevD.addEventListener('click', function () { refDate = U.addDays(refDate, -1); state.refDate = refDate; load(); });
      const nextD = container.querySelector('#btn-team-next-day');
      if (nextD) nextD.addEventListener('click', function () {
        const nxt = U.addDays(refDate, 1);
        if (nxt <= data.todayWib) { refDate = nxt; state.refDate = refDate; load(); }
      });
      const jumpD = container.querySelector('#btn-team-today');
      if (jumpD) jumpD.addEventListener('click', function () { refDate = data.todayWib; state.refDate = refDate; load(); });

      const prevW = container.querySelector('#btn-team-prev-week');
      if (prevW) prevW.addEventListener('click', function () { refDate = U.addDays(E.getMondayOfWeek(refDate), -7); state.refDate = refDate; load(); });
      const nextW = container.querySelector('#btn-team-next-week');
      if (nextW) nextW.addEventListener('click', function () {
        const nxt = U.addDays(E.getMondayOfWeek(refDate), 7);
        refDate = nxt > data.todayWib ? data.todayWib : nxt;
        state.refDate = refDate;
        load();
      });
      const thisW = container.querySelector('#btn-team-this-week');
      if (thisW) thisW.addEventListener('click', function () { refDate = data.todayWib; state.refDate = refDate; load(); });

      const mSel = container.querySelector('#sel-team-month');
      if (mSel) {
        mSel.addEventListener('change', function (e) {
          periodMonth = e.target.value;
          state.periodMonth = periodMonth;
          load();
        });
      }

      const spvSel = container.querySelector('#sel-spv-filter');
      if (spvSel) {
        spvSel.addEventListener('change', function (e) {
          spvId = e.target.value;
          selectedUserId = '';
          load();
        });
      }

      const memSel = container.querySelector('#sel-member-filter');
      if (memSel) {
        memSel.addEventListener('change', function (e) {
          selectedUserId = e.target.value;
          load();
        });
      }

      const clearSelBtn = container.querySelector('#btn-clear-selected-user');
      if (clearSelBtn) {
        clearSelBtn.addEventListener('click', function () {
          selectedUserId = '';
          load();
        });
      }

      container.querySelector('#inp-search-member').addEventListener('input', function (e) {
        searchQuery = e.target.value;
        paint(data);
        const refocus = container.querySelector('#inp-search-member');
        if (refocus) {
          refocus.focus();
          refocus.setSelectionRange(searchQuery.length, searchQuery.length);
        }
      });

      const jumpApp = container.querySelector('#btn-jump-approval');
      if (jumpApp) jumpApp.addEventListener('click', function () { NS.app.navigate('approval'); });

      const resetBtn = container.querySelector('#btn-reset-filters');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          salesType = 'ALL';
          spvId = '';
          selectedUserId = '';
          searchQuery = '';
          load();
        });
      }

      container.querySelector('#btn-team-export-xls').addEventListener('click', function () { doExport('excel'); });
      container.querySelector('#btn-team-export-csv').addEventListener('click', function () { doExport('csv'); });

      container.querySelectorAll('.btn-member-detail').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const uid = btn.getAttribute('data-uid');
          const m = (data.members || []).find(function (x) { return x.user_id === uid; });
          if (m) openMemberDetailModal(m, periodLabel);
        });
      });
    }

    load();
  }

  /* =========================================================================
   * LAYAR 6: INBOX APPROVAL BACKDATE (TERMASUK SERVICE & KOMPLAIN)
   * ========================================================================= */
  function renderApprovalInbox(container, state) {
    const U = NS.utils;
    let tab = 'pending';
    let inboxData = { pending: [], history: [] };

    async function load() {
      container.innerHTML = '<div class="skeleton mb-3" style="height:180px"></div><div class="skeleton" style="height:180px"></div>';
      const res = await NS.api.call('approval.list', {});
      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div>' +
          '<button type="button" id="btn-retry-app" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-app').addEventListener('click', load);
        return;
      }
      inboxData = res.data;
      if (NS.app.updatePendingBadge) NS.app.updatePendingBadge((res.data.pending || []).length);
      paint();
    }

    function openDecisionModal(batch, decision) {
      const isApprove = decision === 'APPROVE';
      NS.app.openModal({
        title: (isApprove ? 'Setujui' : 'Tolak') + ' Pengajuan Backdate',
        bodyHtml:
          '<p class="text-sm mb-3">Pengaju: <strong>' + U.esc(batch.user_name) + '</strong> (' + U.formatDayDateId(batch.entry_date) + ')</p>' +
          '<div class="form-group">' +
            '<label class="form-label" for="decision-note">Catatan atasan ' + (isApprove ? '(opsional)' : '(disarankan agar pengaju paham alasan penolakan)') + '</label>' +
            '<textarea id="decision-note" class="textarea" placeholder="' + (isApprove ? 'Contoh: Sesuai bukti laporan lapangan' : 'Contoh: Mohon periksa kembali nominal omzet') + '"></textarea>' +
          '</div>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
          '<button type="button" id="btn-confirm-decision" class="btn ' + (isApprove ? 'btn-success' : 'btn-danger-outline') + '">' + (isApprove ? 'Ya, Setujui' : 'Ya, Tolak') + '</button>',
        onMount: function (modalEl) {
          modalEl.querySelector('#btn-confirm-decision').addEventListener('click', async function (e) {
            const btn = e.currentTarget;
            const note = modalEl.querySelector('#decision-note').value.trim();
            btn.disabled = true;
            btn.innerHTML = '<span class="spinner spinner-sm"></span> Memproses...';

            const res = await NS.api.call('approval.decide', {
              batchId: batch.batch_id,
              decision: decision,
              note: note,
            });
            if (!res.ok) {
              btn.disabled = false;
              btn.textContent = isApprove ? 'Ya, Setujui' : 'Ya, Tolak';
              NS.app.toast(res.error || 'Gagal memproses persetujuan.', 'error');
              return;
            }
            NS.app.closeModal();
            NS.app.toast(res.data.message, isApprove ? 'success' : 'warning');
            load();
          });
        },
      });
    }

    function paint() {
      const list = tab === 'pending' ? inboxData.pending : inboxData.history;
      const scopeHint =
        state.user.role === 'MANAGER'
          ? 'Menampilkan pengajuan backdate dari para SPV.'
          : 'Menampilkan pengajuan backdate dari Sales yang di-mapping kepada Anda.';

      let cardsHtml = '';
      if (!list.length) {
        cardsHtml =
          '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.checkSquare + '</div>' +
            '<h3>' + (tab === 'pending' ? 'Semua beres!' : 'Belum ada riwayat keputusan') + '</h3>' +
            '<p>' + (tab === 'pending' ? 'Tidak ada pengajuan backdate yang menunggu persetujuan saat ini.' : 'Keputusan Approve atau Reject yang Anda proses akan tercatat di sini.') + '</p>' +
          '</div>';
      } else {
        cardsHtml = list.map(function (b) {
          const cmps = Array.isArray(b.complaints) ? b.complaints : [];
          const gpEntries = Object.entries(U.GP_CATEGORIES).filter(function ([key]) {
            return b.gpByCategory && Number.isFinite(b.gpByCategory[key]);
          });
          const tableRows = b.items.map(function (it) {
            const prevTxt =
              it.previous_value !== null && it.previous_value !== undefined
                ? U.formatKpiValue(it.previous_value, it.unit_type, it.unit_label)
                : '<span class="text-muted">Belum ada</span>';
            return (
              '<tr>' +
                '<td>' + U.esc(it.kpi_name) + '</td>' +
                (tab === 'pending' ? '<td class="tabular" style="text-align:right">' + prevTxt + '</td>' : '') +
                '<td class="tabular font-bold" style="text-align:right">' + U.esc(U.formatKpiValue(it.actual_value, it.unit_type, it.unit_label)) + '</td>' +
              '</tr>'
            );
          }).join('');

          const opsBoxHtml =
            '<div class="mt-3" style="padding:10px 12px;background:var(--bg-page);border-radius:8px;border:1px solid var(--border);font-size:12.5px">' +
              '<div class="flex-between">' +
                '<span><strong>Service Diajukan:</strong> In ' + Number(b.service_in || 0) + ' &bull; Out ' + Number(b.service_out || 0) + '</span>' +
                '<span class="badge badge-neutral">' + cmps.length + ' Komplain</span>' +
              '</div>' +
              (cmps.length
                ? '<ul style="margin:6px 0 0;padding-left:18px">' +
                    cmps.map(function (c) {
                      return '<li>' + U.esc(c.description) + ' — <strong>SRO: ' + U.esc(c.sro_no) + '</strong></li>';
                    }).join('') +
                  '</ul>'
                : '') +
              (gpEntries.length
                ? '<div class="mt-2"><strong>GP Diajukan</strong><ul style="margin:6px 0 0;padding-left:18px">' +
                    gpEntries.map(function ([key, label]) {
                      return '<li>' + U.esc(label) + ' &middot; ' + U.esc(U.formatCurrency(b.gpByCategory[key])) + '</li>';
                    }).join('') +
                  '</ul></div>'
                : '') +
            '</div>';

          return (
            '<div class="card mb-3">' +
              '<div class="flex-between mb-2">' +
                '<div>' +
                  '<strong>' + U.esc(b.user_name) + '</strong> ' +
                  '<span class="badge badge-neutral">' + U.esc(U.roleLabel(b.user_role)) + '</span> ' +
                  U.salesTypeBadge(b.sales_type) +
                  '<div class="text-xs text-muted mt-2">Tanggal Backdate: <strong>' + U.formatDayDateId(b.entry_date) + '</strong></div>' +
                '</div>' +
                U.approvalStatusBadge(b.status) +
              '</div>' +
              '<div class="reason-box"><strong>Alasan pengajuan:</strong> ' + U.esc(b.reason || '-') + '</div>' +
              '<div class="table-wrap">' +
                '<table class="table">' +
                  '<thead><tr><th>Poin KPI</th>' + (tab === 'pending' ? '<th style="text-align:right">Nilai Sebelumnya</th>' : '') + '<th style="text-align:right">Nilai Diajukan</th></tr></thead>' +
                  '<tbody>' + tableRows + '</tbody>' +
                '</table>' +
              '</div>' +
              opsBoxHtml +
              (b.approver_note ? '<p class="text-xs text-muted mt-2"><strong>Catatan:</strong> ' + U.esc(b.approver_note) + '</p>' : '') +
              (tab === 'pending'
                ? '<div class="flex-gap mt-3" style="justify-content:flex-end">' +
                    '<button type="button" class="btn btn-danger-outline btn-sm btn-reject" data-bid="' + U.esc(b.batch_id) + '">Tolak</button>' +
                    '<button type="button" class="btn btn-success btn-sm btn-approve" data-bid="' + U.esc(b.batch_id) + '">Setujui</button>' +
                  '</div>'
                : '') +
            '</div>'
          );
        }).join('');
      }

      container.innerHTML =
        '<div class="toolbar">' +
          '<div class="toolbar-row">' +
            '<div class="segmented" role="tablist">' +
              '<button type="button" class="segmented-btn' + (tab === 'pending' ? ' active' : '') + '" data-tab="pending">Menunggu (' + inboxData.pending.length + ')</button>' +
              '<button type="button" class="segmented-btn' + (tab === 'history' ? ' active' : '') + '" data-tab="history">Riwayat Keputusan (' + inboxData.history.length + ')</button>' +
            '</div>' +
            '<span class="text-xs text-muted">' + U.esc(scopeHint) + '</span>' +
          '</div>' +
        '</div>' +
        cardsHtml;

      container.querySelectorAll('[data-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          tab = btn.getAttribute('data-tab');
          paint();
        });
      });

      container.querySelectorAll('.btn-approve').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const b = inboxData.pending.find(function (x) { return x.batch_id === btn.getAttribute('data-bid'); });
          if (b) openDecisionModal(b, 'APPROVE');
        });
      });

      container.querySelectorAll('.btn-reject').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const b = inboxData.pending.find(function (x) { return x.batch_id === btn.getAttribute('data-bid'); });
          if (b) openDecisionModal(b, 'REJECT');
        });
      });
    }

    load();
  }

  NS.viewsTeam = {
    renderTeamDashboard: renderTeamDashboard,
    renderApprovalInbox: renderApprovalInbox,
  };
})(window);
