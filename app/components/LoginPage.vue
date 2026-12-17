<script setup lang="ts">
const { t } = useAppLanguage()

const supabase = useSupabaseClient();
const router = useRouter();
const { destinationAfterSignIn } = useAccountOnboarding();

const props = withDefaults(defineProps<{ mode?: 'login' | 'register' }>(), { mode: 'login' });
const isRegister = computed(() => props.mode === 'register');
const username = ref("");
const usernameInput = ref<HTMLInputElement | null>(null);

const registrationError = (error: unknown) => {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  const messages: Record<string, string> = {
    user_already_exists: 'Email ini sudah terdaftar. Silakan masuk ke akun Anda.',
    email_exists: 'Email ini sudah terdaftar. Silakan masuk ke akun Anda.',
    weak_password: 'Kata sandi belum memenuhi ketentuan keamanan. Gunakan kata sandi yang lebih kuat.',
    email_address_invalid: 'Alamat email belum valid. Periksa kembali penulisannya.',
    email_address_not_authorized: 'Email ini belum diizinkan untuk pendaftaran. Gunakan alamat email lain.',
    over_email_send_rate_limit: 'Terlalu banyak email dikirim. Tunggu beberapa saat lalu coba lagi.',
    over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.',
    signup_disabled: 'Pendaftaran akun sedang tidak tersedia. Silakan coba lagi nanti.',
  };
  if (messages[code]) return messages[code];
  if (error instanceof Error && /fetch|network/i.test(error.message)) return 'Koneksi belum berhasil. Periksa internet Anda lalu coba lagi.';
  return 'Pendaftaran belum berhasil. Periksa isian Anda lalu coba lagi.';
};

const signUp = async () => {
  if (isSubmitting.value) return;
  errorMessage.value = '';
  noticeMessage.value = '';
  const nickname = username.value.trim();
  if (!nickname) {
    errorMessage.value = 'Isi nama panggilan santai Anda terlebih dahulu.';
    usernameInput.value?.focus();
    return;
  }
  if (nickname.length > 50 || !email.value.trim() || password.value.length < 8) {
    errorMessage.value = 'Isi nama maksimal 50 karakter, email yang valid, dan kata sandi minimal 8 karakter.';
    return;
  }
  isSubmitting.value = true;
  let registrationSucceeded = false;
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.value.trim(),
      password: password.value,
      options: {
        data: { username: nickname },
        emailRedirectTo: new URL('/onboarding', window.location.origin).href,
      },
    });
    if (error) throw error;
    if (!data.user && !data.session) throw new Error('Missing signup result');
    registrationSucceeded = true;
    password.value = '';
    if (data.session) {
      await router.replace(await destinationAfterSignIn(data.session));
    } else {
      noticeMessage.value = 'Cek email Anda untuk melanjutkan pendaftaran. Ikuti tautan konfirmasi yang diterima. Jika sudah punya akun, silakan masuk.';
    }
  } catch (error) {
    if (registrationSucceeded) {
      noticeMessage.value = 'Pendaftaran berhasil. Silakan masuk untuk melanjutkan onboarding.';
    } else {
      errorMessage.value = registrationError(error);
    }
  } finally {
    isSubmitting.value = false;
  }
};

const submitForm = () => isRegister.value ? signUp() : signIn();


const email = ref("");
const password = ref("");
const showPassword = ref(false);
const isSubmitting = ref(false);
const isSendingReset = ref(false);
const errorMessage = ref("");
const noticeMessage = ref("");

const submitLabel = computed(() =>
  isSubmitting.value ? "Memproses..." : isRegister.value ? "Daftar" : "Masuk",
);

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
};

