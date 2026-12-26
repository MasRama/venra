<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';

defineProps<{
  heading: string;
  highlight: string;
  description?: string;
  locked?: boolean;
}>();

const isDark = ref(false);
const themeLabel = computed(() => (isDark.value ? 'Use light mode' : 'Use dark mode'));

onMounted(() => {
  isDark.value = document.documentElement.classList.contains('dark');
});

function toggleTheme(): void {
  isDark.value = !isDark.value;
  document.documentElement.classList.toggle('dark', isDark.value);
  try {
    window.localStorage.setItem('venra-theme', isDark.value ? 'dark' : 'light');
  } catch {
    // Private browsing environments may disable storage; the current theme still works.
  }
}
</script>

<template>
  <main class="venra-auth">
    <div class="venra-auth-shell">
      <header class="venra-auth-header">
        <RouterLink v-if="!locked" to="/" class="venra-auth-brand" aria-label="Venra home">
          <img src="/venra.svg" width="30" height="30" alt="" />
          <span>venra</span>
        </RouterLink>
        <div v-else class="venra-auth-brand">
          <img src="/venra.svg" width="30" height="30" alt="" />
          <span>venra</span>
        </div>
        <div class="venra-auth-header-actions">
          <button class="venra-auth-theme" type="button" :aria-label="themeLabel" @click="toggleTheme">
            <svg v-if="isDark" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0 4a1 1 0 0 1-1-1v-1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1Zm0-19a1 1 0 0 1-1-1V1a1 1 0 1 1 2 0v1a1 1 0 0 1-1 1ZM3 13H2a1 1 0 1 1 0-2h1a1 1 0 1 1 0 2Zm19 0h-1a1 1 0 1 1 0-2h1a1 1 0 1 1 0 2Z" /></svg>
            <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 14.2A8.5 8.5 0 0 1 9.8 3a8.5 8.5 0 1 0 11.2 11.2Z" /></svg>
          </button>
          <RouterLink v-if="!locked" to="/" class="venra-auth-home">Back to site <span aria-hidden="true">↗</span></RouterLink>
        </div>
      </header>

      <div class="venra-auth-content">
        <aside class="venra-auth-story">
          <p class="venra-auth-story-title">One program.<br /><em>Your features.</em></p>
          <span class="venra-auth-story-rule" aria-hidden="true"></span>
          <p class="venra-auth-story-description">The example application for Venra, a web framework in Blood.</p>
        </aside>

        <section class="venra-auth-form-panel">
          <div class="venra-auth-form-inner">
            <h1>{{ heading }} <span>{{ highlight }}</span></h1>
            <p v-if="description" class="venra-auth-form-description">{{ description }}</p>
            <slot />
          </div>
        </section>
      </div>

      <footer class="venra-auth-footer">
        <span>© {{ new Date().getFullYear() }} Venra</span>
        <a href="https://github.com/MasRama/venra">Source</a>
      </footer>
    </div>
  </main>
</template>

