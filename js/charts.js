/**
 * Modul Grafik Analisis SVG Responsif (Zero-Dependency, Offline-Ready)
 * - Area/Line Chart Tren Skor KPI + Garis Target 100%
 * - Horizontal Bar Chart (Perbandingan B2B vs B2C, Tim Sales, dan per Poin KPI)
 * - Donut Chart Distribusi Status Performa (Sales Manager)
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  function shortDateLabel(dateStr) {
    if (!dateStr || dateStr.length < 10) return dateStr || '';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const p = dateStr.split('-').map(Number);
    return p[2] + ' ' + months[p[1] - 1];
  }

  /**
   * 1. Grafik Tren Garis & Area (Line + Area Chart dengan garis target 100%)
   */
  function renderTrendLineChart(points, opts) {
    const U = NS.utils;
    const o = opts || {};
    const list = Array.isArray(points) ? points : [];

    if (!list.length) {
      return '<div class="chart-empty">Belum ada data tren untuk periode ini.</div>';
    }

    const W = 560;
    const H = 215;
    const padL = 44;
    const padR = 18;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxScoreRaw = Math.max.apply(
      null,
      list.map(function (p) { return Number(p.score || 0); }).concat([100])
    );
    const maxY = Math.max(120, Math.ceil(maxScoreRaw / 20) * 20);

    function xPos(idx) {
      if (list.length === 1) return padL + plotW / 2;
      return padL + (idx / (list.length - 1)) * plotW;
    }

    function yPos(val) {
      const clamped = Math.max(0, Number(val || 0));
      return padT + plotH - (clamped / maxY) * plotH;
    }

    // Grid horizontal
    const gridSteps = [0, 50, 100];
    if (maxY > 120) gridSteps.push(maxY);
    else if (maxY === 120) gridSteps.push(120);

    const gridSvg = gridSteps.map(function (v) {
      const y = yPos(v).toFixed(1);
      const isTarget = v === 100;
      return (
        '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" ' +
          'stroke="' + (isTarget ? '#16a34a' : '#e2e8f0') + '" ' +
          'stroke-width="' + (isTarget ? '1.5' : '1') + '" ' +
          (isTarget ? 'stroke-dasharray="5 4"' : '') + ' />' +
        '<text x="' + (padL - 8) + '" y="' + (Number(y) + 4) + '" text-anchor="end" ' +
          'font-size="11" font-weight="' + (isTarget ? '700' : '500') + '" ' +
          'fill="' + (isTarget ? '#15803d' : '#64748b') + '">' + v + '%</text>'
      );
    }).join('');

    // Target 100% label badge di kanan atas garis target
    const targetY = yPos(100);
    const targetLabelSvg =
      '<text x="' + (W - padR) + '" y="' + (targetY - 5).toFixed(1) + '" text-anchor="end" ' +
        'font-size="10" font-weight="700" fill="#15803d">Target 100%</text>';

    // Koordinat garis & area
    const coords = list.map(function (p, i) {
      return { x: xPos(i), y: yPos(p.score), raw: p };
    });

    const linePoints = coords.map(function (c) {
      return c.x.toFixed(1) + ',' + c.y.toFixed(1);
    }).join(' ');

    const areaPath =
      'M ' + coords[0].x.toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' ' +
      coords.map(function (c) { return 'L ' + c.x.toFixed(1) + ',' + c.y.toFixed(1); }).join(' ') + ' ' +
      'L ' + coords[coords.length - 1].x.toFixed(1) + ',' + (padT + plotH).toFixed(1) + ' Z';

    const gradId = 'trendGrad_' + Math.random().toString(36).slice(2, 8);

    // Label X-axis (batasi maksimal 7 label agar tidak bertumpuk)
    const step = list.length <= 7 ? 1 : Math.ceil(list.length / 6);
    const xLabelsSvg = coords.map(function (c, i) {
      const show = i === 0 || i === coords.length - 1 || i % step === 0;
      if (!show) return '';
      return (
        '<text x="' + c.x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" ' +
          'font-size="11" fill="#64748b">' + U.esc(shortDateLabel(c.raw.date)) + '</text>'
      );
    }).join('');

    // Titik data + tooltip
    const dotsSvg = coords.map(function (c) {
      const val = Number(c.raw.score || 0);
      const dotColor = val >= 100 ? '#16a34a' : '#b11e24';
      const tip = shortDateLabel(c.raw.date) + ': ' + U.formatPercent(val) +
        (c.raw.submittedCount !== undefined && o.showSubmitCount ? ' (' + c.raw.submittedCount + ' input)' : '');
      return (
        '<g class="chart-dot">' +
          '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="4.5" fill="#ffffff" stroke="' + dotColor + '" stroke-width="2.5">' +
            '<title>' + U.esc(tip) + '</title>' +
          '</circle>' +
        '</g>'
      );
    }).join('');

    return (
      '<div class="chart-svg-wrap" role="img" aria-label="' + U.esc(o.ariaLabel || 'Grafik tren skor KPI') + '">' +
        '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" preserveAspectRatio="xMidYMid meet">' +
          '<defs>' +
            '<linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#b11e24" stop-opacity="0.22" />' +
              '<stop offset="100%" stop-color="#b11e24" stop-opacity="0.01" />' +
            '</linearGradient>' +
          '</defs>' +
          gridSvg +
          targetLabelSvg +
          (coords.length > 1 ? '<path d="' + areaPath + '" fill="url(#' + gradId + ')" />' : '') +
          (coords.length > 1
            ? '<polyline points="' + linePoints + '" fill="none" stroke="#b11e24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />'
            : '') +
          dotsSvg +
          xLabelsSvg +
        '</svg>' +
      '</div>'
    );
  }

  /**
   * 2. Grafik Batang Horizontal (Horizontal Bar Chart)
   * items: [{ label, sublabel?, value, color?, badgeHtml? }]
   */
  function renderHorizontalBarChart(items, opts) {
    const U = NS.utils;
    const o = opts || {};
    const list = Array.isArray(items) ? items : [];

    if (!list.length) {
      return '<div class="chart-empty">' + U.esc(o.emptyText || 'Belum ada data untuk ditampilkan.') + '</div>';
    }

    const maxVal = Math.max.apply(
      null,
      list.map(function (it) { return Number(it.value || 0); }).concat([100])
    );
    const scaleMax = Math.max(100, Math.ceil(maxVal / 10) * 10);
    const targetLeftPct = ((100 / scaleMax) * 100).toFixed(1);

    const rowsHtml = list.map(function (it) {
      const val = Number(it.value || 0);
      const widthPct = Math.min(100, Math.max(0, (val / scaleMax) * 100)).toFixed(1);
      const color = it.color || (val >= 100 ? '#16a34a' : val >= 70 ? '#d97706' : '#e11d48');
      return (
        '<div class="hbar-row">' +
          '<div class="hbar-head">' +
            '<div class="hbar-label-wrap">' +
              '<span class="hbar-label">' + U.esc(it.label) + '</span>' +
              (it.badgeHtml || '') +
              (it.sublabel ? '<span class="text-xs text-muted">' + U.esc(it.sublabel) + '</span>' : '') +
            '</div>' +
            '<strong class="tabular hbar-val" style="color:' + color + '">' + U.esc(U.formatPercent(val)) + '</strong>' +
          '</div>' +
          '<div class="hbar-track">' +
            '<div class="hbar-fill" style="width:' + widthPct + '%;background:' + color + '"></div>' +
            '<div class="hbar-target-line" style="left:' + targetLeftPct + '%" title="Target 100%"></div>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="hbar-list">' +
        rowsHtml +
        '<div class="hbar-legend text-xs text-muted">Garis putus-putus menandakan batas target <strong>100%</strong>.</div>' +
      '</div>'
    );
  }

  /**
   * 3. Grafik Donut Distribusi Status Performa (Khusus Sales Manager)
   */
  function renderStatusDonutChart(dist) {
    const d = dist || { green: 0, yellow: 0, red: 0 };
    const total = Number(d.green || 0) + Number(d.yellow || 0) + Number(d.red || 0);

    if (total === 0) {
      return '<div class="chart-empty">Belum ada anggota tim pada filter ini.</div>';
    }

    const r = 52;
    const cx = 68;
    const cy = 68;
    const C = 2 * Math.PI * r;

    const slices = [
      { key: 'green', label: 'On Track (≥100%)', count: d.green, color: '#16a34a' },
      { key: 'yellow', label: 'Perlu Perhatian (70–99,9%)', count: d.yellow, color: '#eab308' },
      { key: 'red', label: 'Di Bawah Target (<70%)', count: d.red, color: '#dc2626' },
    ];

    let offset = 0;
    const arcsSvg = slices.map(function (s) {
      if (!s.count) return '';
      const frac = s.count / total;
      const len = frac * C;
      const dash = len.toFixed(2) + ' ' + (C - len).toFixed(2);
      const dashOffset = (-offset).toFixed(2);
      offset += len;
      return (
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" ' +
          'stroke="' + s.color + '" stroke-width="18" ' +
          'stroke-dasharray="' + dash + '" stroke-dashoffset="' + dashOffset + '" ' +
          'transform="rotate(-90 ' + cx + ' ' + cy + ')">' +
          '<title>' + s.label + ': ' + s.count + ' orang</title>' +
        '</circle>'
      );
    }).join('');

    const legendHtml = slices.map(function (s) {
      const pct = Math.round((s.count / total) * 100);
      return (
        '<div class="donut-legend-item">' +
          '<span class="donut-dot" style="background:' + s.color + '"></span>' +
          '<span class="donut-legend-label">' + s.label + '</span>' +
          '<strong class="tabular">' + s.count + ' <span class="text-xs text-muted">(' + pct + '%)</span></strong>' +
        '</div>'
      );
    }).join('');

    return (
      '<div class="donut-wrap">' +
        '<svg class="donut-svg" viewBox="0 0 136 136" width="136" height="136" role="img" aria-label="Distribusi status performa tim">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#f1f5f9" stroke-width="18" />' +
          arcsSvg +
          '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="22" font-weight="800" fill="#0f172a">' + total + '</text>' +
          '<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">Anggota</text>' +
        '</svg>' +
        '<div class="donut-legend">' + legendHtml + '</div>' +
      '</div>'
    );
  }

  function renderSalesBars(rows) {
    const U = NS.utils;
    if (!rows.length) return '<div class="chart-empty">Belum ada data omzet atau GP untuk periode ini.</div>';

    const series = [{ key: 'omzet', label: 'Omzet', color: '#155e75' }, { key: 'gp', label: 'GP', color: '#b45309' }];
    const values = rows.flatMap(function (row) { return [row.omzet || 0, row.gp || 0]; });
    const max = Math.max(0, ...values);
    const min = Math.min(0, ...values);
    const stepBase = Math.pow(10, Math.floor(Math.log10((max - min || 1) / 4)));
    const step = [1, 2, 5, 10].map(function (n) { return n * stepBase; }).find(function (candidate) {
      return candidate >= (max - min || 1) / 4;
    }) || 1;
    const lower = Math.floor(min / step);
    const upper = Math.max(lower + 1, Math.ceil(max / step));
    const width = Math.max(400, 85 + rows.length * 104);
    const chartBottom = 185;
    const chartTop = 14;
    const y = function (value) { return chartBottom - (value / step - lower) / (upper - lower) * (chartBottom - chartTop); };
    const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
    const grid = Array.from({ length: upper - lower + 1 }, function (_, index) {
      const value = (lower + index) * step;
      const point = y(value);
      return '<line x1="65" x2="' + (width - 10) + '" y1="' + point + '" y2="' + point + '" stroke="' +
        (value === 0 ? '#64748b' : '#e2e8f0') + '" /><text x="59" y="' + (point + 4) +
        '" text-anchor="end" fill="#475569" font-size="11">' + U.esc(compact.format(value)) + '</text>';
    }).join('');
    const bars = rows.map(function (row, index) {
      const center = 65 + (width - 75) * (index + 0.5) / rows.length;
      const marks = series.map(function (item, seriesIndex) {
        const value = row[item.key];
        if (value === null) return '';
        return '<rect x="' + (center - 27 + seriesIndex * 29) + '" y="' + Math.min(y(0), y(value)) +
          '" width="25" height="' + Math.max(1, Math.abs(y(value) - y(0))) + '" rx="2" fill="' + item.color + '">' +
          '<title>' + U.esc(row.name + ' · ' + item.label + ' ' + U.formatCurrency(value)) + '</title></rect>';
      }).join('');
      const label = row.name.length > 15 ? row.name.slice(0, 14) + '…' : row.name;
      return marks + '<text x="' + center + '" y="207" text-anchor="middle" fill="#334155" font-size="11">' +
        '<title>' + U.esc(row.name) + '</title>' + U.esc(label) + '</text>';
    }).join('');
    const legend = series.map(function (item) {
      return '<span><span class="donut-dot" style="background:' + item.color + '"></span> ' + item.label + '</span>';
    }).join('');
    const details = rows.map(function (row) {
      return '<tr><td>' + U.esc(row.name) + '</td><td>' + salesAmount(row.omzet) + '</td><td>' + salesAmount(row.gp) + '</td></tr>';
    }).join('');
    return '<div class="sales-chart-scroll" tabindex="0" role="region" aria-label="Grafik batang penjualan">' +
      '<svg viewBox="0 0 ' + width + ' 220" width="' + width + '" height="220" role="img" aria-label="Batang omzet dan GP per Salesman dalam rupiah">' +
        grid + bars + '</svg></div>' +
      '<div class="sales-chart-legend">' + legend + '</div>' +
      '<details><summary class="text-sm">Lihat angka per Salesman</summary>' +
        '<table class="sales-report-table"><thead><tr><th>Salesman</th><th>Omzet</th><th>GP</th></tr></thead><tbody>' +
          details + '</tbody></table></details>';
  }

  function salesAmount(value) {
    return value === null ? 'Belum ada data' : NS.utils.esc(NS.utils.formatCurrency(value));
  }

  function renderGpCategories(categories) {
    const U = NS.utils;
    const colors = ['#155e75', '#b45309', '#166534', '#4338ca'];
    const rows = Object.entries(U.GP_CATEGORIES).map(function ([key, label], index) {
      return { label: label, value: categories[key] ?? null, color: colors[index] };
    });
    if (rows.every(function (row) { return row.value === null; })) {
      return '<div class="chart-empty">Belum ada GP per kategori untuk periode ini.</div>';
    }

    const total = rows.reduce(function (sum, row) { return sum + (row.value || 0); }, 0);
    const showDonut = total > 0 && rows.every(function (row) { return row.value === null || row.value >= 0; });
    let start = 0;
    const segments = rows.filter(function (row) { return row.value > 0; }).map(function (row) {
      const end = start + row.value / total * 100;
      const segment = row.color + ' ' + start + '% ' + end + '%';
      start = end;
      return segment;
    });
    const legend = rows.map(function (row) {
      const share = showDonut && row.value !== null
        ? ' <span class="text-xs text-muted">(' + U.esc(U.formatPercent(row.value / total * 100)) + ')</span>' : '';
      return '<div class="donut-legend-item"><span class="donut-dot" style="background:' + row.color + '"></span>' +
        '<span class="donut-legend-label">' + U.esc(row.label) + '</span><strong>' + salesAmount(row.value) + share + '</strong></div>';
    }).join('');
    const visual = showDonut
      ? '<div class="sales-gp-donut" aria-hidden="true" style="background:conic-gradient(' + segments.join(',') + ')"></div>'
      : '<p class="text-sm text-muted">Persentase kontribusi tersedia saat total GP positif dan semua kategori bernilai nol atau lebih.</p>';
    return '<div class="donut-wrap">' + visual + '<div class="donut-legend">' + legend + '</div></div>' +
      '<div class="text-sm text-muted">Total GP <strong>' + salesAmount(total) + '</strong></div>';
  }

  function renderSalesReport(report, rangeLabel) {
    const U = NS.utils;
    const subtitle = '<p class="card-subtitle">' + U.esc(rangeLabel) + '</p>';
    let comparison = '';
    if (report.previous) {
      const monthLabel = U.esc(U.formatMonthId(report.previous.month));
      const rows = [['Omzet', 'omzet'], ['GP', 'gp']].map(function ([label, key]) {
        const known = report.salespeople.filter(function (row) { return row[key] !== null; });
        const total = known.length ? known.reduce(function (sum, row) { return sum + row[key]; }, 0) : null;
        return '<tr><th scope="row">' + label + '</th><td>' + salesAmount(total) + '</td><td>' + salesAmount(report.previous[key]) + '</td></tr>';
      }).join('');
      comparison = '<section class="chart-card mb-4"><h2 class="card-title">Perbandingan dengan Bulan Lalu</h2>' +
        '<table class="sales-report-table"><thead><tr><th scope="col">Metrik</th><th scope="col">' + U.esc(rangeLabel) +
        '</th><th scope="col">' + monthLabel + ' (bulan penuh)</th></tr></thead><tbody>' + rows + '</tbody></table></section>';
    }
    return '<div class="charts-grid charts-grid-equal sales-charts">' +
      '<section class="chart-card"><div><h2 class="card-title">Omzet vs GP per Salesman</h2>' + subtitle + '</div>' +
        renderSalesBars(report.salespeople) + '</section>' +
      '<section class="chart-card"><div><h2 class="card-title">Kontribusi GP per Kategori</h2>' + subtitle + '</div>' +
        renderGpCategories(report.categories) + '</section></div>' + comparison;
  }

  NS.charts = {
    renderTrendLineChart: renderTrendLineChart,
    renderHorizontalBarChart: renderHorizontalBarChart,
    renderStatusDonutChart: renderStatusDonutChart,
    renderSalesReport: renderSalesReport,
  };
})(window);
