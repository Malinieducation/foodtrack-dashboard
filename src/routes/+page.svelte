<script lang="ts">
  import '../app.css';
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import {
    connected, riders, logs,
    activeRiderCount, updatesPerMinute,
    serverUrl, addLog,
  } from '$lib/store';
  import { connectSocket, disconnectSocket } from '$lib/socket';

  // Dynamically imported (client-only — Leaflet needs window)
  let MapComponent: any = $state(null);
  let RiderCard: any = $state(null);

  let inputUrl = $state('http://localhost:3001');
  let logEl: HTMLDivElement;

  // Sorted rider list — recomputes whenever $riders changes
  let riderList = $derived(
    Array.from($riders.values()).sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1;
      return (b.lastSeen ?? 0) - (a.lastSeen ?? 0);
    })
  );

  // Scroll log on new entries
  $effect(() => {
    if ($logs && logEl) logEl.scrollTop = 0;
  });

  onMount(async () => {
    const [mapMod, cardMod] = await Promise.all([
      import('$lib/Map.svelte'),
      import('$lib/RiderCard.svelte'),
    ]);
    MapComponent = mapMod.default;
    RiderCard = cardMod.default;

    const saved = localStorage.getItem('ft_server_url');
    if (saved) { inputUrl = saved; serverUrl.set(saved); }
  });

  onDestroy(() => disconnectSocket());

  function handleConnect() {
    if (!inputUrl.trim()) return;
    serverUrl.set(inputUrl);
    localStorage.setItem('ft_server_url', inputUrl);
    connectSocket(inputUrl);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') handleConnect();
  }
</script>

