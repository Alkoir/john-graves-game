// HUD: читаемые показатели и крупные сенсорные цели.
export class GameHUD{
 constructor(){this.root=document.getElementById("game");this.hitTimer=0;this.ensure();this.setHealth(100,50);}
 ensure(){
  if(!document.getElementById("combatStatus")){
   const el=document.createElement("div");el.id="combatStatus";
   el.innerHTML='<div class="status-bars"><span>ЗДОРОВЬЕ <b id="hpValue">100</b></span><i><b id="hpBar"></b></i><span>БРОНЯ <b id="armorValue">50</b></span><i><b id="armorBar"></b></i></div><div class="weapon-slots" aria-label="Выбор оружия"><button data-slot="pistol" aria-label="Пистолет">1</button><button data-slot="rifle" class="selected" aria-label="Винтовка">2</button><button data-slot="shotgun" aria-label="Дробовик">3</button></div><button id="pauseGameBtn" aria-label="Пауза">Ⅱ</button><button id="muteGameBtn" aria-label="Звук">♫</button>';
   this.root.appendChild(el);
  }
  if(!document.getElementById("hitmarker")){const h=document.createElement("div");h.id="hitmarker";h.textContent="×";this.root.appendChild(h);}
  const ammo=document.getElementById("ammo");
  if(ammo&&!document.getElementById("weaponName")){const n=document.createElement("span");n.id="weaponName";ammo.prepend(n);}
  const fire=document.getElementById("fireBtn");if(fire)fire.textContent="ОГОНЬ";
  const aim=document.getElementById("aimBtn");if(aim)aim.textContent="ПРИЦЕЛ";
  const reload=document.getElementById("reloadBtn");if(reload)reload.textContent="↻";
  const actions=document.querySelector(".actions");
  if(actions&&!document.getElementById("jumpBtn")){const b=document.createElement("button");b.id="jumpBtn";b.className="action utility";b.textContent="ПРЫЖОК";actions.appendChild(b);}
  if(actions&&!document.getElementById("crouchBtn")){const b=document.createElement("button");b.id="crouchBtn";b.className="action utility";b.textContent="ПРИСЕСТЬ";actions.appendChild(b);}
  const muteButton=document.getElementById("muteGameBtn");if(muteButton)muteButton.textContent=window.deadAngleMuted?"×":"♫";window.addEventListener("deadangle-mute",e=>{const b=document.getElementById("muteGameBtn");if(b)b.textContent=e.detail?.muted?"×":"♫";});
  document.getElementById("muteGameBtn")?.addEventListener("click",()=>{
   const muted=!window.deadAngleMuted;window.deadAngleMuted=muted;
   window.dispatchEvent(new CustomEvent("deadangle-mute",{detail:{muted}}));
   document.getElementById("muteGameBtn").textContent=muted?"×":"♫";
  });
 }
 updateAmmo(data,state){
  const n=document.getElementById("ammoNow"),r=document.getElementById("ammoReserve"),w=document.getElementById("weaponName");
  if(n)n.textContent=state.ammo;if(r)r.textContent=state.reserve;if(w)w.textContent=data.label;
  document.querySelectorAll("[data-slot]").forEach(b=>b.classList.toggle("selected",b.dataset.slot===data.id));
 }
 setHealth(hp,armor=50){
  this.hp=Math.max(0,Math.min(100,hp));this.armor=Math.max(0,Math.min(100,armor));
  for(const [id,v] of [["hpValue",this.hp],["armorValue",this.armor]]){const e=document.getElementById(id);if(e)e.textContent=Math.round(v);}
  const h=document.getElementById("hpBar"),a=document.getElementById("armorBar");
  if(h)h.style.width=this.hp+"%";if(a)a.style.width=this.armor+"%";
  const bars=document.querySelector(".status-bars");if(bars)bars.classList.toggle("critical",this.hp<25);
 }
 setAim(aim){const c=document.getElementById("crosshair");if(c)c.style.opacity=aim?"0":"0.85";document.getElementById("aimBtn")?.classList.toggle("active",!!aim);}
 setCrouch(value){document.getElementById("crouchBtn")?.classList.toggle("active",!!value);}
 hitmarker(){const h=document.getElementById("hitmarker");if(!h)return;h.classList.add("show");clearTimeout(this.hitTimer);this.hitTimer=setTimeout(()=>h.classList.remove("show"),145);}
}