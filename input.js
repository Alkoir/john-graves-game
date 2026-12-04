// Единый ввод: клавиатура/мышь и независимые сенсорные pointer-зоны.
export class GameInput{
 constructor({onMove=()=>{},onLook=()=>{},onFire=()=>{},onAim=()=>{},onReload=()=>{},onUse=()=>{},onSlot=()=>{},onJump=()=>{},onPause=()=>{}}={}){
  this.cb={onMove,onLook,onFire,onAim,onReload,onUse,onSlot,onJump,onPause};this.keys={};this.move={x:0,y:0};this.pointer=null;this.stick=null;this.slotIndex=1;this.bind();
 }
 bind(){
  const c=this.cb,fire=document.getElementById("fireBtn"),aim=document.getElementById("aimBtn"),reload=document.getElementById("reloadBtn"),use=document.getElementById("useBtn"),stick=document.getElementById("stickZone"),look=document.getElementById("lookZone");
  fire?.addEventListener("pointerdown",e=>{e.preventDefault();fire.setPointerCapture(e.pointerId);c.onFire(true);});fire?.addEventListener("pointerup",()=>c.onFire(false));fire?.addEventListener("pointercancel",()=>c.onFire(false));
  aim?.addEventListener("click",()=>c.onAim());reload?.addEventListener("click",()=>c.onReload());use?.addEventListener("click",()=>c.onUse());
  document.querySelectorAll("[data-slot]").forEach(b=>b.addEventListener("click",()=>{this.slotIndex=["pistol","rifle","shotgun"].indexOf(b.dataset.slot);c.onSlot(b.dataset.slot);}));const slotRail=document.querySelector(".weapon-slots");if(slotRail){slotRail.addEventListener("pointerdown",e=>{this.slotStartX=e.clientX;});slotRail.addEventListener("pointerup",e=>{const dx=e.clientX-this.slotStartX;if(Math.abs(dx)>22){this.slotIndex=(this.slotIndex+(dx<0?1:2))%3;c.onSlot(["pistol","rifle","shotgun"][this.slotIndex]);}});}
  document.getElementById("jumpBtn")?.addEventListener("click",()=>c.onJump());document.getElementById("pauseGameBtn")?.addEventListener("click",()=>c.onPause());
  if(stick){stick.style.touchAction="none";stick.addEventListener("pointerdown",e=>{this.stick=e.pointerId;stick.setPointerCapture(e.pointerId);this.moveStick(e,stick);});stick.addEventListener("pointermove",e=>{if(e.pointerId===this.stick)this.moveStick(e,stick);});const reset=e=>{if(e.pointerId===this.stick){this.stick=null;this.move={x:0,y:0};this.paintStick(0,0);c.onMove(0,0);}};stick.addEventListener("pointerup",reset);stick.addEventListener("pointercancel",reset);}
  if(look){look.style.touchAction="none";look.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"){this.pointer=e.pointerId;this.lastX=e.clientX;this.lastY=e.clientY;this.startX=e.clientX;this.startY=e.clientY;look.setPointerCapture(e.pointerId);e.preventDefault();}});look.addEventListener("pointermove",e=>{if(e.pointerId===this.pointer){c.onLook(e.clientX-this.lastX,e.clientY-this.lastY);this.lastX=e.clientX;this.lastY=e.clientY;e.preventDefault();}});const end=e=>{if(e.pointerId===this.pointer)this.pointer=null;};look.addEventListener("pointerup",end);look.addEventListener("pointercancel",end);}
  window.addEventListener("keydown",e=>{this.keys[e.code]=true;if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();if(e.code==="KeyR")c.onReload();if(e.code==="KeyC")c.onAim();if(e.code==="KeyE")c.onUse();if(e.code==="Digit1")c.onSlot("pistol");if(e.code==="Digit2")c.onSlot("rifle");if(e.code==="Digit3")c.onSlot("shotgun");if(e.code==="Space")c.onJump();if(e.code==="Escape")c.onPause();if(e.code==="MouseRight")c.onAim(true);});
  window.addEventListener("keyup",e=>{this.keys[e.code]=false;});
  const scene=document.getElementById("scene");scene?.addEventListener("click",()=>{if(matchMedia("(pointer:fine)").matches&&scene.requestPointerLock&&!document.pointerLockElement)scene.requestPointerLock();});
  document.addEventListener("mousemove",e=>{if(document.pointerLockElement===scene)c.onLook(e.movementX,e.movementY);});
  window.addEventListener("mousedown",e=>{if(e.button===0&&e.target.closest("#scene"))c.onFire(true);if(e.button===2)c.onAim(true);});
  window.addEventListener("mouseup",e=>{if(e.button===0)c.onFire(false);if(e.button===2)c.onAim(false);});
  window.addEventListener("contextmenu",e=>{if(e.target.closest("#scene"))e.preventDefault();});
  let drag=false,last=0;window.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.target.closest("#scene")){drag=true;last=e.clientX;}});window.addEventListener("pointermove",e=>{if(drag&&e.pointerType==="mouse"){c.onLook(last-e.clientX,0);last=e.clientX;}});window.addEventListener("pointerup",()=>drag=false);
  document.addEventListener("visibilitychange",()=>{if(document.hidden){this.keys={};this.move={x:0,y:0};c.onMove(0,0);c.onFire(false);}});
 }
 moveStick(e,el){const r=el.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=58,len=Math.hypot(dx,dy),scale=len>max?max/len:1,x=dx*scale,y=dy*scale;const dead=9;this.move={x:Math.abs(x)<dead?0:x/max,y:Math.abs(y)<dead?0:-y/max};this.paintStick(x,y);this.cb.onMove(this.move.x,this.move.y);}
 paintStick(x,y){const k=document.getElementById("stickKnob");if(k)k.style.transform="translate("+x+"px,"+y+"px)";}
 get sprinting(){return !!(this.keys.ShiftLeft||this.keys.ShiftRight);}
 get movement(){const k=this.keys;return{x:(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+this.move.x,y:(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+this.move.y};}
}
