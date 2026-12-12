/**
 * Mock API Lokal (localStorage) — 1:1 Mirror dari backend-gas/Code.gs
 * - Tanpa Bobot % (Rata-rata setara antar KPI aktif, Uncapped)
 * - Weekly B2B: Senin-Sabtu (Minggu libur); Weekly B2C: Senin-Minggu
 * - Modul Info Operasional (Tidak mengubah % Skor KPI):
 *   1) Komplain (multi-item: keterangan masalah + Nomor SRO)
 *   2) Jumlah Service In dan Service Out per periode, dengan akumulasi bulan di dalam kurung
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});
  const STORAGE_KEY = 'sales_kpi_demo_db_v3';

  function id(prefix) {
    return prefix + '-' + Math.random().toString(36).slice(2, 10).toUpperCase();
  }

  function createSeedDb() {
    const U = NS.utils;
    const E = NS.engine;
    const today = U.getTodayWibClient();
    const thisMonth = today.slice(0, 7);
    const prevMonth = U.getPreviousMonth(thisMonth);
    const nowIso = new Date().toISOString();

    const users = [
      { user_id: 'USR-001', name: 'Budi Hartono', email: 'manager@company.com', password: 'Manager123!', role: 'MANAGER', sales_type: 'ALL', spv_id: '', initial_service_stock: 0, is_active: true },
      { user_id: 'USR-002', name: 'Rina Wijaya', email: 'spv.b2b@company.com', password: 'Sales123!', role: 'SPV', sales_type: 'B2B', spv_id: '', initial_service_stock: 8, is_active: true },
      { user_id: 'USR-003', name: 'Hendra Kusuma', email: 'spv.b2c@company.com', password: 'Sales123!', role: 'SPV', sales_type: 'B2C', spv_id: '', initial_service_stock: 6, is_active: true },
      { user_id: 'USR-004', name: 'Andi Pratama', email: 'andi.b2b@company.com', password: 'Sales123!', role: 'SALES', sales_type: 'B2B', spv_id: 'USR-002', initial_service_stock: 12, is_active: true },
      { user_id: 'USR-005', name: 'Sinta Maharani', email: 'sinta.b2b@company.com', password: 'Sales123!', role: 'SALES', sales_type: 'B2B', spv_id: 'USR-002', initial_service_stock: 10, is_active: true },
      { user_id: 'USR-006', name: 'Dewi Lestari', email: 'dewi.b2c@company.com', password: 'Sales123!', role: 'SALES', sales_type: 'B2C', spv_id: 'USR-003', initial_service_stock: 15, is_active: true },
      { user_id: 'USR-007', name: 'Fajar Nugroho', email: 'fajar.b2c@company.com', password: 'Sales123!', role: 'SALES', sales_type: 'B2C', spv_id: 'USR-003', initial_service_stock: 9, is_active: true },
    ];

    const kpis = [
      { kpi_id: 'KPI-001', kpi_name: 'Omzet Penjualan', sales_type_scope: 'ALL', unit_type: 'CURRENCY', unit_label: 'Rp', is_active: true },
      { kpi_id: 'KPI-002', kpi_name: 'Company Visit', sales_type_scope: 'B2B', unit_type: 'NUMBER', unit_label: 'Visit', is_active: true },
      { kpi_id: 'KPI-003', kpi_name: 'Proposal Terkirim', sales_type_scope: 'B2B', unit_type: 'NUMBER', unit_label: 'Proposal', is_active: true },
      { kpi_id: 'KPI-004', kpi_name: 'Jumlah Closing', sales_type_scope: 'B2C', unit_type: 'NUMBER', unit_label: 'Closing', is_active: true },
      { kpi_id: 'KPI-005', kpi_name: 'Prospek / Leads Baru', sales_type_scope: 'B2C', unit_type: 'NUMBER', unit_label: 'Leads', is_active: true },
    ];

    const demoGpKpis = [
      { id: 'KPI-006', name: 'GP Jasa Zet', rate: 0.11 },
      { id: 'KPI-007', name: 'GP Jasa Non Zet', rate: 0.06 },
      { id: 'KPI-008', name: 'GP Spareparts', rate: 0.05 },
      { id: 'KPI-009', name: 'GP System & Accessories', rate: 0.03 },
    ];
    demoGpKpis.forEach(function (kpi) {
      kpis.push({ kpi_id: kpi.id, kpi_name: kpi.name, sales_type_scope: 'ALL', unit_type: 'CURRENCY', unit_label: 'Rp', is_active: true });
    });

    const targets = [];
    [prevMonth, thisMonth].forEach(function (month) {
      ['USR-002', 'USR-004', 'USR-005'].forEach(function (uid) {
        const mult = uid === 'USR-002' ? 1.5 : 1;
        [
          { kpi_id: 'KPI-001', td: 5000000 * mult, tw: 30000000 * mult, tm: 120000000 * mult },
          { kpi_id: 'KPI-002', td: 4, tw: 24, tm: 96 },
          { kpi_id: 'KPI-003', td: 2, tw: 12, tm: 48 },
        ].forEach(function (t) {
          targets.push({
            target_id: id('TGT'),
            period_month: month,
            user_id: uid,
            kpi_id: t.kpi_id,
            target_daily: t.td,
            target_weekly: t.tw,
            target_monthly: t.tm,
          });
        });
      });

      ['USR-003', 'USR-006', 'USR-007'].forEach(function (uid) {
        const mult = uid === 'USR-003' ? 1.4 : 1;
        [
          { kpi_id: 'KPI-001', td: 2500000 * mult, tw: 17500000 * mult, tm: 75000000 * mult },
          { kpi_id: 'KPI-004', td: 4, tw: 28, tm: 120 },
          { kpi_id: 'KPI-005', td: 10, tw: 70, tm: 300 },
        ].forEach(function (t) {
          targets.push({
            target_id: id('TGT'),
            period_month: month,
            user_id: uid,
            kpi_id: t.kpi_id,
            target_daily: t.td,
            target_weekly: t.tw,
            target_monthly: t.tm,
          });
        });
      });
    });

    targets.filter(function (target) { return target.kpi_id === 'KPI-001'; }).forEach(function (target) {
      demoGpKpis.forEach(function (kpi) {
        targets.push({
          target_id: id('TGT'),
          period_month: target.period_month,
          user_id: target.user_id,
          kpi_id: kpi.id,
          target_daily: Math.round(target.target_daily * kpi.rate),
          target_weekly: Math.round(target.target_weekly * kpi.rate),
          target_monthly: Math.round(target.target_monthly * kpi.rate),
        });
      });
    });

    const achievements = [];
    const serviceOps = [];

    function pushBatch(uid, dateStr, items, opsData, opts) {
      const bid = id('BAT');
      const status = (opts && opts.status) || 'APPROVED';
      const isBackdate = Boolean(opts && opts.backdate);
      const reason = (opts && opts.reason) || '';

      const omzet = items.find(function (item) { return item[0] === 'KPI-001'; });
      const gpItems = omzet ? demoGpKpis.map(function (kpi) {
        return [kpi.id, Math.round(omzet[1] * kpi.rate)];
      }) : [];
      items.concat(gpItems).forEach(function (it) {
        achievements.push({
          entry_id: id('ENT'),
          batch_id: bid,
          user_id: uid,
          entry_date: dateStr,
          kpi_id: it[0],
          actual_value: it[1],
          is_backdate: isBackdate,
          reason: reason,
          status: status,
          approver_id: (opts && opts.approver_id) || '',
          approver_note: (opts && opts.approver_note) || '',
          submitted_at: (opts && opts.submitted_at) || nowIso,
          reviewed_at: (opts && opts.reviewed_at) || '',
        });
      });

      if (opsData) {
        serviceOps.push({
          ops_id: id('OPS'),
          batch_id: bid,
          user_id: uid,
          entry_date: dateStr,
          service_in: Number(opsData.service_in || 0),
          service_out: Number(opsData.service_out || 0),
          complaints: Array.isArray(opsData.complaints) ? opsData.complaints : [],
          is_backdate: isBackdate,
          reason: reason,
          status: status,
          approver_id: (opts && opts.approver_id) || '',
          approver_note: (opts && opts.approver_note) || '',
          submitted_at: (opts && opts.submitted_at) || nowIso,
          reviewed_at: (opts && opts.reviewed_at) || '',
        });
      }
    }

    for (let offset = -7; offset <= 0; offset++) {
      const d = U.addDays(today, offset);
      const sun = E.isSunday(d);
      const isToday = offset === 0;

      if (!sun) {
        pushBatch(
          'USR-004',
          d,
          [['KPI-001', 5600000], ['KPI-002', 5], ['KPI-003', 2]],
          {
            service_in: isToday ? 3 : 2,
            service_out: isToday ? 1 : 2,
            complaints: isToday
              ? [
                  { description: 'Unit mesin klien tidak bisa menyala saat instalasi', sro_no: 'SRO-2026-104' },
                  { description: 'Klaim garansi modul sensor korporat', sro_no: 'SRO-2026-108' },
                ]
              : offset === -2
                ? [{ description: 'Sparepart pengganti terlambat datang', sro_no: 'SRO-2026-091' }]
                : [],
          }
        );

        pushBatch(
          'USR-005',
          d,
          [['KPI-001', 4200000], ['KPI-002', 3], ['KPI-003', 2]],
          {
            service_in: 1,
            service_out: isToday ? 2 : 1,
            complaints: isToday
              ? [{ description: 'Komplain kalibrasi alat tidak akurat', sro_no: 'SRO-2026-112' }]
              : [],
          }
        );

        pushBatch(
          'USR-002',
          d,
          [['KPI-001', 7800000], ['KPI-002', 4], ['KPI-003', 2]],
          { service_in: 1, service_out: 1, complaints: [] }
        );
      }

      pushBatch(
        'USR-006',
        d,
        [['KPI-001', 2800000], ['KPI-004', 4], ['KPI-005', 11]],
        {
          service_in: isToday ? 4 : 2,
          service_out: isToday ? 2 : 2,
          complaints: isToday
            ? [{ description: 'Service baterai drop setelah 1 minggu pemakaian', sro_no: 'SRO-2026-205' }]
            : [],
        }
      );

      pushBatch(
        'USR-003',
        d,
        [['KPI-001', 3100000], ['KPI-004', 3], ['KPI-005', 10]],
        { service_in: 1, service_out: 1, complaints: [] }
      );

      if (!isToday) {
        pushBatch(
          'USR-007',
          d,
          [['KPI-001', 1500000], ['KPI-004', 2], ['KPI-005', 7]],
          {
            service_in: 2,
            service_out: 1,
            complaints: offset === -1
              ? [{ description: 'Tombol power macet tidak bisa ditekan', sro_no: 'SRO-2026-198' }]
              : [],
          }
        );
      }
    }

    let backdateB2b = U.addDays(today, -1);
    if (E.isSunday(backdateB2b)) backdateB2b = U.addDays(today, -2);

    pushBatch(
      'USR-004',
      backdateB2b,
      [['KPI-001', 7200000], ['KPI-002', 5], ['KPI-003', 3]],
      {
        service_in: 3,
        service_out: 1,
        complaints: [{ description: 'Susulan komplain adaptor panas dari PT Maju', sro_no: 'SRO-2026-099' }],
      },
      {
        backdate: true,
        status: 'PENDING',
        reason: 'Revisi konfirmasi PO klien korporat yang baru masuk malam hari',
      }
    );

    pushBatch(
      'USR-002',
      backdateB2b,
      [['KPI-001', 9500000], ['KPI-002', 5], ['KPI-003', 3]],
      { service_in: 2, service_out: 1, complaints: [] },
      {
        backdate: true,
        status: 'PENDING',
        reason: 'Tambahan closing kunjungan tender di luar kota',
      }
    );

    return {
      users: users,
      kpis: kpis,
      targets: targets,
      achievements: achievements,
      serviceOps: serviceOps,
      monthlySalesBaseline: users.filter(function (user) { return user.role === 'SALES'; }).map(function (user, index) {
        return { period_month: prevMonth, user_id: user.user_id, omzet: 34000000 + index * 2800000, gp: 8900000 + index * 700000 };
      }),
      sessions: [],
      passwordResets: [],
    };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.serviceOps)) parsed.serviceOps = [];
        return parsed;
      }
    } catch (e) {}
    const seeded = createSeedDb();
    saveDb(seeded);
    return seeded;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (e) {}
  }

  function resetDb() {
    const seeded = createSeedDb();
    saveDb(seeded);
    return seeded;
  }

  function sanitizeUser(u) {
    return {
      user_id: u.user_id,
      name: u.name,
      email: u.email,
      role: u.role,
      sales_type: u.sales_type || 'ALL',
      spv_id: u.spv_id || '',
      initial_service_stock: Number(u.initial_service_stock || 0),
      is_active: Boolean(u.is_active),
    };
  }

  function validateComplaintsAndService(rawComplaints, serviceInRaw, serviceOutRaw) {
    const sIn = Number(serviceInRaw === '' || serviceInRaw == null ? 0 : serviceInRaw);
    const sOut = Number(serviceOutRaw === '' || serviceOutRaw == null ? 0 : serviceOutRaw);
    if (!Number.isSafeInteger(sIn) || sIn < 0 || !Number.isSafeInteger(sOut) || sOut < 0) {
      return { ok: false, error: 'Service In dan Service Out harus diisi dengan jumlah unit bulat, minimal 0.' };
    }

    const list = Array.isArray(rawComplaints) ? rawComplaints : [];
    const cleaned = [];
    for (let i = 0; i < list.length; i++) {
      const desc = String((list[i] && list[i].description) || '').trim();
      const sro = String((list[i] && list[i].sro_no) || '').trim();
      if (!desc && !sro) continue;
      if (!desc || !sro) {
        return {
          ok: false,
          error: 'Komplain ke-' + (i + 1) + ' belum lengkap: Keterangan Komplain dan Nomor SRO wajib diisi keduanya.',
        };
      }
      cleaned.push({ description: desc, sro_no: sro });
    }

    return { ok: true, service_in: sIn, service_out: sOut, complaints: cleaned };
  }

  function buildUserServiceSummary(u, uRange, allApprovedOps, isSundayFn, cumulativeMonth) {
    const uType = u.sales_type || 'ALL';
    const userOps = (allApprovedOps || []).filter(function (o) {
      if (o.user_id !== u.user_id) return false;
      if (uType === 'B2B' && isSundayFn(o.entry_date)) return false;
      return true;
    });

    const periodOps = userOps.filter(function (o) {
      return o.entry_date >= uRange.start && o.entry_date <= uRange.end;
    });
    const cumulativeOps = userOps.filter(function (o) {
      return o.entry_date.slice(0, 7) === cumulativeMonth && o.entry_date <= uRange.end;
    });

    const periodIn = periodOps.reduce(function (s, o) { return s + Number(o.service_in || 0); }, 0);
    const periodOut = periodOps.reduce(function (s, o) { return s + Number(o.service_out || 0); }, 0);
    const cumIn = cumulativeOps.reduce(function (s, o) { return s + Number(o.service_in || 0); }, 0);
    const cumOut = cumulativeOps.reduce(function (s, o) { return s + Number(o.service_out || 0); }, 0);

    const complaints = [];
    periodOps.forEach(function (o) {
      (o.complaints || []).forEach(function (c) {
        complaints.push({
          entry_date: o.entry_date,
          user_id: u.user_id,
          user_name: u.name,
          sales_type: uType,
          description: c.description,
          sro_no: c.sro_no,
        });
      });
    });
    complaints.sort(function (a, b) { return String(b.entry_date).localeCompare(String(a.entry_date)); });

    return {
      service_in: periodIn,
      service_out: periodOut,
      cumulative_in: cumIn,
      cumulative_out: cumOut,
      complaint_count: complaints.length,
      complaints: complaints,
    };
  }

  function groupBatches(rows, opsByBatch, userMap, kpiMap) {
    const map = {};
    rows.forEach(function (r) {
      if (!map[r.batch_id]) {
        const sub = userMap[r.user_id] || { name: r.user_id, role: 'SALES', sales_type: 'B2B' };
        const app = r.approver_id ? userMap[r.approver_id] : null;
        const ops = (opsByBatch && opsByBatch[r.batch_id]) || null;
        map[r.batch_id] = {
          batch_id: r.batch_id,
          user_id: r.user_id,
          user_name: sub.name,
          user_role: sub.role,
          sales_type: sub.sales_type || 'ALL',
          entry_date: r.entry_date,
          is_backdate: Boolean(r.is_backdate),
          reason: r.reason || '',
          status: r.status,
          approver_id: r.approver_id || '',
          approver_name: app ? app.name : '',
          approver_note: r.approver_note || '',
          submitted_at: r.submitted_at || '',
          reviewed_at: r.reviewed_at || '',
          service_in: ops ? Number(ops.service_in || 0) : 0,
          service_out: ops ? Number(ops.service_out || 0) : 0,
          complaints: ops && Array.isArray(ops.complaints) ? ops.complaints : [],
          items: [],
        };
      }
      const omzet = NS.utils.RECORDED_OMZET;
      const meta = (r.kpi_id === omzet.kpi_id ? omzet : kpiMap[r.kpi_id]) ||
        { kpi_name: r.kpi_id, unit_type: 'NUMBER', unit_label: '' };
      map[r.batch_id].items.push({
        entry_id: r.entry_id,
        kpi_id: r.kpi_id,
        kpi_name: meta.kpi_name,
        unit_type: meta.unit_type,
        unit_label: meta.unit_label,
        actual_value: Number(r.actual_value || 0),
      });
    });
    return Object.values(map).sort(function (a, b) {
      return String(b.submitted_at).localeCompare(String(a.submitted_at));
    });
  }

  function countPendingFor(me, db) {
    if (me.role === 'SALES') return 0;
    const subIds = db.users
      .filter(function (u) {
        if (me.role === 'SPV') return u.role === 'SALES' && u.spv_id === me.user_id;
        return u.role === 'SPV';
      })
      .map(function (u) { return u.user_id; });
    const set = {};
    db.achievements.forEach(function (a) {
      if (a.status === 'PENDING' && subIds.indexOf(a.user_id) !== -1) set[a.batch_id] = true;
    });
    return Object.keys(set).length;
  }

  function buildSalesReport(members, achievements, kpiMap, period, month, baseline) {
    const report = summarizeSalesPeriod(members, achievements, kpiMap);
    report.previous = null;
    if (period !== 'monthly') return report;

    const previousMonth = NS.utils.getPreviousMonth(month);
    const previousRange = { start: previousMonth + '-01', end: previousMonth + '-31' };
    const previousMembers = members.map(function (member) {
      return Object.assign({}, member, { user_date_range: previousRange });
    });
    const previousReport = summarizeSalesPeriod(previousMembers, achievements, kpiMap);
    const matched = new Map(previousReport.salespeople.map(function (row) { return [row.user_id, row]; }));
    const visibleIds = new Set(members.map(function (member) { return String(member.user_id); }));
    const rows = baseline || [];
    rows.forEach(function (row) {
      const userId = String(row.user_id);
      if (row.period_month !== previousMonth || !visibleIds.has(userId)) return;
      if (typeof row.omzet !== 'number' || typeof row.gp !== 'number') return;
      matched.set(userId, row);
    });
    report.previous = { month: previousMonth, omzet: null, gp: null };
    matched.forEach(function (row) {
      ['omzet', 'gp'].forEach(function (metric) {
        if (row[metric] !== null) report.previous[metric] = (report.previous[metric] || 0) + row[metric];
      });
    });
    return report;
  }

  function getGpKpiCategory(name) {
    const match = name.match(/^(?:gp|gross profit)\s+(.+)$/);
    if (!match) return '';
    const category = match[1].replace(/^penjualan\s+/, '').replace(/\bnonzet\b/, 'non zet');
    if (/^(?:jasa )?zet$/.test(category)) return 'jasa_zet';
    if (/^(?:jasa )?non zet$/.test(category)) return 'jasa_non_zet';
    if (/^spare\s?parts?$/.test(category)) return 'sparepart';
    if (/^(?:systems?\s*(?:&|and|dan)\s*accessories|s\s*&\s*a|sa)$/.test(category)) return 'system_accessories';
    return '';
  }

  function isOmzetKpi(id, kpiMap) {
    const kpi = kpiMap[id];
    return id === NS.utils.RECORDED_OMZET.kpi_id || NS.utils.isOmzetKpiName(kpi && kpi.kpi_name);
  }

  function isTotalOmzetName(name) {
    return ['omzet', 'omzet penjualan', 'total omzet', 'total omzet penjualan'].indexOf(name) !== -1;
  }

  function findRecordedOmzet(values, kpiMap) {
    const id = NS.utils.RECORDED_OMZET.kpi_id;
    if (values[id] !== undefined) return values[id];
    const previousKpi = Object.keys(values).find(function (id) {
      return kpiMap[id] && isTotalOmzetName(String(kpiMap[id].kpi_name).trim().toLowerCase().replace(/\s+/g, ' '));
    });
    return previousKpi ? values[previousKpi] : null;
  }

  function summarizeSalesPeriod(members, achievements, kpiMap) {
    const byUser = new Map();
    members.forEach(function (member) {
      byUser.set(String(member.user_id), { member: member, omzetByDay: new Map(), gpByCategory: {} });
    });

    function findIncludedUser(row) {
      const record = byUser.get(String(row.user_id));
      if (!record) return null;
      const member = record.member;
      const range = member.user_date_range;
      if (row.entry_date < range.start || row.entry_date > range.end) return null;
      if (member.sales_type === 'B2B' && NS.engine.isSunday(row.entry_date)) return null;
      return record;
    }

    achievements.forEach(function (row) {
      const record = findIncludedUser(row);
      const omzet = NS.utils.RECORDED_OMZET;
      const isRecorded = row.kpi_id === omzet.kpi_id;
      const kpi = isRecorded ? omzet : kpiMap[row.kpi_id];
      if (!record || !kpi) return;
      const name = String(kpi.kpi_name).toLowerCase().replace(/[-–—:()]+/g, ' ').replace(/\s+/g, ' ').trim();
      const actual = Number(row.actual_value);
      if (row.actual_value === '' || row.actual_value == null || !Number.isFinite(actual)) return;
      const gpCategory = getGpKpiCategory(name);
      if (gpCategory) {
        record.gpByCategory[gpCategory] = (record.gpByCategory[gpCategory] || 0) + actual;
        return;
      }
      const isTotal = isRecorded || isTotalOmzetName(name);
      const isCategory = String(kpi.unit_type).toUpperCase() === 'CURRENCY' &&
        /^(?:penjualan )?(?:jasa zet|jasa non zet|spare\s?parts?|system\s*&\s*accessories|s\s*&\s*a)$/.test(name);
      if (!isTotal && !isCategory && !/^omzet\b/.test(name)) return;
      const day = record.omzetByDay.get(row.entry_date) || { total: null, subtotal: 0 };
      if (isRecorded || (isTotal && day.total === null)) day.total = actual;
      if (!isTotal) day.subtotal += actual;
      record.omzetByDay.set(row.entry_date, day);
    });

    const categories = {};
    const salespeople = [];
    byUser.forEach(function (record) {
      let omzet = null;
      let gp = null;
      record.omzetByDay.forEach(function (day) {
        omzet = (omzet || 0) + (day.total === null ? day.subtotal : day.total);
      });
      Object.keys(record.gpByCategory).forEach(function (key) {
        const value = record.gpByCategory[key];
        gp = (gp || 0) + value;
        categories[key] = (categories[key] || 0) + value;
      });
      if (omzet !== null || gp !== null) {
        salespeople.push({ user_id: String(record.member.user_id), name: record.member.name, omzet: omzet, gp: gp });
      }
    });
    salespeople.sort(function (a, b) { return (b.omzet || 0) - (a.omzet || 0) || a.name.localeCompare(b.name); });

    return { salespeople: salespeople, categories: categories };
  }

  function leadService(db) {
    function readLeads() {
      return (db.leads || []).slice();
    }

    function writeLeads(rows) {
      db.leads = rows;
      saveDb(db);
    }

    function hasLeadInput(lead) {
      return lead && ['name', 'phone', 'needs', 'temperature', 'outcome', 'follow_up', 'notes'].some(function (field) {
        return String(lead[field] ?? '').trim() !== '';
      });
    }

    function normalizeLeadPhone(value) {
      const text = String(value ?? '').trim();
      if (!/^\+?[\d\s.()-]+$/.test(text)) return '';
      let digits = text.replace(/\D/g, '');
      if (digits.startsWith('00')) digits = digits.slice(2);
      if (digits.startsWith('0')) digits = '62' + digits.slice(1);
      if (!text.startsWith('+') && digits.startsWith('8')) digits = '62' + digits;
      return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
    }

    function validateLeadInput(payload) {
      const lead = {};
      ['name', 'needs', 'temperature', 'outcome', 'follow_up', 'notes'].forEach(function (field) {
        lead[field] = String(payload[field] ?? '').trim();
      });
      lead.phone = normalizeLeadPhone(payload.phone);
      if (!lead.name || !lead.needs || !lead.phone) {
        return { ok: false, error: 'Isi nama, kebutuhan customer, dan nomor HP/WhatsApp yang valid.' };
      }
      if (!['Cold', 'Warm', 'Hot'].includes(lead.temperature)) return { ok: false, error: 'Pilih CWH: Cold, Warm, atau Hot.' };
      if (lead.outcome && !['Win', 'Lost', 'Negotiation'].includes(lead.outcome)) return { ok: false, error: 'Hasil lead tidak valid.' };
      if (lead.follow_up && (!/^\d{4}-\d{2}-\d{2}$/.test(lead.follow_up) || NS.engine.addDays(lead.follow_up, 0) !== lead.follow_up)) {
        return { ok: false, error: 'Tanggal follow-up tidak valid.' };
      }
      return { ok: true, lead: lead };
    }

    function leadScope(me, users) {
      return new Set([String(me.user_id)].concat(me.role === 'SPV' ? users.filter(function (user) {
        return user.role === 'SALES' && String(user.spv_id) === String(me.user_id);
      }).map(function (user) { return String(user.user_id); }) : []));
    }

    function publicLead(lead, ownerName) {
      const result = Object.assign({}, lead, { phone: '+' + lead.phone, owner_name: ownerName || '' });
      delete result.daily_batch_id;
      return result;
    }

    function duplicateLead(me, lead, scope) {
      const visible = me.role === 'MANAGER' || scope.has(String(lead.owner_id));
      return {
        ok: false,
        code: 'LEAD_DUPLICATE',
        lead_id: visible ? lead.lead_id : undefined,
        error: visible ? 'Nomor HP sudah terdaftar di Leads.' : 'Nomor HP sudah terdaftar. Hubungi SPV atau Manager.',
      };
    }

    function handleLeadsList(me) {
      const users = db.users;
      const scope = leadScope(me, users);
      const ownerNames = new Map(users.map(function (user) { return [String(user.user_id), user.name]; }));
      const rows = readLeads().filter(function (lead) {
        return me.role === 'MANAGER' || scope.has(String(lead.owner_id));
      }).map(function (lead) { return publicLead(lead, ownerNames.get(String(lead.owner_id))); });
      rows.sort(function (a, b) { return String(b.updated_at).localeCompare(String(a.updated_at)); });
      return { ok: true, data: { leads: rows } };
    }

    function handleLeadSave(me, payload) {
      if (me.role !== 'SALES' && me.role !== 'SPV') return { ok: false, error: 'Akun ini hanya bisa melihat Leads.' };
      const rows = readLeads();
      const scope = leadScope(me, db.users);
      const leadId = String(payload.lead_id || '');
      const existing = rows.find(function (row) { return row.lead_id === leadId; });
      if (leadId && (!existing || !scope.has(String(existing.owner_id)))) {
        return { ok: false, error: 'Lead tidak tersedia untuk akun ini.' };
      }
      if (existing && String(payload.updated_at || '') !== String(existing.updated_at)) {
        return { ok: false, error: 'Lead sudah diperbarui. Tutup form dan muat ulang Leads.' };
      }
      const checked = validateLeadInput(payload);
      if (!checked.ok) return checked;
      const duplicate = rows.find(function (row) {
        return row.lead_id !== leadId && row.phone === checked.lead.phone;
      });
      if (duplicate) return duplicateLead(me, duplicate, scope);
      const now = new Date().toISOString();
      if (existing) {
        Object.assign(existing, checked.lead, { updated_at: now });
      } else {
        rows.push(Object.assign(checked.lead, {
          lead_id: id('LEAD'), owner_id: me.user_id, lead_date: NS.utils.getTodayWibClient(), created_at: now, updated_at: now,
        }));
      }
      writeLeads(rows);
      return { ok: true, data: { message: existing ? 'Lead diperbarui.' : 'Lead ditambahkan.' } };
    }

    function prepareDailyLeads(me, entryDate, batchId, drafts) {
      const rows = readLeads();
      const scope = leadScope(me, db.users);
      const byPhone = new Map(rows.map(function (row) { return [row.phone, row]; }));
      const seen = new Set();
      let added = 0;
      for (let i = 0; i < drafts.length; i++) {
        const checked = validateLeadInput(drafts[i]);
        if (!checked.ok) return { ok: false, error: 'Lead ' + (i + 1) + '. ' + checked.error };
        const lead = checked.lead;
        if (seen.has(lead.phone)) return { ok: false, error: 'Nomor HP yang sama muncul pada beberapa lead di form Daily.' };
        seen.add(lead.phone);
        const existing = byPhone.get(lead.phone);
        if (existing) {
          if (existing.daily_batch_id === batchId) continue;
          return duplicateLead(me, existing, scope);
        }
        const now = new Date().toISOString();
        rows.push(Object.assign(lead, {
          lead_id: id('LEAD'), owner_id: me.user_id, lead_date: entryDate, created_at: now, updated_at: now, daily_batch_id: batchId,
        }));
        added++;
      }
      return { ok: true, rows: rows, added: added };
    }
    return { list: handleLeadsList, save: handleLeadSave, prepareDaily: prepareDailyLeads, hasInput: hasLeadInput, publicLead: publicLead };
  }

  async function request(action, token, payload) {
    await new Promise(function (r) { setTimeout(r, 140); });

    const U = NS.utils;
    const E = NS.engine;
    const db = loadDb();
    const p = payload || {};
    const todayWib = U.getTodayWibClient();

    if (action === 'auth.login') {
      const email = String(p.email || '').trim().toLowerCase();
      const pass = String(p.password || '');
      const u = db.users.find(function (x) { return x.email.toLowerCase() === email; });
      if (!u || u.password !== pass) return { ok: false, error: 'Email atau password tidak sesuai.' };
      if (!u.is_active) return { ok: false, error: 'Akun Anda sedang nonaktif. Hubungi Sales Manager.' };
      const tk = id('TK');
      db.sessions.push({ token: tk, user_id: u.user_id, created_at: Date.now() });
      saveDb(db);
      return { ok: true, data: { token: tk, user: sanitizeUser(u), todayWib: todayWib } };
    }

    if (action === 'auth.requestReset') {
      const email = String(p.email || '').trim().toLowerCase();
      if (!email) return { ok: false, error: 'Masukkan alamat email terdaftar Anda.' };
      const u = db.users.find(function (x) { return x.email.toLowerCase() === email && x.is_active; });
      const msg = 'Jika email terdaftar dan aktif, kode OTP 6 digit telah dikirim. Berlaku 15 menit.';
      if (!u) return { ok: true, data: { message: msg } };

      const recent = db.passwordResets.find(function (r) {
        return r.email === email && Date.now() - r.created_at < 2 * 60 * 1000;
      });
      if (recent) return { ok: false, error: 'Mohon tunggu 2 menit sebelum meminta kode OTP baru.' };

      const otp = String(Math.floor(100000 + Math.random() * 900000));
      db.passwordResets.push({
        email: email,
        user_id: u.user_id,
        otp: otp,
        expires_at: Date.now() + 15 * 60 * 1000,
        is_used: false,
        created_at: Date.now(),
      });
      saveDb(db);
      return { ok: true, data: { message: msg, demoOtp: otp } };
    }

    if (action === 'auth.confirmReset') {
      const email = String(p.email || '').trim().toLowerCase();
      const otp = String(p.otp || '').trim();
      const newPassword = String(p.newPassword || '');
      if (newPassword.length < 8) return { ok: false, error: 'Password baru minimal 8 karakter.' };
      const u = db.users.find(function (x) { return x.email.toLowerCase() === email && x.is_active; });
      if (!u) return { ok: false, error: 'Kode OTP tidak valid atau sudah kedaluwarsa.' };
      let matched = null;
      for (let i = db.passwordResets.length - 1; i >= 0; i--) {
        const r = db.passwordResets[i];
        if (r.email === email && !r.is_used && r.otp === otp && r.expires_at >= Date.now()) {
          matched = r;
          break;
        }
      }
      if (!matched) return { ok: false, error: 'Kode OTP salah atau sudah kedaluwarsa (> 15 menit).' };
      u.password = newPassword;
      matched.is_used = true;
      db.sessions = db.sessions.filter(function (s) { return s.user_id !== u.user_id; });
      saveDb(db);
      return { ok: true, data: { message: 'Password berhasil diperbarui. Silakan masuk dengan password baru.' } };
    }

    const sess = db.sessions.find(function (s) { return s.token === token; });
    const me = sess ? db.users.find(function (u) { return u.user_id === sess.user_id && u.is_active; }) : null;
    if (!me) {
      return { ok: false, code: 'UNAUTHORIZED', error: 'Sesi login Anda telah berakhir. Silakan masuk kembali.' };
    }

    if (action === 'auth.me') {
      return { ok: true, data: { user: sanitizeUser(me), todayWib: todayWib } };
    }

    if (action === 'auth.logout') {
      db.sessions = db.sessions.filter(function (s) { return s.token !== token; });
      saveDb(db);
      return { ok: true, data: { loggedOut: true } };
    }

    const userMap = {};
    db.users.forEach(function (u) { userMap[u.user_id] = u; });
    const kpiMap = {};
    db.kpis.forEach(function (k) { kpiMap[k.kpi_id] = k; });
    const opsByBatch = {};
    db.serviceOps.forEach(function (o) { opsByBatch[o.batch_id] = o; });

    if (action === 'dashboard.get') {
      const period = ['daily', 'weekly', 'monthly'].indexOf(p.period) !== -1 ? p.period : 'monthly';
      const refDate = (p.refDate && p.refDate <= todayWib) ? p.refDate : todayWib;
      const effectiveMonth = period === 'monthly'
        ? (p.periodMonth || todayWib.slice(0, 7))
        : refDate.slice(0, 7);
      const filterType = String(p.salesType || 'ALL').toUpperCase();
      const filterSpv = String(p.spvId || '');

      const headerType = me.role === 'MANAGER' ? filterType : (me.sales_type || 'ALL');
      const dateRange = E.computeDateRange(period, refDate, effectiveMonth, todayWib, headerType);
      const b2bWeekRange = period === 'weekly' ? E.computeDateRange('weekly', refDate, effectiveMonth, todayWib, 'B2B') : null;
      const b2cWeekRange = period === 'weekly' ? E.computeDateRange('weekly', refDate, effectiveMonth, todayWib, 'B2C') : null;

      const approved = db.achievements.filter(function (a) { return a.status === 'APPROVED'; });
      const approvedOps = db.serviceOps.filter(function (o) { return o.status === 'APPROVED'; });

      function buildPerf(u) {
        const uType = u.sales_type || 'ALL';
        const uRange = E.computeDateRange(period, refDate, effectiveMonth, todayWib, uType);
        const uTargets = db.targets.filter(function (t) {
          return t.user_id === u.user_id && t.period_month === effectiveMonth && !isOmzetKpi(t.kpi_id, kpiMap);
        });
        const uEntries = approved.filter(function (a) {
          if (a.user_id !== u.user_id) return false;
          if (uType === 'B2B' && E.isSunday(a.entry_date)) return false;
          return a.entry_date >= uRange.start && a.entry_date <= uRange.end;
        });

        const calc = E.calculateKpiBreakdown(uTargets, uEntries, period, kpiMap);
        const serviceSummary = buildUserServiceSummary(u, uRange, approvedOps, E.isSunday, dateRange.end.slice(0, 7));
        const isHolidayOnRefDate = uType === 'B2B' && E.isSunday(refDate);
        const isHolidayToday = uType === 'B2B' && E.isSunday(todayWib);
        const hasSubmittedOnRefDate = approved.some(function (a) { return a.user_id === u.user_id && a.entry_date === refDate; });
        const hasSubmittedToday = approved.some(function (a) { return a.user_id === u.user_id && a.entry_date === todayWib; });

        const distinctDays = {};
        uEntries.forEach(function (a) { distinctDays[a.entry_date] = true; });
        const submittedDaysCount = Object.keys(distinctDays).length;
        const expectedWorkDays = E.countWorkDays(uRange.start, uRange.end, uType);

        const spv = u.spv_id ? userMap[u.spv_id] : null;
        return {
          user_id: u.user_id,
          name: u.name,
          email: u.email,
          role: u.role,
          sales_type: uType,
          spv_id: u.spv_id || '',
          spv_name: spv ? spv.name : '-',
          is_active: Boolean(u.is_active),
          has_targets: calc.kpis.length > 0,
          is_holiday_today: isHolidayToday,
          is_holiday_ref_date: isHolidayOnRefDate,
          has_submitted_today: hasSubmittedToday,
          has_submitted_ref_date: hasSubmittedOnRefDate,
          submitted_days_count: submittedDaysCount,
          expected_work_days: expectedWorkDays,
          user_date_range: uRange,
          total_score: calc.totalScore,
          status_color: calc.statusColor,
          kpis: calc.kpis,
          service_ops: serviceSummary,
        };
      }

      const myPerformance = me.role !== 'MANAGER' ? buildPerf(me) : null;
      let scoped = [];
      if (me.role === 'SPV') {
        scoped = db.users.filter(function (u) { return u.role === 'SALES' && u.spv_id === me.user_id && u.is_active; });
      } else if (me.role === 'MANAGER') {
        scoped = db.users.filter(function (u) { return (u.role === 'SALES' || u.role === 'SPV') && u.is_active; });
      }

      if (filterType === 'B2B' || filterType === 'B2C') {
        scoped = scoped.filter(function (u) { return u.sales_type === filterType; });
      }
      if (me.role === 'MANAGER' && filterSpv) {
        scoped = scoped.filter(function (u) { return u.spv_id === filterSpv || u.user_id === filterSpv; });
      }

      const memberOptions = scoped
        .map(function (u) {
          return { user_id: u.user_id, name: u.name, role: u.role, sales_type: u.sales_type || 'ALL' };
        })
        .sort(function (a, b) { return a.name.localeCompare(b.name); });

      const filterUserId = String(p.userId || '').trim();
      if (filterUserId) {
        scoped = scoped.filter(function (u) { return u.user_id === filterUserId; });
      }

      const members = scoped
        .map(buildPerf)
        .sort(function (a, b) {
          if (b.total_score !== a.total_score) return b.total_score - a.total_score;
          return a.name.localeCompare(b.name);
        })
        .map(function (m, i) { m.rank = i + 1; return m; });

      const activeForCompliance = members.filter(function (m) {
        return !(period === 'daily' ? m.is_holiday_ref_date : m.is_holiday_today);
      });
      const submittedComplianceCount = activeForCompliance.filter(function (m) {
        return period === 'daily' ? m.has_submitted_ref_date : m.has_submitted_today;
      }).length;

      const avg = members.length
        ? U.round2(members.reduce(function (s, m) { return s + m.total_score; }, 0) / members.length)
        : 0;
      const pendingCount = countPendingFor(me, db);

      // Agregasi Service In/Out dan komplain tim.
      const teamComplaints = [];
      members.forEach(function (m) {
        (m.service_ops.complaints || []).forEach(function (c) { teamComplaints.push(c); });
      });
      teamComplaints.sort(function (a, b) { return String(b.entry_date).localeCompare(String(a.entry_date)); });

      const teamServiceOps = {
        service_in: members.reduce(function (s, m) { return s + m.service_ops.service_in; }, 0),
        service_out: members.reduce(function (s, m) { return s + m.service_ops.service_out; }, 0),
        cumulative_in: members.reduce(function (s, m) { return s + m.service_ops.cumulative_in; }, 0),
        cumulative_out: members.reduce(function (s, m) { return s + m.service_ops.cumulative_out; }, 0),
        complaint_count: teamComplaints.length,
        complaints: teamComplaints,
      };

      const spvOptions = me.role === 'MANAGER'
        ? db.users.filter(function (u) { return u.role === 'SPV' && u.is_active; }).map(function (u) {
            return { user_id: u.user_id, name: u.name, sales_type: u.sales_type };
          })
        : [];

      function buildTrendForUsers(userList) {
        if (!userList || !userList.length) {
          return { mode: period === 'monthly' ? 'CUMULATIVE_MTD' : 'DAILY_SERIES', points: [] };
        }
        const isMonthly = period === 'monthly';
        const isWeekly = period === 'weekly';
        const startD = isMonthly ? dateRange.start : isWeekly ? dateRange.start : U.addDays(refDate, -6);
        const endD = isMonthly ? dateRange.end : isWeekly ? dateRange.end : refDate;
        const days = E.listDatesBetween(startD, endD, 31);

        const points = [];
        days.forEach(function (dayStr) {
          const sun = E.isSunday(dayStr);
          const activeUsersOnDay = isMonthly
            ? userList
            : userList.filter(function (u) { return !(u.sales_type === 'B2B' && sun); });
          if (!activeUsersOnDay.length) return;

          let scoreSum = 0;
          let submittedCount = 0;
          activeUsersOnDay.forEach(function (u) {
            const mForTarget = dayStr.slice(0, 7);
            const uTargets = db.targets.filter(function (t) {
              return t.user_id === u.user_id && t.period_month === (isMonthly ? effectiveMonth : mForTarget) && !isOmzetKpi(t.kpi_id, kpiMap);
            });
            const uEntries = approved.filter(function (a) {
              if (a.user_id !== u.user_id) return false;
              if (u.sales_type === 'B2B' && E.isSunday(a.entry_date)) return false;
              return isMonthly ? a.entry_date >= startD && a.entry_date <= dayStr : a.entry_date === dayStr;
            });
            if (approved.some(function (a) { return a.user_id === u.user_id && a.entry_date === dayStr; })) {
              submittedCount++;
            }
            const calcDay = E.calculateKpiBreakdown(uTargets, uEntries, isMonthly ? 'monthly' : 'daily', kpiMap);
            scoreSum += calcDay.totalScore;
          });

          points.push({
            date: dayStr,
            score: U.round2(scoreSum / activeUsersOnDay.length),
            submittedCount: submittedCount,
          });
        });

        return { mode: isMonthly ? 'CUMULATIVE_MTD' : 'DAILY_SERIES', points: points };
      }

      const analytics = {
        personalTrend: me.role !== 'MANAGER' ? buildTrendForUsers([me]) : null,
        teamTrend: me.role !== 'SALES' ? buildTrendForUsers(scoped) : null,
        statusDistribution: {
          green: members.filter(function (m) { return m.status_color === 'GREEN'; }).length,
          yellow: members.filter(function (m) { return m.status_color === 'YELLOW'; }).length,
          red: members.filter(function (m) { return m.status_color === 'RED'; }).length,
        },
        segmentComparison: ['B2B', 'B2C'].map(function (seg) {
          const segMembers = members.filter(function (m) { return m.sales_type === seg; });
          const segAvg = segMembers.length
            ? U.round2(segMembers.reduce(function (s, m) { return s + m.total_score; }, 0) / segMembers.length)
            : 0;
          return { segment: seg, avgScore: segAvg, memberCount: segMembers.length };
        }),
      };

      return {
        ok: true,
        data: {
          todayWib: todayWib,
          period: period,
          refDate: refDate,
          periodMonth: effectiveMonth,
          dateRange: dateRange,
          b2bWeekRange: b2bWeekRange,
          b2cWeekRange: b2cWeekRange,
          myPerformance: myPerformance,
          teamSummary: me.role === 'SALES' ? null : {
            totalMembers: members.length,
            complianceEligibleCount: activeForCompliance.length,
            averageScore: avg,
            submittedTodayCount: submittedComplianceCount,
            onTrackCount: members.filter(function (m) { return m.total_score >= 100; }).length,
            pendingApprovalCount: pendingCount,
            serviceOps: teamServiceOps,
          },
          members: members,
          memberOptions: memberOptions,
          analytics: analytics,
          salesReport: me.role === 'SALES' ? null : buildSalesReport(
            members, approved, kpiMap, period, effectiveMonth, db.monthlySalesBaseline
          ),
          spvOptions: spvOptions,
          pendingApprovalCount: pendingCount,
        },
      };
    }

    if (action === 'leads.list') return leadService(db).list(me);
    if (action === 'leads.save') return leadService(db).save(me, p);

    if (action === 'achievement.getForm') {
      const entryDate = p.entryDate || todayWib;
      if (entryDate > todayWib) return { ok: false, error: 'Tidak diperbolehkan memilih tanggal masa depan.' };
      const isHoliday = me.sales_type === 'B2B' && E.isSunday(entryDate);
      const periodMonth = entryDate.slice(0, 7);
      const uTargets = db.targets.filter(function (t) {
        return t.user_id === me.user_id && t.period_month === periodMonth && !isOmzetKpi(t.kpi_id, kpiMap);
      });
      const rows = db.achievements.filter(function (a) { return a.user_id === me.user_id && a.entry_date === entryDate; });
      const appMap = {};
      const pendMap = {};
      let pendReason = '';
      rows.forEach(function (r) {
        if (r.status === 'APPROVED') appMap[r.kpi_id] = Number(r.actual_value);
        if (r.status === 'PENDING') {
          pendMap[r.kpi_id] = Number(r.actual_value);
          pendReason = r.reason || '';
        }
      });

      const priorMonthOps = db.serviceOps.filter(function (o) {
        return o.user_id === me.user_id && o.status === 'APPROVED' && o.entry_date >= periodMonth + '-01' &&
          o.entry_date < entryDate && !(me.sales_type === 'B2B' && E.isSunday(o.entry_date));
      });

      const dateOpsRows = db.serviceOps.filter(function (o) {
        return o.user_id === me.user_id && o.entry_date === entryDate;
      });
      let activeOps = dateOpsRows.find(function (o) { return o.status === 'APPROVED'; }) ||
        dateOpsRows.find(function (o) { return o.status === 'PENDING'; }) ||
        null;

      const items = uTargets.map(function (t) {
        const meta = kpiMap[t.kpi_id] || { kpi_name: t.kpi_id, unit_type: 'NUMBER', unit_label: '' };
        return {
          kpi_id: t.kpi_id,
          kpi_name: meta.kpi_name,
          unit_type: meta.unit_type,
          unit_label: meta.unit_label,
          target_daily: Number(t.target_daily),
          existing_approved: appMap.hasOwnProperty(t.kpi_id) ? appMap[t.kpi_id] : null,
          existing_pending: pendMap.hasOwnProperty(t.kpi_id) ? pendMap[t.kpi_id] : null,
        };
      });

      return {
        ok: true,
        data: {
          todayWib: todayWib,
          entryDate: entryDate,
          periodMonth: periodMonth,
          isBackdate: entryDate < todayWib,
          isHoliday: isHoliday,
          salesType: me.sales_type,
          hasExistingApproved: Object.keys(appMap).length > 0,
          hasExistingPending: Object.keys(pendMap).length > 0,
          pendingReason: pendReason,
          dailyLeads: (db.leads || []).filter(function (lead) {
            return lead.owner_id === me.user_id && lead.lead_date === entryDate;
          }).map(function (lead) { return leadService(db).publicLead(lead, me.name); }),
          omzet: {
            existing_approved: findRecordedOmzet(appMap, kpiMap),
            existing_pending: findRecordedOmzet(pendMap, kpiMap),
          },
          items: items,
          serviceForm: {
            in_before_entry: priorMonthOps.reduce(function (sum, o) { return sum + Number(o.service_in || 0); }, 0),
            out_before_entry: priorMonthOps.reduce(function (sum, o) { return sum + Number(o.service_out || 0); }, 0),
            service_in: activeOps ? Number(activeOps.service_in || 0) : 0,
            service_out: activeOps ? Number(activeOps.service_out || 0) : 0,
            complaints: activeOps && Array.isArray(activeOps.complaints) ? activeOps.complaints : [],
          },
        },
      };
    }

    if (action === 'achievement.submit') {
      const check = E.validateSubmission(p.entryDate, todayWib, p.reason, p.entries, me.sales_type);
      if (!check.valid) return { ok: false, error: check.error };
      const entries = p.entries.slice();
      const omzetId = U.RECORDED_OMZET.kpi_id;
      const ids = new Set(entries.map(function (entry) { return String(entry.kpi_id); }));
      if (ids.size !== entries.length) return { ok: false, error: 'Setiap kolom pencapaian hanya boleh dikirim sekali.' };
      const onlyOmzet = ids.size === 1 && ids.has(omzetId);
      db.achievements.forEach(function (row) {
        if (row.user_id !== me.user_id || row.entry_date !== p.entryDate || row.status !== 'APPROVED') return;
        const kpiId = String(row.kpi_id);
        if (!ids.has(kpiId) && (onlyOmzet || kpiId === omzetId)) {
          entries.push({ kpi_id: kpiId, actual_value: row.actual_value });
          ids.add(kpiId);
        }
      });

      const opsCheck = validateComplaintsAndService(p.complaints, p.service_in, p.service_out);
      if (!opsCheck.ok) return { ok: false, error: opsCheck.error };

      const entryDate = p.entryDate;

      const isBackdate = check.isBackdate;
      const requestId = String(p.leadRequestId || '');
      const bid = /^[a-zA-Z0-9-]{12,80}$/.test(requestId) ? 'BAT-L-' + me.user_id + '-' + requestId + '-' + entryDate : id('BAT');
      const service = leadService(db);
      const drafts = Array.isArray(p.leads) ? p.leads.filter(service.hasInput) : [];
      const newLeads = drafts.length ? service.prepareDaily(me, entryDate, bid, drafts) : null;
      if (newLeads && !newLeads.ok) return newLeads;
      if (db.achievements.some(function (row) { return row.batch_id === bid; })) {
        if (newLeads && newLeads.added) {
          db.leads = newLeads.rows;
          saveDb(db);
        }
        return { ok: true, data: { batch_id: bid, is_backdate: isBackdate, message: 'Pencapaian dan lead tersimpan.' } };
      }
      const nowIso = new Date().toISOString();

      if (!isBackdate) {
        db.achievements.forEach(function (r) {
          if (r.user_id === me.user_id && r.entry_date === entryDate && r.status === 'APPROVED') {
            r.status = 'SUPERSEDED';
          }
        });
        db.serviceOps.forEach(function (o) {
          if (o.user_id === me.user_id && o.entry_date === entryDate && o.status === 'APPROVED') {
            o.status = 'SUPERSEDED';
          }
        });
      }

      entries.forEach(function (it) {
        db.achievements.push({
          entry_id: id('ENT'),
          batch_id: bid,
          user_id: me.user_id,
          entry_date: entryDate,
          kpi_id: it.kpi_id,
          actual_value: Number(it.actual_value),
          is_backdate: isBackdate,
          reason: isBackdate ? String(p.reason).trim() : '',
          status: isBackdate ? 'PENDING' : 'APPROVED',
          approver_id: '',
          approver_note: '',
          submitted_at: nowIso,
          reviewed_at: '',
        });
      });

      db.serviceOps.push({
        ops_id: id('OPS'),
        batch_id: bid,
        user_id: me.user_id,
        entry_date: entryDate,
        service_in: opsCheck.service_in,
        service_out: opsCheck.service_out,
        complaints: opsCheck.complaints,
        is_backdate: isBackdate,
        reason: isBackdate ? String(p.reason).trim() : '',
        status: isBackdate ? 'PENDING' : 'APPROVED',
        approver_id: '',
        approver_note: '',
        submitted_at: nowIso,
        reviewed_at: '',
      });

      if (newLeads && newLeads.added) db.leads = newLeads.rows;
      saveDb(db);
      return {
        ok: true,
        data: {
          batch_id: bid,
          is_backdate: isBackdate,
          message: isBackdate
            ? 'Pengajuan backdate berhasil dikirim. Menunggu persetujuan atasan.'
            : 'Pencapaian, komplain & data service hari ini tersimpan.',
        },
      };
    }

    if (action === 'achievement.myHistory') {
      const myRows = db.achievements.filter(function (a) { return a.user_id === me.user_id; });
      return { ok: true, data: { batches: groupBatches(myRows, opsByBatch, userMap, kpiMap) } };
    }

    if (action === 'approval.list') {
      if (me.role === 'SALES') return { ok: false, error: 'Akses ditolak.' };
      const subIds = db.users
        .filter(function (u) {
          if (me.role === 'SPV') return u.role === 'SALES' && u.spv_id === me.user_id;
          return u.role === 'SPV';
        })
        .map(function (u) { return u.user_id; });

      const pendingRows = db.achievements.filter(function (a) {
        return a.status === 'PENDING' && subIds.indexOf(a.user_id) !== -1;
      });
      const historyRows = db.achievements.filter(function (a) {
        return a.is_backdate && (a.status === 'APPROVED' || a.status === 'REJECTED') && subIds.indexOf(a.user_id) !== -1;
      });

      const pending = groupBatches(pendingRows, opsByBatch, userMap, kpiMap).map(function (b) {
        b.items = b.items.map(function (it) {
          const prev = db.achievements.find(function (a) {
            return a.user_id === b.user_id && a.entry_date === b.entry_date && a.kpi_id === it.kpi_id && a.status === 'APPROVED';
          });
          it.previous_value = prev ? Number(prev.actual_value) : null;
          return it;
        });
        return b;
      });

      return { ok: true, data: { pending: pending, history: groupBatches(historyRows, opsByBatch, userMap, kpiMap) } };
    }

    if (action === 'approval.decide') {
      const rows = db.achievements.filter(function (a) { return a.batch_id === p.batchId && a.status === 'PENDING'; });
      if (!rows.length) return { ok: false, error: 'Pengajuan sudah diproses atau tidak ditemukan.' };
      const subId = rows[0].user_id;
      const entryDate = rows[0].entry_date;
      if (subId === me.user_id) return { ok: false, error: 'Anda tidak dapat memproses pengajuan sendiri.' };

      const decision = String(p.decision || '').toUpperCase();
      if (decision === 'APPROVE') {
        db.achievements.forEach(function (a) {
          if (a.user_id === subId && a.entry_date === entryDate && a.status === 'APPROVED') a.status = 'SUPERSEDED';
        });
        db.serviceOps.forEach(function (o) {
          if (o.user_id === subId && o.entry_date === entryDate && o.status === 'APPROVED') o.status = 'SUPERSEDED';
        });
      }
      const nowIso = new Date().toISOString();
      rows.forEach(function (r) {
        r.status = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
        r.approver_id = me.user_id;
        r.approver_note = String(p.note || '').trim();
        r.reviewed_at = nowIso;
      });
      db.serviceOps.forEach(function (o) {
        if (o.batch_id === p.batchId && o.status === 'PENDING') {
          o.status = decision === 'APPROVE' ? 'APPROVED' : 'REJECTED';
          o.approver_id = me.user_id;
          o.approver_note = String(p.note || '').trim();
          o.reviewed_at = nowIso;
        }
      });
      saveDb(db);
      return {
        ok: true,
        data: {
          message: decision === 'APPROVE'
            ? 'Pengajuan backdate telah disetujui. Dashboard diperbarui.'
            : 'Pengajuan backdate ditolak.',
        },
      };
    }

    /* =======================================================================
     * ENDPOINT STOK AWAL SERVICE (DIISI OLEH SPV UNTUK SALES BAWAHANNYA)
     * ======================================================================= */
    if (action === 'spv.serviceStock.list') {
      if (me.role !== 'SPV' && me.role !== 'MANAGER') {
        return { ok: false, error: 'Hanya SPV yang dapat mengatur Stok Awal Service.' };
      }
      const targetUsers = db.users.filter(function (u) {
        if (!u.is_active) return false;
        if (me.role === 'SPV') {
          return (u.role === 'SALES' && u.spv_id === me.user_id) || u.user_id === me.user_id;
        }
        return u.role === 'SALES' || u.role === 'SPV';
      });
      const approvedOps = db.serviceOps.filter(function (o) { return o.status === 'APPROVED'; });

      const list = targetUsers.map(function (u) {
        const uOps = approvedOps.filter(function (o) { return o.user_id === u.user_id; });
        const totIn = uOps.reduce(function (s, o) { return s + Number(o.service_in || 0); }, 0);
        const totOut = uOps.reduce(function (s, o) { return s + Number(o.service_out || 0); }, 0);
        const initStock = Number(u.initial_service_stock || 0);
        return {
          user_id: u.user_id,
          name: u.name,
          role: u.role,
          sales_type: u.sales_type || 'ALL',
          initial_service_stock: initStock,
          total_service_in: totIn,
          total_service_out: totOut,
          current_stock: initStock + totIn - totOut,
        };
      });
      return { ok: true, data: { items: list } };
    }

    if (action === 'spv.serviceStock.save') {
      if (me.role !== 'SPV' && me.role !== 'MANAGER') {
        return { ok: false, error: 'Hanya SPV yang dapat mengatur Stok Awal Service.' };
      }
      const items = Array.isArray(p.items) ? p.items : [];
      for (let i = 0; i < items.length; i++) {
        const val = Number(items[i].initial_service_stock);
        if (isNaN(val) || val < 0) {
          return { ok: false, error: 'Stok Awal Service tidak boleh kurang dari 0.' };
        }
        const u = db.users.find(function (x) { return x.user_id === items[i].user_id; });
        if (!u) continue;
        if (me.role === 'SPV' && u.user_id !== me.user_id && u.spv_id !== me.user_id) {
          return { ok: false, error: 'Anda hanya dapat mengatur stok awal Sales bawahan Anda.' };
        }
        u.initial_service_stock = Math.round(val);
      }
      saveDb(db);
      return { ok: true, data: { message: 'Stok Awal Service berhasil disimpan.' } };
    }

    // Sales Manager Admin Endpoints
    if (me.role !== 'MANAGER') return { ok: false, error: 'Fitur ini khusus Sales Manager.' };

    if (action === 'admin.users.list') {
      return { ok: true, data: { users: db.users.map(sanitizeUser) } };
    }

    if (action === 'admin.users.save') {
      const email = String(p.email || '').trim().toLowerCase();
      if (!p.name || !email) return { ok: false, error: 'Nama dan email wajib diisi.' };
      const dup = db.users.find(function (u) { return u.email.toLowerCase() === email && u.user_id !== p.user_id; });
      if (dup) return { ok: false, error: 'Email sudah digunakan akun lain.' };
      if (p.role === 'SALES' && !p.spv_id) return { ok: false, error: 'Sales wajib di-mapping ke SPV.' };

      if (!p.user_id) {
        if (!p.password || p.password.length < 8) return { ok: false, error: 'Password awal minimal 8 karakter.' };
        db.users.push({
          user_id: id('USR'),
          name: p.name.trim(),
          email: email,
          password: p.password,
          role: p.role,
          sales_type: p.role === 'MANAGER' ? 'ALL' : p.sales_type,
          spv_id: p.role === 'SALES' ? p.spv_id : '',
          initial_service_stock: 0,
          is_active: p.is_active !== false,
        });
        saveDb(db);
        return { ok: true, data: { message: 'Pengguna baru berhasil ditambahkan.' } };
      }
      const target = db.users.find(function (u) { return u.user_id === p.user_id; });
      if (!target) return { ok: false, error: 'Pengguna tidak ditemukan.' };
      target.name = p.name.trim();
      target.email = email;
      target.role = p.role;
      target.sales_type = p.role === 'MANAGER' ? 'ALL' : p.sales_type;
      target.spv_id = p.role === 'SALES' ? p.spv_id : '';
      target.is_active = Boolean(p.is_active);
      if (p.password) {
        if (p.password.length < 8) return { ok: false, error: 'Password baru minimal 8 karakter.' };
        target.password = p.password;
      }
      saveDb(db);
      return { ok: true, data: { message: 'Data pengguna berhasil diperbarui.' } };
    }

    if (action === 'admin.kpi.list') {
      return { ok: true, data: { kpis: db.kpis } };
    }

    if (action === 'admin.kpi.save') {
      if (!p.kpi_name || !p.kpi_name.trim()) return { ok: false, error: 'Nama KPI wajib diisi.' };
      if (!p.kpi_id) {
        db.kpis.push({
          kpi_id: id('KPI'),
          kpi_name: p.kpi_name.trim(),
          sales_type_scope: p.sales_type_scope || 'ALL',
          unit_type: p.unit_type || 'NUMBER',
          unit_label: (p.unit_label || '').trim() || (p.unit_type === 'CURRENCY' ? 'Rp' : 'Unit'),
          is_active: p.is_active !== false,
        });
        saveDb(db);
        return { ok: true, data: { message: 'Poin KPI baru berhasil ditambahkan.' } };
      }
      const k = db.kpis.find(function (x) { return x.kpi_id === p.kpi_id; });
      if (!k) return { ok: false, error: 'KPI tidak ditemukan.' };
      k.kpi_name = p.kpi_name.trim();
      k.sales_type_scope = p.sales_type_scope || 'ALL';
      k.unit_type = p.unit_type || 'NUMBER';
      k.unit_label = (p.unit_label || '').trim() || (p.unit_type === 'CURRENCY' ? 'Rp' : 'Unit');
      k.is_active = Boolean(p.is_active);
      saveDb(db);
      return { ok: true, data: { message: 'Poin KPI berhasil diperbarui.' } };
    }

    if (action === 'admin.targets.get') {
      const month = p.periodMonth || todayWib.slice(0, 7);
      const list = db.targets.filter(function (t) {
        if (t.period_month !== month) return false;
        if (p.userId && t.user_id !== p.userId) return false;
        return true;
      });
      return { ok: true, data: { periodMonth: month, targets: list } };
    }

    if (action === 'admin.targets.save') {
      const check = E.validateTargetSetup(p.items);
      if (!check.valid) return { ok: false, error: check.error };
      db.targets = db.targets.filter(function (t) {
        return !(t.period_month === p.periodMonth && t.user_id === p.userId);
      });
      p.items.forEach(function (it) {
        db.targets.push({
          target_id: id('TGT'),
          period_month: p.periodMonth,
          user_id: p.userId,
          kpi_id: it.kpi_id,
          target_daily: Number(it.target_daily),
          target_weekly: Number(it.target_weekly),
          target_monthly: Number(it.target_monthly),
        });
      });
      saveDb(db);
      return { ok: true, data: { message: 'Target KPI berhasil disimpan.' } };
    }

    if (action === 'admin.targets.copyPrevious') {
      const prev = U.getPreviousMonth(p.periodMonth);
      const prevList = db.targets.filter(function (t) { return t.period_month === prev; });
      if (!prevList.length) return { ok: false, error: 'Tidak ada setup target pada bulan sebelumnya (' + prev + ').' };
      const existingUsers = {};
      db.targets.forEach(function (t) {
        if (t.period_month === p.periodMonth) existingUsers[t.user_id] = true;
      });
      let copied = 0;
      prevList.forEach(function (t) {
        if (!existingUsers[t.user_id]) {
          db.targets.push({
            target_id: id('TGT'),
            period_month: p.periodMonth,
            user_id: t.user_id,
            kpi_id: t.kpi_id,
            target_daily: t.target_daily,
            target_weekly: t.target_weekly,
            target_monthly: t.target_monthly,
          });
          copied++;
        }
      });
      saveDb(db);
      return {
        ok: true,
        data: {
          copiedCount: copied,
          message: copied > 0
            ? 'Berhasil menyalin ' + copied + ' baris target dari ' + prev + ' ke ' + p.periodMonth + '.'
            : 'Semua karyawan di ' + p.periodMonth + ' sudah memiliki target.',
        },
      };
    }

    return { ok: false, error: 'Action tidak dikenal: ' + action };
  }

  NS.mockApi = {
    request: request,
    resetDb: resetDb,
  };
})(window);
