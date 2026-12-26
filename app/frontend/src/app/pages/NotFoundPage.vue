<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>

<template>
  <main class="not-found" data-testid="not-found-page">
    <div class="not-found-inner">
      <RouterLink to="/" class="not-found-brand" aria-label="Venra home">
        <img src="/venra.svg" alt="" width="29" height="29" />
        <span>venra</span>
      </RouterLink>
      <div class="not-found-copy">
        <span class="not-found-number" aria-hidden="true">404<span>.</span></span>
        <h1>Page <em>not found.</em></h1>
        <p>There is nothing at this address.</p>
        <RouterLink to="/" class="not-found-action">Return home <span aria-hidden="true">↗</span></RouterLink>
      </div>
    </div>
  </main>
</template>

<style scoped>
.not-found {
  min-height: 100dvh;
  background: var(--venra-bg);
  color: var(--venra-fg);
  font-family: 'Manrope', system-ui, sans-serif;
}
.not-found-inner { display: flex; max-width: 1160px; min-height: 100dvh; flex-direction: column; margin-inline: auto; padding: 28px clamp(22px, 5vw, 56px) 22px; }
.not-found-brand { display: flex; width: fit-content; align-items: center; gap: 10px; color: var(--venra-fg); text-decoration: none; }
.not-found-brand img { width: 29px; height: 29px; border-radius: 8px; }
.not-found-brand span { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 25px; font-weight: 800; letter-spacing: -.065em; }
.not-found-brand b { color: var(--venra-accent-strong); }
.not-found-copy { display: flex; flex: 1; flex-direction: column; align-items: flex-start; justify-content: center; padding-block: 70px; }
.not-found-number { margin-top: 18px; color: var(--venra-fg); font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: clamp(88px, 15vw, 175px); font-weight: 800; letter-spacing: -.085em; line-height: 1.05; }
.not-found-number span { color: var(--venra-accent-strong); }
.not-found h1 { margin-top: 15px; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: clamp(28px, 4vw, 45px); font-weight: 800; letter-spacing: -.052em; line-height: 1.2; }
.not-found h1 em { color: var(--venra-accent-strong); font-style: normal; }
.not-found-copy > p { max-width: 460px; margin-top: 18px; color: var(--venra-muted); font-size: 14px; line-height: 1.8; }
.not-found-action { display: inline-flex; min-height: 48px; align-items: center; gap: 28px; margin-top: 32px; padding: 0 20px; border-radius: 11px; background: var(--venra-fg); color: var(--venra-bg); font-size: 13px; font-weight: 800; text-decoration: none; transition: background-color .2s, transform .2s; }
.not-found-action:hover { background: var(--venra-accent-strong); transform: translateY(-1px); }
.not-found-action:focus-visible { outline: 2px solid var(--venra-accent-strong); outline-offset: 3px; }
@media (max-width: 520px) { .not-found-copy { padding-block: 80px; } }
</style>
