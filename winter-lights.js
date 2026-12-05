(() => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const between = (min, max) => min + Math.random() * (max - min);
  const groups = new Map();

  function pulse(light, isWindow, animations) {
    const rest = isWindow ? .11 : .18;
    const peak = isWindow ? between(.94, 1) : between(.75, 1);
    const frames = isWindow
      ? [{ opacity:rest }, { opacity:peak, offset:.38 }, { opacity:peak * .95, offset:.59 }, { opacity:rest }]
      : [{ opacity:rest }, { opacity:peak, offset:.48 }, { opacity:rest }];
    const effect = light.animate(frames, {
      duration:isWindow ? between(2700,4600) : between(1100,2300),
      delay:isWindow ? between(80,2300) : between(50,4200), easing:"ease-in-out", fill:"backwards"
    });
    animations.add(effect);
    effect.onfinish = () => {
      animations.delete(effect);
      pulse(light, isWindow, animations);
    };
  }

  function refresh() {
    for (const [section, group] of groups) {
      const active = group.visible && !document.hidden && !motion.matches;
      if (active && !group.animations.size) {
        section.querySelectorAll(".sky i, .mk-set__stars circle, .mk-set__lamp").forEach(light => {
          pulse(light, light.classList.contains("mk-set__lamp"), group.animations);
        });
      } else if (!active && group.animations.size) {
        for (const effect of group.animations) {
          effect.onfinish = null;
          effect.cancel();
        }
        group.animations.clear();
      }
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) groups.get(entry.target).visible = entry.isIntersecting;
    refresh();
  });
  document.querySelectorAll(".mk-film, .mk-set").forEach(section => {
    groups.set(section, { visible:false, animations:new Set() });
    observer.observe(section);
  });
  motion.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
})();
