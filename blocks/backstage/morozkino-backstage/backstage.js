(() => {
  function mount(section) {
    if (section.dataset.mkSetMounted) return;
    section.dataset.mkSetMounted = 'true';

    const bleed = section.querySelector('.mk-set__bleed');
    const film = section.querySelector('.mk-set__film');
    const video = film.querySelector('video');
    const aurora = section.querySelector('.mk-set__aurora');
    const button = section.querySelector('.mk-set__toggle');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pausedByUser = reducedMotion.matches;
    let visible = false;
    let sceneVisible = false;

    function syncAurora() {
      if (!sceneVisible || document.hidden || reducedMotion.matches || navigator.connection?.saveData) {
        aurora.pause();
        return;
      }
      if (!aurora.hasAttribute('src')) aurora.src = aurora.dataset.src;
      aurora.muted = true;
      aurora.play().catch(() => aurora.classList.remove('is-playing'));
    }
    aurora.addEventListener('playing', () => aurora.classList.add('is-playing'));
    aurora.addEventListener('error', () => aurora.classList.remove('is-playing'));
    reducedMotion.addEventListener('change', syncAurora);
    document.addEventListener('visibilitychange', syncAurora);
    const skyObserver = new IntersectionObserver(([entry]) => {
      sceneVisible = entry.isIntersecting;
      syncAurora();
    });
    skyObserver.observe(aurora);


    function display(isPlaying) {
      button.hidden = false;
      button.dataset.state = isPlaying ? 'playing' : 'paused';
      const label = isPlaying ? 'Приостановить видео со съёмок' : 'Продолжить видео со съёмок';
      button.setAttribute('aria-label', label);
      button.title = label;
    }

    function sync() {
      section.classList.toggle('mk-set--in-view', visible && !document.hidden);
      if (!visible || document.hidden || pausedByUser) {
        video.pause();
        if (visible && !document.hidden) display(false);
        return;
      }
      if (!video.hasAttribute("src")) video.src = video.dataset.src;
      video.muted = true;
      video.play().catch(() => {
        if (visible && !document.hidden && video.paused) display(false);
      });
    }

    video.addEventListener('playing', () => display(true));
    video.addEventListener('pause', () => { if (visible && !document.hidden) display(false); });
    button.addEventListener('click', () => {
      pausedByUser = !video.paused;
      sync();
    });
    reducedMotion.addEventListener('change', () => {
      pausedByUser = reducedMotion.matches;
      sync();
    });
    document.addEventListener('visibilitychange', sync);

    // Keep the background edge to edge, even in a centered site-builder column.
    function measure() {
      section.style.setProperty('--mk-set-offset', -section.getBoundingClientRect().left + 'px');
      section.style.setProperty('--mk-set-width', document.documentElement.clientWidth + 'px');
    }
    const resize = new ResizeObserver(measure);
    resize.observe(section);
    resize.observe(bleed);
    resize.observe(document.documentElement);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(film);
    measure();
  }
  document.querySelectorAll('.mk-set').forEach(mount);
})();
