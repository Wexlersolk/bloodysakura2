// Minimal Cyber Soundscape & SFX Engine using Web Audio API

let audioCtx = null;
let ambientOscs = [];
let ambientGain = null;
let isAmbientPlaying = false;

function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function playSuccess() {
  try {
    initAudio();
    const now = audioCtx.currentTime;
    
    // Create a beautiful major 7th chime
    const freqs = [523.25, 659.25, 783.99, 987.77]; // C5, E5, G5, B5
    
    freqs.forEach((f, index) => {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + index * 0.05);
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.12, now + index * 0.05 + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + index * 0.05 + 0.6);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      osc.start(now + index * 0.05);
      osc.stop(now + index * 0.05 + 0.62);
    });
  } catch (e) {
    console.warn('Audio failed to play', e);
  }
}

export function playError() {
  try {
    initAudio();
    const now = audioCtx.currentTime;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.3);
    
    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.3);
  } catch (e) {
    console.warn('Audio failed to play', e);
  }
}

export function playCardFlip() {
  try {
    initAudio();
    const now = audioCtx.currentTime;
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.setValueAtTime(450, now + 0.03);
    
    gainNode.gain.setValueAtTime(0.05, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 0.08);
  } catch (e) {
    console.warn('Audio failed to play', e);
  }
}

// Tokyo Nights Ambient Soundscape (relaxing microtonal drone)
export function toggleAmbient(onCallback, offCallback) {
  try {
    initAudio();
    
    if (isAmbientPlaying) {
      // Stop
      if (ambientGain) {
        const now = audioCtx.currentTime;
        ambientGain.gain.setValueAtTime(ambientGain.gain.value, now);
        ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
        setTimeout(() => {
          ambientOscs.forEach(o => {
            try { o.stop(); } catch(err) {}
          });
          ambientOscs = [];
        }, 1600);
      }
      isAmbientPlaying = false;
      if (offCallback) offCallback();
    } else {
      // Start
      const now = audioCtx.currentTime;
      ambientGain = audioCtx.createGain();
      ambientGain.gain.setValueAtTime(0, now);
      // Fade in slowly
      ambientGain.gain.linearRampToValueAtTime(0.15, now + 2.0);
      
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, now);
      // Subtle sweep
      filter.frequency.linearRampToValueAtTime(450, now + 10.0);
      
      // Tokyo Chord: base frequencies (C3, G3, C4, D#4, G4)
      const rootFreqs = [130.81, 196.00, 261.63, 311.13, 392.00];
      
      ambientOscs = rootFreqs.map((f, i) => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        
        // Add tiny detune for chorus/ambient effect
        osc.detune.setValueAtTime((i - 2) * 5, now);
        
        // Connect through a tremolo/LFO
        const lfo = audioCtx.createOscillator();
        const lfoGain = audioCtx.createGain();
        lfo.frequency.value = 0.1 + (i * 0.05); // slow rates
        lfoGain.gain.value = 4; // micro detuning oscillation
        
        lfo.connect(lfoGain);
        lfoGain.connect(osc.detune);
        
        osc.connect(filter);
        lfo.start(now);
        osc.start(now);
        
        return osc;
      });
      
      // A soft white noise generator for rain-like/lofi hiss
      const bufferSize = 2 * audioCtx.sampleRate;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      
      const whiteNoise = audioCtx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      
      const noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 1000;
      noiseFilter.Q.value = 0.5;
      
      const noiseGain = audioCtx.createGain();
      noiseGain.gain.value = 0.008; // very subtle background texture
      
      whiteNoise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ambientGain);
      whiteNoise.start(now);
      
      // Keep reference to noise to stop it too
      ambientOscs.push(whiteNoise);
      
      filter.connect(ambientGain);
      ambientGain.connect(audioCtx.destination);
      
      isAmbientPlaying = true;
      if (onCallback) onCallback();
    }
  } catch (e) {
    console.error('Failed to toggle ambient audio', e);
  }
}
