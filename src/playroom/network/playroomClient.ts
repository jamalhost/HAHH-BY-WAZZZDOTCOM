import { io, Socket } from 'socket.io-client';
import type {
  PlayroomConnectionStatus,
  PlayroomControllerType,
  PlayroomGameId,
  PlayroomGameStatePayload,
  PlayroomMatchResult,
  PlayroomPrivatePrompt,
  PlayroomRoomSettings,
  PlayroomRoomSnapshot,
  PlayroomRoomSummary,
  PlayroomUniversalInput,
} from '../types/playroom';

export interface SavedPlayroomSession {
  roomCode: string;
  roomId: string;
  playerId: string;
  playerToken: string;
  displayName: string;
  avatarId: string;
  savedAtMs: number;
}

const SESSION_PREFIX = 'hah_playroom_session_';

export function savePlayroomSession(session: SavedPlayroomSession): void {
  try {
    window.localStorage.setItem(
      `${SESSION_PREFIX}${session.roomCode.toUpperCase()}`,
      JSON.stringify(session)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadPlayroomSession(roomCode: string): SavedPlayroomSession | null {
  try {
    const raw = window.localStorage.getItem(`${SESSION_PREFIX}${roomCode.toUpperCase()}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedPlayroomSession;
    if (!parsed?.playerId || !parsed?.playerToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearPlayroomSession(roomCode: string): void {
  try {
    window.localStorage.removeItem(`${SESSION_PREFIX}${roomCode.toUpperCase()}`);
  } catch {
    // ignore
  }
}

export function getPreferredServerUrl(): string {
  try {
    const custom = window.localStorage.getItem('hah_playroom_server_url');
    if (custom && /^https?:\/\//i.test(custom.trim())) {
      return custom.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  const envUrl = String(import.meta.env.VITE_PLAYROOM_SERVER_URL || '').trim();
  if (envUrl && /^https?:\/\//i.test(envUrl)) {
    return envUrl.replace(/\/+$/, '');
  }
  return '';
}

export function buildPlayroomApiUrl(apiPath: string, overrideBaseUrl?: string): string {
  const base = (overrideBaseUrl ?? getPreferredServerUrl()).replace(/\/+$/, '');
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  return `${base}${cleanPath}`;
}

export function setPreferredServerUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (!clean) {
      window.localStorage.removeItem('hah_playroom_server_url');
    } else if (/^https?:\/\//i.test(clean)) {
      window.localStorage.setItem('hah_playroom_server_url', clean);
    }
  } catch {
    // ignore
  }
}

export interface PlayroomClientCallbacks {
  onStatus?: (status: PlayroomConnectionStatus, error?: string) => void;
  onRoomState?: (snapshot: PlayroomRoomSnapshot) => void;
  onGameState?: (state: PlayroomGameStatePayload) => void;
  onPrivatePrompt?: (prompt: PlayroomPrivatePrompt) => void;
  onDirectory?: (rooms: PlayroomRoomSummary[]) => void;
  onMatchFinished?: (result: PlayroomMatchResult) => void;
  onKicked?: (reason: string) => void;
  onRoomClosed?: (reason: string) => void;
}

export class PlayroomSocketClient {
  private socket: Socket | null = null;
  private status: PlayroomConnectionStatus = 'idle';
  private callbacks: PlayroomClientCallbacks = {};
  private serverUrl = '';

  public getStatus(): PlayroomConnectionStatus {
    return this.status;
  }

  public getSocketId(): string {
    return this.socket?.id || '';
  }

  private setStatus(next: PlayroomConnectionStatus, err?: string) {
    this.status = next;
    this.callbacks.onStatus?.(next, err);
  }

  public connect(callbacks: PlayroomClientCallbacks, overrideUrl?: string): Socket {
    this.callbacks = callbacks;
    const targetUrl = (overrideUrl ?? getPreferredServerUrl()).trim();

    if (this.socket && this.serverUrl === targetUrl && this.socket.connected) {
      this.setStatus('connected');
      return this.socket;
    }

    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }

    this.serverUrl = targetUrl;
    this.setStatus('connecting');

    const socket = io(targetUrl || undefined, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 600,
      reconnectionDelayMax: 3000,
      timeout: 8000,
    });

    this.socket = socket;

    socket.on('connect', () => {
      this.setStatus('connected');
    });

    socket.on('disconnect', (reason) => {
      if (this.status === 'room_closed') return;
      if (reason === 'io client disconnect') {
        this.setStatus('disconnected');
      } else {
        this.setStatus('reconnecting', 'Koneksi terputus, mencoba menyambung ulang...');
      }
    });

    socket.io.on('reconnect_attempt', () => {
      if (this.status !== 'room_closed') {
        this.setStatus('reconnecting');
      }
    });

    socket.io.on('reconnect_failed', () => {
      this.setStatus('failed', 'Gagal menyambung ulang ke server Playroom.');
    });

    socket.on('connect_error', (err) => {
      this.setStatus('failed', err?.message || 'Tidak dapat terhubung ke server Playroom.');
    });

    socket.on('room:state', (snapshot: PlayroomRoomSnapshot) => {
      this.callbacks.onRoomState?.(snapshot);
    });

    socket.on('game:state', (state: PlayroomGameStatePayload) => {
      this.callbacks.onGameState?.(state);
    });

    socket.on('playroom:private', (prompt: PlayroomPrivatePrompt) => {
      this.callbacks.onPrivatePrompt?.(prompt);
    });

    socket.on('directory:update', (rooms: PlayroomRoomSummary[]) => {
      this.callbacks.onDirectory?.(rooms);
    });

    socket.on('match:finished', (result: PlayroomMatchResult) => {
      this.callbacks.onMatchFinished?.(result);
    });

    socket.on('room:kicked', (payload: { reason?: string }) => {
      this.setStatus('disconnected', payload?.reason || 'Kamu dikeluarkan dari room.');
      this.callbacks.onKicked?.(payload?.reason || 'Dikeluarkan oleh host room.');
    });

    socket.on('room:closed', (payload: { reason?: string }) => {
      this.setStatus('room_closed', payload?.reason || 'Room telah ditutup.');
      this.callbacks.onRoomClosed?.(payload?.reason || 'Room telah ditutup.');
    });

    return socket;
  }

  public disconnect() {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.setStatus('disconnected');
  }

  private emitWithAck<T extends Record<string, unknown>>(
    event: string,
    payload: unknown,
    timeoutMs = 7000
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Belum terhubung ke server Playroom.'));
        return;
      }
      const timer = window.setTimeout(() => {
        reject(new Error('Server Playroom tidak merespons tepat waktu.'));
      }, timeoutMs);

      this.socket.emit(event, payload, (res: T) => {
        window.clearTimeout(timer);
        resolve(res);
      });
    });
  }

  public async createRoom(payload: {
    name?: string;
    gameId?: PlayroomGameId;
    settings?: Partial<PlayroomRoomSettings>;
    hostDisplayName?: string;
    hostAvatarId?: string;
    hostUid?: string;
    isTvOnly?: boolean;
  }): Promise<{
    ok: boolean;
    error?: string;
    roomId?: string;
    code?: string;
    playerId?: string;
    playerToken?: string;
    room?: PlayroomRoomSnapshot;
  }> {
    return this.emitWithAck('room:create', payload);
  }

  public async attachTv(roomCode: string): Promise<{
    ok: boolean;
    error?: string;
    room?: PlayroomRoomSnapshot;
  }> {
    return this.emitWithAck('room:attach_tv', { roomCode });
  }

  public async joinRoom(payload: {
    roomCode: string;
    displayName?: string;
    avatarId?: string;
    controllerType?: PlayroomControllerType;
    uid?: string;
    playerId?: string;
    playerToken?: string;
  }): Promise<{
    ok: boolean;
    error?: string;
    reconnected?: boolean;
    roomId?: string;
    code?: string;
    playerId?: string;
    playerToken?: string;
    room?: PlayroomRoomSnapshot;
  }> {
    return this.emitWithAck('room:join', payload);
  }

  public async spectateRoom(payload: {
    roomCode: string;
    displayName?: string;
  }): Promise<{
    ok: boolean;
    error?: string;
    spectatorId?: string;
    room?: PlayroomRoomSnapshot;
  }> {
    return this.emitWithAck('room:spectate', payload);
  }

  public setReady(ready: boolean) {
    this.socket?.emit('room:ready', { ready });
  }

  public updateProfile(payload: {
    displayName?: string;
    avatarId?: string;
    controllerType?: PlayroomControllerType;
  }) {
    this.socket?.emit('room:update_profile', payload);
  }

  public updateSettings(payload: {
    gameId?: PlayroomGameId;
    settings?: Partial<PlayroomRoomSettings>;
  }) {
    this.socket?.emit('room:update_settings', payload);
  }

  public kickPlayer(targetPlayerId: string) {
    this.socket?.emit('room:kick', { targetPlayerId });
  }

  public transferHost(targetPlayerId: string) {
    this.socket?.emit('room:transfer_host', { targetPlayerId });
  }

  public async startMatch(): Promise<{ ok: boolean; error?: string }> {
    return this.emitWithAck('room:start', {});
  }

  public backToLobby() {
    this.socket?.emit('room:back_to_lobby');
  }

  public closeRoom() {
    this.socket?.emit('room:close');
  }

  public sendChat(text: string) {
    this.socket?.emit('room:chat', { text });
  }

  public sendInput(input: PlayroomUniversalInput) {
    this.socket?.emit('input:send', input);
  }

  public leaveRoom() {
    this.socket?.emit('room:leave');
  }

  public async adminCloseRoom(
    roomCode: string,
    idToken: string
  ): Promise<{ ok: boolean; error?: string }> {
    return this.emitWithAck('admin:close_room', { roomCode, idToken });
  }
}

export async function fetchPlayroomNetworkInfo(
  baseUrl?: string
): Promise<{
  ok: boolean;
  port: number;
  lanUrls: string[];
  wsPath: string;
  serverTimeMs: number;
  activeRoomsCount: number;
  uptimeSec: number;
  environment: 'local' | 'cloud';
} | null> {
  try {
    const res = await fetch(buildPlayroomApiUrl('/api/playroom/network-info', baseUrl), {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchPublicPlayroomList(
  baseUrl?: string
): Promise<PlayroomRoomSummary[]> {
  try {
    const res = await fetch(buildPlayroomApiUrl('/api/playroom/rooms', baseUrl), {
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: PlayroomRoomSummary[] };
    return Array.isArray(data.rooms) ? data.rooms : [];
  } catch {
    return [];
  }
}