const signIn = async () => {
  if (isSubmitting.value) return;
  errorMessage.value = "";
  noticeMessage.value = "";
  isSubmitting.value = true;

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.value.trim(),
      password: password.value,
    });

    if (error) throw error;
    if (!data.session) throw new Error('Sesi login belum tersedia. Silakan coba lagi.');

    await router.replace(await destinationAfterSignIn(data.session));
  } catch (error) {
    errorMessage.value = getErrorMessage(
      error,
      "Email atau kata sandi belum benar.",
    );
  } finally {
    isSubmitting.value = false;
  }
};

const signInWithGoogle = async () => {
  if (isSubmitting.value) return;
  errorMessage.value = "";
  noticeMessage.value = "";
  isSubmitting.value = true;

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: new URL('/auth/callback', window.location.origin).href,
      },
    });
    if (error) throw error;
  } catch (error) {
    errorMessage.value = getErrorMessage(
      error,
      'Login dengan Google belum berhasil. Periksa konfigurasi Google di Supabase lalu coba lagi.',
    );
    isSubmitting.value = false;
  }
};

const sendPasswordReset = async () => {
  if (isSendingReset.value) return;
  errorMessage.value = "";
  noticeMessage.value = "";

  if (!email.value.trim()) {
    errorMessage.value =
      "Masukkan email terlebih dahulu untuk mengatur ulang kata sandi.";
    return;
  }

  isSendingReset.value = true;

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(
      email.value.trim(),
      {
        redirectTo: `${window.location.origin}/atur-ulang-kata-sandi`,
      },
    );

    if (error) throw error;
    noticeMessage.value =
      "Jika email terdaftar, tautan pengaturan ulang kata sandi akan dikirim. Periksa email dan buka tautan di browser yang sama.";
  } catch (error) {
    errorMessage.value = getErrorMessage(
      error,
      "Tautan pengaturan ulang belum dapat dikirim.",
    );
  } finally {
    isSendingReset.value = false;
  }
};
</script>

