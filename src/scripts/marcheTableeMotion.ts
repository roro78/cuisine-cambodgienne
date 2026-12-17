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

type FrameImage = ImageBitmap | HTMLImageElement;

interface ActState {
  root: HTMLElement;
  canvas: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D | null;
  frames: (FrameImage | null)[];
  requested: boolean[];
  loadedCount: number;
  direction: number;
  frameCount: number;
  frameBase: string;
  loadingStarted: boolean;
  fadeOut: HTMLElement | null;
  exitNext: HTMLElement[];
  stage: HTMLElement | null;
  fades: { el: HTMLElement; direction: 'in' | 'out' | 'inout'; start: number; end: number; outStart: number; outEnd: number }[];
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
      frames: new Array<FrameImage | null>(frameCount).fill(null),
      requested: new Array<boolean>(frameCount).fill(false),
      loadedCount: 0,
      direction: 1,
      frameCount,
      frameBase: canvas?.dataset.base ?? '',
      loadingStarted: false,
      fadeOut: root.querySelector<HTMLElement>('[data-mt-fade-out]'),
      exitNext: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-exit-next]')),
      stage: root.querySelector<HTMLElement>('.mt-stage'),
      fades: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-fade]')).flatMap((el) => {
        const [direction, start, end, outStart, outEnd] = (el.dataset.mtFade ?? '').split(':');
        if ((direction !== 'in' && direction !== 'out' && direction !== 'inout') || !start || !end) return [];
        return [{ el, direction, start: Number(start), end: Number(end), outStart: Number(outStart ?? 1), outEnd: Number(outEnd ?? 1) }];
      }),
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

  // Chargement progressif des frames (24 fps réels). File à priorité
  // dynamique : à chaque départ, on choisit la frame la plus utile —
  // acte visible d'abord, puis proximité avec la progression courante
  // dans le sens du scroll. L'ordre en peigne initial rend la séquence
  // pilotable presque tout de suite, la priorité remplit ensuite là où
  // le doigt arrive, pas là où il était. Décodage ImageBitmap hors du
  // fil principal quand le navigateur le permet.
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const maxInFlight = connection?.saveData || /2g/.test(connection?.effectiveType ?? '') ? 4 : 8;
  let inFlight = 0;
  interface LoadTask { act: ActState; index: number }
  const queue: LoadTask[] = [];
  const taskScore = (task: LoadTask, visibleActs: Set<ActState>): number => {
    const { act, index } = task;
    const visible = visibleActs.has(act);
    const current = act.smoothed * (act.frameCount - 1);
    const ahead = (index - current) * act.direction;
    // Devant le doigt et proche : prioritaire. Derrière : ensuite.
    const distance = ahead >= 0 ? ahead : 400 + Math.abs(ahead);
    return (visible ? 0 : 10000) + distance;
  };
  const pump = (): void => {
    while (inFlight < maxInFlight && queue.length) {
      const viewport = window.innerHeight;
      const visibleActs = new Set(acts.filter((act) => {
        const rect = act.root.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < viewport;
      }));
      let best = 0;
      let bestScore = Number.POSITIVE_INFINITY;
      for (let i = 0; i < queue.length; i += 1) {
        const score = taskScore(queue[i], visibleActs);
        if (score < bestScore) { bestScore = score; best = i; }
      }
      const task = queue.splice(best, 1)[0];
      inFlight += 1;
      void fetchFrame(task.act, task.index);
    }
  };
  const fetchFrame = async (act: ActState, index: number): Promise<void> => {
    const url = `${act.frameBase}f${String(index).padStart(3, '0')}.webp`;
    try {
      let image: FrameImage;
      if ('createImageBitmap' in window) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(String(response.status));
        image = await createImageBitmap(await response.blob());
      } else {
        image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = url;
        });
        if (image.decode) await image.decode().catch(() => undefined);
      }
      act.frames[index] = image;
      act.loadedCount += 1;
      act.needsDraw = true;
      // Acte à moitié chargé : on lance le suivant sans attendre
      // qu'il entre dans le champ, le scroll ne doit jamais rattraper
      // le chargement.
      if (act.loadedCount >= act.frameCount / 2) {
        const next = acts[acts.indexOf(act) + 1];
        if (next) startLoading(next);
      }
      requestLoop();
    } catch {
      act.requested[index] = false;
    } finally {
      inFlight -= 1;
      pump();
    }
  };
  const loadFrame = (act: ActState, index: number): void => {
    if (act.requested[index]) return;
    act.requested[index] = true;
    queue.push({ act, index });
    pump();
  };
  const startLoading = (act: ActState): void => {
    if (act.loadingStarted || !act.canvas || act.frameCount === 0) return;
    act.loadingStarted = true;
    const order: number[] = [];
    for (const stride of [16, 8, 4, 2, 1]) {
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
    { rootMargin: '220% 0px' },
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

  const nearestFrame = (act: ActState, index: number): FrameImage | null => {
    if (act.frames[index]) return act.frames[index];
    for (let distance = 1; distance < act.frameCount; distance += 1) {
      if (act.frames[index - distance]) return act.frames[index - distance];
      if (act.frames[index + distance]) return act.frames[index + distance];
    }
    return null;
  };

  const drawCover = (act: ActState, img: FrameImage, alpha: number): void => {
    if (!act.canvas || !act.ctx) return;
    const { width, height } = act.canvas;
    const imgWidth = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const imgHeight = 'naturalHeight' in img ? img.naturalHeight : img.height;
    const zoom = Number(act.canvas.dataset.zoom ?? 1);
    const focusY = Number(act.canvas.dataset.focusY ?? 0.5);
    const scale = Math.max(width / imgWidth, height / imgHeight) * zoom;
    const drawnWidth = imgWidth * scale;
    const drawnHeight = imgHeight * scale;
    act.ctx.globalAlpha = alpha;
    act.ctx.drawImage(img, (width - drawnWidth) / 2, height / 2 - focusY * drawnHeight, drawnWidth, drawnHeight);
    act.ctx.globalAlpha = 1;
  };

  const drawAct = (act: ActState): void => {
    if (!act.canvas || !act.ctx || act.frameCount === 0) return;
    sizeCanvas(act);
    // Prototype palette : le film se termine vers 62 % de l'acte, puis la
    // planche nette reste ancrée en bas pendant étiquettes et panneau final.
    const frameEnd = Number(act.canvas.dataset.frameEnd ?? 1);
    const frameFloat = Math.min(1, act.smoothed / frameEnd) * (act.frameCount - 1);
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
    act.root.classList.add('is-canvas-live');
  };

  const updateCopy = (act: ActState, progress: number): void => {
    // Fondus synchronisés sur la même progression lissée que l'image :
    // copies marché/palette, voiles et CTA se relaient sans désalignement.
    for (const fade of act.fades) {
      const local = clamp01((progress - fade.start) / Math.max(0.0001, fade.end - fade.start));
      const fadeOutLocal = clamp01((progress - fade.outStart) / Math.max(0.0001, fade.outEnd - fade.outStart));
      const opacity = fade.direction === 'in' ? local
        : fade.direction === 'out' ? 1 - local
        : Math.min(local, 1 - fadeOutLocal);
      fade.el.style.opacity = String(opacity);
      fade.el.style.visibility = opacity <= 0.01 ? 'hidden' : 'visible';
      fade.el.style.pointerEvents = opacity > 0.5 ? '' : 'none';
    }
    if (act.fadeOut) {
      const opacity = 1 - clamp01((progress - 0.08) / 0.22);
      act.fadeOut.style.opacity = String(opacity);
      act.fadeOut.style.pointerEvents = opacity > 0.5 ? '' : 'none';
      act.fadeOut.style.visibility = opacity <= 0.01 ? 'hidden' : '';
    }
    if (act.words.length) {
      const active = Math.min(act.words.length - 1, Math.floor(progress * act.words.length));
      act.words.forEach((word, index) => word.classList.toggle('is-active', index === active));
    }
    if (act.root.classList.contains('mt-palette')) {
      act.root.classList.toggle('is-labelled', progress > 0.60 && progress < 0.97);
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
  let firstLoop = true;
  const loop = (timestamp: number): void => {
    rafId = 0;
    // Menu burger ouvert : ne plus peindre le canvas derrière le panneau,
    // sinon l'ouverture du menu partage le thread principal avec les frames.
    if (document.documentElement.classList.contains('menu-open')) { lastTimestamp = 0; return; }
    const dt = lastTimestamp ? Math.min(100, timestamp - lastTimestamp) : 16;
    lastTimestamp = timestamp;
    const viewport = window.innerHeight;
    const blend = 1 - Math.exp(-dt / 90);
    let stillMoving = false;
    for (const act of acts) {
      const rect = act.root.getBoundingClientRect();
      if (rect.bottom < -viewport * 0.5 || rect.top > viewport * 1.5) continue;
      // Jonction entre actes : fondu piloté par le scroll pendant
      // l'approche (dernier tiers de viewport, actes allongés d'autant
      // pour ne pas voler la fin de l'acte précédent ni son CTA),
      // jonctions, aucune coupe franche, aucune image en double.
      if (act.stage && acts.indexOf(act) > 0) {
        const enter = clamp01((viewport * 0.3 - rect.top) / (viewport * 0.3));
        act.stage.style.opacity = String(enter);
        act.stage.style.visibility = enter <= 0.01 ? 'hidden' : 'visible';
        act.stage.style.pointerEvents = enter > 0.92 ? 'auto' : 'none';
        // Panneau final de l'acte précédent marqué data-mt-exit-next :
        // il sort complètement dès le début de la jonction (fondu
        // achevé à 45 % de l'entrée), avant que le titre de l'acte
        // suivant soit lisible — jamais deux panneaux/boutons de deux
        // sections superposés pendant la transition (Ro, 2026-12-17,
        // jonction comptoir → desserts).
        const prev = acts[acts.indexOf(act) - 1];
        if (prev?.exitNext.length) {
          const exit = 1 - clamp01(enter / 0.45);
          for (const el of prev.exitNext) {
            el.style.opacity = String(exit);
            el.style.visibility = exit <= 0.01 ? 'hidden' : '';
            el.style.pointerEvents = exit > 0.5 ? '' : 'none';
          }
        }
      }
      const travel = Math.max(1, rect.height - viewport);
      act.target = clamp01(-rect.top / travel);
      // Première passe : progression calée d'emblée sur la position
      // réelle, aucun lerp depuis 0 qui montrerait un état faux.
      if (firstLoop) act.smoothed = act.target;
      const delta = act.target - act.smoothed;
      if (Math.abs(delta) > 0.0005) act.direction = delta > 0 ? 1 : -1;
      if (Math.abs(delta) > 0.0001) {
        act.smoothed += delta * blend;
        if (Math.abs(act.target - act.smoothed) <= 0.0001) act.smoothed = act.target;
        stillMoving = true;
      }
      drawAct(act);
      updateCopy(act, act.smoothed);
      if (act.needsDraw) stillMoving = true;
    }
    firstLoop = false;
    if (stillMoving) requestLoop();
    else lastTimestamp = 0;
  };
  const progressBar = wrap.querySelector<HTMLElement>('[data-mt-progressbar]');
  const heroSteps = Array.from(wrap.querySelectorAll<HTMLElement>('.mt-hero-steps i'));
  const updateChrome = (): void => {
    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    }
    if (heroSteps.length && acts[0]) {
      const p = acts[0].smoothed;
      const active = p < 0.16 ? 0 : p < 0.42 ? 1 : p < 0.62 ? 2 : 3;
      heroSteps.forEach((dot, i) => dot.classList.toggle('is-on', i === active));
    }
  };
  const requestLoop = (): void => {
    updateChrome();
    if (!rafId) rafId = window.requestAnimationFrame(loop);
  };

  window.addEventListener('scroll', requestLoop, { passive: true });
  // Reprise du dessin à la fermeture du menu burger.
  new MutationObserver(() => {
    if (!document.documentElement.classList.contains('menu-open')) requestLoop();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => {
    acts.forEach((act) => { act.needsDraw = true; });
    requestLoop();
  });
  requestLoop();
}
