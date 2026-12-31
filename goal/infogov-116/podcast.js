// Taiwanese Natural Voice Podcast Engine:
// 1) Auto-detects studio MP3 at ./audio/<id>.mp3 if present
// 2) Falls back to tuned Web Speech API (female zh-TW voice, sweet mid-high pitch, natural breathing pauses)
// 3) Optional Web Audio ultra-subtle close-mic room-tone ambience

export class PodcastEngine {
  constructor(onStateChange) {
    this.onStateChange = onStateChange;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.supported = !!this.synth;
    this.chunks = [];
    this.chunkIdx = 0;
    this.title = '';
    this.subtitle = '';
    this.rate = 0.88; // relaxed natural default
    this.pitch = 1.12; // sweet mid-high tone
    this.status = 'idle'; // idle | playing | paused
    this.voice = null;
    this.voices = [];
    this.selectedVoiceName = '';
    this.ambienceOn = false;
    this._token = 0;
    this._pauseTimer = null;
    this._audioEl = null;
    this._usingMp3 = false;
    this._roomCtx = null;
    this._roomGain = null;

    if (this.supported) {
      this._loadVoices();
      this.synth.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    if (!this.synth) return;
    const all = this.synth.getVoices() || [];
    const zh = all.filter((v) => /^zh/i.test(v.lang));
    this.voices = zh.length ? zh : all;

    if (this.selectedVoiceName) {
      const found = this.voices.find((v) => v.name === this.selectedVoiceName);
      if (found) {
        this.voice = found;
        return;
      }
    }
    // Prefer natural Taiwanese female voices
    this.voice =
      this.voices.find((v) => /zh[-_]TW/i.test(v.lang) && /HsiaoChen|HsiaoYu|Mei-Jia|Yating|Siri/i.test(v.name)) ||
      this.voices.find((v) => /zh[-_]TW/i.test(v.lang) && /Google/i.test(v.name)) ||
      this.voices.find((v) => /zh[-_]TW/i.test(v.lang)) ||
      this.voices[0] ||
      null;
  }

  setVoice(name) {
    this.selectedVoiceName = name;
    this._loadVoices();
    if (this.status === 'playing' && !this._usingMp3) {
      clearTimeout(this._pauseTimer);
      this.synth.cancel();
      this._token++;
      this._speakCurrent(this._token);
    }
    this._emit();
  }

  toggleAmbience() {
    this.ambienceOn = !this.ambienceOn;
    if (this.ambienceOn && this.status === 'playing') {
      this._startRoomTone();
    } else {
      this._stopRoomTone();
    }
    this._emit();
  }

  _startRoomTone() {
    if (!this.ambienceOn || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this._roomCtx) {
        const ctx = new AC();
        const len = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        // Warm brown-ish room tone (ultra gentle)
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 1.4;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 340;

        const gain = ctx.createGain();
        gain.gain.value = 0.012;

        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        this._roomCtx = ctx;
        this._roomGain = gain;
      } else if (this._roomCtx.state === 'suspended') {
        this._roomCtx.resume();
      }
      if (this._roomGain) this._roomGain.gain.value = 0.012;
    } catch {
      // Ignore if AudioContext blocked
    }
  }

  _stopRoomTone() {
    if (this._roomGain) this._roomGain.gain.value = 0;
  }

  // Split into natural breathing phrases with pause metadata
  _splitPhrases(text) {
    const raw = String(text)
      .replace(/\s+/g, ' ')
      .split(/(?<=[。！？!?；;…，,])\s*/)
      .map((s) => s.trim())
      .filter(Boolean);

    return raw.map((line) => {
      let pauseMs = 340;
      if (/[。！？!?]$/.test(line)) pauseMs = 580;
      else if (/…$/.test(line)) pauseMs = 460;
      else if (/[，,；;]$/.test(line)) pauseMs = 260;
      return { text: line, pauseMs };
    });
  }

  async play({ id = '', title, subtitle = '', script }) {
    this.stop(true);
    this._token++;
    const myToken = this._token;
    this.title = title;
    this.subtitle = subtitle;
    this.chunks = this._splitPhrases(script);
    this.chunkIdx = 0;

    // Try studio MP3 first if user dropped ./audio/<id>.mp3
    if (id) {
      const mp3Ok = await this._tryPlayMp3(`./audio/${id}.mp3`, myToken);
      if (mp3Ok) return true;
    }

    if (!this.supported) {
      this._emit('unsupported');
      return false;
    }
    this._usingMp3 = false;
    this.status = 'playing';
    this._startRoomTone();
    this._speakCurrent(myToken);
    this._emit();
    return true;
  }

