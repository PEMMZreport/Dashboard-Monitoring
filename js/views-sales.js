/**
 * Layar 2 (Dashboard Pribadi Sales/SPV + Service In/Out (Stok) & Daftar Komplain/SRO di Daily/Weekly/Monthly),
 * Layar 3 (Form Input KPI + Service In/Out + Multi-Komplain & Nomor SRO),
 * Layar 4 (Riwayat Input & Status Backdate termasuk Service & Komplain)
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  /* =========================================================================
   * LAYAR 2: DASHBOARD PRIBADI (SALES & SPV)
   * ========================================================================= */
  function renderPersonalDashboard(container, state) {
    const U = NS.utils;
    const E = NS.engine;
    let period = state.period || 'monthly';
    let refDate = state.refDate || state.todayWib;
    let periodMonth = state.periodMonth || state.todayWib.slice(0, 7);
    let lastData = null;

    function skeleton() {
      container.innerHTML =
        '<div class="skeleton mb-4" style="height:128px;border-radius:16px"></div>' +
        '<div class="kpi-list">' +
          '<div class="skeleton" style="height:96px"></div>' +
          '<div class="skeleton" style="height:96px"></div>' +
          '<div class="skeleton" style="height:96px"></div>' +
        '</div>';
    }

    async function load() {
      skeleton();
      const res = await NS.api.call('dashboard.get', {
        period: period,
        periodMonth: periodMonth,
        refDate: refDate,
      });

      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error" role="alert">' +
            '<div class="banner-content"><div><p class="banner-title">Gagal memuat dashboard</p><p class="banner-desc">' + U.esc(res.error) + '</p></div></div>' +
            '<button type="button" id="btn-retry-dash" class="btn btn-secondary btn-sm">Coba lagi</button>' +
          '</div>';
        container.querySelector('#btn-retry-dash').addEventListener('click', load);
        return;
      }

      lastData = res.data;
      if (NS.app.updatePendingBadge) NS.app.updatePendingBadge(res.data.pendingApprovalCount || 0);
      paint(res.data);
    }

    function doExport(format) {
      if (!lastData || !lastData.myPerformance) return;
      const perf = lastData.myPerformance;
      const ops = perf.service_ops || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaints: [] };
      const uRange = perf.user_date_range || lastData.dateRange;
      const rangeLabel =
        uRange.start === uRange.end
          ? U.formatDateId(uRange.start)
          : U.formatDateId(uRange.start) + ' - ' + U.formatDateId(uRange.end);

      const headers = ['Nama', 'Role', 'Tipe Sales', 'Periode', 'Rentang Tanggal', 'Kategori / Poin KPI', 'Target', 'Aktual / Keterangan', 'Pencapaian (%)'];
      const rows = perf.kpis.map(function (k) {
        return [perf.name, U.roleLabel(perf.role), perf.sales_type, period.toUpperCase(), rangeLabel, k.kpi_name, k.target, k.actual, k.achievement_pct];
      });
      rows.push([perf.name, U.roleLabel(perf.role), perf.sales_type, period.toUpperCase(), rangeLabel, 'RATA-RATA SKOR KPI', '', '', perf.total_score]);
      rows.push([perf.name, U.roleLabel(perf.role), perf.sales_type, period.toUpperCase(), rangeLabel, 'INFO SERVICE IN / OUT (STOK)', 'Stok Awal: ' + ops.initial_stock, 'In: ' + ops.service_in + ' | Out: ' + ops.service_out + ' (Stok: ' + ops.ending_stock + ')', '-']);
      if (ops.complaints && ops.complaints.length) {
        ops.complaints.forEach(function (c, idx) {
          rows.push([perf.name, U.roleLabel(perf.role), perf.sales_type, period.toUpperCase(), c.entry_date, 'KOMPLAIN #' + (idx + 1) + ' (' + c.sro_no + ')', '-', c.description, '-']);
        });
      }

      const safeName = perf.name.replace(/\s+/g, '-');
      const fileBase = 'KPI-Pribadi-' + safeName + '-' + period + '-' + (period === 'monthly' ? periodMonth : refDate);
      if (format === 'excel') {
        U.exportToExcel(fileBase + '.xls', 'Laporan KPI Pribadi - ' + perf.name + ' (' + rangeLabel + ')', headers, rows);
      } else {
        U.exportToCsv(fileBase + '.csv', headers, rows);
      }
      NS.app.toast('Laporan pribadi berhasil diunduh.', 'success');
    }

    function buildDateControlHtml(data, perf) {
      const today = data.todayWib;
      if (period === 'daily') {
        const canNext = refDate < today;
        return (
          '<div class="filters-wrap">' +
            '<button type="button" id="btn-prev-day" class="btn btn-secondary btn-sm" aria-label="Hari sebelumnya">&larr;</button>' +
            '<input id="inp-daily-date" class="filter-select tabular" type="date" max="' + U.esc(today) + '" value="' + U.esc(refDate) + '" aria-label="Pilih tanggal Daily" />' +
            '<button type="button" id="btn-next-day" class="btn btn-secondary btn-sm"' + (!canNext ? ' disabled' : '') + ' aria-label="Hari berikutnya">&rarr;</button>' +
            (refDate !== today ? '<button type="button" id="btn-jump-today" class="btn btn-ghost btn-sm" style="color:var(--primary)">Hari Ini</button>' : '') +
          '</div>'
        );
      }
      if (period === 'weekly') {
        const curMonday = E.getMondayOfWeek(refDate);
        const todayMonday = E.getMondayOfWeek(today);
        const canNextWeek = curMonday < todayMonday;
        const uRange = perf.user_date_range || data.dateRange;
        const ruleNote = perf.sales_type === 'B2B' ? 'Sen–Sab' : 'Sen–Min';
        return (
          '<div class="filters-wrap">' +
            '<button type="button" id="btn-prev-week" class="btn btn-secondary btn-sm">&larr; Minggu Lalu</button>' +
            '<span class="badge badge-neutral tabular" style="min-height:36px;padding:0 12px">' +
              U.formatDateId(uRange.start) + ' – ' + U.formatDateId(uRange.end) + ' (' + ruleNote + ')' +
            '</span>' +
            '<button type="button" id="btn-next-week" class="btn btn-secondary btn-sm"' + (!canNextWeek ? ' disabled' : '') + '>Minggu Berikutnya &rarr;</button>' +
            (curMonday !== todayMonday ? '<button type="button" id="btn-this-week" class="btn btn-ghost btn-sm" style="color:var(--primary)">Minggu Ini</button>' : '') +
          '</div>'
        );
      }
      const months = U.getMonthOptions(today.slice(0, 7), 6);
      return (
        '<select id="sel-month" class="filter-select" aria-label="Pilih bulan">' +
          months.map(function (m) {
            return '<option value="' + m.value + '"' + (m.value === periodMonth ? ' selected' : '') + '>' + U.esc(m.label) + '</option>';
          }).join('') +
        '</select>'
      );
    }

    function paint(data) {
      const perf = data.myPerformance;
      const ops = perf.service_ops || { initial_stock: 0, service_in: 0, service_out: 0, ending_stock: 0, complaint_count: 0, complaints: [] };
      const uRange = perf.user_date_range || data.dateRange;
      const weekRuleLabel = perf.sales_type === 'B2B' ? 'WEEKLY (SENIN–SABTU)' : 'WEEKLY (SENIN–MINGGU)';
      const periodLabel = period === 'daily' ? 'DAILY' : period === 'weekly' ? weekRuleLabel : 'MONTHLY (MTD)';
      const rangeText =
        period === 'daily'
          ? U.formatDayDateId(uRange.start)
          : U.formatDateId(uRange.start) + ' – ' + U.formatDateId(uRange.end);

      let reminderHtml = '';
      if (period === 'daily' && perf.is_holiday_ref_date) {
        reminderHtml =
          '<div class="banner banner-info">' +
            '<div class="banner-content">' +
              U.ICONS.calendar +
              '<div>' +
                '<p class="banner-title">Hari Minggu (' + U.formatDateId(refDate) + ') — Jadwal Libur Sales B2B</p>' +
                '<p class="banner-desc">Tim B2B beroperasi Senin s/d Sabtu. Pilih tanggal hari kerja untuk melihat pencapaian harian.</p>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else if (!perf.is_holiday_today && !perf.has_submitted_today) {
        reminderHtml =
          '<div class="banner banner-warning">' +
            '<div class="banner-content">' +
              U.ICONS.alert +
              '<div>' +
                '<p class="banner-title">Belum ada input pencapaian hari ini (' + U.formatDateId(data.todayWib) + ')</p>' +
                '<p class="banner-desc">Input harian langsung dihitung sah setelah Anda simpan.</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" id="btn-cta-input-today" class="btn btn-primary btn-sm">+ Input pencapaian hari ini</button>' +
          '</div>';
      }

      // Kartu Info Operasional: Service In/Out (Stok Terakhir dalam kurung) & Daftar Komplain/SRO
      const complaintsListHtml = !ops.complaints.length
        ? '<p class="text-xs text-muted" style="margin:0">Tidak ada komplain pada periode ini.</p>'
        : '<div style="display:flex;flex-direction:column;gap:8px;max-height:180px;overflow-y:auto">' +
            ops.complaints.map(function (c, i) {
              return (
                '<div style="padding:8px 10px;background:var(--bg-page);border:1px solid var(--border);border-radius:8px;font-size:13px">' +
                  '<div class="flex-between">' +
                    '<strong>' + (i + 1) + '. ' + U.esc(c.description) + '</strong>' +
                    '<span class="badge badge-yellow tabular">SRO: ' + U.esc(c.sro_no) + '</span>' +
                  '</div>' +
                  '<div class="text-xs text-muted mt-2">' + U.formatDateId(c.entry_date) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';

      const serviceOpsSectionHtml =
        '<section class="grid-2 mb-4">' +
          '<div class="card">' +
            '<div class="flex-between mb-2">' +
              '<span class="text-xs font-bold text-muted">INFO SERVICE IN &amp; OUT (TIDAK MENGUBAH SKOR)</span>' +
              '<span class="badge badge-neutral tabular">Stok Awal: ' + ops.initial_stock + '</span>' +
            '</div>' +
            '<div class="tabular font-bold" style="font-size:20px;color:var(--text-primary)">' +
              'In: ' + ops.service_in + ' &bull; Out: ' + ops.service_out + ' ' +
              '<span style="color:var(--primary)">(Stok: ' + ops.ending_stock + ')</span>' +
            '</div>' +
            '<p class="text-xs text-muted mt-2" style="margin-bottom:0">Angka dalam kurung adalah stok service terakhir s/d akhir periode ini.</p>' +
          '</div>' +
          '<div class="card">' +
            '<div class="flex-between mb-2">' +
              '<span class="text-xs font-bold text-muted">DAFTAR KOMPLAIN &amp; NOMOR SRO</span>' +
              '<span class="badge ' + (ops.complaint_count > 0 ? 'badge-yellow' : 'badge-green') + ' tabular">' + ops.complaint_count + ' Komplain</span>' +
            '</div>' +
            complaintsListHtml +
          '</div>' +
        '</section>';

      let kpiSectionHtml = '';
      if (!perf.has_targets) {
        kpiSectionHtml =
          '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.sliders + '</div>' +
            '<h3>Target KPI belum diatur</h3>' +
            '<p>Target KPI Anda untuk bulan <strong>' + U.esc(U.formatMonthId(data.periodMonth)) + '</strong> belum diatur oleh Sales Manager.</p>' +
          '</div>';
      } else {
        kpiSectionHtml =
          '<div class="kpi-list">' +
            perf.kpis.map(function (k) {
              const width = Math.min(100, Math.max(0, k.achievement_pct));
              const exceed = k.achievement_pct >= 100;
              return (
                '<div class="kpi-item-card">' +
                  '<div class="kpi-item-top">' +
                    '<span class="kpi-item-name">' + U.esc(k.kpi_name) + '</span>' +
                    '<span class="kpi-pct tabular' + (exceed ? ' exceed' : '') + '">' + U.esc(U.formatPercent(k.achievement_pct)) + '</span>' +
                  '</div>' +
                  '<div class="kpi-item-numbers">' +
                    '<div>' +
                      '<span class="kpi-actual tabular">' + U.esc(U.formatKpiValue(k.actual, k.unit_type, k.unit_label)) + '</span> ' +
                      '<span class="kpi-target tabular">/ Target ' + U.esc(U.formatKpiValue(k.target, k.unit_type, k.unit_label)) + '</span>' +
                    '</div>' +
                  '</div>' +
                  '<div class="progress-track" aria-hidden="true">' +
                    '<div class="progress-fill' + (exceed ? ' exceed' : '') + '" style="width:' + width + '%"></div>' +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>';
      }

      const C = NS.charts;
      const trendData = data.analytics && data.analytics.personalTrend ? data.analytics.personalTrend : null;
      const trendSubtitle =
        period === 'monthly'
          ? 'Progres kumulatif MTD terhadap target bulanan (%)'
          : period === 'weekly'
            ? 'Tren skor harian pada minggu terpilih (' + (perf.sales_type === 'B2B' ? 'Senin–Sabtu' : 'Senin–Minggu') + ')'
            : 'Tren skor harian 7 hari terakhir s/d ' + U.formatDateId(refDate);

      const personalChartsHtml =
        perf.has_targets && C
          ? '<section class="charts-grid charts-grid-equal">' +
              '<div class="chart-card">' +
                '<div class="chart-head">' +
                  '<div><h2 class="card-title">Grafik Tren Performa Saya</h2><p class="card-subtitle">' + U.esc(trendSubtitle) + '</p></div>' +
                '</div>' +
                C.renderTrendLineChart(trendData ? trendData.points : [], { ariaLabel: 'Grafik tren skor KPI pribadi' }) +
              '</div>' +
              '<div class="chart-card">' +
                '<div class="chart-head">' +
                  '<div><h2 class="card-title">Analisis per Poin KPI</h2><p class="card-subtitle">Perbandingan capaian tiap KPI (rata-rata setara tanpa bobot)</p></div>' +
                '</div>' +
                C.renderHorizontalBarChart(
                  perf.kpis.map(function (k) {
                    return {
                      label: k.kpi_name,
                      value: k.achievement_pct,
                      color: k.achievement_pct >= 100 ? '#16a34a' : '#b11e24',
                    };
                  })
                ) +
              '</div>' +
            '</section>'
          : '';

      const inputStatusMeta =
        period === 'daily'
          ? (perf.is_holiday_ref_date ? 'Status: Libur Minggu' : perf.has_submitted_ref_date ? 'Status: Sudah input' : 'Status: Belum input')
          : 'Hari terinput: ' + perf.submitted_days_count + ' / ' + perf.expected_work_days + ' hari kerja';

      const spvSwitchBar =
        state.user && state.user.role === 'SPV'
          ? '<div class="flex-between mb-3">' +
              '<div class="segmented" role="navigation" aria-label="Mode tampilan dashboard SPV">' +
                '<button type="button" id="btn-spv-go-team" class="segmented-btn">Report Tim &amp; Per Sales</button>' +
                '<button type="button" class="segmented-btn active">KPI Pribadi Saya</button>' +
              '</div>' +
            '</div>'
          : '';

      container.innerHTML =
        spvSwitchBar +
        '<div class="toolbar">' +
          '<div class="toolbar-row">' +
            '<div class="segmented" role="tablist" aria-label="Pilih periode monitoring">' +
              '<button type="button" class="segmented-btn' + (period === 'daily' ? ' active' : '') + '" data-period="daily">Daily</button>' +
              '<button type="button" class="segmented-btn' + (period === 'weekly' ? ' active' : '') + '" data-period="weekly">Weekly</button>' +
              '<button type="button" class="segmented-btn' + (period === 'monthly' ? ' active' : '') + '" data-period="monthly">Monthly</button>' +
            '</div>' +
            '<div class="filters-wrap">' +
              '<button type="button" id="btn-export-xls" class="btn btn-secondary btn-sm"' + (!perf.has_targets ? ' disabled' : '') + '>' + U.ICONS.download + ' Excel</button>' +
              '<button type="button" id="btn-export-csv" class="btn btn-secondary btn-sm"' + (!perf.has_targets ? ' disabled' : '') + '>CSV</button>' +
            '</div>' +
          '</div>' +
          '<div class="toolbar-row">' + buildDateControlHtml(data, perf) + '</div>' +
        '</div>' +
        reminderHtml +
        '<section class="hero-score-card">' +
          '<div class="flex-between">' +
            '<span class="hero-label">Rata-rata Skor KPI — ' + periodLabel + '</span>' +
            U.salesTypeBadge(perf.sales_type) +
          '</div>' +
          '<div class="hero-value tabular">' + U.esc(U.formatPercent(perf.total_score)) + '</div>' +
          '<div class="hero-meta">' +
            '<span>' + U.esc(rangeText) + '</span>' +
            '<span>&bull;</span>' +
            '<span>' + U.esc(inputStatusMeta) + '</span>' +
            '<span>&bull;</span>' +
            '<span>Service In ' + ops.service_in + ' / Out ' + ops.service_out + ' (Stok: ' + ops.ending_stock + ')</span>' +
          '</div>' +
        '</section>' +
        serviceOpsSectionHtml +
        personalChartsHtml +
        '<div class="flex-between mb-3">' +
          '<h2 class="card-title">Rincian Poin KPI Saya</h2>' +
          '<button type="button" id="btn-go-input" class="btn btn-primary btn-sm">' + U.ICONS.plusCircle + ' Input KPI</button>' +
        '</div>' +
        kpiSectionHtml;

      const spvTeamBtn = container.querySelector('#btn-spv-go-team');
      if (spvTeamBtn) spvTeamBtn.addEventListener('click', function () { NS.app.navigate('dashboard'); });

      container.querySelectorAll('[data-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          period = btn.getAttribute('data-period');
          state.period = period;
          load();
        });
      });

      const dailyInp = container.querySelector('#inp-daily-date');
      if (dailyInp) {
        dailyInp.addEventListener('change', function (e) {
          if (e.target.value && e.target.value <= data.todayWib) {
            refDate = e.target.value;
            state.refDate = refDate;
            load();
          }
        });
      }
      const prevDay = container.querySelector('#btn-prev-day');
      if (prevDay) prevDay.addEventListener('click', function () { refDate = U.addDays(refDate, -1); state.refDate = refDate; load(); });
      const nextDay = container.querySelector('#btn-next-day');
      if (nextDay) nextDay.addEventListener('click', function () {
        const nxt = U.addDays(refDate, 1);
        if (nxt <= data.todayWib) { refDate = nxt; state.refDate = refDate; load(); }
      });
      const jumpToday = container.querySelector('#btn-jump-today');
      if (jumpToday) jumpToday.addEventListener('click', function () { refDate = data.todayWib; state.refDate = refDate; load(); });

      const prevWeek = container.querySelector('#btn-prev-week');
      if (prevWeek) prevWeek.addEventListener('click', function () { refDate = U.addDays(E.getMondayOfWeek(refDate), -7); state.refDate = refDate; load(); });
      const nextWeek = container.querySelector('#btn-next-week');
      if (nextWeek) nextWeek.addEventListener('click', function () {
        const nxt = U.addDays(E.getMondayOfWeek(refDate), 7);
        refDate = nxt > data.todayWib ? data.todayWib : nxt;
        state.refDate = refDate;
        load();
      });
      const thisWeek = container.querySelector('#btn-this-week');
      if (thisWeek) thisWeek.addEventListener('click', function () { refDate = data.todayWib; state.refDate = refDate; load(); });

      const monthSel = container.querySelector('#sel-month');
      if (monthSel) {
        monthSel.addEventListener('change', function (e) {
          periodMonth = e.target.value;
          state.periodMonth = periodMonth;
          load();
        });
      }

      const ctaToday = container.querySelector('#btn-cta-input-today');
      if (ctaToday) ctaToday.addEventListener('click', function () { NS.app.navigate('input'); });
      container.querySelector('#btn-go-input').addEventListener('click', function () { NS.app.navigate('input'); });
      container.querySelector('#btn-export-xls').addEventListener('click', function () { doExport('excel'); });
      container.querySelector('#btn-export-csv').addEventListener('click', function () { doExport('csv'); });
    }

    load();
  }

  /* =========================================================================
   * LAYAR 3: FORM INPUT KPI + SERVICE IN/OUT + MULTI-KOMPLAIN & NOMOR SRO
   * ========================================================================= */
  function renderInputForm(container, state, params) {
    const U = NS.utils;
    let selectedDate = (params && params.entryDate) || state.todayWib;
    let formData = null;
    let complaintRows = []; // [{ description: '', sro_no: '' }]

    async function loadForm() {
      container.innerHTML =
        '<div class="card"><div class="skeleton mb-3" style="height:44px"></div><div class="skeleton mb-3" style="height:76px"></div><div class="skeleton" style="height:76px"></div></div>';

      const res = await NS.api.call('achievement.getForm', { entryDate: selectedDate });
      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div>' +
          '<button type="button" id="btn-retry-form" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-form').addEventListener('click', loadForm);
        return;
      }

      formData = res.data;
      const sf = res.data.serviceForm || { complaints: [] };
      complaintRows = Array.isArray(sf.complaints) && sf.complaints.length
        ? sf.complaints.map(function (c) { return { description: c.description || '', sro_no: c.sro_no || '' }; })
        : [];
      paint(res.data);
    }

    function renderComplaintItemsDom() {
      const wrap = container.querySelector('#complaints-rows-wrap');
      const addBtn = container.querySelector('#btn-add-complaint');
      if (!wrap) return;

      if (!complaintRows.length) {
        wrap.innerHTML = '<p class="text-xs text-muted mb-2">Belum ada komplain yang ditambahkan untuk tanggal ini.</p>';
      } else {
        wrap.innerHTML = complaintRows.map(function (c, idx) {
          return (
            '<div style="padding:12px;background:var(--bg-page);border:1px solid var(--border);border-radius:10px;margin-bottom:10px">' +
              '<div class="flex-between mb-2">' +
                '<strong class="text-xs">Komplain #' + (idx + 1) + '</strong>' +
                '<button type="button" class="btn btn-danger-outline btn-sm btn-remove-complaint" data-cidx="' + idx + '" style="min-height:30px;padding:0 10px;font-size:12px">Hapus</button>' +
              '</div>' +
              '<div class="grid-2">' +
                '<div>' +
                  '<label class="form-label text-xs" for="cmp-desc-' + idx + '">Keterangan Masalah / Komplain</label>' +
                  '<input id="cmp-desc-' + idx + '" class="input cmp-desc-input" data-cidx="' + idx + '" type="text" value="' + U.esc(c.description) + '" placeholder="Contoh: Masalah service tidak bisa" />' +
                '</div>' +
                '<div>' +
                  '<label class="form-label text-xs" for="cmp-sro-' + idx + '">Nomor SRO</label>' +
                  '<input id="cmp-sro-' + idx + '" class="input cmp-sro-input tabular" data-cidx="' + idx + '" type="text" value="' + U.esc(c.sro_no) + '" placeholder="Contoh: SRO-2026-104" />' +
                '</div>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      if (addBtn) {
        addBtn.textContent = complaintRows.length > 0 ? '+ Tambah komplain lagi' : '+ Tambah komplain & No. SRO';
      }

      wrap.querySelectorAll('.cmp-desc-input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          const i = Number(inp.getAttribute('data-cidx'));
          complaintRows[i].description = inp.value;
        });
      });
      wrap.querySelectorAll('.cmp-sro-input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          const i = Number(inp.getAttribute('data-cidx'));
          complaintRows[i].sro_no = inp.value;
        });
      });
      wrap.querySelectorAll('.btn-remove-complaint').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = Number(btn.getAttribute('data-cidx'));
          complaintRows.splice(i, 1);
          renderComplaintItemsDom();
        });
      });
    }

    function updateProjectedStockBadge() {
      const sf = (formData && formData.serviceForm) || { stock_before_entry: 0 };
      const inEl = container.querySelector('#inp-service-in');
      const outEl = container.querySelector('#inp-service-out');
      const badgeEl = container.querySelector('#projected-stock-badge');
      if (!inEl || !outEl || !badgeEl) return;

      const sIn = Number(inEl.value || 0);
      const sOut = Number(outEl.value || 0);
      const projected = Number(sf.stock_before_entry || 0) + (isNaN(sIn) ? 0 : sIn) - (isNaN(sOut) ? 0 : sOut);
      if (projected < 0) {
        badgeEl.className = 'badge badge-red tabular';
        badgeEl.textContent = 'Stok tidak cukup (' + projected + ')';
      } else {
        badgeEl.className = 'badge badge-green tabular';
        badgeEl.textContent = 'Estimasi Stok Terakhir: (' + projected + ')';
      }
    }

    function paint(data) {
      const isBackdate = data.isBackdate;
      const isHoliday = Boolean(data.isHoliday);
      const sf = data.serviceForm || { initial_stock: 0, stock_before_entry: 0, service_in: 0, service_out: 0, complaints: [] };

      let statusBanner = '';
      if (isHoliday) {
        statusBanner =
          '<div class="banner banner-info" role="status">' +
            '<div class="banner-content">' +
              U.ICONS.calendar +
              '<div>' +
                '<p class="banner-title">Hari Minggu (' + U.formatDateId(data.entryDate) + ') — Hari Libur Sales B2B</p>' +
                '<p class="banner-desc">Tim Sales B2B libur pada hari Minggu (minggu kerja B2B: Senin s/d Sabtu). Silakan pilih tanggal hari kerja untuk menginput pencapaian.</p>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else if (isBackdate) {
        statusBanner =
          '<div class="banner banner-warning" role="status">' +
            '<div class="banner-content">' +
              U.ICONS.alert +
              '<div>' +
                '<p class="banner-title">Pengajuan Backdate (' + U.formatDayDateId(data.entryDate) + ')</p>' +
                '<p class="banner-desc">Data tanggal mundur membutuhkan persetujuan atasan 1 level sebelum dihitung di dashboard &amp; stok service. Wajib mengisi alasan di bawah.</p>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else {
        statusBanner =
          '<div class="banner banner-success" role="status">' +
            '<div class="banner-content">' +
              U.ICONS.checkSquare +
              '<div>' +
                '<p class="banner-title">Input Hari Ini (' + U.formatDayDateId(data.entryDate) + ')</p>' +
                '<p class="banner-desc">' +
                  (data.hasExistingApproved
                    ? 'Anda sudah pernah input hari ini. Menyimpan ulang akan memperbarui angka hari ini dan langsung terhitung sah.'
                    : 'Pencapaian, komplain, dan mutasi service hari ini langsung terhitung sah setelah Anda simpan.') +
                '</p>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      let bodyHtml = '';
      if (isHoliday) {
        bodyHtml =
          '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.calendar + '</div>' +
            '<h3>Input dikunci pada hari Minggu untuk B2B</h3>' +
            '<p>Pilih tanggal hari Senin s/d Sabtu pada pemilih tanggal di atas.</p>' +
            '<button type="button" id="btn-pick-saturday" class="btn btn-secondary btn-sm">Pilih hari Sabtu sebelumnya</button>' +
          '</div>';
      } else if (!data.items.length) {
        bodyHtml =
          '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.sliders + '</div>' +
            '<h3>Belum ada target KPI pada bulan ' + U.esc(U.formatMonthId(data.periodMonth)) + '</h3>' +
            '<p>Hubungi Sales Manager untuk mengatur poin KPI dan target bulan ini agar Anda bisa mulai menginput pencapaian.</p>' +
          '</div>';
      } else {
        const inputsHtml = data.items.map(function (it) {
          const initialVal =
            it.existing_approved !== null
              ? it.existing_approved
              : it.existing_pending !== null
                ? it.existing_pending
                : '';
          const formattedInitial =
            initialVal === ''
              ? ''
              : it.unit_type === 'CURRENCY'
                ? U.formatThousandsInput(initialVal)
                : String(initialVal);

          const isCurrency = it.unit_type === 'CURRENCY';
          return (
            '<div class="card mb-3">' +
              '<div class="flex-between mb-2">' +
                '<label class="form-label" for="kpi-in-' + U.esc(it.kpi_id) + '" style="margin:0;font-size:15px">' + U.esc(it.kpi_name) + '</label>' +
              '</div>' +
              '<p class="text-xs text-muted mb-2 tabular">Target harian Anda: <strong>' + U.esc(U.formatKpiValue(it.target_daily, it.unit_type, it.unit_label)) + '</strong>' +
                (it.existing_approved !== null ? ' &bull; Tersimpan sah: <strong>' + U.esc(U.formatKpiValue(it.existing_approved, it.unit_type, it.unit_label)) + '</strong>' : '') +
              '</p>' +
              '<div class="input-group">' +
                (isCurrency ? '<span class="input-addon">Rp</span>' : '') +
                '<input id="kpi-in-' + U.esc(it.kpi_id) + '" class="input tabular kpi-num-input" ' +
                  'data-kpi-id="' + U.esc(it.kpi_id) + '" data-unit-type="' + U.esc(it.unit_type) + '" ' +
                  'type="text" inputmode="numeric" value="' + U.esc(formattedInitial) + '" placeholder="0" required />' +
                (!isCurrency && it.unit_label ? '<span class="input-addon input-addon-right">' + U.esc(it.unit_label) + '</span>' : '') +
              '</div>' +
            '</div>'
          );
        }).join('');

        // Bagian Baru 1: Service In & Service Out
        const serviceCardHtml =
          '<div class="card mb-3">' +
            '<div class="card-header" style="margin-bottom:8px">' +
              '<div>' +
                '<h2 class="card-title">Service In &amp; Service Out</h2>' +
                '<p class="card-subtitle">Info mutasi stok service (tidak mengubah % Skor KPI). Stok Awal diatur oleh SPV: <strong class="tabular">' + sf.initial_stock + '</strong> &bull; Stok sebelum tanggal ini: <strong class="tabular">' + sf.stock_before_entry + '</strong></p>' +
              '</div>' +
              '<span id="projected-stock-badge" class="badge badge-green tabular">Estimasi Stok Terakhir: (' + (sf.stock_before_entry + sf.service_in - sf.service_out) + ')</span>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div>' +
                '<label class="form-label" for="inp-service-in">Service In (+ Menambah Stok Service)</label>' +
                '<input id="inp-service-in" class="input tabular" type="number" min="0" step="1" inputmode="numeric" value="' + U.esc(sf.service_in) + '" placeholder="0" />' +
              '</div>' +
              '<div>' +
                '<label class="form-label" for="inp-service-out">Service Out (- Mengurangi Stok Service)</label>' +
                '<input id="inp-service-out" class="input tabular" type="number" min="0" step="1" inputmode="numeric" value="' + U.esc(sf.service_out) + '" placeholder="0" />' +
              '</div>' +
            '</div>' +
          '</div>';

        // Bagian Baru 2: Multi-Komplain + Nomor SRO
        const complaintsCardHtml =
          '<div class="card mb-3">' +
            '<div class="card-header" style="margin-bottom:8px">' +
              '<div>' +
                '<h2 class="card-title">Komplain &amp; Nomor SRO</h2>' +
                '<p class="card-subtitle">Opsional (hanya info monitoring, tidak mengubah % Skor KPI). Bisa menambahkan lebih dari 1 komplain.</p>' +
              '</div>' +
            '</div>' +
            '<div id="complaints-rows-wrap"></div>' +
            '<button type="button" id="btn-add-complaint" class="btn btn-secondary btn-sm">+ Tambah komplain &amp; No. SRO</button>' +
          '</div>';

        const reasonHtml = isBackdate
          ? '<div class="card mb-3">' +
              '<label class="form-label" for="backdate-reason">Alasan pengajuan backdate (wajib)</label>' +
              '<textarea id="backdate-reason" class="textarea" placeholder="Contoh: Kemarin terkendala sinyal di lokasi klien atau konfirmasi PO masuk malam hari">' + U.esc(data.pendingReason || '') + '</textarea>' +
              '<span class="form-hint">Minimal 5 karakter agar atasan mudah melakukan verifikasi.</span>' +
            '</div>'
          : '';

        const submitLabel = isBackdate
          ? 'Ajukan backdate ke atasan'
          : data.hasExistingApproved
            ? 'Perbarui pencapaian hari ini'
            : 'Simpan pencapaian';

        const gpByCategory = sf.gpByCategory || {};
        const gpCardHtml =
          '<section class="card mb-4">' +
            '<h2 class="card-title">GP per Kategori</h2>' +
            '<p class="card-subtitle mb-3">Isi nominal GP harian dalam rupiah. Kolom tanpa data boleh dikosongkan.</p>' +
            '<div class="grid-2">' +
              Object.entries(U.GP_CATEGORIES).map(function ([key, label]) {
                return '<div class="form-group"><label class="form-label" for="gp-' + key + '">' + U.esc(label) + '</label>' +
                  '<input class="input tabular gp-category-input" id="gp-' + key + '" data-category="' + key +
                  '" type="number" inputmode="decimal" step="0.01" value="' + U.esc(gpByCategory[key] ?? '') + '" /></div>';
              }).join('') +
            '</div>' +
          '</section>';

        bodyHtml =
          '<form id="achievement-form" novalidate>' +
            '<div id="form-error-box"></div>' +
            inputsHtml +
            gpCardHtml +
            serviceCardHtml +
            complaintsCardHtml +
            reasonHtml +
            '<div class="sticky-action-bar">' +
              '<div class="text-xs text-muted">' +
                (isBackdate ? 'Status setelah kirim: <strong>Menunggu Approval Atasan</strong>' : 'Status setelah kirim: <strong>Langsung Sah (Approved)</strong>') +
              '</div>' +
              '<button type="submit" id="btn-submit-kpi" class="btn btn-primary">' + submitLabel + '</button>' +
            '</div>' +
          '</form>';
      }

      container.innerHTML =
        '<div class="card mb-3">' +
          '<div class="flex-between">' +
            '<div>' +
              '<label class="form-label" for="input-entry-date">Tanggal Pencapaian (WIB)</label>' +
              '<input id="input-entry-date" class="input" type="date" max="' + U.esc(data.todayWib) + '" value="' + U.esc(data.entryDate) + '" style="max-width:220px" />' +
            '</div>' +
            '<div class="text-xs text-muted">Hari H (WIB): <strong>' + U.formatDayDateId(data.todayWib) + '</strong></div>' +
          '</div>' +
        '</div>' +
        statusBanner +
        bodyHtml;

      container.querySelector('#input-entry-date').addEventListener('change', function (e) {
        if (!e.target.value) return;
        selectedDate = e.target.value;
        loadForm();
      });

      const satBtn = container.querySelector('#btn-pick-saturday');
      if (satBtn) {
        satBtn.addEventListener('click', function () {
          selectedDate = U.addDays(data.entryDate, -1);
          loadForm();
        });
      }

      container.querySelectorAll('.kpi-num-input').forEach(function (inp) {
        inp.addEventListener('input', function () {
          const isCurr = inp.getAttribute('data-unit-type') === 'CURRENCY';
          if (isCurr) {
            inp.value = U.formatThousandsInput(inp.value);
          } else {
            inp.value = inp.value.replace(/[^\d.]/g, '');
          }
        });
      });

      const sInInp = container.querySelector('#inp-service-in');
      const sOutInp = container.querySelector('#inp-service-out');
      if (sInInp && sOutInp) {
        sInInp.addEventListener('input', updateProjectedStockBadge);
        sOutInp.addEventListener('input', updateProjectedStockBadge);
        updateProjectedStockBadge();
      }

      const addCmpBtn = container.querySelector('#btn-add-complaint');
      if (addCmpBtn) {
        addCmpBtn.addEventListener('click', function () {
          complaintRows.push({ description: '', sro_no: '' });
          renderComplaintItemsDom();
        });
        renderComplaintItemsDom();
      }

      const form = container.querySelector('#achievement-form');
      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          const errBox = container.querySelector('#form-error-box');
          errBox.innerHTML = '';

          const entries = [];
          let hasInvalid = false;
          container.querySelectorAll('.kpi-num-input').forEach(function (inp) {
            const kpiId = inp.getAttribute('data-kpi-id');
            const isCurr = inp.getAttribute('data-unit-type') === 'CURRENCY';
            const rawVal = inp.value.trim();
            const parsed = isCurr ? U.parseNumericString(rawVal) : (rawVal === '' ? '' : Number(rawVal));
            if (parsed === '' || isNaN(parsed) || parsed < 0) {
              hasInvalid = true;
              inp.classList.add('input-error');
            } else {
              inp.classList.remove('input-error');
              entries.push({ kpi_id: kpiId, actual_value: parsed });
            }
          });

          if (hasInvalid) {
            errBox.innerHTML = '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">Pastikan seluruh kolom angka KPI diisi dengan angka 0 atau lebih.</p></div></div>';
            return;
          }

          const gpByCategory = {};
          const gpInputs = [...form.querySelectorAll('.gp-category-input')];
          if (gpInputs.some(function (input) {
            return input.validity.badInput || (input.value !== '' && !Number.isFinite(input.valueAsNumber));
          })) {
            errBox.innerHTML = '<div class="banner banner-error" role="alert">Pastikan GP per kategori diisi dengan angka yang valid.</div>';
            return;
          }
          gpInputs.forEach(function (input) {
            if (input.value !== '') gpByCategory[input.dataset.category] = input.valueAsNumber;
          });

          const serviceInVal = Number((sInInp && sInInp.value) || 0);
          const serviceOutVal = Number((sOutInp && sOutInp.value) || 0);
          if (isNaN(serviceInVal) || serviceInVal < 0 || isNaN(serviceOutVal) || serviceOutVal < 0) {
            errBox.innerHTML = '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">Angka Service In dan Service Out tidak boleh kurang dari 0.</p></div></div>';
            return;
          }

          const nonEmptyComplaints = [];
          for (let i = 0; i < complaintRows.length; i++) {
            const d = String(complaintRows[i].description || '').trim();
            const s = String(complaintRows[i].sro_no || '').trim();
            if (!d && !s) continue;
            if (!d || !s) {
              errBox.innerHTML = '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">Komplain #' + (i + 1) + ' belum lengkap: Keterangan Komplain dan Nomor SRO wajib diisi keduanya.</p></div></div>';
              return;
            }
            nonEmptyComplaints.push({ description: d, sro_no: s });
          }

          const reasonEl = container.querySelector('#backdate-reason');
          const reason = reasonEl ? reasonEl.value.trim() : '';
          const check = NS.engine.validateSubmission(formData.entryDate, formData.todayWib, reason, entries, state.user.sales_type);
          if (!check.valid) {
            errBox.innerHTML = '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">' + U.esc(check.error) + '</p></div></div>';
            return;
          }

          const btn = container.querySelector('#btn-submit-kpi');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> ' + (isBackdate ? 'Mengirim pengajuan...' : 'Menyimpan pencapaian...');

          const res = await NS.api.call('achievement.submit', {
            entryDate: formData.entryDate,
            reason: reason,
            entries: entries,
            service_in: serviceInVal,
            service_out: serviceOutVal,
            complaints: nonEmptyComplaints,
            gpByCategory: gpByCategory,
          });

          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = isBackdate ? 'Ajukan backdate ke atasan' : 'Simpan pencapaian';
            errBox.innerHTML = '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div></div>';
            return;
          }

          NS.app.toast(res.data.message, 'success');
          NS.app.navigate(isBackdate ? 'history' : 'dashboard');
        });
      }
    }

    loadForm();
  }

  /* =========================================================================
   * LAYAR 4: RIWAYAT INPUT & STATUS BACKDATE (TERMASUK SERVICE & KOMPLAIN)
   * ========================================================================= */
  function renderMyHistory(container) {
    const U = NS.utils;
    let statusFilter = 'ALL';
    let allBatches = [];

    async function load() {
      container.innerHTML = '<div class="skeleton mb-3" style="height:120px"></div><div class="skeleton" style="height:120px"></div>';
      const res = await NS.api.call('achievement.myHistory', {});
      if (!res.ok) {
        container.innerHTML =
          '<div class="banner banner-error"><div class="banner-content"><p class="banner-desc">' + U.esc(res.error) + '</p></div>' +
          '<button type="button" id="btn-retry-hist" class="btn btn-secondary btn-sm">Coba lagi</button></div>';
        container.querySelector('#btn-retry-hist').addEventListener('click', load);
        return;
      }
      allBatches = res.data.batches || [];
      paint();
    }

    function paint() {
      const filtered = allBatches.filter(function (b) {
        if (statusFilter === 'ALL') return true;
        return b.status === statusFilter;
      });

      const listHtml = !filtered.length
        ? '<div class="empty-state">' +
            '<div class="empty-icon">' + U.ICONS.clock + '</div>' +
            '<h3>Belum ada riwayat input</h3>' +
            '<p>Riwayat pencapaian harian dan status pengajuan backdate Anda akan tampil di sini.</p>' +
            '<button type="button" id="btn-empty-input" class="btn btn-primary btn-sm">+ Input pencapaian</button>' +
          '</div>'
        : filtered.map(function (b) {
            const cmps = Array.isArray(b.complaints) ? b.complaints : [];
            const opsMetaHtml =
              '<div class="mt-3" style="padding:10px 12px;background:var(--bg-page);border-radius:8px;border:1px solid var(--border);font-size:12.5px">' +
                '<div class="flex-between">' +
                  '<span><strong>Service:</strong> In ' + Number(b.service_in || 0) + ' &bull; Out ' + Number(b.service_out || 0) + '</span>' +
                  '<span class="badge badge-neutral">' + cmps.length + ' Komplain</span>' +
                '</div>' +
                (cmps.length
                  ? '<ul style="margin:6px 0 0;padding-left:18px">' +
                      cmps.map(function (c) {
                        return '<li>' + U.esc(c.description) + ' — <strong>SRO: ' + U.esc(c.sro_no) + '</strong></li>';
                      }).join('') +
                    '</ul>'
                  : '') +
              '</div>';

            return (
              '<div class="card mb-3">' +
                '<div class="flex-between mb-2">' +
                  '<div>' +
                    '<strong>' + U.formatDayDateId(b.entry_date) + '</strong> ' +
                    (b.is_backdate ? '<span class="badge badge-yellow">Backdate</span>' : '<span class="badge badge-neutral">Hari H</span>') +
                  '</div>' +
                  U.approvalStatusBadge(b.status) +
                '</div>' +
                (b.reason ? '<div class="reason-box"><strong>Alasan:</strong> ' + U.esc(b.reason) + '</div>' : '') +
                '<div class="table-wrap">' +
                  '<table class="table">' +
                    '<thead><tr><th>Poin KPI</th><th style="text-align:right">Nilai Diinput</th></tr></thead>' +
                    '<tbody>' +
                      b.items.map(function (it) {
                        return '<tr><td>' + U.esc(it.kpi_name) + '</td><td class="tabular font-bold" style="text-align:right">' + U.esc(U.formatKpiValue(it.actual_value, it.unit_type, it.unit_label)) + '</td></tr>';
                      }).join('') +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                opsMetaHtml +
                (b.approver_note
                  ? '<p class="text-xs text-muted mt-2"><strong>Catatan ' + U.esc(b.approver_name || 'Atasan') + ':</strong> ' + U.esc(b.approver_note) + '</p>'
                  : '') +
                (b.status === 'REJECTED'
                  ? '<div class="mt-3"><button type="button" class="btn btn-secondary btn-sm btn-resubmit" data-date="' + U.esc(b.entry_date) + '">Ajukan ulang tanggal ini</button></div>'
                  : '') +
              '</div>'
            );
          }).join('');

      container.innerHTML =
        '<div class="toolbar">' +
          '<div class="segmented" role="tablist" aria-label="Filter status riwayat">' +
            '<button type="button" class="segmented-btn' + (statusFilter === 'ALL' ? ' active' : '') + '" data-st="ALL">Semua</button>' +
            '<button type="button" class="segmented-btn' + (statusFilter === 'PENDING' ? ' active' : '') + '" data-st="PENDING">Menunggu</button>' +
            '<button type="button" class="segmented-btn' + (statusFilter === 'APPROVED' ? ' active' : '') + '" data-st="APPROVED">Disetujui</button>' +
            '<button type="button" class="segmented-btn' + (statusFilter === 'REJECTED' ? ' active' : '') + '" data-st="REJECTED">Ditolak</button>' +
          '</div>' +
        '</div>' +
        listHtml;

      container.querySelectorAll('[data-st]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          statusFilter = btn.getAttribute('data-st');
          paint();
        });
      });

      const emptyBtn = container.querySelector('#btn-empty-input');
      if (emptyBtn) emptyBtn.addEventListener('click', function () { NS.app.navigate('input'); });

      container.querySelectorAll('.btn-resubmit').forEach(function (btn) {
        btn.addEventListener('click', function () {
          NS.app.navigate('input', { entryDate: btn.getAttribute('data-date') });
        });
      });
    }

    load();
  }

  NS.viewsSales = {
    renderPersonalDashboard: renderPersonalDashboard,
    renderInputForm: renderInputForm,
    renderMyHistory: renderMyHistory,
  };
})(window);
