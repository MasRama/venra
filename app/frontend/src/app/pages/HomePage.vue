<script setup lang="ts">
import { RouterLink } from 'vue-router';
import { useAuthSession } from '../../features/auth/web';
import SiteHeader from '../layouts/SiteHeader.vue';

const session = useAuthSession();
const sample = `app.permission("notes", "view", "View Notes")
app.get("/api/notes", "list",
    .Permission { slug: "notes.view" })
app.post("/api/notes", "create",
    .Permission { slug: "notes.manage" })
app.topic("notes.changed",
    .Some(.Permission { slug: "notes.view" }))`.split(/("[^"]*")/); // Every second part is a string.
</script>

<template>
  <div class="home">
    <SiteHeader nav-label="Site">
      <template #actions>
        <a class="site-header-link" href="https://github.com/MasRama/venra">GitHub</a>
      </template>
    </SiteHeader>

    <main class="home-main">
      <div>
        <h1>A web framework for Blood<span>.</span></h1>
        <p>Accounts, roles, live updates and SQLite in one program. This is the example application.</p>
        <div class="home-actions">
          <RouterLink v-if="session.isAuthenticated.value" to="/dashboard" class="home-button">Open the dashboard</RouterLink>
          <template v-else>
            <RouterLink to="/login" class="home-button">Sign in</RouterLink>
            <RouterLink to="/register" class="home-link">Create an account</RouterLink>
          </template>
        </div>
      </div>
      <pre class="home-sample" tabindex="0" aria-label="How a feature declares its routes"><code><span v-for="(part, i) in sample" :key="i" :class="{ 'home-string': i % 2 }">{{ part }}</span></code></pre>
    </main>
  </div>
</template>

<style scoped>
.home { min-height: 100dvh; background: var(--venra-bg); color: var(--venra-fg); font-family: var(--font-body); }
.home-main { display: grid; max-width: 1112px; align-items: center; gap: 56px; margin-inline: auto; padding: clamp(56px, 11vw, 136px) 24px 80px; }
.home h1 { max-width: 11ch; font-family: var(--font-heading); font-size: clamp(2.5rem, 6vw, 4.5rem); font-weight: 800; line-height: 1.04; letter-spacing: -0.04em; text-wrap: balance; }
.home h1 span { color: var(--venra-accent-strong); }
.home p { max-width: 40ch; margin-top: 22px; color: var(--venra-muted); font-size: 17px; line-height: 1.65; }
.home-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 24px; margin-top: 34px; }
.home-button { display: inline-flex; min-height: 48px; align-items: center; padding: 0 22px; border-radius: 10px; background: var(--primary); color: var(--primary-foreground); font-weight: 700; }
.home-button:hover { background: var(--venra-accent-strong); color: var(--venra-on-accent); }
.home-link { display: inline-flex; min-height: 48px; align-items: center; color: var(--venra-accent-strong); font-weight: 700; }
.home-link:hover { text-decoration: underline; text-underline-offset: 4px; }
.home-sample code { font: inherit; }
.home-string { color: var(--venra-ink-accent); }
.home-sample { overflow-x: auto; min-width: 0; padding: 28px; border-radius: 16px; background: var(--venra-ink); color: var(--venra-ink-fg); font-family: var(--venra-mono); font-size: 13.5px; line-height: 1.8; }
.home :is(a, pre):focus-visible { outline: 2px solid var(--venra-accent-strong); outline-offset: 3px; }
@media (min-width: 900px) { .home-main { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
</style>
