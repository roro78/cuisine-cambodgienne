// « Du marché à la tablée » — scrub des films au scroll, dans les deux sens.
// Le scroll vertical pilote le temps de chaque film : descendre avance,
// remonter recule (les plats du comptoir repartent vers la droite).
// Aucun pin GSAP, aucun hijack : scènes sticky CSS, progression lue en rAF.
// prefers-reduced-motion ou sans JS : la page reste statique et lisible.

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

interface ActState {
  root: HTMLElement;
  film: HTMLVideoElement | null;
  fadeOut: HTMLElement | null;
  words: HTMLElement[];
  dishes: HTMLElement[];
  dots: HTMLElement[];
  progressLabel: HTMLElement | null;
  lastTime: number;
  pendingTime: number;
}

export function initMarcheTableeMotion(): void {
  const wrap = document.querySelector<HTMLElement>('[data-mt-home]');
  if (!wrap) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.documentElement.classList.add('mt-js');

  const acts: ActState[] = Array.from(wrap.querySelectorAll<HTMLElement>('[data-mt-act]')).map((root) => {
    root.style.setProperty('--mt-scroll', root.dataset.mtScroll ?? '300');
    return {
      root,
      film: root.querySelector<HTMLVideoElement>('[data-mt-film]'),
      fadeOut: root.querySelector<HTMLElement>('[data-mt-fade-out]'),
      words: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-word]')),
      dishes: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-dish]')),
      dots: Array.from(root.querySelectorAll<HTMLElement>('[data-mt-dot]')),
      progressLabel: root.querySelector<HTMLElement>('[data-mt-progress-label]'),
      lastTime: -1,
      pendingTime: -1,
    };
  });

  // Préchargement progressif : le hero d'abord, les autres films quand
  // leur acte approche du viewport, pour maîtriser le poids initial.
  const preload = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const film = entry.target.querySelector<HTMLVideoElement>('[data-mt-film]');
        if (film && film.preload !== 'auto') {
          film.preload = 'auto';
          film.load();
        }
        preload.unobserve(entry.target);
      }
    },
    { rootMargin: '60% 0px' },
  );
  // Le film hero ne se charge qu'au premier geste de scroll (ou en idle) :
  // son poster et la bouchée portent le LCP sans concurrence réseau.
  acts.slice(1).forEach((act) => preload.observe(act.root));
  const heroFilm = acts[0]?.film;
  if (heroFilm) {
    const loadHero = () => {
      if (heroFilm.preload !== 'auto') { heroFilm.preload = 'auto'; heroFilm.load(); }
    };
    window.addEventListener('scroll', loadHero, { once: true, passive: true });
    window.addEventListener('touchstart', loadHero, { once: true, passive: true });
    if ('requestIdleCallback' in window) requestIdleCallback(loadHero, { timeout: 4000 });
    else setTimeout(loadHero, 4000);
  }

  const updateAct = (act: ActState, progress: number): void => {
    if (act.film && Number.isFinite(act.film.duration) && act.film.duration > 0) {
      const time = progress * Math.max(0, act.film.duration - 0.05);
      // Ne jamais empiler les seeks : sur mobile, enchaîner currentTime
      // pendant un seek en cours fait sauter des frames. On mémorise la
      // cible la plus récente et on l'applique dès que le seek finit
      // (événement seeked ci-dessous). Seuil : une demi-frame à 24 fps.
      if (Math.abs(time - act.lastTime) > 0.02) {
        act.pendingTime = time;
        if (!act.film.seeking) {
          act.film.currentTime = time;
          act.lastTime = time;
        }
      }
    }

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

  let ticking = false;
  const update = (): void => {
    ticking = false;
    const viewport = window.innerHeight;
    for (const act of acts) {
      const rect = act.root.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > viewport) continue;
      const travel = Math.max(1, rect.height - viewport);
      updateAct(act, clamp01(-rect.top / travel));
    }
  };
  const requestUpdate = (): void => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  acts.forEach((act) => {
    act.film?.addEventListener('loadedmetadata', requestUpdate);
    act.film?.addEventListener('seeked', () => {
      if (!act.film) return;
      if (act.pendingTime >= 0 && Math.abs(act.pendingTime - act.lastTime) > 0.02) {
        act.film.currentTime = act.pendingTime;
        act.lastTime = act.pendingTime;
      }
    });
  });
  update();
}
