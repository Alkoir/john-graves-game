// Общая очередь диалогов. Время обновляется игровым тиком, без setTimeout и гонок async.
export class DialogueSystem {
  constructor({ showSubtitle, hideSubtitle, playSfx = () => {}, charsPerSecond = 28, minDuration = 2.2, maxDuration = 6.5 } = {}) {
    this.showSubtitle = showSubtitle || ((speaker, text) => {
      const node = document.getElementById("subtitle");
      if (!node) return;
      node.innerHTML = "<small></small><p></p>";
      node.querySelector("small").textContent = speaker || "";
      node.querySelector("p").textContent = "— " + (text || "");
      node.classList.add("visible");
    });
    this.hideSubtitle = hideSubtitle || (() => {
      const node = document.getElementById("subtitle");
      if (node) node.classList.remove("visible");
    });
    this.playSfx = playSfx;
    this.charsPerSecond = charsPerSecond;
    this.minDuration = minDuration;
    this.maxDuration = maxDuration;
    this.queue = [];
    this.current = null;
    this.remaining = 0;
    this.paused = false;
    this.onLineEnd = null;
  }

  get busy() { return !!this.current || this.queue.length > 0; }

  play(script, { replace = false, onComplete = null } = {}) {
    if (!Array.isArray(script)) script = [script];
    if (replace) this.clear();
    this.queue.push(...script.filter(Boolean));
    if (onComplete) this.onLineEnd = onComplete;
    this._next();
  }

  _next() {
    if (this.current || this.paused) return;
    while (this.queue.length) {
      const line = this.queue.shift();
      if (typeof line.condition === "function" && !line.condition()) continue;
      this.current = line;
      const duration = line.duration ?? Math.min(this.maxDuration, Math.max(this.minDuration, (String(line.text || "").length / this.charsPerSecond) + .7));
      this.remaining = Math.max(.1, duration);
      this.showSubtitle(line.speaker || "", line.text || "");
      if (line.sfx) this.playSfx(line.sfx);
      return;
    }
    this.hideSubtitle();
    if (this.onLineEnd) {
      const callback = this.onLineEnd;
      this.onLineEnd = null;
      callback();
    }
  }

  update(dt) {
    if (this.paused || !this.current) return;
    this.remaining -= Math.max(0, dt);
    if (this.remaining <= 0) {
      this.current = null;
      this._next();
    }
  }

  pause(value = true) { this.paused = !!value; }

  advance() {
    if (!this.current) return false;
    this.current = null;
    this.remaining = 0;
    this._next();
    return true;
  }

  clear() {
    this.queue.length = 0;
    this.current = null;
    this.remaining = 0;
    this.onLineEnd = null;
    this.hideSubtitle();
  }

  dispose() { this.clear(); }
}
