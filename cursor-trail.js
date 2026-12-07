(() => {
  const root = document.querySelector(".cursor-trail");
  const zone = document.querySelector(".trail-zone");
  if (!root || !zone) return;

  const enabled = matchMedia("(min-width: 761px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const assets = [
    "store-wide-counter",
    "store-portrait",
    "workshop-torch",
    "workbench-tools",
    "wooden-drawer",
    "engraving-tool",
    "ring-display"
  ].map((name) => ({ name, requested: false, image: null }));
  const visible = [];
  let nextImage = 0;
  let rotationIndex = 0;
  let lastPlacement;
  let latestPointer;
  let frame = 0;
  let idleTimer = 0;
  let clearTimer = 0;

  const load = async (asset) => {
    if (asset.requested) return;
    asset.requested = true;
    const image = new Image();
    image.className = "cursor-trail__image";
    image.alt = "";
    image.fetchPriority = "low";
    image.src = `./assets/trail/${asset.name}.webp`;
    try {
      await image.decode();
      asset.image = image;
      if (latestPointer && !frame && enabled.matches) frame = requestAnimationFrame(place);
    } catch {
      // Leave failed images out of the rotation.
    }
  };

  const warmUp = () => {
    if (enabled.matches) assets.slice(0, 2).forEach(load);
  };

  const clearTrail = () => {
    cancelAnimationFrame(frame);
    clearTimeout(idleTimer);
    frame = 0;
    lastPlacement = undefined;
    latestPointer = undefined;
    if (clearTimer || !visible.length) return;

    clearTimer = setInterval(() => {
      visible.shift()?.remove();
      if (!visible.length) {
        clearInterval(clearTimer);
        clearTimer = 0;
      }
    }, 160);
  };

  const place = () => {
    frame = 0;
    const { clientX: x, clientY: y, timeStamp: time } = latestPointer;
    if (lastPlacement && (
      time - lastPlacement.time < 46 ||
      Math.hypot(x - lastPlacement.x, y - lastPlacement.y) < 26
    )) return;

    const offset = assets.findIndex((_, index) => assets[(nextImage + index) % assets.length].image);
    if (offset < 0) return;
    const index = (nextImage + offset) % assets.length;
    const { image } = assets[index];
    nextImage = (index + 1) % assets.length;

    const bounds = zone.getBoundingClientRect();
    const pageX = Math.min(Math.max(x, bounds.left + 58), bounds.right - 58) + scrollX;
    const pageY = Math.min(Math.max(y, bounds.top + 36), bounds.bottom - 36) + scrollY;
    const rotation = -10 + (rotationIndex++ % 7) * 4;
    image.style.transform = `translate(${pageX}px, ${pageY}px) translate(-50%, -50%) rotate(${rotation}deg)`;
    const existing = visible.indexOf(image);
    if (existing >= 0) visible.splice(existing, 1);
    visible.push(image);
    root.append(image);
    if (visible.length > 6) visible.shift().remove();

    clearInterval(clearTimer);
    clearTimer = 0;
    lastPlacement = { x, y, time };
  };

  const isTrailPointer = (event) => enabled.matches && event.pointerType === "mouse";
  zone.addEventListener("pointerenter", (event) => {
    if (isTrailPointer(event)) assets.forEach(load);
  });
  zone.addEventListener("pointermove", (event) => {
    if (!isTrailPointer(event)) return;
    latestPointer = event;
    if (!frame) frame = requestAnimationFrame(place);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(clearTrail, 420);
  }, { passive: true });
  zone.addEventListener("pointerleave", clearTrail);
  zone.addEventListener("pointercancel", clearTrail);
  enabled.addEventListener("change", () => {
    if (enabled.matches) warmUp();
    else clearTrail();
  });
  warmUp();
})();
