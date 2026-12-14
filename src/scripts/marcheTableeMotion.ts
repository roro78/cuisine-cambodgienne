// « Du marché à la tablée » — séquences d'images pilotées au scroll.
// Le seek vidéo reste saccadé sur mobile malgré des
// images-clés fréquentes : chaque acte est donc une séquence de frames
// WebP dessinées sur canvas. La progression est lissée (lerp temporel)
// et les frames adjacentes sont fondues l'une dans l'autre, pour que
// l'image suive le doigt avec une inertie douce, dans les deux sens.
// Textes, fondus et cartes utilisent la même progression lissée que
// l'image : tout avance ensemble, sans désalignement.
// Aucun hijack : scènes sticky CSS, progression lue en rAF.
// prefers-reduced-motion ou sans JS : posters statiques, page lisible.

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

interface ActState {
  root: HTMLElement;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  frames: (HTMLImageElement | null)[];
  frameCount: number;
  frameBase: string;
  loadingStarted: boolean;
  fadeOut: HTMLElement | null;
  words: HTMLElement[];
  dishes: HTMLElement[];
  dots: HTMLElement[];
  progressLabel: HTMLElement | null;
  target: number;
  smoothed: number;
  lastDrawn: number;
  needsDraw: boolean;
}

export function initMarcheTableeMotion(): void {
  const wrap = document.querySelector<HTMLElement>('[data-mt-home]');
  if (!wrap) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('mt-js');

  const acts: ActState[] = Array.from(wrap.querySelectorAll<HTMLElement>('[data-mt-act]')).map((root) => {
    root.style.setProperty('--mt-scroll', root.dataset.mtScroll ?? '300');
    const canvas = root.querySelector<HTMLCanvasElement>('[data-mt-seq]');
    const frameCount = Number(canvas?.dataset.frames ?? 0);
    return {
      root,
      canvas,
      ctx: canvas?.getContext('2d') ?? null,
      frames: new Array<HTMLImageElement | null>(frameCount).fill(null),
      frameCount,
      frameBase: canvas?.dataset.base ?? '',
      loadingStarted: false,
      fadeOut: root.querySelector<HTMLElement>('[data-mt-fade-out]'),
      words: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-word]')),
      dishes: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-dish]')),
      dots: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-dot]')),
      progressLabel: root.querySelector<HTMLElement>('[data-mt-progress-label]'),
      target: 0,
      smoothed: 0,
      lastDrawn: -1,
      needsDraw: true,
    };
  });

  // Chargement progressif des frames, concurrence limitée pour ne pas
  // saturer le réseau mobile. Ordre en peigne (une frame sur 8 d'abord,
  // puis densification) : la séquence devient pilotable presque tout de
  // suite, le reste se remplit en arrière-plan.
  let inFlight = 0;
  const queue: Array<() => void> = [];
  const pump = (): void => {
    while (inFlight < 6 && queue.length) {
      inFlight += 1;
      queue.shift()!();
    }
  };
  const loadFrame = (act: ActState, index: number): void => {
    queue.push(() => {
      const img = new Image();
      img.decoding = 'async';
      const done = (): void => {
        inFlight -= 1;
        pump();
      };
      img.onload = () => {
        // Décodage hors du chemin de dessin : pas de jank au premier draw.
        const ready = (): void => {
          act.frames[index] = img;
          act.needsDraw = true;
          requestLoop();
          done();
        };
        if (img.decode) img.decode().then(ready, ready);
        else ready();
      };
      img.onerror = done;
      img.src = `${act.frameBase}f${String(index).padStart(3, '0')}.webp`;
    });
    pump();
  };
  const startLoading = (act: ActState): void => {
    if (act.loadingStarted || !act.canvas || act.frameCount === 0) return;
    act.loadingStarted = true;
    const order: number[] = [];
    for (const stride of [8, 4, 2, 1]) {
      for (let i = 0; i < act.frameCount; i += stride) {
        if (!order.includes(i)) order.push(i);
      }
    }
    if (!order.includes(act.frameCount - 1)) order.push(act.frameCount - 1);
    order.forEach((index) => loadFrame(act, index));
  };

  // Un acte approche : on charge ses frames et celles du suivant.
  const preload = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = acts.findIndex((act) => act.root === entry.target);
        if (index >= 0) {
          startLoading(acts[index]);
          if (acts[index + 1]) startLoading(acts[index + 1]);
        }
        preload.unobserve(entry.target);
      }
    },
    { rootMargin: '120% 0px' },
  );
  acts.slice(1).forEach((act) => preload.observe(act.root));
  // Hero : poster et bouchée portent le LCP ; les frames partent au
  // premier geste ou en idle, jamais en concurrence avec le rendu initial.
  const hero = acts[0];
  if (hero) {
    const loadHero = (): void => startLoading(hero);
    window.addEventListener('scroll', loadHero, { once: true, passive: true });
    window.addEventListener('touchstart', loadHero, { once: true, passive: true });
    if ('requestIdleCallback' in window) requestIdleCallback(loadHero, { timeout: 2500 });
    else setTimeout(loadHero, 2500);
  }

  const sizeCanvas = (act: ActState): void => {
    if (!act.canvas) return;
    const rect = act.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.round(rect.width * dpr);
    const height = Math.round(rect.height * dpr);
    if (act.canvas.width !== width || act.canvas.height !== height) {
      act.canvas.width = width;
      act.canvas.height = height;
      act.needsDraw = true;
    }
  };

  const nearestFrame = (act: ActState, index: number): HTMLImageElement | null => {
    if (act.frames[index]) return act.frames[index];
    for (let distance = 1; distance < act.frameCount; distance += 1) {
      if (act.frames[index - distance]) return act.frames[index - distance];
      if (act.frames[index + distance]) return act.frames[index + distance];
    }
    return null;
  };

  const drawCover = (act: ActState, img: HTMLImageElement, alpha: number): void => {
    if (!act.canvas || !act.ctx) return;
    const { width, height } = act.canvas;
    const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
    const drawnWidth = img.naturalWidth * scale;
    const drawnHeight = img.naturalHeight * scale;
    act.ctx.globalAlpha = alpha;
    act.ctx.drawImage(img, (width - drawnWidth) / 2, (height - drawnHeight) / 2, drawnWidth, drawnHeight);
    act.ctx.globalAlpha = 1;
  };

  const drawAct = (act: ActState): void => {
    if (!act.canvas || !act.ctx || act.frameCount === 0) return;
    sizeCanvas(act);
    const frameFloat = act.smoothed * (act.frameCount - 1);
    if (!act.needsDraw && Math.abs(frameFloat - act.lastDrawn) < 0.01) return;
    const lower = Math.floor(frameFloat);
    const upper = Math.min(act.frameCount - 1, lower + 1);
    const frac = frameFloat - lower;
    const lowerImg = nearestFrame(act, lower);
    if (!lowerImg) return; // poster visible en attendant la première frame
    drawCover(act, lowerImg, 1);
    if (frac > 0.01 && upper !== lower) {
      const upperImg = act.frames[upper];
      if (upperImg && upperImg !== lowerImg) drawCover(act, upperImg, frac);
    }
    act.lastDrawn = frameFloat;
    act.needsDraw = false;
    act.canvas.classList.add('is-live');
  };

  const updateCopy = (act: ActState, progress: number): void => {
    if (act.fadeOut) {
      const opacity = 1 - clamp01((progress - 0.08) / 0.22);
      act.fadeOut.style.opacity = String(opacity);
      act.fadeOut.style.pointerEvents = opacity > 0.5 ? '' : 'none';
    }
    if (act.words.length) {
      const active = Math.min(act.words.length - 1, Math.floor(progress * act.words.length));
      act.words.forEach((word, index) => word.classList.toggle('is-active', index === active));
    }
    if (act.root.classList.contains('mt-palette')) {
      act.root.classList.toggle('is-labelled', progress > 0.62);
    }
    if (act.dishes.length) {
      let activeIndex = 0;
      let bestDistance = Number.POSITIVE_INFINITY;
      act.dishes.forEach((dish, index) => {
        const center = Number(dish.dataset.center ?? 0);
        const distance = Math.abs(progress - center);
        if (distance < bestDistance) {
          bestDistance = distance;
          activeIndex = index;
        }
      });
      act.dishes.forEach((dish, index) => {
        const isActive = index === activeIndex && progress > 0.02;
        dish.classList.toggle('is-active', isActive);
        dish.setAttribute('aria-hidden', isActive ? 'false' : 'true');
        dish.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
          link.tabIndex = isActive ? 0 : -1;
        });
      });
      act.dots.forEach((dot, index) => dot.classList.toggle('is-active', index === activeIndex));
      if (act.progressLabel) {
        act.progressLabel.textContent = `${String(activeIndex + 1).padStart(2, '0')} / 04`;
      }
    }
  };

  // Boucle rAF uniquement quand un acte visible bouge encore : le lerp
  // temporel (tau ~90 ms) donne l'inertie douce, indépendante du taux
  // de rafraîchissement de l'écran.
  let rafId = 0;
  let lastTimestamp = 0;
  const loop = (timestamp: number): void => {
    rafId = 0;
    const dt = lastTimestamp ? Math.min(100, timestamp - lastTimestamp) : 16;
    lastTimestamp = timestamp;
    const viewport = window.innerHeight;
    const blend = 1 - Math.exp(-dt / 90);
    let stillMoving = false;
    for (const act of acts) {
      const rect = act.root.getBoundingClientRect();
      if (rect.bottom < -viewport * 0.5 || rect.top > viewport * 1.5) continue;
      const travel = Math.max(1, rect.height - viewport);
      act.target = clamp01(-rect.top / travel);
      const delta = act.target - act.smoothed;
      if (Math.abs(delta) > 0.0001) {
        act.smoothed += delta * blend;
        if (Math.abs(act.target - act.smoothed) <= 0.0001) act.smoothed = act.target;
        stillMoving = true;
      }
      drawAct(act);
      updateCopy(act, act.smoothed);
      if (act.needsDraw) stillMoving = true;
    }
    if (stillMoving) requestLoop();
    else lastTimestamp = 0;
  };
  const requestLoop = (): void => {
    if (!rafId) rafId = window.requestAnimationFrame(loop);
  };

  window.addEventListener('scroll', requestLoop, { passive: true });
  window.addEventListener('resize', () => {
    acts.forEach((act) => { act.needsDraw = true; });
    requestLoop();
  });
  requestLoop();
}
