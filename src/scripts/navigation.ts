export function initNavigation() {
  const header = document.querySelector<HTMLElement>('[data-site-header]');
  const menu = document.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
  if (!header) return () => {};

  const overlay = header.dataset.overlay === 'true';
  const summary = menu?.querySelector<HTMLElement>('summary');
  const brandLink = header.querySelector<HTMLElement>('.brand-lockup');
  const dialog = menu?.querySelector<HTMLElement>('.mobile-menu-panel');
  const backdrop = menu?.querySelector<HTMLElement>('.mobile-menu-backdrop');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Ouverture/fermeture en fondu pur (opacity seule, WAAPI) : aucun
  // déplacement vertical du panneau ni du contenu (Ro voyait le menu
  // remonter et se centrer). Le <details> natif affichait/masquait
  // d'un coup (saccade) et la fermeture n'était pas animée.
  let animating = false;
  let animationGeneration = 0;
  const animatePanel = (open: boolean): Promise<void> => {
    if (!dialog || reducedMotion.matches || typeof dialog.animate !== 'function') {
      return Promise.resolve();
    }
    // Interruption possible (Échap pendant l'ouverture) : annuler
    // l'animation en cours au lieu de bloquer la fermeture.
    dialog.getAnimations().forEach((a) => a.cancel());
    backdrop?.getAnimations().forEach((a) => a.cancel());
    dialog.querySelector('nav')?.getAnimations().forEach((a) => a.cancel());
    const easing = 'cubic-bezier(.22,1,.36,1)';
    const duration = open ? 200 : 160;
    dialog.style.willChange = 'opacity';
    const panelAnim = dialog.animate(
      open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration, easing, fill: 'both' }
    );
    const backdropAnim = backdrop?.animate(
      open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration, easing, fill: 'both' }
    );
    const nav = dialog.querySelector<HTMLElement>('nav');
    const navAnim = nav?.animate(
      open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration, easing, fill: 'both' }
    );
    return Promise.allSettled([panelAnim.finished, backdropAnim?.finished, navAnim?.finished])
      .then(() => {
        panelAnim.cancel();
        backdropAnim?.cancel();
        navAnim?.cancel();
        dialog.style.willChange = '';
      });
  };
  const openMenu = () => {
    if (!menu || menu.open || animating || desktopQuery.matches) return;
    animating = true;
    const generation = ++animationGeneration;
    // CAUSE RACINE (Ro : menu qui dépasse en haut puis redescend) :
    // le header porte un backdrop-filter (flou) quand la page est
    // scrollée. Un ancêtre avec backdrop-filter devient le bloc
    // conteneur des descendants position:fixed : le panneau inset:0
    // naissait donc dans la seule hauteur du header (~4,25rem),
    // contenu centré débordant en haut et en bas. L'événement
    // toggle (asynchrone) retirait ensuite le flou en transition
    // .35s, le panneau passait plein écran et le contenu
    // redescendait se centrer. Correctif : poser les classes
    // menu-open AVANT menu.open, de façon synchrone, pour que le
    // flou soit déjà supprimé (sans transition, voir CSS) à la
    // première frame du panneau.
    document.documentElement.classList.add('menu-open');
    header.classList.add('is-menu-open');
    // État initial posé AVANT l'ouverture : le panneau plein écran
    // couvre le header dès la première frame, sans flash à l'état
    // final ni passage sous la barre (bug signalé par Ro).
    if (dialog && !reducedMotion.matches && typeof dialog.animate === 'function') {
      dialog.style.opacity = '0';
      if (backdrop) backdrop.style.opacity = '0';
    }
    menu.open = true;
    void animatePanel(true).then(() => {
      if (dialog) { dialog.style.opacity = ''; }
      if (backdrop) backdrop.style.opacity = '';
      if (generation === animationGeneration) animating = false;
    });
  };
  const closeMenuAnimated = (refocus = true) => {
    if (!menu?.open) return;
    animating = true;
    const generation = ++animationGeneration;
    void animatePanel(false).then(() => {
      if (generation !== animationGeneration) return;
      menu.open = false;
      animating = false;
      if (refocus && !desktopQuery.matches) summary?.focus({ preventScroll: true });
    });
  };
  const closeButton = dialog?.querySelector<HTMLButtonElement>('.mobile-menu-close');
  const links = menu ? Array.from(menu.querySelectorAll<HTMLAnchorElement>('.mobile-menu-panel a[href]')) : [];
  const focusables = [closeButton, ...links].filter((item): item is HTMLButtonElement | HTMLAnchorElement => item != null);
  const desktopQuery = window.matchMedia('(min-width: 721px)');

  // A fixed, scroll-locking drawer must also isolate the underlying page for
  // keyboard and screen-reader users. Restore any pre-existing inert state.
  const background = Array.from(document.querySelectorAll<HTMLElement>(
    'main, footer, .site-nav .brand-lockup, .site-nav .nav-links'
  ));
  const previousInert = new Map(background.map((el) => [el, el.inert]));

  const updateHeader = () => {
    const scrolled = window.scrollY > 24;
    header.classList.toggle('is-scrolled', scrolled);
    header.classList.toggle('is-overlay-top', overlay && !scrolled);
  };

  const restoreBackground = () => {
    for (const el of background) el.inert = previousInert.get(el) ?? false;
  };

  const onToggle = () => {
    const open = Boolean(menu?.open) && !desktopQuery.matches;
    if (desktopQuery.matches && menu?.open) menu.open = false;
    document.documentElement.classList.toggle('menu-open', open);
    header.classList.toggle('is-menu-open', open);
    for (const el of background) el.inert = open ? true : (previousInert.get(el) ?? false);

    if (open) {
      // Place focus inside the modal drawer instead of trapping it on a
      // disclosure summary that sits outside role=dialog.
      (focusables[0] ?? dialog)?.focus({ preventScroll: true });
    } else if (dialog?.contains(document.activeElement)) {
      // The mobile summary is display:none on desktop: never focus it there.
      (desktopQuery.matches ? brandLink : summary)?.focus();
    }
  };

  const onViewportChange = () => {
    const closedForDesktop = Boolean(desktopQuery.matches && menu?.open);
    if (closedForDesktop && menu) menu.open = false;
    // Restore inert states before attempting to focus a visible desktop link.
    onToggle();
    if (closedForDesktop) brandLink?.focus();
  };

  const onKeydown = (event: KeyboardEvent) => {
    if (!menu?.open || desktopQuery.matches) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenuAnimated();
      return;
    }

    if (event.key === 'Tab' && focusables.length) {
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      // Keep keyboard focus inside the declared modal dialog. If focus
      // somehow moved outside, return to its first interactive element.
      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const onOutsidePointer = (event: PointerEvent) => {
    if (!menu?.open) return;
    // The darkened backdrop is a ::before pseudo-element owned by <details>.
    // It reports the details node itself as the click target in browsers.
    if (event.target === backdrop || event.target === menu || !menu.contains(event.target as Node)) closeMenuAnimated();
  };

  const closeMenu = () => closeMenuAnimated();
  const onSummaryClick = (event: MouseEvent) => {
    if (desktopQuery.matches) return;
    event.preventDefault();
    if (menu?.open) closeMenuAnimated();
    else openMenu();
  };

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  menu?.addEventListener('toggle', onToggle);
  desktopQuery.addEventListener('change', onViewportChange);
  window.addEventListener('keydown', onKeydown);
  document.addEventListener('pointerdown', onOutsidePointer);
  closeButton?.addEventListener('click', closeMenu);
  summary?.addEventListener('click', onSummaryClick);
  links.forEach((link) => link.addEventListener('click', () => { if (menu) menu.open = false; }));
  onViewportChange();

  return () => {
    window.removeEventListener('scroll', updateHeader);
    window.removeEventListener('keydown', onKeydown);
    desktopQuery.removeEventListener('change', onViewportChange);
    document.removeEventListener('pointerdown', onOutsidePointer);
    menu?.removeEventListener('toggle', onToggle);
    closeButton?.removeEventListener('click', closeMenu);
    summary?.removeEventListener('click', onSummaryClick);
    links.forEach((link) => link.removeEventListener('click', closeMenu));
    restoreBackground();
    document.documentElement.classList.remove('menu-open');
    header.classList.remove('is-menu-open');
  };
}
