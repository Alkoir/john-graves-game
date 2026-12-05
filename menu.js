(() => {
  "use strict";
  const root = document.getElementById("startScreen");
  if (!root || root.dataset.menuBound === "1") return;
  root.dataset.menuBound = "1";
  const canvas = document.getElementById("menuAtmosphere");
  const ctx = canvas && canvas.getContext("2d", { alpha: true });
  const muteButton = document.getElementById("menuMute");
  const slogan = document.getElementById("menuSlogan");
  const dateNode = document.getElementById("archiveDate");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const particles = [];
  let raf = 0, width = 0, height = 0, dpr = 1, lastTime = 0;
  let audio = null, muted = localStorage.getItem("deadAngleMuted") === "1";
  let launchPending = false, disposed = false;
  window.deadAngleMuted = muted;

  function resize() {
    if (!canvas || !ctx) return;
    const rect = root.getBoundingClientRect();
    width = Math.max(1, rect.width); height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px"; canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    particles.length = 0;
    const count = Math.min(38, Math.max(16, Math.round(width * height / 19000)));
    for (let i = 0; i < count; i++) particles.push({
      x: Math.random() * width, y: Math.random() * height,
      r: .35 + Math.random() * 1.2, v: .08 + Math.random() * .24,
      drift: (Math.random() - .5) * .13, a: .08 + Math.random() * .25
    });
  }
  function draw(now) {
    raf = 0;
    if (disposed || document.hidden || !ctx) return;
    const dt = Math.min(.04, lastTime ? (now - lastTime) / 1000 : .016);
    lastTime = now;
    ctx.clearRect(0, 0, width, height);
    if (!reducedMotion) {
      const drift = Math.sin(now * .00012) * Math.min(10, width * .012);
      const haze = ctx.createRadialGradient(width * .68 + drift, height * .43, 0, width * .68 + drift, height * .43, Math.max(width, height) * .62);
      haze.addColorStop(0, "rgba(95,143,134,.09)");
      haze.addColorStop(1, "rgba(95,143,134,0)");
      ctx.fillStyle = haze; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "rgba(190,184,160,.5)";
      for (const p of particles) {
        p.y -= p.v * dt * 60; p.x += p.drift * dt * 60;
        if (p.y < -4) { p.y = height + 4; p.x = Math.random() * width; }
        if (p.x < -4) p.x = width + 4;
        if (p.x > width + 4) p.x = -4;
        ctx.globalAlpha = p.a;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = "rgba(95,143,134,.035)";
      ctx.fillRect(0, 0, width, height);
    }

  }
  function startLoop() {
    if (disposed || document.hidden || raf) return;
    lastTime = 0; draw(performance.now());
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; lastTime = 0;
  }
  function createNoise(context, seconds, filterType, frequency, volume) {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * .45;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer; source.loop = true;
    filter.type = filterType; filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.connect(filter); filter.connect(gain); gain.connect(context.master);
    source.start();
    context.nodes.push(source, filter, gain);
    return gain;
  }
  function startSound() {
    if (audio) { if (audio.context.state === "suspended") audio.context.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const context = new AC();
      const master = context.createGain();
      master.gain.value = muted ? 0 : .72;
      master.connect(context.destination);
      audio = { context, master, nodes: [] };
      context.master = master;
      context.nodes = audio.nodes;
      createNoise(context, 2.2, "lowpass", 430, .075);
      const train = context.createOscillator();
      const trainFilter = context.createBiquadFilter();
      const trainGain = context.createGain();
      train.type = "triangle"; train.frequency.value = 43;
      trainFilter.type = "lowpass"; trainFilter.frequency.value = 105;
      trainGain.gain.value = .025;
      train.connect(trainFilter); trainFilter.connect(trainGain); trainGain.connect(master); train.start();
      audio.nodes.push(train, trainFilter, trainGain);
      const radioNoise = createNoise(context, 3.1, "bandpass", 1650, .018);
      radioNoise.gain.value = .014;
      const pulseBuffer = context.createBuffer(1, context.sampleRate * 8, context.sampleRate);
      const pulseData = pulseBuffer.getChannelData(0);
      const pulses = [[.45,.09],[.68,.09],[.91,.09],[1.45,.28],[1.86,.09],[2.1,.28],[3.05,.09],[3.28,.09],[3.51,.28],[4.2,.09],[4.44,.28],[5.1,.09],[5.34,.09],[5.57,.09],[6.2,.28]];
      for (const pulse of pulses) {
        const start = Math.floor(pulse[0] * context.sampleRate);
        const end = Math.min(pulseData.length, start + Math.floor(pulse[1] * context.sampleRate));
        for (let i = start; i < end; i++) {
          const edge = Math.min(1, (i - start) / 120, (end - i) / 160);
          pulseData[i] = Math.sin(2 * Math.PI * 760 * i / context.sampleRate) * Math.max(0, edge) * .23;
        }
      }
      const morse = context.createBufferSource();
      const radioFilter = context.createBiquadFilter();
      const radioGain = context.createGain();
      morse.buffer = pulseBuffer; morse.loop = true;
      radioFilter.type = "bandpass"; radioFilter.frequency.value = 1050; radioFilter.Q.value = 1.4;
      radioGain.gain.value = .18;
      morse.connect(radioFilter); radioFilter.connect(radioGain); radioGain.connect(master); morse.start();
      audio.nodes.push(morse, radioFilter, radioGain);
    } catch (error) {
      console.warn("[JOHN GRAVES] Звук меню недоступен:", error);
      audio = null;
    }
  }
  function clickSound() {
    if (!audio || muted) return;
    const c = audio.context, now = c.currentTime;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = "square"; osc.frequency.setValueAtTime(1150, now);
    osc.frequency.exponentialRampToValueAtTime(530, now + .035);
    gain.gain.setValueAtTime(.045, now); gain.gain.exponentialRampToValueAtTime(.001, now + .045);
    osc.connect(gain); gain.connect(audio.master); osc.start(now); osc.stop(now + .05);
  }
  function updateMute() {
    window.deadAngleMuted = muted;
    localStorage.setItem("deadAngleMuted", muted ? "1" : "0");
    if (audio) audio.master.gain.setTargetAtTime(muted ? 0 : .72, audio.context.currentTime, .04);
    muteButton.setAttribute("aria-pressed", muted ? "true" : "false");
    muteButton.setAttribute("aria-label", muted ? "Включить звук меню" : "Выключить звук меню");
    muteButton.querySelector(".mute-icon").textContent = muted ? "×" : "♫";
    muteButton.querySelector(".mute-label").textContent = muted ? "ЗВУК ВЫКЛ" : "ЗВУК ВКЛ";
    window.dispatchEvent(new CustomEvent("deadangle-mute", { detail: { muted } }));
  }
  function printText(node, text, delay) {
    if (!node || reducedMotion) { if (node) node.textContent = text; return; }
    node.textContent = "";
    let i = 0;
    const tick = () => {
      if (disposed || !node.isConnected) return;
      node.textContent = text.slice(0, i++);
      if (i <= text.length) window.setTimeout(tick, delay);
    };
    window.setTimeout(tick, 500);
  }
  function enterMenu() {
    root.classList.add("menu-entered");
    const dateText = "04 MAR 1919";
    printText(dateNode, dateText, 45);
    printText(slogan, "Война закончилась. Некоторые приказы пережили её.", 24);
  }
  function launch(mode="story") {
    if (launchPending) return;
    launchPending = true;
    startSound(); clickSound();
    root.classList.add("launching");
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("deadangle-start",{detail:{mode}}));
      stopLoop();
      if (audio) {
        audio.master.gain.setTargetAtTime(0, audio.context.currentTime, .12);
        window.setTimeout(() => {
          if (audio) { for (const node of audio.nodes) { try { node.stop && node.stop(); } catch (_) {} } }
        }, 500);
      }
    }, reducedMotion ? 80 : 680);
  }
  function onClick(event) {
    const button = event.target instanceof Element ? event.target.closest("button[data-menu-action],#startBtn,#menuMute") : null;
    if (!button || !root.contains(button) || button.disabled) return;
    if (button.id === "menuMute") {
      startSound(); window.dispatchEvent(new Event("deadangle-audio-unlock")); muted = !muted; updateMute(); clickSound(); return;
    }
    startSound();
    window.dispatchEvent(new Event("deadangle-audio-unlock"));
    if (button.id === "startBtn") { launch(); return; }
    clickSound();
    const action = button.dataset.menuAction;
    if (!action) return;
    if (action === "newgame") { launch("story"); return; }
    if (action === "startbots") { launch("bots"); return; }
    if (action === "back") root.classList.remove("is-subpage");
    else root.classList.add("is-subpage");
    window.dispatchEvent(new CustomEvent("deadangle-menu-action", { detail: action }));
  }
  let lastHoverSound = 0, lastPointerAt = 0;
  function onPointerDown() { lastPointerAt = performance.now(); }
  function onFocusIn(event) {
    if (event.target instanceof Element && event.target.matches(".menu-choice,.menu-utilities button,.menu-deploy,.menu-mute") && performance.now() - lastPointerAt > 250) clickSound();
  }
  function onPointerOver(event) {
    const button = event.target instanceof Element ? event.target.closest(".menu-choice, .menu-utilities button") : null;
    if (button && root.contains(button) && !button.disabled && !(event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) {
      const now = performance.now(); if (now - lastHoverSound > 90) { clickSound(); lastHoverSound = now; }
    }
  }
  function onKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      const active = document.activeElement;
      if (active && root.contains(active) && active.matches(".menu-choice,.menu-utilities button,.menu-deploy,.menu-mute")) { startSound(); window.dispatchEvent(new Event("deadangle-audio-unlock")); }
    }
  }
  function onVisibility() {
    if (document.hidden) { stopLoop(); if (audio) audio.context.suspend(); }
    else { startLoop(); if (audio) audio.context.resume(); }
  }
  window.addEventListener("deadangle-return-menu", () => {
    launchPending = false;
    root.classList.remove("launching", "is-subpage");
    root.style.display = "flex";
    root.style.visibility = "visible";
    root.style.opacity = "1";
    root.style.pointerEvents = "auto";
    startLoop();
    if (audio && audio.context.state === "suspended") audio.context.resume();
  });
  root.addEventListener("click", onClick);
  root.addEventListener("pointerover", onPointerOver);
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", () => { disposed = true; stopLoop(); }, { once: true });
  resize(); updateMute(); enterMenu(); startLoop();
})();