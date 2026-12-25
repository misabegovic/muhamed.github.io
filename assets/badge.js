// The badges in the homepage's first screen: a bunch on one swivel hook. Pulled, they swing; flicked,
// the front one spins and shows whichever side comes to rest; a tap or the button turns it over. A tap
// on another one, on its sticker or on its copy on the table brings that one to the front: it swings
// out, turns once about itself and lands on top, with its own lanyard on the hook, and the one that was
// in front slips into its place behind. For visitors who ask for less motion all this happens at once
// and without a movement. The parts and their places are explained in badge.css.
(() => {
  const hang = document.querySelector(".hang");
  if (!hang) return;
  const bunch = hang.querySelector(".badges"), lanyard = hang.querySelector(".lanyard"), place = hang.parentElement;
  const bar = place.querySelector(".badge-bar"), button = bar.querySelector(".badge-flip");
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), rad = Math.PI / 180;

  // One entry a badge. slot is its place in the fan in degrees, open the same in the open fan, and depth
  // its place in the pile; fan is where it is now and to where it is going; spin is its angle about its
  // upright axis, half the same in half turns, goal where a turn it was asked for ends, lag how much it
  // swings compared with the lanyard. The v values are speeds.
  const cards = [...bunch.querySelectorAll(".badge")].map((el) => {
    const id = el.dataset.id, [slot, open, depth] = ["--fan", "--open", "--depth"].map((v) => parseFloat(el.style.getPropertyValue(v)) || 0);
    return {
      el, id, slot, open, depth, turner: el.querySelector(".badge-turn"), faces: el.querySelectorAll(".badge-face"),
      fan: slot, vFan: 0, to: slot, spin: 0, vSpin: 0, half: 0, goal: null, lag: 1,
    };
  });
  const own = cards[0];
  // The one in front; while another one comes to the front { card, from, over, then, next }; and how far
  // the fan is open, from 0 to 1: a mouse opens it.
  let top = own, swap = null, wide = 0;
  const seat = (c) => (wide ? c.open * wide : c.slot);
  // Degrees and pixels: turn is the lanyard's angle, tilt how far the cards lag behind it, pull how far
  // it is drawn down.
  let turn = 0, vTurn = 0, tilt = 0, vTilt = 0, pull = 0, vPull = 0, held = null, frame = 0, last = 0;
  // Gives way less and less, and never passes the limit.
  const soft = (value, limit) => limit * Math.tanh(value / limit);
  const nearest = (spin) => Math.round(spin / 180) * 180;
  // The one in front hangs still enough for what is printed on it to be clicked.
  const rests = () => !swap && top.goal === null && Math.abs(top.vSpin) < 160 && Math.abs(top.spin - nearest(top.spin)) < 30;

  // Who is where in the pile, and which side can be read, reached and clicked: the one that shows.
  const pile = () => {
    const isBack = top.half % 2 !== 0;
    for (const c of cards) {
      const isTop = c === top;
      c.el.style.setProperty("--depth", isTop ? 10 : c.depth);
      c.el.classList.toggle("is-top", isTop);
      c.faces[0].inert = !isTop || isBack;
      c.faces[1].inert = !isTop || !isBack;
    }
    button.setAttribute("aria-pressed", String(isBack));
  };
  const draw = () => {
    hang.style.rotate = `${turn.toFixed(3)}deg`;
    hang.style.translate = `0 ${pull.toFixed(2)}px`;
    for (const c of cards) {
      c.el.style.rotate = `${(2 + c.fan + soft(tilt, 14) * c.lag).toFixed(3)}deg`;
      c.turner.style.transform = `rotateY(${c.spin.toFixed(2)}deg)`;
      // The back of one that hangs still behind the others is not painted: there are many.
      c.el.classList.toggle("is-turning", c.spin % 360 !== 0);
      for (const face of c.faces) face.style.setProperty("--light", Math.sin((c.spin - nearest(c.spin)) * rad).toFixed(3));
    }
    // The goat comes up behind his own badge when the back hangs nearly still, and ducks when it turns away.
    const off = Math.abs(own.spin - nearest(own.spin));
    if (own !== top || swap || nearest(own.spin) % 360 === 0 || off > 14) hang.classList.remove("is-peek");
    else if (own.goal === null && off < 6 && Math.abs(own.vSpin) < 90) hang.classList.add("is-peek");
    const half = Math.round(top.spin / 180);
    if (half === top.half) return;
    top.half = half;
    pile();
  };

  // The coming badge is edge-on and cannot be seen: now it is the one in front, on its own lanyard.
  const over = () => {
    const { card } = swap;
    Object.assign(swap, { over: true, left: top, slot: card.slot, open: card.open, depth: card.depth });
    top.depth = 9;
    Object.assign(card, { half: Math.round(card.spin / 180), slot: 0, open: 0, to: 0 });
    top = card;
    hang.dataset.worn = card.id;
    const strap = lanyard.querySelector(`.ln-${card.id}`);
    lanyard.querySelector(".is-worn").classList.remove("is-worn");
    strap.classList.add("is-worn");
    lanyard.insertBefore(strap, lanyard.querySelector(".clip"));
    if (!calm.matches) strap.animate([{ opacity: 0 }, { opacity: 1 }], 200);
    pile();
  };
  // It has landed and covers the old one, which shows its front again and slips into the free place.
  const landed = () => {
    const { left, slot, open, depth, then, next } = swap;
    Object.assign(left, { slot, open, depth, spin: 0, vSpin: 0, half: 0, goal: null });
    left.to = seat(left);
    swap = null;
    pile();
    for (const c of cards) {
      c.el.classList.toggle("has-landed", c === top);
      if (c !== top && c !== left) c.vFan += Math.sign(c.slot) * 26;
    }
    if (next) pick(next);
    if (then) flip(then);
  };
  const step = (now) => {
    const dt = Math.min(Math.max(0, now - last) / 1000, 1 / 30) || 1 / 60, before = vTurn, pulled = held && held.moved;
    last = now;
    if (pulled) {
      vTurn = (held.turn - turn) * 14;
      vPull = (held.pull - pull) * 18;
    } else {
      vTurn += (-22 * turn - 1.6 * vTurn) * dt;
      vPull += (-260 * pull - 17 * vPull) * dt;
    }
    vTilt += (-70 * tilt - 4.5 * vTilt) * dt - (vTurn - before) * 0.35;
    turn += vTurn * dt; pull += vPull * dt; tilt += vTilt * dt;
    let moving = [turn, tilt, pull, vTurn, vTilt, vPull].some((v) => Math.abs(v) > 0.03);
    for (const c of cards) {
      // Asked to turn over or to come to the front, it goes there and rocks to rest. Otherwise it spins
      // freely while it is fast, and falls to the nearer side once it is slow.
      if (swap && swap.card === c) c.vSpin += (-34 * (c.spin - c.goal) - 9 * c.vSpin) * dt;
      else if (c.goal !== null) {
        c.vSpin += (-46 * (c.spin - c.goal) - 7.5 * c.vSpin) * dt;
        if (Math.abs(c.spin - c.goal) < 12 && Math.abs(c.vSpin) < 160) c.goal = null;
      } else c.vSpin += (-1250 * Math.sin(2 * c.spin * rad) - (1.15 + 4.4 * Math.exp(-((c.vSpin / 280) ** 2))) * c.vSpin) * dt;
      c.vSpin = Math.max(-1900, Math.min(1900, c.vSpin));
      c.vFan += (-58 * (c.fan - c.to) - 9 * c.vFan) * dt;
      c.spin += c.vSpin * dt; c.fan += c.vFan * dt;
      if (c.goal !== null || Math.abs(c.spin - nearest(c.spin)) > 0.05 || Math.abs(c.vSpin) > 0.3 || Math.abs(c.fan - c.to) > 0.02 || Math.abs(c.vFan) > 0.05) moving = true;
      else Object.assign(c, { spin: nearest(c.spin), vSpin: 0, fan: c.to, vFan: 0 });
    }
    if (swap) {
      const c = swap.card;
      if (!swap.over && Math.abs(c.spin - swap.from) >= 90) over();
      else if (swap.over && Math.abs(c.goal - c.spin) < 14 && Math.abs(c.fan) < 2.5) { c.goal = null; landed(); }
    }
    if (!pulled && !moving) turn = tilt = pull = vTurn = vTilt = vPull = 0;
    draw();
    frame = pulled || moving ? requestAnimationFrame(step) : 0;
  };
  // Takes over from the arrival in the stylesheet, where that is just now. His own badge may still show
  // its back then: it turns on to its front, as it was about to.
  const loosen = () => {
    if (!hang.classList.contains("is-loose")) {
      const angle = (el) => parseFloat(getComputedStyle(el).rotate) || 0;
      const m = new DOMMatrixReadOnly(getComputedStyle(own.turner).transform), now = cards.map((c) => angle(c.el) - 2);
      turn = angle(hang);
      tilt = now[0];
      cards.forEach((c, i) => {
        c.lag = Number(getComputedStyle(c.el).getPropertyValue("--lag"));
        if (c !== own) c.fan = now[i] - tilt * c.lag;
      });
      own.spin = Math.atan2(-m.m13, m.m11) / rad;
      if (own.spin < -90) own.spin += 360;
      own.goal = 0;
      hang.classList.add("is-loose");
    }
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); }
  };
  // The badges of the conferences he went to are not there from the start: the page comes first.
  const deal = () => {
    if (hang.classList.contains("is-dealt")) return;
    hang.classList.add("is-dealt");
    for (const strap of lanyard.querySelectorAll("[data-href]")) strap.setAttribute("href", strap.dataset.href);
  };
  // The side that is pushed goes away from the visitor. Asked while another badge is on its way to the
  // front, that one turns over when it is there.
  const flip = (way) => {
    if (swap) { swap.then = swap.then ? 0 : way; return; }
    if (calm.matches) { Object.assign(top, { spin: (top.half + way) * 180, vSpin: 0, goal: null }); draw(); return; }
    loosen();
    top.goal = nearest(top.goal ?? top.spin) + way * 180;
    vTurn += way * 5;
  };
  const pick = (card) => {
    deal();
    if (swap && swap.card === card) { swap.next = null; return; }
    if (card === top && !swap) { flip(1); return; }
    if (calm.matches) {
      // Less motion was asked for in the middle of a change: that one is done first.
      if (swap) { swap.next = null; if (!swap.over) over(); landed(); }
      swap = { card };
      over(); landed();
      for (const c of cards) Object.assign(c, { fan: c.to, vFan: 0 });
      hang.classList.add("is-loose");
      draw();
      return;
    }
    loosen();
    // Asked for the next one before this one is there: the next one waits until it has landed, or this
    // one goes back if nobody has seen it in front yet.
    if (swap && swap.over) { Object.assign(swap, { next: card, then: 0 }); return; }
    if (swap) {
      const c = swap.card;
      c.to = seat(c); swap = null; c.goal = nearest(c.spin / 2) * 2;
    }
    if (card === top) return;
    // It comes to the front the next time it is edge-on, and lands with its front showing.
    const way = Math.sign(card.slot) || 1, from = nearest(card.spin);
    swap = { card, from, over: false };
    card.goal = -way * 360 * (Math.floor(-way * from / 360) + 1);
    card.to = card.slot + way * 40;
    card.vFan += way * 150;
    vTurn -= way * 5;
  };
  const pickById = (id) => pick(cards.find((c) => c.id === id));

  // Where the pointer is, as an angle about the point the lanyard turns about. That point comes from the
  // layout, so it stays put while the bunch swings.
  const seen = (e) => {
    const box = place.getBoundingClientRect(), [x, y] = getComputedStyle(hang).transformOrigin.split(" ").map(parseFloat);
    const left = box.left + hang.offsetLeft + x, above = box.top + hang.offsetTop + y;
    return { angle: Math.atan2(left - e.clientX, e.clientY - above) / rad, y: e.clientY, side: Math.sign(e.clientX - left) || 1 };
  };
  // The last tap. The second half of a double tap is meant for what the first one brought or turned, not
  // for what has come round under the finger since.
  let tapped = { t: -1000 };
  const wanted = () => (swap ? swap.next || swap.card : top);
  bunch.addEventListener("pointerdown", (e) => {
    if (e.button || !e.isPrimary) return;
    const again = tapped.card === wanted() && e.timeStamp - tapped.t < 600 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < 24;
    // Browsers give a finger's tap to the nearest part that can be clicked. Which badge is meant is
    // where the finger is; links and stickers count on the one in front only, once it hangs still.
    const under = document.elementFromPoint(e.clientX, e.clientY) || e.target;
    const card = again ? tapped.card : cards.find((c) => c.el.contains(under));
    const part = (which) => (!again && card === top && rests() ? e.target.closest(which) : null);
    held = {
      id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, lastT: e.timeStamp, moved: false, again, card,
      busy: Boolean(part("a, .peek, .peek-paws")), pick: part("[data-pick]")?.dataset.pick,
    };
  });
  // From here on it is heard on the whole window: a quick pull that begins near an edge has left the
  // badges with its first step, and the button may be let go anywhere.
  addEventListener("pointermove", (e) => {
    if (!held || e.pointerId !== held.id) return;
    if (!e.buttons && e.pointerType !== "touch") { held = null; return; }
    const at = seen(e);
    if (!held.moved) {
      if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < (e.pointerType === "mouse" ? 6 : 12)) return;
      if (calm.matches) { held = null; return; }
      loosen();
      bunch.setPointerCapture(e.pointerId);
      Object.assign(held, { moved: true, from: at, turn0: turn, pull0: pull });
    }
    held.turn = soft(held.turn0 + at.angle - held.from.angle, 24);
    held.pull = soft(held.pull0 + (at.y - held.from.y) * 0.3, 22);
    // A slow pull only rocks the card, a quick flick (0.9 px a millisecond and more) sends it round.
    const way = e.clientX - held.lastX, speed = Math.abs(way) / Math.max(4, e.timeStamp - held.lastT);
    held.lastX = e.clientX; held.lastT = e.timeStamp;
    if (swap) return;
    top.vSpin += way * 9 * Math.min(1, speed / 0.9) ** 1.5;
    top.goal = null;
  });
  addEventListener("pointerup", (e) => {
    if (!held || e.pointerId !== held.id) return;
    const { moved, busy, again, card, pick: id, x, y } = held;
    held = null;
    if (moved || busy) return;
    if (again && swap) { /* It is on its way already. */ }
    else if (card && card !== top) pick(card);
    else if (id) pickById(id);
    else if (!swap) flip(seen(e).side);
    tapped = { t: e.timeStamp, x, y, card: wanted() };
  });
  addEventListener("pointercancel", (e) => { if (held && e.pointerId === held.id) held = null; });
  // A finger belongs to what it touched first, and that part lets go of it when the bunch takes over: not
  // the end of the pull.
  let pulledAt = 0;
  bunch.addEventListener("lostpointercapture", (e) => {
    if (e.target !== bunch) return;
    held = null; pulledAt = e.timeStamp;
  });
  // The link on a back opens by a tap meant for it, and never by one that turned the badge or by a pull.
  bunch.addEventListener("click", (e) => { if (e.detail && (!rests() || e.timeStamp - tapped.t < 800 || e.timeStamp - pulledAt < 60)) e.preventDefault(); }, true);
  button.addEventListener("click", () => flip(1));
  // All badges: they are dealt onto a table from where the bunch hangs, each as a small copy of its front
  // above its name, and the one that is chosen comes to the front of the hook.
  const table = place.querySelector(".table");
  // The second half of a double click meets what has just come under it: a copy, or a link on the page.
  // So where one has opened or closed the table, nothing is taken for a moment.
  let laid = { t: -1000 };
  const mark = (e) => { if (e.detail) laid = { t: e.timeStamp, x: e.clientX, y: e.clientY }; };
  for (const type of ["pointerdown", "click"]) addEventListener(type, (e) => {
    if (e.timeStamp - laid.t > 600 || Math.hypot(e.clientX - laid.x, e.clientY - laid.y) > 24) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  const lay = (e) => {
    mark(e);
    deal();
    const minis = [...table.querySelectorAll("[data-lay]")].map((part) => {
      const mini = part.querySelector(".mini"), card = cards.find((c) => c.id === part.dataset.lay);
      part.setAttribute("aria-current", String(card === wanted()));
      if (!mini.firstChild) {
        // With the badge's own classes: its colours and places in badge.css count for the copy as well.
        mini.classList.add(...[...card.el.classList].filter((name) => name.startsWith("badge-")));
        mini.append(card.faces[0].cloneNode(true));
        mini.firstChild.inert = false;
        mini.firstChild.removeAttribute("style"); // the light it has while it turns
      }
      return mini;
    });
    table.showModal();
    if (calm.matches) return;
    const from = bunch.getBoundingClientRect();
    minis.forEach((mini, i) => {
      const to = mini.getBoundingClientRect();
      const x = from.left - to.left + (from.width - to.width) / 2, y = from.top - to.top + (from.height - to.height) / 2;
      const start = `translate(${x}px, ${y}px) rotate(${i % 2 ? -14 : 14}deg) scale(${from.width / to.width})`;
      mini.animate(
        [{ transform: start, opacity: 0 }, { opacity: 1, offset: 0.35 }, { transform: "none" }],
        { duration: 520, delay: i * 28, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)", fill: "backwards" },
      );
    });
  };
  bar.querySelector(".badge-all").addEventListener("click", lay);
  table.addEventListener("click", (e) => {
    const id = e.target.closest("[data-lay]")?.dataset.lay;
    if (!id && e.target !== table && !e.target.closest(".table-close")) return;
    mark(e);
    table.close();
    if (id && id !== wanted().id) pickById(id);
    // It is in front already, with its back to the visitor.
    else if (id && !swap && nearest(top.goal ?? top.spin) % 360) flip(1);
  });
  // Poked, the goat ducks and comes back.
  let poked = 0;
  for (const part of hang.querySelectorAll(".peek, .peek-paws")) part.addEventListener("click", () => {
    hang.classList.add("is-poked");
    clearTimeout(poked);
    poked = setTimeout(() => hang.classList.remove("is-poked"), 1100);
  });

  // A mouse that comes in pushes the bunch on in its own direction, once it hangs still, and the badges
  // behind come out a little further, to be picked.
  let near = false, cued = false;
  const spread = () => {
    // Never further than the window: 152 units from the slot to a side of a card, 404 to its foot.
    const box = place.getBoundingClientRect(), x = box.left + box.width / 2, unit = bunch.offsetWidth / 304;
    const room = Math.asin(Math.min(0.5, Math.max(0, (Math.min(x, innerWidth - x) - 6) / unit - 148) / 404)) / rad - 2;
    const share = Math.min(1, room / Math.max(...cards.map((c) => Math.abs(c.open))));
    const much = (cued || near) && share > 0.4 ? share : 0;
    if (much === wide || calm.matches) return;
    wide = much;
    for (const c of cards) if (c !== top && !(swap && (swap.card === c || swap.left === c))) c.to = seat(c);
    loosen();
  };
  // The same while the sentence beside them is about conferences (site.js).
  document.addEventListener("saychange", (e) => { cued = e.detail === "badges"; spread(); });
  const arriving = () => !hang.classList.contains("is-loose") && hang.getAnimations({ subtree: true }).some((a) => a.playState === "running");
  bunch.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse" || e.buttons || calm.matches || arriving()) return;
    const still = !frame;
    near = true;
    spread();
    loosen();
    if (!still) return;
    const { side } = seen(e);
    vTurn = side * 6;
    top.vSpin = side * 60;
  });
  bunch.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    near = false;
    spread();
  });
  place.classList.add("can-pull");
  if (document.readyState === "complete") deal();
  else addEventListener("load", () => setTimeout(deal, 200), { once: true });
})();
