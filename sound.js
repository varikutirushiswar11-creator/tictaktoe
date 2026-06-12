class SoundManager {
    constructor() {
        this.soundEnabled = true;
        this.audioCtx = null;
    }

    /**
     * Initializes the AudioContext.
     * Browsers restrict audio from starting until a user interaction occurs.
     */
    initAudio() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    }

    /** Play a short click sound. */
    playClick() {
        if (!this.soundEnabled) return;
        this.initAudio();
        this.playTone(880, 80, 0.3, false);
    }

    /** Play winning arpeggio. */
    playWin() {
        if (!this.soundEnabled) return;
        this.initAudio();
        const freqs = [523, 659, 784, 1047]; // C5, E5, G5, C6
        let delay = 0;
        freqs.forEach((freq) => {
            setTimeout(() => {
                this.playTone(freq, 150, 0.45, false);
            }, delay);
            delay += 120;
        });
        setTimeout(() => {
            this.playTone(1047, 400, 0.5, true); // final long note
        }, delay);
    }

    /** Play draw sound. */
    playDraw() {
        if (!this.soundEnabled) return;
        this.initAudio();
        const freqs = [523, 440, 349];
        let delay = 0;
        freqs.forEach((freq) => {
            setTimeout(() => {
                this.playTone(freq, 200, 0.35, false);
            }, delay);
            delay += 170;
        });
    }

    /** Play hover sound. */
    playHover() {
        if (!this.soundEnabled) return;
        this.initAudio();
        this.playTone(660, 40, 0.15, false);
    }

    setSoundEnabled(enabled) {
        this.soundEnabled = enabled;
    }

    isSoundEnabled() {
        return this.soundEnabled;
    }

    /**
     * Synthesize and play a sine-wave tone.
     */
    playTone(frequency, durationMs, volume, fadeOut) {
        try {
            if (!this.audioCtx) return;
            
            const osc = this.audioCtx.createOscillator();
            const gainNode = this.audioCtx.createGain();
            
            osc.connect(gainNode);
            gainNode.connect(this.audioCtx.destination);
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);
            
            const now = this.audioCtx.currentTime;
            const duration = durationMs / 1000;
            
            // Envelope: 5ms attack, sustain, optional 100ms fade-out
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(volume, now + 0.005);
            
            if (fadeOut) {
                const fadeStart = duration - 0.1;
                if (fadeStart > 0.005) {
                    gainNode.gain.setValueAtTime(volume, now + fadeStart);
                    gainNode.gain.linearRampToValueAtTime(0, now + duration);
                } else {
                    gainNode.gain.linearRampToValueAtTime(0, now + duration);
                }
            } else {
                gainNode.gain.setValueAtTime(volume, now + duration - 0.005);
                gainNode.gain.linearRampToValueAtTime(0, now + duration);
            }
            
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {
            // Silently ignore audio initialization issues
        }
    }
}
