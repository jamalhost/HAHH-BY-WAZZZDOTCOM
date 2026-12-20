import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { VoiceCallRequest, VoiceParticipant, VoiceScope, VoiceSignalDoc } from '../types/social';

// Public Google STUN servers (free tier, no API key needed).
// Note: Strict NAT networks may optionally configure a TURN server.
const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export interface VoicePeerState {
  uid: string;
  connectionState: RTCPeerConnectionState;
}

export class VoiceMeshSession {
  readonly roomId: string;
  readonly myUid: string;
  private localStream: MediaStream | null = null;
  private peers = new Map<string, RTCPeerConnection>();
  private audioEls = new Map<string, HTMLAudioElement>();
  private audioCtx: AudioContext | null = null;
  private speakingInterval: number | null = null;
  private unsubs: Unsubscribe[] = [];
  private outputVolume = 1;
  private onSpeakingChange?: (isSpeaking: boolean) => void;
  private onConnectionChange?: (state: 'connecting' | 'connected' | 'weak' | 'disconnected') => void;

  constructor(
    roomId: string,
    myUid: string,
    callbacks?: {
      onSpeakingChange?: (isSpeaking: boolean) => void;
      onConnectionChange?: (state: 'connecting' | 'connected' | 'weak' | 'disconnected') => void;
    }
  ) {
    this.roomId = roomId;
    this.myUid = myUid;
    this.onSpeakingChange = callbacks?.onSpeakingChange;
    this.onConnectionChange = callbacks?.onConnectionChange;
  }

  async join(meta: {
    displayName: string;
    avatarId: string;
    scope: VoiceScope;
    deviceId?: string;
    initialMuted?: boolean;
  }): Promise<void> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Browser ini tidak mendukung akses mikrofon WebRTC.');
    }

    const constraints: MediaStreamConstraints = {
      audio: meta.deviceId
        ? { deviceId: { exact: meta.deviceId }, echoCancellation: true, noiseSuppression: true }
        : { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    };

    this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
    if (meta.initialMuted) {
      this.setMuted(true);
    }

    this.onConnectionChange?.('connecting');

    await setDoc(
      doc(db, 'voice_rooms', this.roomId),
      {
        roomId: this.roomId,
        scope: meta.scope,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await setDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid), {
      uid: this.myUid,
      displayName: meta.displayName.slice(0, 32),
      avatarId: meta.avatarId.slice(0, 24),
      muted: Boolean(meta.initialMuted),
      deafened: false,
      speaking: false,
      connectionState: 'connected',
      joinedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });

    this.startSpeakingDetector();
    this.listenSignals();
    this.listenParticipants();
    this.onConnectionChange?.('connected');
  }

  setMuted(muted: boolean): void {
    this.localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
    updateDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid), {
      muted,
      speaking: muted ? false : undefined,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  setOutputVolume(vol: number): void {
    this.outputVolume = Math.max(0, Math.min(1, vol));
    this.audioEls.forEach((el) => {
      el.volume = this.outputVolume;
    });
  }

  setDeafened(deafened: boolean): void {
    this.audioEls.forEach((el) => {
      el.muted = deafened;
    });
    updateDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid), {
      deafened,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }

  private startSpeakingDetector(): void {
    if (!this.localStream) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.localStream);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastSpeaking = false;

      this.speakingInterval = window.setInterval(() => {
        const track = this.localStream?.getAudioTracks()[0];
        if (!track || !track.enabled) {
          if (lastSpeaking) {
            lastSpeaking = false;
            this.onSpeakingChange?.(false);
            updateDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid), {
              speaking: false,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
          return;
        }
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const speakingNow = avg > 18;
        if (speakingNow !== lastSpeaking) {
          lastSpeaking = speakingNow;
          this.onSpeakingChange?.(speakingNow);
          updateDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid), {
            speaking: speakingNow,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }, 280);
    } catch {
      // Optional visual indicator
    }
  }

  private listenParticipants(): void {
    const q = collection(db, 'voice_rooms', this.roomId, 'participants');
    const unsub = onSnapshot(q, (snap) => {
      const activeIds = new Set<string>();
      for (const d of snap.docs) {
        const peerUid = d.id;
        activeIds.add(peerUid);
        if (peerUid === this.myUid) continue;
        // Deterministic offerer avoids glare collisions
        if (!this.peers.has(peerUid) && this.myUid > peerUid) {
          this.createOfferTo(peerUid).catch(() => {});
        }
      }
      // Clean up peers that left
      for (const [peerUid, pc] of this.peers.entries()) {
        if (!activeIds.has(peerUid)) {
          pc.close();
          this.peers.delete(peerUid);
          const el = this.audioEls.get(peerUid);
          if (el) {
            el.srcObject = null;
            el.remove();
            this.audioEls.delete(peerUid);
          }
        }
      }
    });
    this.unsubs.push(unsub);
  }

  private getOrCreatePeer(peerUid: string): RTCPeerConnection {
    const existing = this.peers.get(peerUid);
    if (existing) return existing;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    this.peers.set(peerUid, pc);

    this.localStream?.getTracks().forEach((track) => {
      if (this.localStream) pc.addTrack(track, this.localStream);
    });

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.sendSignal(peerUid, 'ice', JSON.stringify(ev.candidate.toJSON())).catch(() => {});
      }
    };

    pc.ontrack = (ev) => {
      const [remoteStream] = ev.streams;
      if (!remoteStream) return;
      let audio = this.audioEls.get(peerUid);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.volume = this.outputVolume;
        document.body.appendChild(audio);
        this.audioEls.set(peerUid, audio);
      }
      audio.srcObject = remoteStream;
    };

    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === 'connected') this.onConnectionChange?.('connected');
      else if (s === 'connecting' || s === 'new') this.onConnectionChange?.('connecting');
      else if (s === 'disconnected') this.onConnectionChange?.('weak');
      else if (s === 'failed') {
        this.onConnectionChange?.('weak');
        if (this.myUid > peerUid) {
          this.createOfferTo(peerUid, true).catch(() => {});
        }
      }
    };

    return pc;
  }

  private async createOfferTo(peerUid: string, iceRestart = false): Promise<void> {
    const pc = this.getOrCreatePeer(peerUid);
    const offer = await pc.createOffer({ iceRestart });
    await pc.setLocalDescription(offer);
    await this.sendSignal(peerUid, 'offer', JSON.stringify(offer));
  }

  private async sendSignal(toUid: string, kind: VoiceSignalDoc['kind'], payload: string): Promise<void> {
    await addDoc(collection(db, 'voice_rooms', this.roomId, 'signals'), {
      fromUid: this.myUid,
      toUid,
      kind,
      payload,
      createdAtMs: Date.now(),
      createdAt: serverTimestamp(),
    });
  }

  private listenSignals(): void {
    const q = query(
      collection(db, 'voice_rooms', this.roomId, 'signals'),
      where('toUid', '==', this.myUid)
    );
    const unsub = onSnapshot(q, (snap) => {
      for (const change of snap.docChanges()) {
        if (change.type !== 'added') continue;
        const sig = change.doc.data() as VoiceSignalDoc;
        this.handleSignal(change.doc.id, sig).catch(() => {});
      }
    });
    this.unsubs.push(unsub);
  }

  private async handleSignal(signalId: string, sig: VoiceSignalDoc): Promise<void> {
    const pc = this.getOrCreatePeer(sig.fromUid);
    try {
      const parsed = JSON.parse(sig.payload);
      if (sig.kind === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(parsed));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await this.sendSignal(sig.fromUid, 'answer', JSON.stringify(answer));
      } else if (sig.kind === 'answer') {
        if (pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(parsed));
        }
      } else if (sig.kind === 'ice') {
        await pc.addIceCandidate(new RTCIceCandidate(parsed));
      }
    } finally {
      deleteDoc(doc(db, 'voice_rooms', this.roomId, 'signals', signalId)).catch(() => {});
    }
  }

  async leave(): Promise<void> {
    if (this.speakingInterval !== null) {
      window.clearInterval(this.speakingInterval);
      this.speakingInterval = null;
    }
    this.unsubs.forEach((u) => u());
    this.unsubs = [];

    for (const pc of this.peers.values()) {
      pc.close();
    }
    this.peers.clear();

    for (const el of this.audioEls.values()) {
      el.srcObject = null;
      el.remove();
    }
    this.audioEls.clear();

    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;

    if (this.audioCtx) {
      await this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }

    await deleteDoc(doc(db, 'voice_rooms', this.roomId, 'participants', this.myUid)).catch(() => {});
    this.onConnectionChange?.('disconnected');
  }
}

