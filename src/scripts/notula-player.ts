import {
  NotulaPlayer,
  attachPlaybackHighlight,
} from 'notula/audio';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!sharedCtx) {
    sharedCtx = new AudioContext();
  }
  return sharedCtx;
}

/**
 * Play a Notula DSL score using notula@0.9.2's built-in on-demand sampled
 * Steinway grand piano (with automatic offline Felt Piano fallback),
 * active-note highlighting, and automatic horizontal scroll tracking in Panorama mode.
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

  const player = new NotulaPlayer(ctx);
  player.play(source, {
    bpm,
    sound: 'grand',
    onActiveEvents,
    onEnd: handleEnd,
  });

  return {
    stop() {
      player.stop();
      highlight?.clear();
      highlight?.dispose();
    },
  };
}
