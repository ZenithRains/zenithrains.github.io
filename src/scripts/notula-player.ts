import {
  NotulaPlayer,
  attachPlaybackHighlight,
  playScore,
  type AudioVoiceBackend,
} from 'notula/audio';

let sharedCtx: AudioContext | null = null;
let pianoPromise: Promise<any> | null = null;
let sharedOutput: GainNode | null = null;

function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    sharedCtx = new AudioContext();
  }
  return sharedCtx;
}

async function getGrandPiano(ctx: AudioContext) {
  if (!pianoPromise) {
    pianoPromise = (async () => {
      const { SplendidGrandPiano } = await import('smplr');
      sharedOutput = ctx.createGain();
      const piano = new SplendidGrandPiano(ctx, { destination: sharedOutput });
      await piano.load;
      return piano;
    })().catch((err) => {
      pianoPromise = null;
      throw err;
    });
  }
  return pianoPromise;
}

/**
 * Play a Notula DSL score using sampled SplendidGrandPiano (smplr),
 * with active-note highlighting and automatic horizontal scroll tracking in Panorama mode.
 */
export async function playNotulaGrandPiano(
  source: string,
  bpm: number,
  figure: HTMLElement | null,
  onEnd: () => void
): Promise<{ stop(): void }> {
  const ctx = getAudioContext();
  await ctx.resume();

  const stage = figure?.querySelector('.notula-stage') as HTMLElement | null;
  const svg = stage?.querySelector('svg') as SVGSVGElement | null;
  const isPanorama = stage?.classList.contains('is-panorama') ?? false;
  const highlight = svg
    ? attachPlaybackHighlight(svg, { className: 'notula-playing' })
    : null;

  function followActiveNote() {
    if (!isPanorama || !stage || !svg) return;
    const activeEl = svg.querySelector('.notula-playing') as SVGGraphicsElement | null;
    if (!activeEl) return;
    const stageRect = stage.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    const relativeLeft = elRect.left - stageRect.left + stage.scrollLeft;
    const targetLeft = Math.max(0, relativeLeft - stage.clientWidth * 0.35);
    stage.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }

  const onActiveEvents = (activeEventIds: readonly string[], elapsedSec: number) => {
    highlight?.onActiveEvents(activeEventIds, elapsedSec);
    followActiveNote();
  };

  const handleEnd = () => {
    highlight?.onEnd();
    highlight?.dispose();
    onEnd();
  };

  let player: NotulaPlayer;
  try {
    const piano = await getGrandPiano(ctx);
    const output = sharedOutput!;
    let connected = false;

    const backend: AudioVoiceBackend = {
      sharedOutput: true,
      noteOn(_ctx, dest, note) {
        if (!connected) {
          output.connect(dest);
          connected = true;
        }
        piano.start({
          note: note.midi,
          time: note.startTime,
          duration: note.durationSec,
          velocity: Math.round(note.velocity * 127),
        });
      },
      stopAll() {
        piano.stop();
        if (connected) {
          try {
            output.disconnect();
          } catch {
            // already disconnected
          }
          connected = false;
        }
      },
      dispose() {
        // Keep shared sampled piano cached for subsequent plays on the same page
      },
    };

    player = new NotulaPlayer(ctx);
    player.play(source, { bpm, backend, onActiveEvents, onEnd: handleEnd });
  } catch (err) {
    console.warn('[notula-player] Grand piano unavailable, falling back to offline synth:', err);
    player = playScore(source, { bpm, waveform: 'piano', onActiveEvents, onEnd: handleEnd });
  }

  return {
    stop() {
      player.stop();
      highlight?.clear();
      highlight?.dispose();
    },
  };
}
