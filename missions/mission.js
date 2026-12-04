// Базовый контракт сюжетной миссии. Конкретные миссии реализуют эти методы.
export class Mission {
  constructor({ id, dialogue = null, onObjective = () => {}, onComplete = () => {}, onFail = () => {} } = {}) {
    this.id = id || "unknown";
    this.dialogue = dialogue;
    this.onObjective = onObjective;
    this.onComplete = onComplete;
    this.onFail = onFail;
    this._done = false;
    this._failed = false;
    this._loaded = false;
    this._scene = null;
    this._triggers = [];
  }

  load(scene, state = {}) {
    if (this._loaded) return;
    this._scene = scene;
    this._state = state;
    this._loaded = true;
  }

  update(_dt, _state) {}

  onEvent(_name, _payload = {}) {}

  setObjective(text, id = null) {
    this.onObjective({ id, text });
  }

  complete(payload = {}) {
    if (this._done || this._failed) return;
    this._done = true;
    this.onComplete(payload);
  }

  fail(reason = "Операция провалена.") {
    if (this._done || this._failed) return;
    this._failed = true;
    this.onFail(reason);
  }

  isComplete() { return this._done; }
  isFailed() { return this._failed; }

  unload() {
    for (const trigger of this._triggers) trigger.dispose?.();
    this._triggers.length = 0;
    this._scene = null;
    this._state = null;
    this._loaded = false;
  }
}