<template>
  <div class="login-page">
    <section class="login-panel" aria-labelledby="auth-title">
      <div class="auth-theme-control">
        <ThemeToggle />
      </div>
      <div class="login-card">
        <header class="login-heading">
          <BrandMark />
          <h1 id="auth-title">{{ t("Dompet Santai") }}</h1>
          <p>{{ t("Kelola keuangan dengan tenang, mulai dari sini.") }}</p>
        </header>

        <form class="login-form" :aria-label="isRegister ? t('Buat akun Anda') : t('Masuk ke akun Anda')" :aria-busy="isSubmitting" @submit.prevent="submitForm">
          <div v-if="isRegister" class="field-group">
            <label for="username">{{ t("Username (nama panggilan santai)") }}</label>
            <div class="input-wrap">
              <span class="material-symbols-outlined" aria-hidden="true">person</span>
              <input
                id="username"
                ref="usernameInput"
                v-model="username"
                name="username"
                autocomplete="nickname"
                :placeholder="t('Contoh: Tia')"
                maxlength="50"
                required
                type="text"
              />
            </div>
          </div>

          <div class="field-group">
            <label for="email">{{ t("Alamat email") }}</label>
            <div class="input-wrap">
              <span class="material-symbols-outlined" aria-hidden="true"
                >mail</span
              >
              <input
                id="email"
                name="email"
                v-model="email"
                autocomplete="email"
                inputmode="email"
                :placeholder="t('nama@email.com')"
                required
                type="email"
              />
            </div>
          </div>

          <div class="field-group">
            <label for="password">{{ t("Kata sandi") }}</label>
            <div class="input-wrap">
              <span class="material-symbols-outlined" aria-hidden="true"
                >lock</span
              >
              <input
                id="password"
                name="password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                :autocomplete="isRegister ? 'new-password' : 'current-password'" :minlength="isRegister ? 8 : undefined" :aria-describedby="isRegister ? 'password-help' : undefined"
                :placeholder="isRegister ? t('Buat kata sandi') : t('Masukkan kata sandi')"
                required
              />
              <button
                class="visibility-button"
                type="button"
                :aria-label="
                  showPassword
                    ? t('Sembunyikan kata sandi')
                    : t('Tampilkan kata sandi')
                "
                @click="showPassword = !showPassword"
              >
                <span class="material-symbols-outlined" aria-hidden="true">{{
                  showPassword ? "visibility_off" : "visibility"
                }}</span>
              </button>
            </div>
            <button
              v-if="!isRegister"
              class="forgot-link"
              type="button"
              :disabled="isSendingReset"
              @click="sendPasswordReset"
            >
              {{ isSendingReset ? t("Mengirim...") : t("Lupa kata sandi?") }}
            </button>
            <p v-else id="password-help" class="password-help">{{ t("Gunakan minimal 8 karakter untuk kata sandi.") }}</p>
          </div>

          <p
            v-if="errorMessage"
            class="form-message form-message--error"
            role="alert"
          >
            <span class="material-symbols-outlined" aria-hidden="true"
              >error</span
            >
            {{ t(errorMessage) }}
          </p>
          <p
            v-if="noticeMessage"
            class="form-message form-message--success"
            role="status"
          >
            <span class="material-symbols-outlined" aria-hidden="true"
              >check_circle</span
            >
            {{ t(noticeMessage) }}
          </p>

          <button class="submit-button" type="submit" :disabled="isSubmitting">
            <span>{{ t(submitLabel) }}</span>
            <span class="material-symbols-outlined" aria-hidden="true"
              >arrow_forward</span
            >
          </button>
        </form>

        <div class="divider"><span>{{ t("atau") }}</span></div>

        <button
          class="google-button"
          type="button"
          :disabled="isSubmitting"
          :aria-label="isRegister ? t('Daftar dengan Google') : t('Masuk dengan Google')"
          @click="signInWithGoogle"
        >
          <span class="google-logo" aria-hidden="true">G</span>
          <span>{{ isRegister ? t('Daftar dengan Google') : t('Masuk dengan Google') }}</span>
        </button>

        <p class="signup-copy">
          <template v-if="isRegister">{{ t("Sudah punya akun?") }} <NuxtLink to="/login">{{ t("Masuk sekarang") }}</NuxtLink></template>
          <template v-else>{{ t("Belum punya akun?") }} <NuxtLink to="/register">{{ t("Daftar sekarang") }}</NuxtLink></template>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
@font-face {
  font-family: Nunito;
  src: url('/fonts/nunito-latin.woff2') format('woff2');
  font-style: normal;
  font-weight: 400 800;
  font-display: swap;
}

