(() => {
  'use strict';

  const wrap = (value, length) => ((value % length) + length) % length;

  function mount(section) {
    if (section.dataset.mkMounted) return;
    section.dataset.mkMounted = 'true';

    const bleed = section.querySelector('.mk-reactions__bleed');
    const rail = section.querySelector('.mk-reactions__rail');
    const toggle = section.querySelector('.mk-reactions__toggle');
    const cards = Array.from(rail.children, element => ({
      element,
      video: element.querySelector('video'),
      playing: false
    }));
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width: 720px)');
    let paused = reducedMotion.matches;
    let visible = false;
    let drag = null;
    let width = 0, step = 0, lead = 0, viewport = 0, period = 0, speed = 0;
    let position = 0, lastTime = 0, frameId = 0;

    function useSource(video) {
      if (video.hasAttribute('src')) return;
      video.muted = true;
      video.defaultMuted = true;
      video.src = mobile.matches && video.dataset.mobileSrc ? video.dataset.mobileSrc : video.dataset.src;
    }

    function playCard(card, active) {
      if (card.playing === active) return;
      card.playing = active;
      if (!active) {
        card.video.pause();
        return;
      }
      useSource(card.video);
      // A browser that blocks autoplay keeps the poster. A user gesture can retry.
      card.video.play().catch(() => {});
    }

    function paint() {
      if (!period) return;
      cards.forEach((card, index) => {
        // The only relocation happens when the whole card is outside the viewport.
        const x = wrap(index * step + lead - position + step, period) - step;
        card.element.style.transform = 'translate3d(' + x.toFixed(3) + 'px,0,0)';
        const visibleWidth = Math.max(0, Math.min(viewport, x + width) - Math.max(0, x));
        const onScreen = visibleWidth >= width * .25;
        playCard(card, visible && !document.hidden && !paused && onScreen);
      });
    }

    function running() {
      return visible && !document.hidden && !paused && !drag && period > 0;
    }

    function frame(time) {
      frameId = 0;
      if (!running()) return;
      if (lastTime) {
        const seconds = Math.min(time - lastTime, 80) / 1000;
        position = wrap(position + seconds * speed, period);
      }
      lastTime = time;
      paint();
      frameId = requestAnimationFrame(frame);
    }

    function sync() {
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', paused ? 'Продолжить ленту реакций' : 'Приостановить ленту реакций');
      cancelAnimationFrame(frameId);
      lastTime = 0;
      paint();
      if (running()) frameId = requestAnimationFrame(frame);
    }

    function measure() {
      // Break out of a centered host column and exclude the browser scrollbar.
      section.style.setProperty('--mk-left', -section.getBoundingClientRect().left + 'px');
      section.style.setProperty('--mk-width', document.documentElement.clientWidth + 'px');
      const oldStep = step;
      const style = getComputedStyle(rail);
      viewport = rail.clientWidth;
      width = cards[0].element.getBoundingClientRect().width;
      step = width + parseFloat(style.columnGap);
      lead = parseFloat(style.paddingLeft);
      period = cards.length * step;
      position = oldStep ? wrap(position * step / oldStep, period) : 0;
      // Even the longest clip fits in a pass on the narrowest supported phone.
      speed = Math.min(14, Math.max(3.5, viewport / 58));
      rail.classList.add('is-ready');
      sync();
    }

    function nudge(distance) {
      if (!period) return;
      position = wrap(position + distance, period);
      paint();
    }

    function retryPlayback() {
      cards.forEach(card => {
        if (card.playing && card.video.paused) card.video.play().catch(() => {});
      });
    }

    rail.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        nudge(event.key === 'ArrowRight' ? step : -step);
      } else if (event.code === 'Space') {
        event.preventDefault();
        paused = !paused;
        sync();
      }
    });

    rail.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      retryPlayback();
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: position, horizontal: false };
      rail.setPointerCapture(event.pointerId);
      sync();
    });
    rail.addEventListener('pointermove', event => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.horizontal && (Math.abs(dx) < 5 || Math.abs(dy) > Math.abs(dx))) return;
      drag.horizontal = true;
      position = wrap(drag.start - dx, period);
      paint();
    });
    function release(event) {
      if (!drag || drag.id !== event.pointerId) return;
      drag = null;
      sync();
    }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => rail.addEventListener(type, release));

    rail.addEventListener('wheel', event => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ? event.deltaX : (event.shiftKey ? event.deltaY : 0);
      if (!delta || event.ctrlKey) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport : 1;
      nudge(delta * unit);
    }, { passive: false });

    toggle.addEventListener('click', () => {
      paused = !paused;
      sync();
      if (!paused) retryPlayback();
    });
    reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; sync(); });
    document.addEventListener('visibilitychange', sync);
    const resize = new ResizeObserver(measure);
    resize.observe(section);
    resize.observe(document.documentElement);
    let settleTimer;
    const visibility = new IntersectionObserver(([entry]) => {
      clearTimeout(settleTimer);
      if (entry.intersectionRatio < .12) {
        visible = false;
        sync();
        return;
      }
      // A quick vertical swipe can pass the whole gallery without needing an MP4.
      settleTimer = setTimeout(() => { visible = true; sync(); }, 120);
    }, { threshold: [0, .12] });
    visibility.observe(rail);
    measure();
  }

  document.querySelectorAll('.mk-reactions').forEach(mount);
})();