<style>
.venra-auth {
  position: relative;
  min-height: 100dvh;
  background: var(--venra-bg);
  color: var(--venra-fg);
  font-family: 'Manrope', system-ui, sans-serif;
}
.venra-auth-shell { position: relative; display: flex; max-width: 1240px; min-height: 100dvh; flex-direction: column; margin-inline: auto; padding: 28px clamp(24px, 4vw, 56px) 22px; }
.venra-auth-header { display: flex; align-items: center; justify-content: space-between; gap: 22px; }
.venra-auth-brand { display: inline-flex; align-items: center; gap: 10px; color: var(--venra-fg); text-decoration: none; }
.venra-auth-brand img { display: block; width: 30px; height: 30px; border-radius: 8px; }
.venra-auth-brand span { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 25px; font-weight: 800; letter-spacing: -.065em; line-height: 1; }
.venra-auth-brand b { color: var(--venra-accent-strong); }
.venra-auth-header-actions { display: inline-flex; align-items: center; gap: 14px; }
.venra-auth-theme { display: flex; width: 40px; height: 40px; align-items: center; justify-content: center; border: 1px solid var(--venra-line); border-radius: 12px; color: var(--venra-muted); transition: color .2s, border-color .2s; }
.venra-auth-theme svg { width: 18px; height: 18px; }
.venra-auth-theme:hover, .venra-auth-home:hover { color: var(--venra-fg); border-color: var(--venra-accent-strong); }
.venra-auth-home { display: inline-flex; align-items: center; gap: 8px; color: var(--venra-muted); font-size: 12px; font-weight: 700; text-decoration: none; transition: color .2s; }
.venra-auth-home span { color: var(--venra-accent-strong); font-size: 17px; }
.venra-auth-content { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(350px, .95fr); align-items: center; flex: 1; gap: clamp(45px, 7vw, 110px); padding-block: 68px; }
.venra-auth-story { min-width: 0; }
.venra-auth-story-title { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: clamp(42px, 4.7vw, 68px); font-weight: 800; letter-spacing: -.068em; line-height: 1.09; }
.venra-auth-story-title em { color: var(--venra-accent-strong); font-style: normal; }
.venra-auth-story-rule { display: block; width: 44px; height: 2px; margin-top: 30px; background: var(--venra-accent-strong); }
.venra-auth-story-description { max-width: 360px; margin-top: 22px; color: var(--venra-muted); font-size: 14px; line-height: 1.75; }
.venra-auth-form-panel { min-width: 0; padding-left: clamp(34px, 4vw, 58px); border-left: 1px solid var(--venra-line); }
.venra-auth-form-inner { max-width: 405px; }
.venra-auth-form-panel h1 { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: clamp(31px, 3vw, 42px); font-weight: 800; letter-spacing: -.055em; line-height: 1.12; }
.venra-auth-form-panel h1 span { color: var(--venra-accent-strong); }
.venra-auth-form-description { margin-top: 13px; color: var(--venra-muted); font-size: 13px; line-height: 1.75; }
.venra-auth-form { display: grid; gap: 19px; margin-top: 33px; }
.venra-auth-field { display: block; color: var(--venra-fg); font-size: 12px; font-weight: 800; }
.venra-auth-input { display: block; width: 100%; min-height: 49px; margin-top: 9px; padding: 0 15px; border: 1px solid var(--venra-line); border-radius: 10px; outline: 0; background: var(--venra-input); color: var(--venra-fg); font-family: 'Manrope', system-ui, sans-serif; font-size: 14px; font-weight: 500; transition: border-color .2s, box-shadow .2s; }
.venra-auth-input::placeholder { color: var(--venra-faint); }
.venra-auth-input:focus { border-color: var(--venra-accent-strong); }
.venra-auth-input[aria-invalid='true'] { border-color: var(--venra-danger); }
.venra-auth-input-password { padding-right: 78px; }
.venra-auth-input-code { font-family: var(--venra-mono); font-size: 18px; font-weight: 600; letter-spacing: .28em; }
.venra-auth-password-wrap { position: relative; display: block; }
.venra-auth-show { position: absolute; top: 9px; right: 7px; display: flex; min-width: 64px; height: 49px; align-items: center; justify-content: center; border-radius: 8px; color: var(--venra-muted); font-size: 11px; font-weight: 800; transition: color .2s; }
.venra-auth-show:hover { color: var(--venra-accent-strong); }
.venra-auth-error { display: block; margin-top: 8px; color: var(--venra-danger); font-size: 11px; font-weight: 600; line-height: 1.5; }
.venra-auth-notice { padding: 13px 15px; border: 1px solid color-mix(in srgb, var(--venra-accent-strong) 35%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--venra-accent-strong) 8%, transparent); color: var(--venra-fg); font-size: 12px; line-height: 1.65; }
.venra-auth-alert { padding: 13px 15px; border: 1px solid color-mix(in srgb, var(--venra-danger) 35%, transparent); border-radius: 9px; background: color-mix(in srgb, var(--venra-danger) 8%, transparent); color: var(--venra-danger); font-size: 12px; line-height: 1.65; }
.venra-auth-submit { display: flex; width: 100%; min-height: 50px; align-items: center; justify-content: center; gap: 12px; padding: 12px 16px; border: 1px solid transparent; border-radius: 10px; background: var(--venra-fg); color: var(--venra-bg); font-family: 'Manrope', system-ui, sans-serif; font-size: 13px; font-weight: 800; transition: background-color .2s, color .2s, transform .2s; }
.venra-auth-submit:hover:not(:disabled) { background: var(--venra-accent-strong); color: var(--venra-bg); }
.venra-auth-submit:active:not(:disabled) { transform: scale(.99); }
.venra-auth-submit:disabled { cursor: wait; opacity: .55; }
.venra-auth-submit-arrow { font-size: 17px; font-weight: 400; }
.venra-auth-alt { margin-top: 25px; padding-top: 21px; border-top: 1px solid var(--venra-line); color: var(--venra-muted); font-size: 12px; line-height: 1.7; text-align: center; }
.venra-auth-alt a { margin-left: 4px; color: var(--venra-accent-strong); font-weight: 800; text-decoration: none; }
.venra-auth-alt a:hover { text-decoration: underline; text-underline-offset: 3px; }
.venra-auth-link-button { margin-left: 4px; color: var(--venra-accent-strong); font-weight: 800; }
.venra-auth-link-button:hover { text-decoration: underline; text-underline-offset: 3px; }
.venra-auth-quiet-button { display: flex; width: 100%; min-height: 42px; align-items: center; justify-content: center; color: var(--venra-muted); font-size: 12px; font-weight: 700; }
.venra-auth-quiet-button:hover { color: var(--venra-accent-strong); }
.venra-auth-footer { display: flex; justify-content: space-between; gap: 12px; padding-top: 20px; border-top: 1px solid var(--venra-line); color: var(--venra-faint); font-size: 11px; }
.venra-auth :is(a, button):focus-visible { outline: 2px solid var(--venra-accent-strong); outline-offset: 3px; }
@media (max-width: 900px) {
  .venra-auth-content { grid-template-columns: 1fr; gap: 36px; max-width: 510px; width: 100%; margin-inline: auto; padding-block: 55px; }
  .venra-auth-story-title { font-size: clamp(32px, 6vw, 45px); }
  .venra-auth-story-rule { margin-top: 20px; }
  .venra-auth-story-description { margin-top: 12px; font-size: 13px; }
  .venra-auth-form-panel { padding: 30px 0 0; border-left: 0; border-top: 1px solid var(--venra-line); }
  .venra-auth-form-inner { max-width: none; }
}
@media (max-width: 540px) {
  .venra-auth-shell { padding: 20px 18px; }
  .venra-auth-content { gap: 0; padding-block: 72px 36px; }
  .venra-auth-story { display: none; }
  .venra-auth-form-panel { border-top: 0; padding: 0; }
  .venra-auth-form-panel h1 { font-size: clamp(28px, 7.3vw, 35px); }
  .venra-auth-form { margin-top: 27px; }
  .venra-auth-home { font-size: 11px; }
  .venra-auth-footer { font-size: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .venra-auth *, .venra-auth *::before, .venra-auth *::after { transition-duration: .01ms !important; }
}
</style>
