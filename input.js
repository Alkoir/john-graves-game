// Единый ввод: независимые сенсорные зоны и мышь с pointer lock.
const WEAPON_ORDER=["luger","detective","colt1911","handcannon","sawn_off","hunting_shotgun","stubby_pump","stock_pump","sterling","uzi","vector","ump","semi_auto_rifle","aug","ak","m4"];
export class GameInput{
 constructor({onMove=()=>{},onLook=()=>{},onFire=()=>{},onAim=()=>{},onReload=()=>{},onUse=()=>{},onSlot=()=>{},onJump=()=>{},onCrouch=()=>{},onPause=()=>{}}={}){
  this.cb={onMove,onLook,onFire,onAim,onReload,onUse,onSlot,onJump,onCrouch,onPause};
  this.keys={};this.move={x:0,y:0};this.lookPointer=null;this.stickPointer=null;this.slotIndex=0;this.bind();
 }
 bind(){
  const c=this.cb,fire=document.getElementById("fireBtn"),aim=document.getElementById("aimBtn"),reload=document.getElementById("reloadBtn"),use=document.getElementById("useBtn"),stick=document.getElementById("stickZone"),look=document.getElementById("lookZone"),scene=document.getElementById("scene");
  fire?.addEventListener("pointerdown",e=>{e.preventDefault();fire.setPointerCapture(e.pointerId);c.onFire(true);});
  const fireUp=()=>c.onFire(false);fire?.addEventListener("pointerup",fireUp);fire?.addEventListener("pointercancel",fireUp);fire?.addEventListener("lostpointercapture",fireUp);
  aim?.addEventListener("click",()=>c.onAim());
  reload?.addEventListener("click",()=>c.onReload());use?.addEventListener("click",()=>c.onUse());
  const selectIndex=index=>{this.slotIndex=(index+WEAPON_ORDER.length)%WEAPON_ORDER.length;c.onSlot(WEAPON_ORDER[this.slotIndex]);};
  document.querySelectorAll("[data-slot]").forEach(b=>b.addEventListener("click",e=>{if(this.slotSwiped){e.preventDefault();this.slotSwiped=false;return;}const index=WEAPON_ORDER.indexOf(b.dataset.slot);if(index>=0)selectIndex(index);}));

  const rail=document.querySelector(".weapon-slots");
  if(rail){rail.addEventListener("pointerdown",e=>{this.slotStartX=e.clientX;this.slotPointer=e.pointerId;this.slotSwiped=false;rail.setPointerCapture(e.pointerId);});rail.addEventListener("pointerup",e=>{if(e.pointerId!==this.slotPointer)return;const dx=e.clientX-this.slotStartX;if(Math.abs(dx)>24){this.slotSwiped=true;this.slotIndex=(this.slotIndex+(dx<0?1:WEAPON_ORDER.length-1))%WEAPON_ORDER.length;c.onSlot(WEAPON_ORDER[this.slotIndex]);}this.slotPointer=null;});}
  document.getElementById("jumpBtn")?.addEventListener("click",()=>c.onJump());
  document.getElementById("crouchBtn")?.addEventListener("pointerdown",e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);c.onCrouch(true);});
  const crouchUp=()=>c.onCrouch(false);document.getElementById("crouchBtn")?.addEventListener("pointerup",crouchUp);document.getElementById("crouchBtn")?.addEventListener("pointercancel",crouchUp);document.getElementById("crouchBtn")?.addEventListener("lostpointercapture",crouchUp);document.getElementById("pauseGameBtn")?.addEventListener("click",()=>c.onPause());
  if(stick){
   stick.style.touchAction="none";
   stick.addEventListener("pointerdown",e=>{if(this.stickPointer!==null)return;this.stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);this.moveStick(e,stick);});
   stick.addEventListener("pointermove",e=>{if(e.pointerId===this.stickPointer)this.moveStick(e,stick);});
   const reset=e=>{if(e.pointerId===this.stickPointer){this.stickPointer=null;this.move={x:0,y:0};this.paintStick(0,0);c.onMove(0,0);}};
   stick.addEventListener("pointerup",reset);stick.addEventListener("pointercancel",reset);stick.addEventListener("lostpointercapture",reset);
  }
  if(look){
   look.style.touchAction="none";
   look.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"||this.lookPointer!==null)return;this.lookPointer=e.pointerId;this.lastX=e.clientX;this.lastY=e.clientY;look.setPointerCapture(e.pointerId);e.preventDefault();});
   look.addEventListener("pointermove",e=>{if(e.pointerId===this.lookPointer){c.onLook(e.clientX-this.lastX,e.clientY-this.lastY);this.lastX=e.clientX;this.lastY=e.clientY;e.preventDefault();}});
   const end=e=>{if(e.pointerId===this.lookPointer)this.lookPointer=null;};look.addEventListener("pointerup",end);look.addEventListener("pointercancel",end);look.addEventListener("lostpointercapture",end);
  }
  window.addEventListener("keydown",e=>{
   if(e.target.closest?.("input,select,textarea,button")&&e.code!=="Escape")return;
   if(!this.keys[e.code]&&e.code==="Space")c.onJump();
   this.keys[e.code]=true;
   if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code))e.preventDefault();
   if(e.code==="KeyR")c.onReload();if(e.code==="KeyE")c.onUse();
   if(/^Digit[0-9]$/.test(e.code)){const digit=Number(e.code.slice(5));const index=digit===0?9:digit-1;if(WEAPON_ORDER[index])selectIndex(index);}if(e.code==="BracketRight"||e.code==="BracketLeft")selectIndex(this.slotIndex+(e.code==="BracketRight"?1:-1));
   if(e.code==="KeyC")c.onCrouch(true);if(e.code==="Escape")c.onPause();
  });
  window.addEventListener("keyup",e=>{this.keys[e.code]=false;if(e.code==="KeyC")c.onCrouch(false);});
  // Listen at document capture phase: HUD overlays and canvas wrappers can otherwise
  // intercept the wheel before the scene element receives it.
  document.addEventListener("wheel",e=>{
   if(e.target.closest?.("button,input,select,textarea,[data-no-weapon-wheel]"))return;
   const locked=document.pointerLockElement===scene;
   const rect=scene?.getBoundingClientRect();
   const overScene=!!rect&&e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom;
   if(!locked&&!overScene)return;
   if(Math.abs(e.deltaY)<1)return;
   e.preventDefault();selectIndex(this.slotIndex+(e.deltaY>0?1:-1));
  },{passive:false,capture:true});
  scene?.addEventListener("click",e=>{if(e.target.closest("button"))return;if(matchMedia("(pointer:fine)").matches&&scene.requestPointerLock&&!document.pointerLockElement)scene.requestPointerLock();});

  document.addEventListener("mousemove",e=>{if(document.pointerLockElement===scene)c.onLook(Math.max(-120,Math.min(120,e.movementX)),Math.max(-120,Math.min(120,e.movementY)));});
  document.addEventListener("pointerlockchange",()=>{if(document.pointerLockElement!==scene)this.releaseAll();});
  window.addEventListener("mousedown",e=>{if(document.pointerLockElement!==scene)return;if(e.button===0&&e.target.closest("#scene"))c.onFire(true);if(e.button===2&&e.target.closest("#scene"))c.onAim(true);});
  window.addEventListener("mouseup",e=>{if(e.button===0)c.onFire(false);if(e.button===2)c.onAim(false);});
  window.addEventListener("blur",()=>this.releaseAll());
  document.addEventListener("contextmenu",e=>{if(e.target.closest("#scene"))e.preventDefault();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)this.releaseAll();});
 }
 releaseAll(){this.keys={};this.move={x:0,y:0};this.stickPointer=null;this.lookPointer=null;this.paintStick(0,0);this.cb.onMove(0,0);this.cb.onFire(false);this.cb.onAim(false);this.cb.onCrouch(false);}
 moveStick(e,el){
  const r=el.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,max=Math.min(48,r.width*.32),len=Math.hypot(dx,dy),scale=len>max?max/len:1,x=dx*scale,y=dy*scale,dead=10;
  this.move={x:Math.abs(x)<dead?0:x/max,y:Math.abs(y)<dead?0:-y/max};this.paintStick(x,y);this.cb.onMove(this.move.x,this.move.y);
 }
 paintStick(x,y){const k=document.getElementById("stickKnob");if(k)k.style.transform="translate("+x+"px,"+y+"px)";}
 get sprinting(){return !!(this.keys.ShiftLeft||this.keys.ShiftRight);}
 get crouching(){return !!this.keys.KeyC;}
 get movement(){const k=this.keys;return{x:(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+this.move.x,y:(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+this.move.y};}
}