export function subscribeVoiceParticipants(
  roomId: string,
  onUpdate: (participants: VoiceParticipant[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'voice_rooms', roomId, 'participants'),
    (snap) => {
      onUpdate(snap.docs.map((d) => d.data() as VoiceParticipant));
    },
    () => onUpdate([])
  );
}

export async function listAudioInputDevices(): Promise<MediaDeviceInfo[]> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'audioinput');
  } catch {
    return [];
  }
}

// --- Private 1-on-1 Voice Calls (Explicit Consent) ---
export async function sendVoiceCallRequest(payload: {
  callerName: string;
  callerAvatar: string;
  calleeUid: string;
  calleeName: string;
  roomId: string;
}): Promise<string> {
  const callerUid = auth.currentUser?.uid;
  if (!callerUid) throw new Error('Masuk dulu untuk menelepon.');
  const ref = await addDoc(collection(db, 'voice_call_requests'), {
    callerUid,
    callerName: payload.callerName.slice(0, 32),
    callerAvatar: payload.callerAvatar.slice(0, 24),
    calleeUid: payload.calleeUid,
    calleeName: payload.calleeName.slice(0, 32),
    roomId: payload.roomId,
    status: 'ringing',
    createdAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeIncomingVoiceCalls(
  myUid: string,
  onCall: (call: VoiceCallRequest | null) => void
): Unsubscribe {
  const q = query(
    collection(db, 'voice_call_requests'),
    where('calleeUid', '==', myUid),
    where('status', '==', 'ringing'),
    limit(5)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onCall(null);
        return;
      }
      const d = snap.docs[0];
      const data = { id: d.id, ...(d.data() as Omit<VoiceCallRequest, 'id'>) };
      // Ignore stale calls older than 90s
      if (Date.now() - data.createdAtMs > 90_000) {
        onCall(null);
        return;
      }
      onCall(data);
    },
    () => onCall(null)
  );
}

export async function updateVoiceCallStatus(
  callId: string,
  status: VoiceCallRequest['status']
): Promise<void> {
  await updateDoc(doc(db, 'voice_call_requests', callId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchActiveVoiceRoomsAdmin(): Promise<Array<{ roomId: string; scope: string; updatedAt?: unknown }>> {
  try {
    const snap = await getDocs(query(collection(db, 'voice_rooms'), limit(50)));
    return snap.docs.map((d) => ({
      roomId: d.id,
      scope: String(d.data()?.scope || 'room'),
      updatedAt: d.data()?.updatedAt,
    }));
  } catch {
    return [];
  }
}
