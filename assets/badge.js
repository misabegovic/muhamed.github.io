// The badge in the homepage's first screen: it can be pulled and swings back,
// and sways a little when the mouse brushes past. Without this script, or when
// the visitor asks for less motion, it simply hangs there.
(() => {
  const hang = document.querySelector(".hang");
  if (!hang || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const badge = hang.querySelector(".badge");
  hang.classList.add("can-pull");

  // Degrees and pixels: turn is the lanyard's angle, tilt how far the card
  // lags behind it, pull how far it is drawn down. The v values are speeds.
  let turn = 0, vTurn = 0, tilt = 0, vTilt = 0, pull = 0, vPull = 0;
  let held = null, frame = 0, last = 0;
  // Gives way less and less, and never passes the limit.
  const soft = (value, limit) => limit * Math.tanh(value / limit);

  const step = (now) => {
    const dt = Math.min((now - last) / 1000, 1 / 30) || 1 / 60;
    const before = vTurn;
    last = now;
    if (held) {
      vTurn = (held.turn - turn) * 14;
      vPull = (held.pull - pull) * 18;
    } else {
      vTurn += (-22 * turn - 1.6 * vTurn) * dt;
      vPull += (-260 * pull - 17 * vPull) * dt;
    }
    vTilt += (-70 * tilt - 4.5 * vTilt) * dt - (vTurn - before) * 0.35;
    turn += vTurn * dt; pull += vPull * dt; tilt += vTilt * dt;
    const moving = [turn, tilt, pull, vTurn, vTilt, vPull].some((v) => Math.abs(v) > 0.03);
    if (!held && !moving) turn = tilt = pull = vTurn = vTilt = vPull = 0;
    hang.style.setProperty("--turn", `${turn.toFixed(3)}deg`);
    hang.style.setProperty("--tilt", `${soft(tilt, 14).toFixed(3)}deg`);
    hang.style.setProperty("--pull", `${pull.toFixed(2)}px`);
    frame = held || moving ? requestAnimationFrame(step) : 0;
  };
  // Takes over from the arrival in the stylesheet, where that is just now.
  const loosen = () => {
    if (!hang.classList.contains("is-loose")) {
      turn = parseFloat(getComputedStyle(hang).rotate) || 0;
      tilt = (parseFloat(getComputedStyle(badge).rotate) || 2) - 2;
      hang.classList.add("is-loose");
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  };

  // Where the pointer is, as an angle about the point the lanyard turns about.
  // That point comes from the layout, so it stays put while the badge swings.
  const seen = (e) => {
    const grid = hang.parentElement, box = grid.getBoundingClientRect();
    const [x, y] = getComputedStyle(hang).transformOrigin.split(" ").map(parseFloat);
    const left = box.left + hang.offsetLeft - grid.offsetLeft + x;
    const top = box.top + hang.offsetTop - grid.offsetTop + y;
    return { angle: Math.atan2(left - e.clientX, e.clientY - top) * 180 / Math.PI, y: e.clientY, side: Math.sign(e.clientX - left) };
  };

  badge.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    loosen();
    badge.setPointerCapture(e.pointerId);
    held = { from: seen(e), turn0: turn, pull0: pull, turn, pull };
  });
  badge.addEventListener("pointermove", (e) => {
    if (!held) return;
    const at = seen(e);
    held.turn = soft(held.turn0 + at.angle - held.from.angle, 24);
    held.pull = soft(held.pull0 + (at.y - held.from.y) * 0.3, 22);
  });
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"]) badge.addEventListener(end, () => { held = null; });
  // A mouse that comes in pushes the badge on in its own direction, once it hangs still.
  badge.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || frame || hang.getAnimations().some((a) => a.playState === "running")) return;
    loosen();
    vTurn = seen(e).side * 7;
  });
})();
