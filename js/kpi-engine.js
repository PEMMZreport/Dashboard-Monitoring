/**
 * Pure KPI Engine — mengacu pada docs/02-SOP-dan-Aturan-KPI.md (Versi Tanpa Bobot %)
 * - Total Skor KPI = Rata-rata setara (Equal Average) dari seluruh KPI aktif (Uncapped > 100%)
 * - Weekly B2B = Senin s/d Sabtu (Minggu libur); Weekly B2C = Senin s/d Minggu
 * - Daily = Tanggal terpilih (<= Hari H)
 */
(function (global) {
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function addDays(dateStr, delta) {
    const p = String(dateStr).split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    d.setDate(d.getDate() + delta);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function getDayOfWeek(dateStr) {
    const p = String(dateStr).split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).getDay(); // 0 = Minggu, 1 = Senin, ..., 6 = Sabtu
  }

  function isSunday(dateStr) {
    return getDayOfWeek(dateStr) === 0;
  }

  function getMondayOfWeek(dateStr) {
    const dow = getDayOfWeek(dateStr);
    const diff = dow === 0 ? -6 : 1 - dow;
    return addDays(dateStr, diff);
  }

  function listDatesBetween(startStr, endStr, maxDays) {
    const out = [];
    if (!startStr || !endStr || startStr > endStr) return out;
    let cur = startStr;
    const limit = maxDays || 35;
    while (cur <= endStr && out.length < limit) {
      out.push(cur);
      cur = addDays(cur, 1);
    }
    return out;
  }

  /**
   * Hitung rentang tanggal sesuai periode & tipe sales:
   * - daily: tepat tanggal refDate
   * - weekly: minggu kalender dari refDate (B2B: Senin-Sabtu, B2C/ALL: Senin-Minggu), dibatasi <= todayWib
   * - monthly: 1 s/d todayWib (jika bulan berjalan) atau 1 s/d akhir bulan (jika bulan lalu)
   */
  function computeDateRange(period, refDate, periodMonth, todayWib, salesType) {
    const st = String(salesType || 'ALL').toUpperCase();

    if (period === 'daily') {
      return { start: refDate, end: refDate, calendarEnd: refDate };
    }

    if (period === 'weekly') {
      const monday = getMondayOfWeek(refDate);
      const calendarEnd = addDays(monday, st === 'B2B' ? 5 : 6); // B2B Sabtu (+5), B2C Minggu (+6)
      let effectiveEnd = calendarEnd > todayWib ? todayWib : calendarEnd;
      if (effectiveEnd < monday) effectiveEnd = monday;
      return {
        start: monday,
        end: effectiveEnd,
        calendarEnd: calendarEnd,
      };
    }

    // Monthly
    const monthStart = periodMonth + '-01';
    const parts = periodMonth.split('-').map(Number);
    const lastDay = new Date(parts[0], parts[1], 0).getDate();
    const monthFullEnd = periodMonth + '-' + pad2(lastDay);
    const currentMonth = todayWib.slice(0, 7);
    if (periodMonth === currentMonth) {
      return { start: monthStart, end: todayWib, calendarEnd: monthFullEnd };
    }
    return { start: monthStart, end: monthFullEnd, calendarEnd: monthFullEnd };
  }

  function countWorkDays(startStr, endStr, salesType) {
    const isB2B = String(salesType || '').toUpperCase() === 'B2B';
    const days = listDatesBetween(startStr, endStr, 35);
    return days.filter(function (d) {
      return !(isB2B && isSunday(d));
    }).length;
  }

  function getStatusColor(totalScore) {
    const score = Number(totalScore || 0);
    if (score >= 100) return 'GREEN';
    if (score >= 70) return 'YELLOW';
    return 'RED';
  }

  /**
   * Hitung rincian & total skor KPI (Rata-rata setara tanpa bobot %, UNCAPPED > 100%).
   */
  function calculateKpiBreakdown(userTargets, approvedEntries, period, kpiMap) {
    const items = (userTargets || []).map(function (t) {
      const meta = (kpiMap && kpiMap[t.kpi_id]) || {
        kpi_name: t.kpi_id,
        unit_type: 'NUMBER',
        unit_label: '',
      };

      const actual = (approvedEntries || [])
        .filter(function (a) { return String(a.kpi_id) === String(t.kpi_id); })
        .reduce(function (sum, a) { return sum + Number(a.actual_value || 0); }, 0);

      const targetVal =
        period === 'daily'
          ? Number(t.target_daily || 0)
          : period === 'weekly'
            ? Number(t.target_weekly || 0)
            : Number(t.target_monthly || 0);

      const achievementPct = targetVal > 0 ? (actual / targetVal) * 100 : 0; // UNCAPPED

      return {
        kpi_id: t.kpi_id,
        kpi_name: meta.kpi_name,
        unit_type: meta.unit_type,
        unit_label: meta.unit_label,
        target: targetVal,
        actual: actual,
        achievement_pct: round2(achievementPct),
      };
    });

    const totalScore =
      items.length > 0
        ? round2(
            items.reduce(function (sum, item) { return sum + item.achievement_pct; }, 0) / items.length
          )
        : 0;

    return {
      kpis: items,
      totalScore: totalScore,
      statusColor: getStatusColor(totalScore),
    };
  }

  function validateTargetSetup(items) {
    if (!Array.isArray(items) || items.length === 0) {
      return { valid: false, error: 'Pilih minimal 1 poin KPI aktif.' };
    }
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const td = Number(it.target_daily);
      const tw = Number(it.target_weekly);
      const tm = Number(it.target_monthly);
      if (isNaN(td) || td <= 0 || isNaN(tw) || tw <= 0 || isNaN(tm) || tm <= 0) {
        return { valid: false, error: 'Target Daily, Weekly, dan Monthly setiap KPI aktif harus lebih dari 0.' };
      }
    }
    return { valid: true, error: '' };
  }

  function validateSubmission(entryDate, todayWib, reason, entries, salesType) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(entryDate || ''))) {
      return { valid: false, error: 'Tanggal pencapaian tidak valid.' };
    }
    if (entryDate > todayWib) {
      return { valid: false, error: 'Tidak diperbolehkan menginput tanggal masa depan.' };
    }
    if (String(salesType || '').toUpperCase() === 'B2B' && isSunday(entryDate)) {
      return {
        valid: false,
        isHoliday: true,
        error: 'Hari Minggu adalah hari libur untuk Sales B2B — tidak dapat menginput pencapaian pada hari Minggu.',
      };
    }
    if (!Array.isArray(entries) || entries.length === 0) {
      return { valid: false, error: 'Isi Total Omzet atau minimal satu poin KPI.' };
    }
    for (let i = 0; i < entries.length; i++) {
      const val = Number(entries[i].actual_value);
      if (entries[i].actual_value === '' || isNaN(val) || val < 0) {
        return { valid: false, error: 'Angka pencapaian tidak boleh kosong atau kurang dari 0.' };
      }
    }
    const isBackdate = entryDate < todayWib;
    if (isBackdate && String(reason || '').trim().length < 5) {
      return { valid: false, error: 'Alasan pengajuan backdate wajib diisi (minimal 5 karakter).' };
    }
    return { valid: true, isBackdate: isBackdate, error: '' };
  }

  const engine = {
    addDays: addDays,
    getDayOfWeek: getDayOfWeek,
    isSunday: isSunday,
    getMondayOfWeek: getMondayOfWeek,
    listDatesBetween: listDatesBetween,
    countWorkDays: countWorkDays,
    computeDateRange: computeDateRange,
    getStatusColor: getStatusColor,
    calculateKpiBreakdown: calculateKpiBreakdown,
    validateTargetSetup: validateTargetSetup,
    validateSubmission: validateSubmission,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = engine;
  } else {
    const NS = (global.SalesKPI = global.SalesKPI || {});
    NS.engine = engine;
  }
})(typeof window !== 'undefined' ? window : globalThis);
