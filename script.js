document.addEventListener('DOMContentLoaded', () => {
    const DTMF_FREQUENCIES = {
        "1": [697, 1209],
        "2": [697, 1336],
        "3": [697, 1477],
        "4": [770, 1209],
        "5": [770, 1336],
        "6": [770, 1477],
        "7": [852, 1209],
        "8": [852, 1336],
        "9": [852, 1477],
        "*": [941, 1209],
        "#": [941, 1477]
    };

    let audioCtx = null;
    let activeTone = null;

    function ensureAudioContext() {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContextClass();
        }
        if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
    }

    function startTone(frequencies, durationMs = null) {
        stopTone();
        ensureAudioContext();

        const now = audioCtx.currentTime;
        const masterGain = audioCtx.createGain();

        // Gentle gain to prevent clipping or harsh pops
        masterGain.gain.setValueAtTime(0.001, now);
        masterGain.gain.exponentialRampToValueAtTime(0.15, now + 0.015);
        masterGain.connect(audioCtx.destination);

        const oscillators = frequencies.map((freq) => {
            const osc = audioCtx.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now);
            osc.connect(masterGain);
            osc.start(now);
            return osc;
        });

        activeTone = { oscillators, masterGain, timeoutId: null };

        if (durationMs !== null) {
            activeTone.timeoutId = setTimeout(() => {
                stopTone();
            }, durationMs);
        }
    }

    function stopTone() {
        if (!activeTone || !audioCtx) return;

        const { oscillators, masterGain, timeoutId } = activeTone;
        activeTone = null;

        if (timeoutId !== null) {
            clearTimeout(timeoutId);
        }

        const now = audioCtx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.001), now);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

        oscillators.forEach((osc) => {
            osc.stop(now + 0.025);
        });
    }

    document.querySelectorAll(".button").forEach((btn) => {
        const label = btn.textContent.trim();
        const isCallButton = btn.classList.contains("call");

        btn.addEventListener("pointerdown", () => {
            if (isCallButton) {
                startTone([587.33], 220); // Short D5 call tone
                return;
            }

            const freqs = DTMF_FREQUENCIES[label];
            if (freqs) {
                startTone(freqs);
            }
        });

        btn.addEventListener("pointerup", stopTone);
        btn.addEventListener("pointerleave", stopTone);
        btn.addEventListener("pointercancel", stopTone);
    });
})