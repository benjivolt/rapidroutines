// Spoken coaching through the Web Speech API. Rep counts interrupt; cues queue politely.
let enabled = false;
let lastCue = { text: "", t: 0 };

export const voiceSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function setVoice(on) {
    enabled = on && voiceSupported();
    if (!enabled && voiceSupported()) window.speechSynthesis.cancel();
}

export function say(text, { interrupt = false, rate = 1.08 } = {}) {
    if (!enabled || !text) return;
    const now = Date.now();
    if (text === lastCue.text && now - lastCue.t < 4000) return;
    lastCue = { text, t: now };
    const synth = window.speechSynthesis;
    if (interrupt) synth.cancel();
    else if (synth.speaking && synth.pending) return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = rate;
    synth.speak(u);
}
