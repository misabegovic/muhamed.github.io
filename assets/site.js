// The header: a Menu toggle on narrow screens, and on every width the header
// slides away while reading down and comes back on the first scroll up.
// Without this script the links stay visible and the header scrolls away.
(() => {
  const top = document.querySelector(".top");
  const toggle = top && top.querySelector(".menu-toggle");

  // Copy buttons: shown only with this script. Beside an email address, for
  // visitors whose device has no mail app to open a mailto link; on the brand
  // kit, for its bios and colours. data-copy-name names long text for screen
  // readers, which would otherwise hear it all read back.
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const label = button.querySelector("[data-copy-label]");
    const idle = label.textContent;
    const status = document.createElement("span");
    status.className = "visually-hidden";
    status.setAttribute("aria-live", "polite");
    button.after(status);
    button.hidden = false;
    button.addEventListener("click", async () => {
      const text = button.dataset.copy;
      const name = button.dataset.copyName || text;
      let done = false;
      try { await navigator.clipboard.writeText(text); done = true; } catch (e) {
        const area = Object.assign(document.createElement("textarea"), { value: text });
        area.setAttribute("readonly", "");
        area.style.cssText = "position:fixed;opacity:0";
        document.body.append(area);
        area.select();
        try { done = document.execCommand("copy"); } catch (e2) {}
        area.remove();
      }
      label.textContent = done ? "Copied" : (button.dataset.copyName ? "Copy failed" : text);
      status.textContent = done ? `Copied ${name}` : `Select and copy ${name}`;
      button.classList.toggle("is-copied", done);
      clearTimeout(button.copyTimer);
      button.copyTimer = setTimeout(() => { label.textContent = idle; button.classList.remove("is-copied"); status.textContent = ""; }, 2500);
    });
  });
  // Colour theme: System follows the device; Light and Dark are remembered on
  // this device. The head's inline script has already set the scheme for
  // this page view; this wires the control and keeps the scheme current.
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  const stored = () => { try { return localStorage.getItem("theme"); } catch (e) { return null; } };
  const applyTheme = (choice) => {
    const forced = choice === "light" || choice === "dark";
    if (forced) root.dataset.theme = choice; else delete root.dataset.theme;
    const dark = forced ? choice === "dark" : systemDark.matches;
    root.dataset.scheme = dark ? "dark" : "light";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#141414" : "#ffffff";
    document.querySelectorAll("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === (forced ? choice : "system"))));
  };
  document.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => {
    const choice = b.dataset.themeSet;
    try { if (choice === "system") localStorage.removeItem("theme"); else localStorage.setItem("theme", choice); } catch (e) {}
    applyTheme(choice);
  }));
  systemDark.addEventListener("change", () => applyTheme(stored()));
  window.addEventListener("storage", (e) => { if (e.key === "theme") applyTheme(e.newValue); });
  applyTheme(stored());

  // In the header the theme control is one button that opens the three
  // choices; a choice, Escape or a click elsewhere closes it, and so does
  // reading on, when the header slides away. In the phone menu the three are
  // a row and the button is hidden.
  const theme = document.querySelector(".theme");
  const themeToggle = theme && theme.querySelector(".theme-toggle");
  if (themeToggle) {
    const themeOpen = () => theme.classList.contains("is-open");
    const setThemeOpen = (open, returnFocus) => {
      theme.classList.toggle("is-open", open);
      themeToggle.setAttribute("aria-expanded", String(open));
      // preventScroll: some browsers move the page to keep the focus clear of the sticky header, and the
      // badge below looked as if it dropped with every click (owner, 2026-12-24).
      if (open) theme.querySelector('[data-theme-set][aria-pressed="true"]').focus({ preventScroll: true });
      else if (returnFocus) themeToggle.focus({ preventScroll: true });
    };
    themeToggle.addEventListener("click", () => setThemeOpen(!themeOpen(), false));
    theme.querySelectorAll("[data-theme-set]").forEach((b) => b.addEventListener("click", () => { if (themeOpen()) setThemeOpen(false, true); }));
    document.addEventListener("click", (e) => { if (themeOpen() && !theme.contains(e.target)) setThemeOpen(false, false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && themeOpen()) setThemeOpen(false, true); });
    theme.addEventListener("focusout", (e) => { if (themeOpen() && e.relatedTarget && !theme.contains(e.relatedTarget)) setThemeOpen(false, false); });
    // The arrow keys go from one choice to the next, and do not scroll the page under it.
    theme.addEventListener("keydown", (e) => {
      const way = { ArrowDown: 1, ArrowUp: -1 }[e.key], all = [...theme.querySelectorAll("[data-theme-set]")], at = all.indexOf(document.activeElement);
      if (!way || !themeOpen() || at < 0) return;
      e.preventDefault();
      all[(at + way + all.length) % all.length].focus({ preventScroll: true });
    });
    new MutationObserver(() => { if (themeOpen() && top.classList.contains("is-hidden")) setThemeOpen(false, false); }).observe(top, { attributeFilter: ["class"] });
  }

  // The stroke under a word further down the page draws itself when the word
  // is reached. Only words that start below the window are held back, so
  // nothing that is already on screen changes; with less motion asked for,
  // or without this script, every stroke is simply there.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const seen = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-drawn");
      seen.unobserve(entry.target);
    }), { threshold: 1 });
    document.querySelectorAll(".section-title mark, .community-title mark, .foot-sign mark").forEach((mark) => {
      if (mark.getBoundingClientRect().top < window.innerHeight) return;
      mark.classList.add("to-draw");
      seen.observe(mark);
    });
  }

  // The sentence under the greeting changes every few seconds (owner, 2026-12-24). The first one comes
  // back after each of the others: it says what he does, and the text further down goes on from it. It
  // waits while a mouse is on it, while it is out of sight, and for good once somebody has tapped it for
  // the next one or has stopped it with the button that a keyboard finds there. Screen readers get all of
  // them as one text. With less motion asked for the first one simply stays.
  const lead = document.querySelector(".hero-lead");
  const says = lead ? [...lead.querySelectorAll(".say")] : [];
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (says.length > 1 && !calm.matches) {
    const all = document.createElement("span");
    all.className = "visually-hidden";
    all.textContent = says.map((say) => say.textContent).join(" ");
    const stop = Object.assign(document.createElement("button"), { type: "button", className: "say-stop", textContent: "Stop the changing sentence" });
    for (const say of says) {
      say.setAttribute("aria-hidden", "true");
      say.replaceChildren(...say.textContent.trim().split(/\s+/).flatMap((text, i) => {
        const word = Object.assign(document.createElement("span"), { className: "say-word", textContent: text });
        word.style.setProperty("--i", i);
        return i ? [" ", word] : [word];
      }));
    }
    lead.replaceChildren(all, ...says, stop);
    lead.classList.add("is-live");

    let at = 0, other = 0, still = false, over = false, inView = true, timer = 0;
    const show = (next) => {
      const from = says[at], to = says[next];
      if (from === to) return;
      const same = from.firstChild.textContent === to.firstChild.textContent;
      for (const say of [from, to]) say.firstChild.classList.toggle("is-same", same);
      // The new one waits below, wherever it was before.
      to.classList.add("is-next");
      void to.offsetWidth;
      to.classList.remove("is-next");
      from.classList.remove("is-on");
      to.classList.add("is-on");
      at = next;
      document.dispatchEvent(new CustomEvent("saychange", { detail: to.dataset.cue }));
    };
    // The next of the others, and after the last one the first.
    const following = () => show(at === says.length - 1 ? 0 : (other = (at || other % (says.length - 1)) + 1));
    const wait = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!over && inView && !document.hidden && !calm.matches) { if (at) show(0); else following(); }
        wait(at ? 4500 : 6500);
      }, ms);
    };
    const hold = (on) => {
      still = on;
      stop.setAttribute("aria-pressed", String(on));
      if (on) clearTimeout(timer); else wait(1500);
    };
    stop.setAttribute("aria-pressed", "false");
    stop.addEventListener("click", (e) => { e.stopPropagation(); hold(!still); });
    lead.addEventListener("click", () => { hold(true); following(); });
    // Quick taps would mark the words that are not to be seen.
    lead.addEventListener("mousedown", (e) => { if (e.detail > 1) e.preventDefault(); });
    lead.addEventListener("pointerenter", (e) => { over = e.pointerType === "mouse"; });
    lead.addEventListener("pointerleave", () => { over = false; });
    if ("IntersectionObserver" in window) new IntersectionObserver((entries) => { inView = entries[entries.length - 1].isIntersecting; }).observe(lead);
    // Whoever comes back to the tab, or looks at it for the first time, gets the full time to read.
    document.addEventListener("visibilitychange", () => { if (!document.hidden && !still) wait(at ? 4500 : 6500); });
    wait(6500);
  }

  // Services: a link to #name opens that offer's row, and every row is open
  // on paper.
  const offers = document.querySelectorAll("details.offer");
  if (offers.length) {
    const openTarget = () => {
      let el = null;
      try { el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
      if (el && el.matches("details.offer")) el.open = true;
    };
    window.addEventListener("hashchange", openTarget);
    window.addEventListener("beforeprint", () => offers.forEach((o) => { o.open = true; }));
    openTarget();
  }

  // Posts and notes: a line across the top of the window that grows as the
  // text is read. Only where the text is longer than a screen and a half.
  const prose = document.querySelector(".post .prose");
  if (prose && prose.offsetHeight > window.innerHeight * 1.5) {
    const bar = document.createElement("div");
    bar.className = "read-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.append(bar);
    let waiting = false;
    const draw = () => {
      waiting = false;
      const box = prose.getBoundingClientRect();
      const start = Math.max(0, box.top + window.scrollY - (top ? top.offsetHeight : 0));
      const end = box.bottom + window.scrollY - window.innerHeight;
      const done = end > start ? (window.scrollY - start) / (end - start) : 0;
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, done))})`;
    };
    const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    draw();
  }

  const panel = document.getElementById("site-menu");
  if (!top || !toggle || !panel) return;

  document.documentElement.classList.add("js");
  toggle.hidden = false;
  const label = toggle.querySelector(".menu-toggle-label");
  const isOpen = () => top.classList.contains("is-open");

  const setOpen = (open, returnFocus) => {
    top.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close" : "Menu";
    document.documentElement.classList.toggle("menu-open", open);
    if (open) panel.querySelector("a").focus({ preventScroll: true });
    else if (returnFocus) toggle.focus({ preventScroll: true });
  };

  toggle.addEventListener("click", () => setOpen(!isOpen(), false));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false, false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && isOpen()) setOpen(false, true); });
  document.addEventListener("click", (e) => { if (isOpen() && !top.contains(e.target)) setOpen(false, false); });
  window.matchMedia("(max-width: 960px)").addEventListener("change", () => { if (isOpen()) setOpen(false, false); });
  // Tabbing out of the open menu closes it, so focus is never on the page hidden behind it.
  top.addEventListener("focusout", (e) => { if (isOpen() && e.relatedTarget && !top.contains(e.relatedTarget)) setOpen(false, false); });

  let last = window.scrollY;
  let queued = false;
  const update = () => {
    queued = false;
    const y = window.scrollY;
    if (!isOpen()) {
      if (y <= top.offsetHeight || y < last) top.classList.remove("is-hidden");
      else if (y > last) top.classList.add("is-hidden");
    }
    last = y;
  };
  window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  top.addEventListener("focusin", () => top.classList.remove("is-hidden"));
})();
