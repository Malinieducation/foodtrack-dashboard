import { io, type Socket } from 'socket.io-client';
import { connected, riders, addLog, recordUpdate, type Rider } from './store';

let socket: Socket | null = null;

export function connectSocket(url: string) {
  if (socket) { socket.disconnect(); socket = null; }

  addLog(`Connecting to ${url}…`);

  socket = io(url, {
    // 🟢 CHANGED: Supports standard polling configuration for stable tunnel connection handshakes
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 8,
    reconnectionDelay: 2000,
  });

  socket.on('connect', () => {
    connected.set(true);
    addLog('✓ Connected to tracking server', 'success');
    socket?.emit('dashboard:get_riders');
  });

  socket.on('disconnect', () => {
    connected.set(false);
    addLog('Disconnected from server', 'error');
  });

  socket.on('connect_error', (err: Error) => {
    addLog(`Connection failed: ${err.message}`, 'error');
  });

  socket.on('dashboard:all_riders', (allRiders: Rider[]) => {
    riders.update((map) => {
      allRiders.forEach((r) => { if (r.latitude) map.set(r.riderId, { ...r, online: true }); });
      return new Map(map);
    });
  });

  socket.on('dashboard:location_update', (data: Rider & { trail: Rider['trail'] }) => {
    riders.update((map) => {
      const existing = map.get(data.riderId);
      map.set(data.riderId, { ...existing, ...data, online: true, lastSeen: Date.now() });

      return new Map(map);
    });
    recordUpdate();
    addLog(
      `📍 ${data.riderName} → ${data.latitude.toFixed(5)}, ${data.longitude.toFixed(5)} · ${data.speed?.toFixed(1) ?? '0'} km/h`,
      'location'
    );
  });

  socket.on('dashboard:rider_online', (data: { riderId: string; riderName: string }) => {
    addLog(`🟢 ${data.riderName} came online`, 'success');
    riders.update((map) => {
      const r = map.get(data.riderId);
      if (r) map.set(data.riderId, { ...r, online: true });
      return new Map(map);
    });
  });

  socket.on('dashboard:rider_offline', (data: { riderId: string }) => {
    addLog('🔴 A rider went offline', 'error');
    riders.update((map) => {
      const r = map.get(data.riderId);
      if (r) map.set(data.riderId, { ...r, online: false });
      return new Map(map);
    });
  });
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}