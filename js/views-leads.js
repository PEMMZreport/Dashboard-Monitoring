/**
 * Daftar Leads dan input customer dari Leads atau Daily.
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});
  const U = NS.utils;
  const TEMPERATURES = ['Cold', 'Warm', 'Hot'];
  const OUTCOMES = ['Negotiation', 'Win', 'Lost'];
  const NO_OUTCOME = 'no-outcome';
  const STATUS_CHARTS = {
    outcome: [
      { value: 'Win', label: 'Win', color: '#15803d' },
      { value: 'Lost', label: 'Lost', color: '#be123c' },
      { value: 'Negotiation', label: 'Negotiation', color: '#a16207' },
      { value: NO_OUTCOME, label: 'Belum Ada Hasil', color: '#64748b' },
    ],
    temperature: [
      { value: 'Cold', label: 'Cold', color: '#0369a1' },
      { value: 'Warm', label: 'Warm', color: '#a16207' },
      { value: 'Hot', label: 'Hot', color: '#be123c' },
    ],
  };
  const FIELDS = [
    { key: 'name', label: 'Nama Customer', required: true },
    { key: 'phone', label: 'Nomor HP / WhatsApp', type: 'tel', required: true },
    { key: 'needs', label: 'Kebutuhan Customer', required: true },
    { key: 'temperature', label: 'CWH', options: TEMPERATURES, required: true },
    { key: 'outcome', label: 'Hasil', options: OUTCOMES },
    { key: 'follow_up', label: 'Tanggal Follow-up Berikutnya', type: 'date' },
    { key: 'notes', label: 'Catatan', multiline: true },
  ];

  function optionList(values, selected, emptyLabel) {
    return '<option value="">' + U.esc(emptyLabel) + '</option>' + values.map(function (value) {
      return '<option' + (value === selected ? ' selected' : '') + '>' + U.esc(value) + '</option>';
    }).join('');
  }

  function fieldsHtml(lead, prefix) {
    return '<div class="grid-2">' + FIELDS.map(function (field) {
      const id = prefix + '-' + field.key;
      const value = lead[field.key] || '';
      const attrs = ' id="' + id + '" data-lead-field="' + field.key + '"' + (field.required ? ' required' : '');
      const control = field.options
        ? '<select class="select"' + attrs + '>' + optionList(field.options, value, field.required ? 'Pilih CWH' : 'Belum ada hasil') + '</select>'
        : field.multiline
          ? '<textarea class="textarea"' + attrs + ' rows="2">' + U.esc(value) + '</textarea>'
          : '<input class="input"' + attrs + ' type="' + (field.type || 'text') + '" value="' + U.esc(value) + '"' +
              (field.type === 'tel' ? ' placeholder="Contoh: 081234567890"' : '') + '>';
      return '<div class="form-group"><label class="form-label" for="' + id + '">' + field.label + (field.required ? ' *' : '') + '</label>' +
        control + '</div>';
    }).join('') + '</div>';
  }

  function readFields(root) {
    return Object.fromEntries(Array.from(root.querySelectorAll('[data-lead-field]'), function (input) {
      return [input.dataset.leadField, input.value.trim()];
    }));
  }

  function showError(box, res, onSaved) {
    box.innerHTML = '<p role="alert" class="text-sm">' + U.esc(res.error) + '</p>' +
      (res.lead_id ? '<button type="button" class="btn btn-secondary btn-sm">Buka Lead</button>' : '');
    const open = box.querySelector('button');
    if (open) open.addEventListener('click', async function () {
      open.disabled = true;
      const response = await NS.api.call('leads.list', {});
      const lead = response.ok && response.data.leads.find(function (item) { return item.lead_id === res.lead_id; });
      if (!lead) {
        open.disabled = false;
        NS.app.toast(response.error || 'Lead sudah di luar akses akun ini.', 'error');
        return;
      }
      openEditor(lead, open, onSaved);
      open.disabled = false;
    });
    box.className = 'banner banner-error mb-3';
  }

  function mountDaily(host, existing) {
    host.innerHTML = '<div class="card-header"><div><h2 class="card-title">Lead Hari Ini</h2>' +
      '<p class="card-subtitle">Opsional. Lead baru masuk ke menu Leads setelah Daily disimpan.</p></div>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-add-lead>+ Tambah Lead</button></div>' +
      (existing.length ? '<ul class="text-sm mb-3">' + existing.map(function (lead) {
        return '<li>' + U.esc(lead.name) + ' · ' + U.esc(lead.phone) + ' · ' + U.esc(lead.temperature) + '</li>';
      }).join('') + '</ul>' : '') +
      '<div data-lead-drafts></div>';
    const drafts = host.querySelector('[data-lead-drafts]');
    let nextRow = 0;
    host.querySelector('[data-add-lead]').addEventListener('click', function () {
      const row = document.createElement('fieldset');
      row.className = 'card mb-3';
      row.style.minWidth = '0';
      row.dataset.leadDraft = '';
      row.innerHTML = '<legend class="text-sm font-bold">Lead Baru</legend>' +
        fieldsHtml({}, 'daily-lead-' + (++nextRow)) +
        '<button type="button" class="btn btn-ghost btn-sm" data-remove-lead>Hapus isian lead</button>';
      drafts.appendChild(row);
      row.querySelector('[data-remove-lead]').addEventListener('click', function () { row.remove(); });
      row.querySelector('[data-lead-field="name"]').focus();
    });
    return function () {
      return Array.from(drafts.querySelectorAll('[data-lead-draft]'), readFields).filter(function (lead) {
        return Object.values(lead).some(Boolean);
      });
    };
  }

  function openEditor(lead, trigger, onSaved) {
      NS.app.openModal({
        title: lead ? 'Edit Lead' : 'Tambah Lead',
        bodyHtml: '<form id="lead-editor"><div data-lead-error></div>' + fieldsHtml(lead || {}, 'lead') + '</form>',
        footerHtml: '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
          '<button type="submit" form="lead-editor" class="btn btn-primary">Simpan Lead</button>',
        onMount: function (root) {
          const form = root.querySelector('#lead-editor');
          const button = root.querySelector('[form="lead-editor"]');
          form.querySelector('[data-lead-field="name"]').focus();
          root.querySelectorAll('[data-close-modal]').forEach(function (close) {
            close.addEventListener('click', function () { if (trigger) trigger.focus(); });
          });
          form.addEventListener('submit', async function (event) {
            event.preventDefault();
            button.disabled = true;
            const response = await NS.api.call('leads.save', Object.assign(readFields(form), lead
              ? { lead_id: lead.lead_id, updated_at: lead.updated_at } : {}));
            if (!response.ok) {
              button.disabled = false;
              showError(form.querySelector('[data-lead-error]'), response, onSaved);
              return;
            }
            NS.app.closeModal();
            NS.app.toast(response.data.message, 'success');
            if (trigger) trigger.focus();
            if (onSaved) onSaved();
          });
        },
      });
  }

  function outcomeOf(lead) {
    return lead.outcome || NO_OUTCOME;
  }

  function renderStatusChart(leads, mode, selected) {
    const counts = new Map();
    leads.forEach(function (lead) {
      const value = mode === 'outcome' ? outcomeOf(lead) : lead.temperature;
      counts.set(value, (counts.get(value) || 0) + 1);
    });
    const categories = STATUS_CHARTS[mode].map(function (category) {
      return { ...category, count: counts.get(category.value) || 0 };
    });
    const total = categories.reduce(function (sum, category) { return sum + category.count; }, 0);
    if (!total) return '<div class="chart-empty">Belum ada data lead untuk filter ini.</div>';

    let offset = 0;
    const slices = categories.filter(function (category) { return category.count > 0; }).map(function (category) {
      const length = (category.count / total) * 100;
      const slice = '<circle class="lead-status-slice' + (selected && selected !== category.value ? ' is-muted' : '') +
        '" data-lead-status="' + category.value + '" cx="64" cy="64" r="51" pathLength="100" fill="none" stroke="' +
        category.color + '" stroke-width="19" stroke-dasharray="' + length + ' ' + (100 - length) +
        '" stroke-dashoffset="' + -offset + '"><title>' + category.label + ' · ' + U.formatNumber(category.count) + ' lead</title></circle>';
      offset += length;
      return slice;
    }).join('');
    const legend = categories.map(function (category) {
      const active = selected === category.value;
      return '<button type="button" class="donut-legend-item lead-status-option" data-lead-status="' + category.value +
        '" aria-pressed="' + active + '"' + (!category.count && !active ? ' disabled' : '') + '>' +
        '<span class="donut-dot" style="background:' + category.color + '" aria-hidden="true"></span>' +
        '<span class="donut-legend-label">' + category.label + '</span><strong class="tabular">' +
        U.formatNumber(category.count) + ' · ' + U.formatPercent(category.count / total * 100) + '</strong></button>';
    }).join('');
    return '<div class="donut-wrap"><div class="lead-status-donut">' +
      '<svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true" focusable="false">' +
      '<circle cx="64" cy="64" r="51" fill="none" stroke="var(--border)" stroke-width="19"/>' +
      '<g transform="rotate(-90 64 64)">' + slices + '</g></svg>' +
      '<div class="lead-status-total"><strong class="tabular">' + U.formatNumber(total) + '</strong>' +
      '<span class="text-xs text-muted">Total lead</span></div></div>' +
      '<div class="donut-legend">' + legend + '</div></div>';
  }

  function render(container, state) {
    const editable = state.user.role === 'SALES' || state.user.role === 'SPV';
    let leads = [];
    let chartMode = 'outcome';
    function paintRows() {
      const result = container.querySelector('[data-lead-results]');
      const search = container.querySelector('#lead-search').value.trim().toLowerCase();
      const digits = /^[+\d\s.()-]+$/.test(search) ? search.replace(/\D/g, '').replace(/^0(?=8)/, '62') : '';
      const temperature = container.querySelector('#lead-temperature').value;
      const outcome = container.querySelector('#lead-outcome').value;
      const searched = leads.filter(function (lead) {
        return !search || lead.name.toLowerCase().includes(search) || lead.owner_name.toLowerCase().includes(search) ||
          (digits && lead.phone.includes(digits));
      });
      const matchesTemperature = function (lead) { return !temperature || lead.temperature === temperature; };
      const matchesOutcome = function (lead) { return !outcome || outcomeOf(lead) === outcome; };
      const visible = searched.filter(function (lead) { return matchesTemperature(lead) && matchesOutcome(lead); });
      const chartLeads = searched.filter(chartMode === 'outcome' ? matchesTemperature : matchesOutcome);
      const chart = container.querySelector('[data-lead-chart-content]');
      chart.innerHTML = renderStatusChart(chartLeads, chartMode, chartMode === 'outcome' ? outcome : temperature);
      result.innerHTML = visible.length ? '<div class="grid-2">' + visible.map(function (lead) {
        return '<article class="card" data-lead-id="' + U.esc(lead.lead_id) + '" tabindex="-1">' +
          '<div class="card-header"><div><h2 class="card-title">' + U.esc(lead.name) + '</h2>' +
          '<p class="card-subtitle">' + U.esc(lead.phone) + ' · PIC ' + U.esc(lead.owner_name || '—') + '</p></div>' +
          (editable ? '<button type="button" class="btn btn-secondary btn-sm" data-edit-lead>Edit</button>' : '') + '</div>' +
          '<div class="flex-gap mb-2"><span class="badge badge-neutral">' + U.esc(lead.temperature) + '</span>' +
          '<span class="badge badge-neutral">' + U.esc(lead.outcome || 'Belum ada hasil') + '</span></div>' +
          '<p class="text-sm"><strong>Kebutuhan:</strong> ' + U.esc(lead.needs) + '</p>' +
          (lead.notes ? '<p class="text-sm"><strong>Catatan:</strong> ' + U.esc(lead.notes) + '</p>' : '') +
          '<p class="text-xs text-muted">Dibuat ' + U.esc(U.formatDateId(lead.lead_date)) +
          (lead.follow_up ? ' · Follow-up ' + U.esc(U.formatDateId(lead.follow_up)) : '') + '</p></article>';
      }).join('') + '</div>' : '<div class="empty-state"><h3>' +
        (leads.length ? 'Tidak ada lead yang cocok' : 'Belum ada lead') + '</h3></div>';
      result.querySelectorAll('[data-lead-id]').forEach(function (card) {
        const lead = visible.find(function (item) { return item.lead_id === card.dataset.leadId; });
        const button = card.querySelector('[data-edit-lead]');
        if (button) button.addEventListener('click', function () { openEditor(lead, button, load); });
      });
    }

    async function load() {
      const previous = ['lead-search', 'lead-temperature', 'lead-outcome'].map(function (id) {
        const input = container.querySelector('#' + id);
        return input ? input.value : '';
      });
      container.innerHTML = '<div class="card" role="status">Memuat Leads…</div>';
      const response = await NS.api.call('leads.list', {});
      if (!response.ok) {
        container.innerHTML = '<div data-lead-load-error></div><button type="button" class="btn btn-secondary">Coba lagi</button>';
        showError(container.querySelector('[data-lead-load-error]'), response);
        container.querySelector('button').addEventListener('click', load);
        return;
      }
      leads = response.data.leads;
      container.innerHTML = '<div class="toolbar"><div class="toolbar-row"><div class="filters-wrap">' +
        '<input id="lead-search" class="input" type="search" aria-label="Cari lead" placeholder="Cari nama, nomor, atau PIC">' +
        '<select id="lead-temperature" class="select" aria-label="Filter CWH">' + optionList(TEMPERATURES, '', 'Semua CWH') + '</select>' +
        '<select id="lead-outcome" class="select" aria-label="Filter hasil">' + optionList(OUTCOMES, '', 'Semua Hasil') +
        '<option value="' + NO_OUTCOME + '">Belum Ada Hasil</option></select></div>' +
        (editable ? '<button type="button" class="btn btn-primary" data-create-lead>+ Tambah Lead</button>' : '') +
        '</div></div><section class="chart-card mb-4" aria-labelledby="lead-chart-title"><div class="chart-head">' +
        '<h2 id="lead-chart-title" class="card-title">Distribusi Leads</h2>' +
        '<div class="segmented" role="group" aria-label="Data grafik">' +
        '<button type="button" class="segmented-btn" data-lead-chart-mode="outcome">Hasil</button>' +
        '<button type="button" class="segmented-btn" data-lead-chart-mode="temperature">CWH</button></div></div>' +
        '<div data-lead-chart-content></div></section><div data-lead-results aria-live="polite"></div>';
      ['lead-search', 'lead-temperature', 'lead-outcome'].forEach(function (id, index) {
        container.querySelector('#' + id).value = previous[index];
      });
      const modeButtons = container.querySelectorAll('[data-lead-chart-mode]');
      function updateChartMode() {
        modeButtons.forEach(function (button) {
          const active = button.dataset.leadChartMode === chartMode;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        paintRows();
      }
      modeButtons.forEach(function (button) {
        button.addEventListener('click', function () {
          chartMode = button.dataset.leadChartMode;
          updateChartMode();
        });
      });
      const chart = container.querySelector('[data-lead-chart-content]');
      chart.addEventListener('click', function (event) {
        const status = event.target.closest('[data-lead-status]');
        if (!status || status.disabled) return;
        const value = status.dataset.leadStatus;
        const filter = container.querySelector(chartMode === 'outcome' ? '#lead-outcome' : '#lead-temperature');
        filter.value = filter.value === value ? '' : value;
        paintRows();
        if (status.tagName === 'BUTTON') {
          chart.querySelector('button[data-lead-status="' + value + '"]').focus({ preventScroll: true });
        }
      });
      container.querySelector('#lead-search').addEventListener('input', paintRows);
      container.querySelector('#lead-temperature').addEventListener('change', paintRows);
      container.querySelector('#lead-outcome').addEventListener('change', paintRows);
      const add = container.querySelector('[data-create-lead]');
      if (add) add.addEventListener('click', function () { openEditor(null, add, load); });
      updateChartMode();
    }

    load();
  }

  NS.viewsLeads = { render: render, mountDaily: mountDaily, showError: showError };
})(window);
