// Web Audio synthesized SFX + volume control.
// ponytail: synth Sfx via Web Audio API. Upgrade to audio assets if custom sounds needed.
import { state } from "./state.js";

let audioCtx = null;
let masterGain = null;

export function initAudio() {
    if (audioCtx) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    audioCtx = new AudioCtor();
    masterGain = audioCtx.createGain();
    masterGain.connect(audioCtx.destination);
    document.addEventListener('click', () => {
        if (audioCtx.state === 'suspended') audioCtx.resume();
    }, { once: true });
}

export function audioContext() { return audioCtx; }
export function masterNode() { return masterGain; }

export function setMasterGain(settings) {
    if (masterGain) masterGain.gain.value = settings.muted ? 0 : settings.volume;
}

function tone({ type = 'sine', from, to, attack = 0.01, peak = 0.2, decay = 0.15, start = 0 }) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(masterGain);
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + decay);
    gainNode.gain.setValueAtTime(attack, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + decay);
    gainNode.gain.setValueAtTime(attack, now);
    osc.start(now);
    osc.stop(now + decay + 0.02);
}

export function playSound(type, settings) {
    if (settings.muted) return;
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (type === 'slash') {
        tone({ type: 'triangle', from: 150, to: 700, attack: 0.01, peak: 0.18, decay: 0.15 });
    } else if (type === 'hit') {
        tone({ type: 'sawtooth', from: 220, to: 40, attack: 0.25, peak: 0.25, decay: 0.12 });
    } else if (type === 'block') {
        tone({ type: 'sine', from: 1300, to: 750, attack: 0.22, peak: 0.22, decay: 0.09 });
    } else if (type === 'projectile') {
        tone({ type: 'sine', from: 950, to: 180, attack: 0.2, peak: 0.2, decay: 0.24 });
    } else if (type === 'jump') {
        tone({ type: 'triangle', from: 100, to: 320, attack: 0.12, peak: 0.12, decay: 0.08 });
    } else if (type === 'win') {
        const notes = [261.63, 329.63, 392.00, 523.25];
        notes.forEach((freq, idx) => {
            tone({ type: 'sine', from: freq, to: freq, attack: 0.15, peak: 0.15, decay: 0.28, start: idx * 0.09 });
        });
    }
}

export function playCountdownSound() {
    tone({ type: 'sine', from: 880, to: 440, attack: 0.2, peak: 0.2, decay: 0.15 });
}

export function playCountdownFinalSound() {
    tone({ type: 'triangle', from: 660, to: 1320, attack: 0.25, peak: 0.25, decay: 0.2 });
}