.login-page {
  --auth-gutter: clamp(1rem, 4vw, 3.5rem);
  --auth-theme-size: 2.75rem;
  --auth-glow: radial-gradient(ellipse at 75% 4%, #fff8ff, transparent 64%);
  --auth-gradient: linear-gradient(145deg, #f3eefc, #e9dff8 54%, #dcd4f3);
  --auth-background-line: rgb(255 255 255 / 16%);
  --auth-panel: #504584;
  --auth-ink: #fbf8ff;
  --auth-muted: #e4dcf8;
  --auth-accent: #eee3ff;
  --auth-line: #a99bcf;
  --auth-panel-edge: rgb(255 255 255 / 30%);
  --auth-icon: #645495;
  --auth-field: #faf7ff;
  --auth-button: linear-gradient(110deg, #7553b0, #7959b6);
  --auth-hover: linear-gradient(110deg, #c8aff0, #e3d2fc);
  --auth-shadow: rgb(61 42 110 / 25%);
  --auth-panel-shadow: rgb(52 34 100 / 38%);
  display: grid;
  min-height: 100dvh;
  padding: clamp(1.5rem, 5dvh, 3.5rem) var(--auth-gutter);
  background:
    var(--auth-glow),
    repeating-linear-gradient(135deg, transparent 0 180px, var(--auth-background-line) 190px, transparent 200px),
    var(--auth-gradient);
  font-family: Nunito, ui-rounded, 'Segoe UI', sans-serif;
}

html.theme-dark .login-page {
  --auth-glow: var(--dark-page-glow);
  --auth-gradient: var(--dark-page-gradient);
  --auth-background-line: rgb(211 185 255 / 5%);
  --auth-panel: #332651;
  --auth-muted: #ded3f5;
  --auth-accent: #e6d6ff;
  --auth-line: #8d79b4;
  --auth-panel-edge: rgb(213 191 255 / 27%);
  --auth-icon: #493769;
  --auth-field: #f3edfc;
  --auth-hover: linear-gradient(110deg, #7956b9, #805fc1);
  --auth-shadow: rgb(0 0 0 / 35%);
  --auth-panel-shadow: rgb(14 7 29 / 62%);
}

.login-panel {
  --auth-panel-radius: 1.375rem;
  position: relative;
  width: min(100%, 27.5rem);
  min-width: 0;
  place-self: center;
  border: 1px solid var(--auth-panel-edge);
  border-radius: var(--auth-panel-radius);
  color: var(--auth-ink);
  background: var(--auth-panel);
  box-shadow:
    0 .45rem 1rem var(--auth-shadow),
    0 1.5rem 3rem -.65rem var(--auth-panel-shadow);
}
.login-card {
  padding-block: clamp(1.5rem, 4vw, 2.5rem);
  padding-inline: clamp(1rem, 5vw, 2.4rem);
}
.auth-theme-control {
  position: absolute;
  inset-block-start: -1px;
  inset-inline-end: -1px;
  display: flex;
  max-width: 100%;
  flex-direction: row-reverse;
  align-items: start;
  gap: .35rem;
  color: var(--auth-muted);
  font-size: .75rem;
  overflow-wrap: anywhere;
}
.auth-theme-control :deep(.theme-toggle) {
  width: var(--auth-theme-size);
  height: var(--auth-theme-size);
  flex-shrink: 0;
  border-color: var(--auth-panel-edge);
  border-radius: 0;
  border-start-end-radius: var(--auth-panel-radius);
  border-end-start-radius: .75rem;
  color: var(--auth-accent);
  background: var(--auth-icon);
}
.auth-theme-control :deep(.theme-toggle:hover),
.auth-theme-control :deep(.theme-toggle:hover .theme-toggle__orb) {
  color: var(--auth-accent);
  background: var(--auth-icon);
}
.auth-theme-control :deep(.theme-toggle:hover) { transform: none; }

.login-heading {
  margin: 0 0 1.35rem;
  text-align: center;
}
.login-heading :deep(.brand-mark) {
  --brand-mark-size: clamp(2.75rem, 6vw, 3.25rem);
  margin-inline: auto;
}
.login-heading h1 {
  margin: .875rem 0 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.5rem, 4.8vw, 2rem);
  font-weight: 400;
  letter-spacing: .14em;
  line-height: 1.2;
  text-transform: uppercase;
}
.login-heading p {
  margin: .65rem 0 0;
  color: var(--auth-muted);
  font-size: .875rem;
  letter-spacing: .02em;
  line-height: 1.45;
}
.login-form { display: grid; gap: .875rem; }
.field-group { display: grid; min-width: 0; gap: .3rem; }
.field-group label { font-size: .8125rem; font-weight: 600; }
.input-wrap {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: .55rem;
  padding-inline: .42rem;
  border: 1px solid var(--auth-line);
  border-radius: .65rem;
  background: var(--auth-field);
}
.input-wrap:focus-within {
  border-color: var(--auth-accent);
  box-shadow: 0 0 0 .15rem color-mix(in srgb, var(--auth-accent) 22%, transparent);
}
.input-wrap > .material-symbols-outlined {
  display: grid;
  width: 1.75rem;
  height: 1.75rem;
  place-items: center;
  border-radius: .42rem;
  color: #594881;
  background: #eee6fa;
  font-size: 1rem;
}
.input-wrap input {
  width: 100%;
  min-width: 0;
  flex: 1;
  padding: .55rem 0;
  border: 0;
  outline: 0;
  color: #000;
  background: transparent;
  font-size: .9375rem;
  line-height: 1.3;
}
.input-wrap input:autofill { -webkit-text-fill-color: #000; }
.input-wrap input::placeholder { color: #665b79; }
.visibility-button, .forgot-link {
  padding: 0;
  border: 0;
  color: var(--auth-accent);
  background: transparent;
  cursor: pointer;
}
.visibility-button {
  display: grid;
  width: 2.125rem;
  height: 2.125rem;
  flex: none;
  place-items: center;
  border-radius: .45rem;
  color: #594881;
}
.visibility-button:hover { background: #eee6fa; }
.visibility-button .material-symbols-outlined { font-size: 1rem; }
.forgot-link {
  min-height: 1.5rem;
  justify-self: end;
  font-size: .8125rem;
  font-weight: 650;
}
.forgot-link:hover { text-decoration: underline; }
.signup-copy a:hover { text-decoration-thickness: .12rem; }
.password-help {
  margin: .05rem 0 0;
  color: var(--auth-muted);
  font-size: .75rem;
  line-height: 1.4;
}
.form-message {
  display: flex;
  align-items: flex-start;
  gap: .45rem;
  margin: 0;
  padding: .65rem .75rem;
  border-radius: .55rem;
  font-size: .8125rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.form-message .material-symbols-outlined { margin-top: .1rem; font-size: 1rem; }
.form-message--error { color: #8c2b32; background: #fff0ef; }
.form-message--success { color: #513385; background: #f0e8fa; }

.submit-button, .google-button {
  display: flex;
  width: 100%;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  gap: .45rem;
  padding: .5rem .65rem;
  border: 1px solid var(--auth-line);
  border-radius: .65rem;
  font-size: .9375rem;
  font-weight: 650;
  cursor: pointer;
}
.submit-button {
  border-color: transparent;
  border-radius: 999px;
  color: #fff;
  background: var(--auth-button);
  box-shadow: inset 0 1px rgb(255 255 255 / 23%), 0 .2rem .4rem var(--auth-shadow);
}
.submit-button .material-symbols-outlined { font-size: 1rem; }
.submit-button:hover:not(:disabled) { background: var(--auth-hover); }
html:not(.theme-dark) .submit-button:hover:not(:disabled) { color: #000; }
.submit-button:disabled, .google-button:disabled, .forgot-link:disabled { cursor: wait; opacity: .7; }
:is(.submit-button, .google-button, .visibility-button, .forgot-link, .signup-copy a):focus-visible {
  outline: 2px solid var(--auth-accent);
  outline-offset: 3px;
}
.visibility-button:focus-visible { outline-color: #594881; }
.divider {
  display: flex;
  align-items: center;
  gap: .7rem;
  margin: .85rem 0 .7rem;
  color: var(--auth-muted);
  font-size: .75rem;
}
.divider::before, .divider::after {
  height: 1px;
  flex: 1;
  background: var(--auth-line);
  content: '';
}
.google-button { border-radius: 999px; color: var(--auth-ink); background: var(--auth-panel); }
.google-button:hover:not(:disabled) { background: var(--auth-icon); }
.google-logo {
  color: #4285f4;
  font-family: Arial, sans-serif;
  font-size: 1rem;
  font-weight: 700;
}
.signup-copy {
  margin: 1.2rem 0 0;
  color: var(--auth-muted);
  font-size: .875rem;
  text-align: center;
}
.signup-copy a { color: var(--auth-accent); font-weight: 800; text-underline-offset: .13em; }

@media (max-width: 47.99rem) {
  .login-heading h1 { font-size: 1.375rem; }
  .login-heading p, .field-group label, .forgot-link, .signup-copy { font-size: .75rem; }
  .input-wrap input, .submit-button, .google-button { font-size: .875rem; }
}
</style>
