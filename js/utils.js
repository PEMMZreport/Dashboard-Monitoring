(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  const MONTHS_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];

  const MONTHS_SHORT_ID = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function getTodayWibClient() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const map = {};
      parts.forEach(function (p) { map[p.type] = p.value; });
      return map.year + '-' + map.month + '-' + map.day;
    } catch (e) {
      const d = new Date();
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }
  }

  function addDays(dateStr, delta) {
    const p = String(dateStr).split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function getPreviousMonth(ym) {
    const p = String(ym).split('-').map(Number);
    let y = p[0];
    let m = p[1] - 1;
    if (m === 0) {
      m = 12;
      y -= 1;
    }
    return y + '-' + pad2(m);
  }

  function getMonthOptions(currentMonth, countBack) {
    const list = [];
    let ym = currentMonth;
    const total = countBack || 6;
    for (let i = 0; i < total; i++) {
      list.push({ value: ym, label: formatMonthId(ym) });
      ym = getPreviousMonth(ym);
    }
    return list;
  }

  const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function formatDayDateId(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr || '-';
    const p = dateStr.slice(0, 10).split('-').map(Number);
    const dow = new Date(p[0], p[1] - 1, p[2]).getDay();
    return DAYS_ID[dow] + ', ' + p[2] + ' ' + MONTHS_SHORT_ID[p[1] - 1] + ' ' + p[0];
  }

  function formatDateId(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr || '-';
    const p = dateStr.slice(0, 10).split('-').map(Number);
    return p[2] + ' ' + MONTHS_SHORT_ID[p[1] - 1] + ' ' + p[0];
  }

  function formatMonthId(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '-';
    const p = ym.split('-').map(Number);
    return MONTHS_ID[p[1] - 1] + ' ' + p[0];
  }

  function formatNumber(val) {
    const n = Number(val || 0);
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n);
  }

  const GP_CATEGORIES = {
    jasa_zet: 'Jasa Zet',
    jasa_non_zet: 'Jasa Non Zet',
    sparepart: 'Sparepart',
    system_accessories: 'System & Accessories',
  };

  const RECORDED_OMZET = { kpi_id: 'RECORDED_OMZET', kpi_name: 'Total Omzet', unit_type: 'CURRENCY', unit_label: 'Rp' };

  function isOmzetKpiName(name) {
    return /^(?:total\s+)?omzet\b/i.test(String(name || '').trim());
  }

  function formatCurrency(val) {
    return 'Rp ' + formatNumber(Math.round(Number(val || 0)));
  }

  function formatServiceCounts(ops) {
    const counts = ops || {};
    const inCount = counts.service_in ?? 0;
    const outCount = counts.service_out ?? 0;
    return 'In: ' + formatNumber(inCount) + ' (' + formatNumber(counts.cumulative_in ?? inCount) +
      ') · Out: ' + formatNumber(outCount) + ' (' + formatNumber(counts.cumulative_out ?? outCount) + ')';
  }

  function formatKpiValue(val, unitType, unitLabel) {
    if (String(unitType).toUpperCase() === 'CURRENCY') {
      return formatCurrency(val);
    }
    return formatNumber(val) + (unitLabel ? ' ' + unitLabel : '');
  }

  function formatPercent(val) {
    return new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(Number(val || 0)) + '%';
  }

  function parseNumericString(raw) {
    const cleaned = String(raw == null ? '' : raw).replace(/[^\d]/g, '');
    return cleaned === '' ? '' : Number(cleaned);
  }

  function formatThousandsInput(raw) {
    const cleaned = String(raw == null ? '' : raw).replace(/[^\d]/g, '');
    if (cleaned === '') return '';
    return new Intl.NumberFormat('id-ID').format(Number(cleaned));
  }

  function salesTypeBadge(type) {
    const t = String(type || 'ALL').toUpperCase();
    if (t === 'B2B') return '<span class="badge badge-b2b">B2B</span>';
    if (t === 'B2C') return '<span class="badge badge-b2c">B2C</span>';
    return '<span class="badge badge-all">B2B &amp; B2C</span>';
  }

  function roleLabel(role) {
    const r = String(role || '').toUpperCase();
    if (r === 'MANAGER') return 'Sales Manager';
    if (r === 'SPV') return 'SPV';
    return 'Sales';
  }

  function statusColorBadge(color) {
    if (color === 'GREEN') return '<span class="badge badge-green">&#9679; On Track</span>';
    if (color === 'YELLOW') return '<span class="badge badge-yellow">&#9650; Perlu Perhatian</span>';
    return '<span class="badge badge-red">&#9632; Di Bawah Target</span>';
  }

  function approvalStatusBadge(status) {
    const s = String(status || '').toUpperCase();
    if (s === 'APPROVED') return '<span class="badge badge-green">Disetujui</span>';
    if (s === 'PENDING') return '<span class="badge badge-yellow">Menunggu Approval</span>';
    if (s === 'REJECTED') return '<span class="badge badge-red">Ditolak</span>';
    if (s === 'SUPERSEDED') return '<span class="badge badge-neutral">Digantikan</span>';
    return '<span class="badge badge-neutral">' + esc(s) + '</span>';
  }

  /* Export CSV (UTF-8 BOM — aman untuk Excel Indonesia) */
  function exportToCsv(filename, headers, rows) {
    const escapeCell = function (val) {
      const s = String(val == null ? '' : val);
      if (/[",\n\r;]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
      return s;
    };
    const lines = [headers.map(escapeCell).join(',')].concat(
      rows.map(function (r) { return r.map(escapeCell).join(','); })
    );
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.csv') ? filename : filename + '.csv');
  }

  /* Export Excel (.xls — HTML Table Excel kompatibel langsung tanpa library eksternal) */
  function exportToExcel(filename, title, headers, rows) {
    const headHtml = '<tr>' + headers.map(function (h) {
      return '<th style="background:#B11E24;color:#FFFFFF;font-weight:bold;border:1px solid #CBD5E1;padding:6px;">' + esc(h) + '</th>';
    }).join('') + '</tr>';

    const bodyHtml = rows.map(function (r) {
      return '<tr>' + r.map(function (cell) {
        return '<td style="border:1px solid #E2E8F0;padding:6px;">' + esc(cell) + '</td>';
      }).join('') + '</tr>';
    }).join('');

    const html =
      '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
      'xmlns:x="urn:schemas-microsoft-com:office:excel" ' +
      'xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="UTF-8" /></head><body>' +
      '<h3>' + esc(title) + '</h3>' +
      '<table border="1" cellspacing="0" cellpadding="4">' + headHtml + bodyHtml + '</table>' +
      '</body></html>';

    const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.xls') ? filename : filename + '.xls');
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  const ICONS = {
    dashboard: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    plusCircle: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    checkSquare: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    sliders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    logout: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    alert: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    settings: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  };

  NS.utils = {
    esc: esc,
    pad2: pad2,
    round2: round2,
    getTodayWibClient: getTodayWibClient,
    addDays: addDays,
    getPreviousMonth: getPreviousMonth,
    getMonthOptions: getMonthOptions,
    formatDateId: formatDateId,
    formatDayDateId: formatDayDateId,
    formatMonthId: formatMonthId,
    formatNumber: formatNumber,
    formatCurrency: formatCurrency,
    formatServiceCounts: formatServiceCounts,
    GP_CATEGORIES: GP_CATEGORIES,
    RECORDED_OMZET: RECORDED_OMZET,
    isOmzetKpiName: isOmzetKpiName,
    formatKpiValue: formatKpiValue,
    formatPercent: formatPercent,
    parseNumericString: parseNumericString,
    formatThousandsInput: formatThousandsInput,
    salesTypeBadge: salesTypeBadge,
    roleLabel: roleLabel,
    statusColorBadge: statusColorBadge,
    approvalStatusBadge: approvalStatusBadge,
    exportToCsv: exportToCsv,
    exportToExcel: exportToExcel,
    ICONS: ICONS,
  };
})(window);
