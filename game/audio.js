// Web Audio synthesized SFX + BGM loop + volume control.
// ponytail: synth Sfx/BGM via Web Audio API. Upgrade to audio assets if custom sounds needed.

let audioCtx = null;
let masterGain = null;
let bgmGain = null;
let bgmTimer = null;
let bgmStep = 0;

// 16-step arcade minor synthwave loop (Am -> F -> G -> Em)
export const BGM_STEPS = [
    { bass: 110.00, lead: 440.00, kick: true },  // A2 / A4
    { bass: 110.00, lead: 523.25, kick: false }, // A2 / C5
    { bass: 220.00, lead: 659.25, kick: false }, // A3 / E5
    { bass: 110.00, lead: 523.25, kick: false }, // A2 / C5
    { bass: 87.31,  lead: 349.23, kick: true },  // F2 / F4
    { bass: 87.31,  lead: 440.00, kick: false }, // F2 / A4
    { bass: 174.61, lead: 523.25, kick: false }, // F3 / C5
    { bass: 87.31,  lead: 440.00, kick: false }, // F2 / A4
    { bass: 98.00,  lead: 392.00, kick: true },  // G2 / G4
    { bass: 98.00,  lead: 493.88, kick: false }, // G2 / B4
    { bass: 196.00, lead: 587.33, kick: false }, // G3 / D5
    { bass: 98.00,  lead: 493.88, kick: false }, // G2 / B4
    { bass: 82.41,  lead: 329.63, kick: true },  // E2 / E4
    { bass: 82.41,  lead: 392.00, kick: false }, // E2 / G4
    { bass: 164.81, lead: 493.88, kick: false }, // E3 / B4
    { bass: 98.00,  lead: 587.33, kick: false }  // G2 / D5 turnaround
];

export function initAudio() {
    if (audioCtx) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    audioCtx = new AudioCtor();
    masterGain = audioCtx.createGain();
    masterGain.connect(audioCtx.destination);
    bgmGain = audioCtx.createGain();
    bgmGain.gain.value = 0.14;
    bgmGain.connect(masterGain);

    const unlock = () => {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    };
    document.addEventListener('click', unlock, { once: true });
    document.addEventListener('keydown', unlock, { once: true });
}

export function audioContext() { return audioCtx; }
export function masterNode() { return masterGain; }

export function setMasterGain(settings) {
    if (masterGain) masterGain.gain.value = settings.muted ? 0 : settings.volume;
    if (bgmGain) bgmGain.gain.value = settings.bgm === false ? 0 : 0.14;
}

function tone({ type = 'sine', from, to, attack = 0.01, decay = 0.15, start = 0, target = masterGain }) {
    if (!audioCtx || !target) return;
    const now = audioCtx.currentTime + start;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    osc.connect(gainNode);
    gainNode.connect(target);
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + decay);
    gainNode.gain.setValueAtTime(attack, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + decay);
    osc.start(now);
    osc.stop(now + decay + 0.02);
}

export function startBgm(getSettings) {
    if (bgmTimer) return;
    bgmTimer = setInterval(() => {
        const s = typeof getSettings === "function" ? getSettings() : {};
        if (s.muted || s.bgm === false) return;
        if (!audioCtx || !bgmGain || audioCtx.state !== 'running') return;

        const step = BGM_STEPS[bgmStep % BGM_STEPS.length];
        bgmStep = (bgmStep + 1) % BGM_STEPS.length;

        // Driving bass
        tone({ type: 'triangle', from: step.bass, to: step.bass * 0.98, attack: 0.45, decay: 0.15, target: bgmGain });
        // Arpeggio lead
        tone({ type: 'square', from: step.lead, to: step.lead, attack: 0.12, decay: 0.11, target: bgmGain });
        // Beat pulse kick
        if (step.kick) {
            tone({ type: 'sine', from: 110, to: 38, attack: 0.55, decay: 0.09, target: bgmGain });
        }
    }, 170);
}

export function stopBgm() {
    if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
    }
    bgmStep = 0;
}

export function playSound(type, settings) {
    if (settings.muted) return;
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    if (type === 'slash') {
        tone({ type: 'triangle', from: 150, to: 700, attack: 0.18, decay: 0.15 });
    } else if (type === 'hit') {
        tone({ type: 'sawtooth', from: 220, to: 40, attack: 0.25, decay: 0.12 });
    } else if (type === 'block') {
        tone({ type: 'sine', from: 1300, to: 750, attack: 0.22, decay: 0.09 });
    } else if (type === 'projectile') {
        tone({ type: 'sine', from: 950, to: 180, attack: 0.2, decay: 0.24 });
    } else if (type === 'jump') {
        tone({ type: 'triangle', from: 100, to: 320, attack: 0.12, decay: 0.08 });
    } else if (type === 'win') {
        const notes = [261.63, 329.63, 392.00, 523.25];
        notes.forEach((freq, idx) => {
            tone({ type: 'sine', from: freq, to: freq, attack: 0.15, decay: 0.28, start: idx * 0.09 });
        });
    }
}

export function playCountdownSound() {
    tone({ type: 'sine', from: 880, to: 440, attack: 0.2, decay: 0.15 });
}

export function playCountdownFinalSound() {
    tone({ type: 'triangle', from: 660, to: 1320, attack: 0.25, decay: 0.2 });
}
