<script lang="ts">
  import type { Rider } from '$lib/store';
  import { selectedRider } from '$lib/store';

  let { rider }: { rider: Rider } = $props();

  function select() {
    selectedRider.set(rider.riderId);
  }

  function timeSince(ts: number): string {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return `${s}s ago`;
    if (s < 3600) return `${Math.floor(s / 60)}m ago`;
    return `${Math.floor(s / 3600)}h ago`;
  }
</script>

<button
  class="card"
  class:selected={$selectedRider === rider.riderId}
  class:offline={!rider.online}
  onclick={select}
  type="button"
>
  <div class="card-top">
    <div class="name">🛵 {rider.riderName}</div>
    <span class="badge" class:live={rider.online} class:dead={!rider.online}>
      {rider.online ? 'LIVE' : 'OFFLINE'}
    </span>
  </div>

  <div class="meta">
    <div class="meta-item">
      <span class="meta-label">SPEED</span>
      <span class="meta-val accent">{rider.speed?.toFixed(1) ?? '0.0'}<small>km/h</small></span>
    </div>
    <div class="meta-div"></div>
    <div class="meta-item">
      <span class="meta-label">LAT</span>
      <span class="meta-val">{rider.latitude?.toFixed(4) ?? '—'}</span>
    </div>
    <div class="meta-div"></div>
    <div class="meta-item">
      <span class="meta-label">LNG</span>
      <span class="meta-val">{rider.longitude?.toFixed(4) ?? '—'}</span>
    </div>
  </div>

  {#if rider.lastSeen}
    <div class="last-seen">Updated {timeSince(rider.lastSeen)}</div>
  {/if}

  {#if $selectedRider === rider.riderId}
    <div class="tracking-label">Tracking on map ↗</div>
  {/if}
</button>

<style>
  .card {
    width: 100%;
    text-align: left;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 12px;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  .card:hover { border-color: var(--border-bright); background: var(--surface-2); }
  .card.selected { border-color: var(--accent); background: var(--accent-dim); }
  .card.offline { opacity: 0.5; }

  .card-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
  .name { font-size: 13px; font-weight: 600; color: var(--text); }

  .badge { font-size: 9px; font-weight: 700; letter-spacing: 0.6px; padding: 2px 7px; border-radius: 10px; }
  .badge.live { background: var(--green-dim); color: var(--green); }
  .badge.dead { background: rgba(77,96,122,0.15); color: var(--text-3); }

  .meta { display: flex; align-items: center; gap: 8px; }
  .meta-item { display: flex; flex-direction: column; gap: 2px; flex: 1; }
  .meta-label { font-size: 9px; font-weight: 600; letter-spacing: 0.5px; color: var(--text-3); }
  .meta-val { font-family: var(--font-mono); font-size: 12px; color: var(--text-2); }
  .meta-val.accent { color: var(--accent); font-weight: 500; }
  .meta-val small { font-size: 9px; color: var(--text-3); margin-left: 1px; }
  .meta-div { width: 1px; height: 28px; background: var(--border); flex-shrink: 0; }

  .last-seen { margin-top: 8px; font-size: 10px; color: var(--text-3); }
  .tracking-label { margin-top: 5px; font-size: 10px; color: var(--accent); font-weight: 500; }
</style>