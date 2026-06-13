<script lang="ts">
  import '../app.css';
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import { PUBLIC_SERVER_URL } from '$env/static/public';
  import {
    connected, riders, logs,
    activeRiderCount, updatesPerMinute,
    serverUrl, addLog,
  } from '$lib/store';
  import { connectSocket, disconnectSocket } from '$lib/socket';

  let MapComponent: any = $state(null);
  let RiderCard: any = $state(null);

  // Default to PUBLIC_SERVER_URL (Railway) if available, otherwise localhost
  let inputUrl = $state(PUBLIC_SERVER_URL || 'http://localhost:3001');
  let logEl: HTMLDivElement;

  let riderList = $derived(
    Array.from($riders.values()).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return (b.lastSeen ?? 0) - (a.lastSeen ?? 0);
    })
  );

  $effect(() => {
    if ($logs && logEl) logEl.scrollTop = 0;
  });

  onMount(async () => {
    // 1. Load components
    const [mapMod, cardMod] = await Promise.all([
      import('$lib/Map.svelte'),
      import('$lib/RiderCard.svelte'),
    ]);
    MapComponent = mapMod.default;
    RiderCard = cardMod.default;

    // 2. Logic: Only use localStorage if it contains a custom override
    // If it's the old 'localhost' value, discard it in favor of the live Railway URL
    const saved = localStorage.getItem('ft_server_url');
    if (saved && saved !== 'http://localhost:3001') {
      inputUrl = saved;
      serverUrl.set(saved);
      connectSocket(saved);
    } else {
      // Connect to the production URL automatically
      serverUrl.set(inputUrl);
      connectSocket(inputUrl);
    }
  });

  onDestroy(() => disconnectSocket());

  function handleConnect() {
    if (!inputUrl.trim()) return;
    serverUrl.set(inputUrl);
    localStorage.setItem('ft_server_url', inputUrl);
    connectSocket(inputUrl);
  }
</script>

<div class="shell">
  <header>
    <div class="logo">
      <div class="logo-badge">🍕</div>
      <div>
        <div class="logo-name">FoodTrack</div>
        <div class="logo-sub">Live Delivery Dashboard</div>
      </div>
    </div>

    <div class="header-mid">
      <input class="server-input" bind:value={inputUrl} placeholder="Server URL" spellcheck="false" />
      <button class="btn-connect" onclick={handleConnect}>Connect</button>
    </div>

    <div class="status-pill" class:on={$connected} class:off={!$connected}>
      <span class="status-dot"></span>
      {$connected ? 'Connected' : 'Disconnected'}
    </div>
  </header>

  <div class="body">
    <aside class="sidebar">
      <div class="stat-strip">
        <div class="stat"><div class="stat-val">{$activeRiderCount}</div><div class="stat-lbl">Active</div></div>
        <div class="stat-sep"></div>
        <div class="stat"><div class="stat-val">{$riders.size}</div><div class="stat-lbl">Total</div></div>
      </div>

      <div class="section-label">Riders</div>
      <div class="rider-list">
        {#each riderList as rider (rider.riderId)}
          {#if RiderCard}<RiderCard {rider} />{/if}
        {/each}
      </div>

      <div class="log-wrap">
        <div class="section-label">Live Log</div>
        <div class="log-entries" bind:this={logEl}>
          {#each $logs as entry (entry.id)}
            <div class="log-row">
              <span class="log-time">{entry.time}</span>
              <span class="log-msg">{entry.msg}</span>
            </div>
          {/each}
        </div>
      </div>
    </aside>

    <main class="map-area">
      {#if browser && MapComponent}
        <MapComponent />
      {:else}
        <div class="map-loading">Loading Map...</div>
      {/if}
    </main>
  </div>
</div>