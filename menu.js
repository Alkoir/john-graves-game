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
  let launchPending = false, disposed = false, selectedMode = "story";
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
    const drift = reducedMotion ? 0 : Math.sin(now * .00009) * Math.min(13, width * .014);
    // Low-cost layered industrial skyline: silhouettes, rooflines, chimneys and sparse warm windows.
    ctx.save();
    ctx.translate(drift * .35, 0);
    const horizon = height * .72;
    const far = [[-.04,.31,.16],[.12,.22,.11],[.25,.28,.18],[.47,.19,.13],[.62,.25,.17],[.82,.2,.2],[1.02,.3,.15]];
    far.forEach(([x,w,h],i)=>{
      const bx=x*width, bw=w*width, bh=h*height;
      ctx.fillStyle=i%2?"rgba(20,29,27,.58)":"rgba(16,24,23,.7)";
      ctx.fillRect(bx,horizon-bh,bw,bh);
      ctx.fillStyle="rgba(93,111,101,.12)";
      ctx.fillRect(bx,horizon-bh,bw,2);
      if(i===1||i===4||i===6){
        ctx.fillStyle="rgba(14,21,20,.8)";
        ctx.fillRect(bx+bw*.68,horizon-bh-height*.12,bw*.09,height*.12);
        ctx.fillRect(bx+bw*.72,horizon-bh-height*.19,bw*.025,height*.07);
      }
      ctx.fillStyle="rgba(207,151,83,.24)";
      for(let wx=bx+10;wx<bx+bw-8;wx+=Math.max(17,bw*.17)){
        ctx.fillRect(wx,horizon-bh*.56,3,5);
      }
    });
    ctx.fillStyle="rgba(9,15,14,.78)";
    ctx.fillRect(0,horizon,width,height-horizon);
    ctx.strokeStyle="rgba(123,143,129,.17)";
    ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,horizon);ctx.lineTo(width,horizon);ctx.stroke();
    // Two soft practical light pools keep the background from reading as a flat black sheet.
    const pool=ctx.createRadialGradient(width*.72+drift,horizon*.9,0,width*.72+drift,horizon*.9,Math.max(width,height)*.34);
    pool.addColorStop(0,"rgba(188,133,73,.12)");pool.addColorStop(1,"rgba(188,133,73,0)");
    ctx.fillStyle=pool;ctx.fillRect(0,0,width,height);
    ctx.restore();
    if (!reducedMotion) {
      const haze = ctx.createRadialGradient(width*.58+drift,height*.43,0,width*.58+drift,height*.43,Math.max(width,height)*.62);
      haze.addColorStop(0,"rgba(95,143,134,.11)");
      haze.addColorStop(1,"rgba(95,143,134,0)");
      ctx.fillStyle=haze;ctx.fillRect(0,0,width,height);
      ctx.fillStyle="rgba(190,184,160,.5)";
      for(const p of particles){
        p.y-=p.v*dt*60;p.x+=p.drift*dt*60;
        if(p.y<-4){p.y=height+4;p.x=Math.random()*width;}
        if(p.x<-4)p.x=width+4;if(p.x>width+4)p.x=-4;
        ctx.globalAlpha=p.a;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;
    }
    raf=window.requestAnimationFrame(draw);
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
    if (slogan) slogan.textContent = "Война закончилась. Некоторые приказы пережили её.";
    updatePrimaryAction();
  }
  function updatePrimaryAction() {
    const button = document.getElementById("startBtn");
    const label = button && button.querySelector("span");
    const status = document.getElementById("menuModeStatus");
    const copy = {
      story: ["ОТКРЫТЬ СЮЖЕТ", "РЕЖИМ: СЮЖЕТ · ОПЕРАЦИЯ 01"],
      continue: ["ПРОДОЛЖИТЬ", "РЕЖИМ: ПРОДОЛЖЕНИЕ · СОХРАНЕНИЕ"],
      bots: ["НАСТРОИТЬ БОЙ", "РЕЖИМ: DEATHMATCH · НАСТРОЙКА МАТЧА"]
    }[selectedMode] || ["ОТКРЫТЬ СЮЖЕТ", "РЕЖИМ: СЮЖЕТ · ОПЕРАЦИЯ 01"];
    if(label) label.textContent=copy[0];
    if(status) status.textContent=copy[1];
    root.querySelectorAll(".menu-choice[data-menu-action]").forEach(item=>{
      item.classList.toggle("selected",item.dataset.menuAction===selectedMode);
    });
  }
  function openPage(action) {
    root.classList.add("is-subpage");
    window.dispatchEvent(new CustomEvent("deadangle-menu-action",{detail:action}));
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
    const button=event.target instanceof Element?event.target.closest("button[data-menu-action],#startBtn,#menuMute"):null;
    if(!button||!root.contains(button)||button.disabled)return;
    if(button.id==="menuMute"){
      startSound();window.dispatchEvent(new Event("deadangle-audio-unlock"));muted=!muted;updateMute();clickSound();return;
    }
    startSound();window.dispatchEvent(new Event("deadangle-audio-unlock"));clickSound();
    if(button.id==="startBtn"){
      if(selectedMode==="continue"){launch("continue");return;}
      if(selectedMode==="bots"){openPage("bots");return;}
      openPage("story");return;
    }
    const action=button.dataset.menuAction;
    if(!action)return;
    if(action==="newgame"){launch("story");return;}
    if(action==="startbots"){launch("bots");return;}
    if(action==="back"){root.classList.remove("is-subpage");selectedMode="story";updatePrimaryAction();window.dispatchEvent(new CustomEvent("deadangle-menu-action",{detail:"back"}));return;}
    if(action==="story"||action==="continue"||action==="bots"){
      selectedMode=action;updatePrimaryAction();return;
    }
    openPage(action);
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
    selectedMode = "story"; updatePrimaryAction();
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