<div class="shell">

  <!-- ── Header ── -->
  <header>
    <div class="logo">
      <div class="logo-badge">🍕</div>
      <div>
        <div class="logo-name">FoodTrack</div>
        <div class="logo-sub">Live Delivery Dashboard</div>
      </div>
    </div>

    <div class="header-mid">
      <input
        class="server-input"
        bind:value={inputUrl}
        onkeydown={handleKeydown}
        placeholder="http://your-server:3001"
        spellcheck="false"
      />
      <button class="btn-connect" onclick={handleConnect}>Connect</button>
    </div>

    <div class="status-pill" class:on={$connected} class:off={!$connected}>
      <span class="status-dot"></span>
      {$connected ? 'Connected' : 'Disconnected'}
    </div>
  </header>

  <!-- ── Body ── -->
  <div class="body">

    <!-- Sidebar -->
    <aside class="sidebar">

      <!-- Stats strip -->
      <div class="stat-strip">
        <div class="stat">
          <div class="stat-val">{$activeRiderCount}</div>
          <div class="stat-lbl">Active</div>
        </div>
        <div class="stat-sep"></div>
        <div class="stat">
          <div class="stat-val">{$riders.size}</div>
          <div class="stat-lbl">Total</div>
        </div>
        <div class="stat-sep"></div>
        <div class="stat">
          <div class="stat-val">{$updatesPerMinute}</div>
          <div class="stat-lbl">Upd/min</div>
        </div>
      </div>

      <!-- Riders -->
      <div class="section-label">Riders</div>
      <div class="rider-list">
        {#if riderList.length === 0}
          <div class="empty-riders">
            <div class="empty-icon">🛵</div>
            <p>No riders yet</p>
            <small>Connect your Android app</small>
          </div>
        {:else}
          {#each riderList as rider (rider.riderId)}
            {#if RiderCard}
              <RiderCard {rider} />
            {/if}
          {/each}
        {/if}
      </div>

      <!-- Log -->
      <div class="log-wrap">
        <div class="section-label" style="padding:10px 12px 6px">Live Log</div>
        <div class="log-entries" bind:this={logEl}>
          {#each $logs as entry (entry.id)}
            <div
              class="log-row"
              class:log-success={entry.type === 'success'}
              class:log-error={entry.type === 'error'}
              class:log-location={entry.type === 'location'}
            >
              <span class="log-time">{entry.time}</span>
              <span class="log-msg">{entry.msg}</span>
            </div>
          {/each}
        </div>
      </div>

    </aside>

    <!-- Map -->
    <main class="map-area">
      {#if browser && MapComponent}
        <MapComponent />
      {:else}
        <div class="map-loading">
          <div class="spinner"></div>
          <p>Loading map…</p>
        </div>
      {/if}

      {#if $riders.size === 0}
        <div class="map-empty">
          <div class="map-empty-icon">🛵</div>
          <h3>Waiting for riders</h3>
          <p>Open the Android app and start tracking</p>
        </div>
      {/if}
    </main>

  </div>
</div>

<style>
  .shell { display: flex; flex-direction: column; height: 100vh; overflow: hidden; }

  /* Header */
  header {
    display: flex; align-items: center; gap: 14px;
    padding: 0 20px; height: 58px;
    background: var(--surface); border-bottom: 1px solid var(--border);
    flex-shrink: 0; z-index: 100;
  }
  .logo { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
  .logo-badge {
    width: 32px; height: 32px; background: var(--accent);
    border-radius: 8px; display: flex; align-items: center;
    justify-content: center; font-size: 16px;
  }
  .logo-name { font-size: 15px; font-weight: 700; color: var(--text); letter-spacing: -0.3px; }
  .logo-sub { font-size: 10px; color: var(--text-3); }

  .header-mid { flex: 1; display: flex; justify-content: center; gap: 6px; align-items: center; }
  .server-input {
    background: var(--bg); border: 1px solid var(--border); color: var(--text);
    font-family: var(--font-mono); font-size: 12px; padding: 6px 10px;
    border-radius: 8px; width: 260px; outline: none; transition: border-color 0.15s;
  }
  .server-input:focus { border-color: var(--accent); }
  .btn-connect {
    background: var(--accent); color: #fff; border: none;
    font-size: 12px; font-weight: 600; padding: 6px 14px;
    border-radius: 8px; transition: opacity 0.15s;
  }
  .btn-connect:hover { opacity: 0.85; }

  .status-pill {
    display: flex; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 500; padding: 5px 12px;
    border-radius: 20px; background: var(--bg);
    border: 1px solid var(--border); color: var(--text-2); flex-shrink: 0;
  }
  .status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--text-3); transition: background 0.3s; }
  .status-pill.on .status-dot { background: var(--green); animation: pulse 2s infinite; }
  .status-pill.off .status-dot { background: var(--red); }
  .status-pill.on { color: var(--text); }
  @keyframes pulse {
    0%,100% { box-shadow: 0 0 0 0 rgba(16,185,129,0.5); }
    50% { box-shadow: 0 0 0 4px rgba(16,185,129,0); }
  }

  /* Body */
  .body { display: flex; flex: 1; overflow: hidden; }

  /* Sidebar */
  aside.sidebar {
    width: 272px; flex-shrink: 0;
    background: var(--surface); border-right: 1px solid var(--border);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .stat-strip { display: flex; align-items: center; padding: 14px 16px; border-bottom: 1px solid var(--border); }
  .stat { flex: 1; text-align: center; }
  .stat-val { font-family: var(--font-mono); font-size: 24px; font-weight: 700; color: var(--accent); line-height: 1; }
  .stat-lbl { font-size: 9px; font-weight: 600; letter-spacing: 0.5px; color: var(--text-3); margin-top: 3px; text-transform: uppercase; }
  .stat-sep { width: 1px; height: 36px; background: var(--border); }

  .section-label { padding: 10px 12px 6px; font-size: 9px; font-weight: 700; letter-spacing: 0.8px; text-transform: uppercase; color: var(--text-3); border-bottom: 1px solid var(--border); }

  .rider-list { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-height: 0; }
  .empty-riders { text-align: center; padding: 28px 16px; color: var(--text-3); }
  .empty-icon { font-size: 32px; margin-bottom: 10px; opacity: 0.4; }
  .empty-riders p { font-size: 13px; font-weight: 500; color: var(--text-2); margin-bottom: 4px; }
  .empty-riders small { font-size: 11px; }

  /* Log */
  .log-wrap { border-top: 1px solid var(--border); display: flex; flex-direction: column; height: 160px; flex-shrink: 0; }
  .log-entries { flex: 1; overflow-y: auto; padding: 6px 10px; display: flex; flex-direction: column; gap: 1px; }
  .log-row { display: flex; gap: 7px; padding: 3px 4px; border-radius: 4px; }
  .log-time { font-family: var(--font-mono); font-size: 10px; color: var(--text-3); flex-shrink: 0; padding-top: 1px; }
  .log-msg { font-family: var(--font-mono); font-size: 10px; color: var(--text-2); word-break: break-all; line-height: 1.4; }
  .log-success .log-msg { color: var(--green); }
  .log-error .log-msg { color: var(--red); }
  .log-location .log-msg { color: var(--text-2); }

  /* Map */
  .map-area { flex: 1; position: relative; overflow: hidden; }
  .map-loading { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: var(--bg); color: var(--text-3); gap: 12px; }
  .spinner { width: 28px; height: 28px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .map-empty { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); text-align: center; pointer-events: none; z-index: 500; }
  .map-empty-icon { font-size: 52px; margin-bottom: 12px; opacity: 0.2; }
  .map-empty h3 { font-size: 17px; font-weight: 600; color: var(--text-3); margin-bottom: 6px; }
  .map-empty p { font-size: 12px; color: var(--text-3); }
</style>