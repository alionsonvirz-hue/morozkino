(() => {
  const sections = [...document.querySelectorAll('section')].filter(section =>
    section.hasAttribute('data-art-src') || section.querySelector('img[data-full-src]')
  );
  const decoded = new Map();
  const narrow = matchMedia('(max-width: 720px)');

  // Native img and CSS previews are already painted. Only replace them after decoding.
  function readyImage(path) {
    const url = new URL(path, document.baseURI).href;
    if (!decoded.has(url)) {
      const image = new Image();
      image.fetchPriority = 'low';
      image.src = url;
      const ready = image.decode().then(() => url).catch(error => {
        decoded.delete(url);
        throw error;
      });
      decoded.set(url, ready);
    }
    return decoded.get(url);
  }

  function setArt(section, variable, path) {
    if (!path || section.style.getPropertyValue(variable)) return;
    readyImage(path).then(url => {
      section.style.setProperty(variable, 'url(' + JSON.stringify(url) + ')');
    }).catch(() => {});
  }

  const prepared = new Set();
  function prepare(section) {
    prepared.add(section);
    for (const image of section.querySelectorAll('img[data-full-src]')) {
      const path = image.dataset.fullSrc;
      readyImage(path).then(url => {
        image.src = url;
        image.removeAttribute('data-full-src');
      }).catch(() => {});
    }
    if (section.dataset.artMobile) {
      if (narrow.matches) setArt(section, '--mk-mobile-art', section.dataset.artMobile);
      else setArt(section, '--mk-desktop-art', section.dataset.artSrc);
    } else {
      setArt(section, '--mk-art', section.dataset.artSrc);
    }
    setArt(section, '--mk-rim', section.dataset.artRim);
  }

  // Group horizontal galleries by section, so the neighboring cards are ready for a swipe.
  if ('IntersectionObserver' in window) {
    const lead = Math.max(1000, Math.round(innerHeight * 1.65));
    const nearby = new Set();
    let browsing = window.scrollY > 0;
    function prepareNearby() {
      browsing = true;
      for (const section of nearby) {
        prepare(section);
        observer.unobserve(section);
      }
      nearby.clear();
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          nearby.delete(entry.target);
          continue;
        }
        const rect = entry.boundingClientRect;
        if (browsing || (rect.top < innerHeight && rect.bottom > 0)) {
          prepare(entry.target);
          observer.unobserve(entry.target);
        } else {
          nearby.add(entry.target);
        }
      }
    }, { rootMargin: lead + 'px 0px' });
    window.addEventListener('scroll', prepareNearby, { passive: true, once: true });
    sections.forEach(section => observer.observe(section));
  } else {
    sections.forEach(prepare);
  }

  function prepareAnchor() {
    const target = document.getElementById(location.hash.slice(1));
    const section = target?.closest('section');
    if (section && sections.includes(section)) prepare(section);
  }
  prepareAnchor();
  window.addEventListener('hashchange', prepareAnchor);
  window.addEventListener('online', () => prepared.forEach(prepare));
  narrow.addEventListener('change', () => {
    prepared.forEach(section => { if (section.dataset.artMobile) prepare(section); });
  });

  // Keep the photographic cover above the video until its first frame is available.
  for (const cover of document.querySelectorAll('img.video-cover')) {
    const video = cover.previousElementSibling;
    if (!video || video.tagName !== 'VIDEO') continue;
    function waitForFrame() {
      cover.hidden = false;
      if ('requestVideoFrameCallback' in video) {
        video.requestVideoFrameCallback(() => { cover.hidden = true; });
      } else {
        video.addEventListener('playing', () => { cover.hidden = true; }, { once: true });
      }
    }
    waitForFrame();
    video.addEventListener('error', () => { cover.hidden = false; });
  }
})();
