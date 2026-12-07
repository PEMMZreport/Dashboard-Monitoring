/**
 * Layar 1: Login, Reset Password via Email (OTP 2-Langkah) & Pengaturan Koneksi Server GAS
 */
(function (global) {
  const NS = (global.SalesKPI = global.SalesKPI || {});

  function renderAuth(container) {
    const U = NS.utils;
    const isDemo = NS.api.isDemoMode();
    let mode = 'login'; // 'login' | 'forgot-step1' | 'forgot-step2'
    let resetEmail = '';
    let demoOtpHint = '';
    let cooldownSec = 0;
    let cooldownTimer = null;

    function clearTimer() {
      if (cooldownTimer) {
        clearInterval(cooldownTimer);
        cooldownTimer = null;
      }
    }

    function startCooldown(seconds) {
      clearTimer();
      cooldownSec = seconds;
      cooldownTimer = setInterval(function () {
        cooldownSec -= 1;
        const btn = container.querySelector('#btn-resend-otp');
        if (cooldownSec <= 0) {
          clearTimer();
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Kirim ulang kode OTP';
          }
        } else if (btn) {
          const mm = U.pad2(Math.floor(cooldownSec / 60));
          const ss = U.pad2(cooldownSec % 60);
          btn.disabled = true;
          btn.textContent = 'Kirim ulang (' + mm + ':' + ss + ')';
        }
      }, 1000);
    }

    function paint() {
      const apiModeBadge = isDemo
        ? '<span class="badge badge-yellow">Mode Simulasi Lokal</span>'
        : '<span class="badge badge-green">Terhubung Google Sheets</span>';

      let formHtml = '';
      if (mode === 'login') {
        formHtml =
          '<form id="login-form" novalidate>' +
            '<div id="auth-error"></div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="login-email">Email</label>' +
              '<input id="login-email" class="input" type="email" autocomplete="email" placeholder="nama@company.com" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<div class="flex-between" style="margin-bottom:6px">' +
                '<label class="form-label" for="login-password" style="margin:0">Password</label>' +
                '<button type="button" id="link-forgot" class="text-xs font-bold" style="color:var(--primary)">Lupa password?</button>' +
              '</div>' +
              '<input id="login-password" class="input" type="password" autocomplete="current-password" placeholder="Masukkan password" required />' +
            '</div>' +
            '<button type="submit" id="btn-login-submit" class="btn btn-primary btn-block">Masuk</button>' +
          '</form>' +
          (isDemo
            ? '<div class="demo-box">' +
                '<p class="demo-box-title">Coba cepat akun simulasi (klik untuk isi otomatis):</p>' +
                '<div class="demo-chips">' +
                  '<button type="button" class="demo-chip" data-email="manager@company.com" data-pass="Manager123!">Sales Manager</button>' +
                  '<button type="button" class="demo-chip" data-email="spv.b2b@company.com" data-pass="Sales123!">SPV B2B (Rina)</button>' +
                  '<button type="button" class="demo-chip" data-email="spv.b2c@company.com" data-pass="Sales123!">SPV B2C (Hendra)</button>' +
                  '<button type="button" class="demo-chip" data-email="andi.b2b@company.com" data-pass="Sales123!">Sales B2B (Andi)</button>' +
                  '<button type="button" class="demo-chip" data-email="dewi.b2c@company.com" data-pass="Sales123!">Sales B2C (Dewi)</button>' +
                  '<button type="button" class="demo-chip" data-email="fajar.b2c@company.com" data-pass="Sales123!">Sales B2C (Fajar)</button>' +
                '</div>' +
              '</div>'
            : '');
      } else if (mode === 'forgot-step1') {
        formHtml =
          '<form id="forgot-step1-form" novalidate>' +
            '<h2 style="margin:0 0 6px;font-size:17px">Reset Password via Email</h2>' +
            '<p class="text-sm text-muted mb-3">Masukkan email akun terdaftar Anda. Kami akan mengirimkan kode OTP 6 digit yang berlaku selama 15 menit.</p>' +
            '<div id="auth-error"></div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="reset-email">Email terdaftar</label>' +
              '<input id="reset-email" class="input" type="email" value="' + U.esc(resetEmail) + '" placeholder="nama@company.com" required />' +
            '</div>' +
            '<button type="submit" id="btn-send-otp" class="btn btn-primary btn-block">Kirim kode OTP</button>' +
            '<button type="button" id="btn-back-login" class="btn btn-ghost btn-block mt-2">Kembali ke halaman masuk</button>' +
          '</form>';
      } else {
        formHtml =
          '<form id="forgot-step2-form" novalidate>' +
            '<h2 style="margin:0 0 6px;font-size:17px">Masukkan Kode OTP &amp; Password Baru</h2>' +
            '<p class="text-sm text-muted mb-3">Kode OTP 6 digit telah dikirim ke <strong>' + U.esc(resetEmail) + '</strong> (berlaku 15 menit).</p>' +
            (demoOtpHint
              ? '<div class="banner banner-info"><div class="banner-content"><div><p class="banner-title">Mode Simulasi OTP</p><p class="banner-desc">Kode OTP Anda: <strong class="tabular">' + U.esc(demoOtpHint) + '</strong> (di mode Live, kode ini otomatis dikirim ke email via Google Apps Script).</p></div></div></div>'
              : '') +
            '<div id="auth-error"></div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="reset-otp">Kode OTP (6 digit)</label>' +
              '<input id="reset-otp" class="input tabular" type="text" inputmode="numeric" maxlength="6" placeholder="Contoh: 482910" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="reset-new-pass">Password baru (minimal 8 karakter)</label>' +
              '<input id="reset-new-pass" class="input" type="password" placeholder="Minimal 8 karakter" required />' +
            '</div>' +
            '<div class="form-group">' +
              '<label class="form-label" for="reset-confirm-pass">Konfirmasi password baru</label>' +
              '<input id="reset-confirm-pass" class="input" type="password" placeholder="Ulangi password baru" required />' +
            '</div>' +
            '<button type="submit" id="btn-confirm-reset" class="btn btn-primary btn-block">Simpan password baru</button>' +
            '<div class="flex-between mt-3">' +
              '<button type="button" id="btn-resend-otp" class="btn btn-secondary btn-sm"' + (cooldownSec > 0 ? ' disabled' : '') + '>' +
                (cooldownSec > 0 ? 'Kirim ulang (' + U.pad2(Math.floor(cooldownSec / 60)) + ':' + U.pad2(cooldownSec % 60) + ')' : 'Kirim ulang kode OTP') +
              '</button>' +
              '<button type="button" id="btn-back-login" class="btn btn-ghost btn-sm">Batal</button>' +
            '</div>' +
          '</form>';
      }

      container.innerHTML =
        '<main class="auth-page">' +
          '<div class="auth-card">' +
            '<div class="auth-brand">' +
              '<div class="brand-mark" style="width:42px;height:42px;font-size:16px">KPI</div>' +
              '<div>' +
                '<h1>Sales KPI Monitoring</h1>' +
                '<p>Pantau pencapaian tim sales B2B &amp; B2C</p>' +
              '</div>' +
            '</div>' +
            '<div class="flex-between mb-4">' +
              apiModeBadge +
              '<button type="button" id="btn-server-config" class="btn btn-ghost btn-sm">' + U.ICONS.settings + ' Koneksi Server</button>' +
            '</div>' +
            formHtml +
          '</div>' +
        '</main>';

      bindEvents();
    }

    function showErr(msg) {
      const box = container.querySelector('#auth-error');
      if (!box) return;
      box.innerHTML = msg
        ? '<div class="banner banner-error" role="alert"><div class="banner-content"><p class="banner-desc">' + U.esc(msg) + '</p></div></div>'
        : '';
    }

    function bindEvents() {
      const cfgBtn = container.querySelector('#btn-server-config');
      if (cfgBtn) cfgBtn.addEventListener('click', openServerConfigModal);

      if (mode === 'login') {
        container.querySelectorAll('.demo-chip').forEach(function (chip) {
          chip.addEventListener('click', function () {
            container.querySelector('#login-email').value = chip.getAttribute('data-email');
            container.querySelector('#login-password').value = chip.getAttribute('data-pass');
          });
        });

        const forgotLink = container.querySelector('#link-forgot');
        if (forgotLink) {
          forgotLink.addEventListener('click', function () {
            resetEmail = container.querySelector('#login-email').value.trim();
            mode = 'forgot-step1';
            paint();
          });
        }

        container.querySelector('#login-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          showErr('');
          const email = container.querySelector('#login-email').value.trim();
          const password = container.querySelector('#login-password').value;
          if (!email || !password) {
            showErr('Masukkan email dan password Anda.');
            return;
          }
          const btn = container.querySelector('#btn-login-submit');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> Memeriksa akun...';

          const res = await NS.api.call('auth.login', { email: email, password: password });
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Masuk';
            showErr(res.error || 'Gagal masuk. Periksa kembali email dan password Anda.');
            return;
          }

          clearTimer();
          NS.api.setToken(res.data.token);
          NS.app.onLoginSuccess(res.data.user, res.data.todayWib);
        });
      } else if (mode === 'forgot-step1') {
        container.querySelector('#btn-back-login').addEventListener('click', function () {
          clearTimer();
          mode = 'login';
          paint();
        });

        container.querySelector('#forgot-step1-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          showErr('');
          const email = container.querySelector('#reset-email').value.trim();
          if (!email) {
            showErr('Masukkan alamat email terdaftar Anda.');
            return;
          }
          const btn = container.querySelector('#btn-send-otp');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> Mengirim kode OTP...';

          const res = await NS.api.call('auth.requestReset', { email: email });
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Kirim kode OTP';
            showErr(res.error);
            return;
          }
          resetEmail = email;
          demoOtpHint = (res.data && res.data.demoOtp) || '';
          mode = 'forgot-step2';
          startCooldown(120);
          paint();
          NS.app.toast(res.data.message || 'Kode OTP telah dikirim.', 'success');
        });
      } else {
        container.querySelector('#btn-back-login').addEventListener('click', function () {
          clearTimer();
          mode = 'login';
          paint();
        });

        container.querySelector('#btn-resend-otp').addEventListener('click', async function () {
          showErr('');
          const btn = container.querySelector('#btn-resend-otp');
          btn.disabled = true;
          btn.textContent = 'Mengirim ulang...';
          const res = await NS.api.call('auth.requestReset', { email: resetEmail });
          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Kirim ulang kode OTP';
            showErr(res.error);
            return;
          }
          demoOtpHint = (res.data && res.data.demoOtp) || '';
          startCooldown(120);
          paint();
          NS.app.toast('Kode OTP baru telah dikirim.', 'success');
        });

        container.querySelector('#forgot-step2-form').addEventListener('submit', async function (e) {
          e.preventDefault();
          showErr('');
          const otp = container.querySelector('#reset-otp').value.trim();
          const newPass = container.querySelector('#reset-new-pass').value;
          const confirmPass = container.querySelector('#reset-confirm-pass').value;
          if (otp.length !== 6) {
            showErr('Masukkan 6 digit kode OTP dari email Anda.');
            return;
          }
          if (newPass.length < 8) {
            showErr('Password baru minimal 8 karakter.');
            return;
          }
          if (newPass !== confirmPass) {
            showErr('Konfirmasi password baru tidak sama.');
            return;
          }

          const btn = container.querySelector('#btn-confirm-reset');
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner spinner-sm"></span> Menyimpan password...';

          const res = await NS.api.call('auth.confirmReset', {
            email: resetEmail,
            otp: otp,
            newPassword: newPass,
          });

          if (!res.ok) {
            btn.disabled = false;
            btn.textContent = 'Simpan password baru';
            showErr(res.error);
            return;
          }

          clearTimer();
          NS.app.toast(res.data.message || 'Password berhasil diperbarui.', 'success');
          mode = 'login';
          paint();
        });
      }
    }

    function openServerConfigModal() {
      const currentUrl = NS.api.getApiUrl();
      NS.app.openModal({
        title: 'Pengaturan Koneksi Google Apps Script',
        bodyHtml:
          '<p class="text-sm text-muted mb-3">Tempel <strong>Web App URL</strong> hasil deploy Google Apps Script di bawah untuk terhubung langsung ke Google Sheets Anda. Kosongkan jika ingin memakai <strong>Mode Simulasi Lokal</strong>.</p>' +
          '<div class="form-group">' +
            '<label class="form-label" for="cfg-api-url">Web App URL Google Apps Script</label>' +
            '<input id="cfg-api-url" class="input" type="url" value="' + U.esc(currentUrl) + '" placeholder="https://script.google.com/macros/s/.../exec" />' +
            '<span class="form-hint">Lihat panduan lengkap di file docs/05-Panduan-Setup-dan-Deploy-Awam.md</span>' +
          '</div>',
        footerHtml:
          '<button type="button" class="btn btn-secondary" data-close-modal>Batal</button>' +
          '<button type="button" id="btn-save-api-url" class="btn btn-primary">Simpan koneksi</button>',
        onMount: function (modalEl) {
          modalEl.querySelector('#btn-save-api-url').addEventListener('click', function () {
            const val = modalEl.querySelector('#cfg-api-url').value.trim();
            NS.api.setApiUrlOverride(val);
            NS.app.closeModal();
            NS.app.toast(
              val ? 'Tersambung ke URL Google Apps Script. Silakan login.' : 'Beralih ke Mode Simulasi Lokal.',
              'success'
            );
            NS.app.init();
          });
        },
      });
    }

    paint();
  }

  NS.viewsAuth = { renderAuth: renderAuth };
})(window);
