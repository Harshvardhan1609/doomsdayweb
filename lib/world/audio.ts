'use client';

/**
 * Web Audio manager for SINVERSE DOOMSDAY.
 * - Muted by default per brand-kit §11.
 * - Starts only after explicit user interaction (browser autoplay compliant).
 * - Ships with empty manifest slots until original composer stems are delivered.
 */
export type AudioSlotKey =
  | 'ambient'
  | 'glassChime'
  | 'steelClick'
  | 'risingShimmer'
  | 'nullSubGlitch';

interface AudioManifest {
  version: number;
  slots: Record<AudioSlotKey, { file: string | null }>;
}

class WorldAudioManager {
  private ctx: AudioContext | null = null;
  private manifest: AudioManifest | null = null;
  private buffers = new Map<AudioSlotKey, AudioBuffer>();
  private muted = true;
  private hoverChimeEnabled = false;
  private userUnlocked = false;

  async initManifest(): Promise<void> {
    if (this.manifest || typeof window === 'undefined') return;
    try {
      const res = await fetch('/audio/audio-manifest.json', { cache: 'force-cache' });
      if (res.ok) {
        this.manifest = (await res.json()) as AudioManifest;
      }
    } catch {
      // Ignore manifest fetch failure safely
    }
  }

  unlockFromUserGesture(unmute: boolean): void {
    this.userUnlocked = true;
    this.muted = !unmute;
    if (typeof window === 'undefined') return;

    if (!this.ctx && unmute) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && unmute) {
      void this.ctx.resume();
    } else if (this.ctx && this.ctx.state === 'running' && !unmute) {
      void this.ctx.suspend();
    }
    void this.initManifest();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx) {
      if (muted && this.ctx.state === 'running') void this.ctx.suspend();
      if (!muted && this.userUnlocked && this.ctx.state === 'suspended') void this.ctx.resume();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setHoverChimeEnabled(enabled: boolean): void {
    this.hoverChimeEnabled = enabled;
  }

  async playSlot(slot: AudioSlotKey): Promise<void> {
    if (this.muted || !this.userUnlocked || !this.ctx) return;
    if (slot === 'glassChime' && !this.hoverChimeEnabled) return;

    await this.initManifest();
    const fileUrl = this.manifest?.slots?.[slot]?.file;
    if (!fileUrl) {
      // No external audio delivered yet in manifest; fail gracefully with zero fake stock audio
      return;
    }

    try {
      let buffer = this.buffers.get(slot);
      if (!buffer) {
        const res = await fetch(fileUrl);
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        buffer = await this.ctx.decodeAudioData(arr);
        this.buffers.set(slot, buffer);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Ignore decode/playback errors cleanly
    }
  }

  dispose(): void {
    this.buffers.clear();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}

let instance: WorldAudioManager | null = null;

export function getWorldAudioManager(): WorldAudioManager {
  if (!instance) {
    instance = new WorldAudioManager();
  }
  return instance;
}
