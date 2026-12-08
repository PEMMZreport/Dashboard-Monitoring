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

  NS.charts = {
    renderTrendLineChart: renderTrendLineChart,
    renderHorizontalBarChart: renderHorizontalBarChart,
    renderStatusDonutChart: renderStatusDonutChart,
  };
})(window);
