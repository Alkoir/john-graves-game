// HUD: здоровье, броня, слоты, боеприпасы и сенсорные кнопки.
export class GameHUD{
 constructor(){this.root=document.getElementById("game");this.ensure();this.hp=100;this.armor=50;}
 ensure(){
  if(!document.getElementById("hitmarker")){const h=document.createElement("div");h.id="hitmarker";h.textContent="×";this.root.appendChild(h);}
  if(!document.getElementById("combatStatus")){const el=document.createElement("div");el.id="combatStatus";el.innerHTML='<div class="status-bars"><span>ЗДОРОВЬЕ <b id="hpValue">100</b></span><i><b id="hpBar"></b></i><span>БРОНЯ <b id="armorValue">50</b></span><i><b id="armorBar"></b></i></div><div class="weapon-slots"><button data-slot="pistol">1</button><button data-slot="rifle" class="selected">2</button><button data-slot="shotgun">3</button></div><button id="pauseGameBtn" aria-label="Пауза">Ⅱ</button><button id="muteGameBtn" aria-label="Звук">♫</button>';this.root.appendChild(el);}
  const ammo=document.getElementById("ammo");if(ammo){const name=document.createElement("span");name.id="weaponName";name.textContent="ВИНТОВКА";if(!document.getElementById("weaponName"))ammo.prepend(name);}
  document.getElementById("muteGameBtn")?.addEventListener("click",()=>{const muted=!window.deadAngleMuted;window.deadAngleMuted=muted;window.dispatchEvent(new CustomEvent("deadangle-mute",{detail:{muted}}));document.getElementById("muteGameBtn").textContent=muted?"×":"♫";});
  const fire=document.getElementById("fireBtn");if(fire)fire.textContent="●";
  const aim=document.getElementById("aimBtn");if(aim)aim.textContent="◎";
  const reload=document.getElementById("reloadBtn");if(reload)reload.textContent="↻";
  const controls=document.querySelector(".actions");if(controls&&!document.getElementById("jumpBtn")){const jump=document.createElement("button");jump.id="jumpBtn";jump.className="action utility";jump.textContent="ПРЫЖОК";controls.appendChild(jump);}
 }
 updateAmmo(data,state){const n=document.getElementById("ammoNow"),r=document.getElementById("ammoReserve"),w=document.getElementById("weaponName");if(n)n.textContent=state.ammo;if(r)r.textContent=state.reserve;if(w)w.textContent=data.label;document.querySelectorAll("[data-slot]").forEach(b=>b.classList.toggle("selected",b.dataset.slot===data.id));}
 setHealth(hp,armor=this.armor){this.hp=Math.max(0,hp);this.armor=Math.max(0,armor);for(const [id,v] of [["hpValue",this.hp],["armorValue",this.armor]]){const e=document.getElementById(id);if(e)e.textContent=Math.round(v);}const h=document.getElementById("hpBar"),a=document.getElementById("armorBar");if(h)h.style.width=this.hp+"%";if(a)a.style.width=this.armor+"%";}
 setAim(aim){const c=document.getElementById("crosshair");if(c)c.style.opacity=aim?"0":"0.85";}
 hitmarker(){const h=document.getElementById("hitmarker");if(!h)return;h.classList.add("show");clearTimeout(this.hitTimer);this.hitTimer=setTimeout(()=>h.classList.remove("show"),120);}

}
