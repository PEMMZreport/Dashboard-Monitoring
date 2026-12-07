/**
 * Unified API Client — otomatis memilih Mode Live (Google Apps Script) atau Mode Simulasi Lokal.
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});
  const TOKEN_KEY = 'sales_kpi_session_token';
  const URL_OVERRIDE_KEY = 'sales_kpi_api_url_override';

  function getApiUrl() {
    const override = (localStorage.getItem(URL_OVERRIDE_KEY) || '').trim();
    if (override) return override;
    return String((global.APP_CONFIG && global.APP_CONFIG.API_URL) || '').trim();
  }

  function setApiUrlOverride(url) {
    const clean = String(url || '').trim();
    if (clean) {
      localStorage.setItem(URL_OVERRIDE_KEY, clean);
    } else {
      localStorage.removeItem(URL_OVERRIDE_KEY);
    }
    clearToken();
  }

  function isDemoMode() {
    return !getApiUrl();
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  async function call(action, payload) {
    const token = getToken();
    const apiUrl = getApiUrl();

    if (!apiUrl) {
      return NS.mockApi.request(action, token, payload || {});
    }

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: action,
          token: token,
          payload: payload || {},
        }),
      });

      if (!response.ok) {
        return {
          ok: false,
          error: 'Server mengembalikan status ' + response.status + '. Pastikan Web App Apps Script sudah di-deploy dengan akses "Anyone".',
        };
      }

      const json = await response.json();
      if (json && json.code === 'UNAUTHORIZED') {
        clearToken();
        if (NS.app && NS.app.handleUnauthorized) {
          NS.app.handleUnauthorized(json.error);
        }
      }
      return json;
    } catch (err) {
      return {
        ok: false,
        error: 'Gagal terhubung ke server Google Apps Script. Periksa koneksi internet Anda lalu coba lagi.',
      };
    }
  }

  NS.api = {
    call: call,
    getApiUrl: getApiUrl,
    setApiUrlOverride: setApiUrlOverride,
    isDemoMode: isDemoMode,
    getToken: getToken,
    setToken: setToken,
    clearToken: clearToken,
  };
})(window);