  async _tryPlayMp3(url, token) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok || token !== this._token) return false;
      const audio = new Audio(url);
      audio.playbackRate = this.rate;
      this._audioEl = audio;
      this._usingMp3 = true;
      this.status = 'playing';
      audio.ontimeupdate = () => this._emit();
      audio.onended = () => {
        if (token !== this._token) return;
        this.status = 'idle';
        this._stopRoomTone();
        this._emit();
      };
      await audio.play();
      this._emit();
      return true;
    } catch {
      return false;
    }
  }

  _speakCurrent(token) {
    if (token !== this._token || this.status !== 'playing') return;
    if (this.chunkIdx >= this.chunks.length) {
      this.status = 'idle';
      this.chunkIdx = 0;
      this._stopRoomTone();
      this._emit();
      return;
    }
    const phrase = this.chunks[this.chunkIdx];
    const u = new SpeechSynthesisUtterance(phrase.text);
    if (!this.voice) this._loadVoices();
    if (this.voice) u.voice = this.voice;
    u.lang = 'zh-TW';
    u.rate = this.rate;
    u.pitch = this.pitch;
    u.volume = 0.9;

    u.onend = () => {
      if (token !== this._token || this.status !== 'playing') return;
      this.chunkIdx++;
      this._emit();
      this._pauseTimer = setTimeout(() => this._speakCurrent(token), phrase.pauseMs);
    };
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return;
      if (token !== this._token) return;
      this.chunkIdx++;
      this._speakCurrent(token);
    };
    this.synth.speak(u);
  }

  togglePause() {
    if (this.status === 'idle') return;
    if (this._usingMp3 && this._audioEl) {
      if (this.status === 'playing') {
        this._audioEl.pause();
        this.status = 'paused';
      } else {
        this._audioEl.play();
        this.status = 'playing';
      }
      this._emit();
      return;
    }
    if (!this.supported) return;
    if (this.status === 'playing') {
      this.status = 'paused';
      clearTimeout(this._pauseTimer);
      this.synth.cancel();
      this._stopRoomTone();
      this._emit();
    } else if (this.status === 'paused') {
      this.status = 'playing';
      this._token++;
      this._startRoomTone();
      this._speakCurrent(this._token);
      this._emit();
    }
  }

  setRate(newRate) {
    this.rate = newRate;
    if (this._usingMp3 && this._audioEl) {
      this._audioEl.playbackRate = newRate;
    } else if (this.status === 'playing') {
      clearTimeout(this._pauseTimer);
      this.synth.cancel();
      this._token++;
      this._speakCurrent(this._token);
    }
    this._emit();
  }

  stop(silent = false) {
    this._token++;
    clearTimeout(this._pauseTimer);
    if (this._audioEl) {
      this._audioEl.pause();
      this._audioEl = null;
    }
    this._usingMp3 = false;
    if (this.supported) this.synth.cancel();
    this._stopRoomTone();
    this.status = 'idle';
    this.chunkIdx = 0;
    if (!silent) this._emit();
  }

  getSnapshot() {
    let pct = 0;
    if (this._usingMp3 && this._audioEl && this._audioEl.duration) {
      pct = Math.min(100, Math.round((this._audioEl.currentTime / this._audioEl.duration) * 100));
    } else if (this.chunks.length) {
      pct = Math.min(100, Math.round((this.chunkIdx / this.chunks.length) * 100));
    }
    return {
      supported: this.supported,
      status: this.status,
      title: this.title,
      subtitle: this.subtitle,
      rate: this.rate,
      ambienceOn: this.ambienceOn,
      usingMp3: this._usingMp3,
      voices: this.voices,
      activeVoiceName: this.voice?.name || '',
      progressPct: pct,
      currentLine: this.chunks[this.chunkIdx]?.text || '',
      fullScript: this.chunks.map((c) => c.text).join('\n'),
    };
  }

  _emit(err) {
    if (this.onStateChange) this.onStateChange(this.getSnapshot(), err);
  }
}
