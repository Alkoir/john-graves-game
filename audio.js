// Лёгкая обёртка над Howler.js. При недоступности библиотеки игра использует прежний Web Audio fallback.
export class GameAudio{
 constructor(){
  this.Howl=window.Howl||null;this.Howler=window.Howler||null;this.sounds={};this.available=!!(this.Howl&&this.Howler);
  if(!this.available)return;
  const files={
   gunshot:"https://sfxmint.com/dl/impact-gunshot-08.mp3",
   cock:"https://sfxmint.com/dl/gun-cocking-01.mp3",
   reload:"https://sfxmint.com/dl/mechanical-reload-08.mp3",
   empty:"https://sfxmint.com/dl/gun-dry-fire-01.mp3",
   casing:"https://sfxmint.com/dl/bullet-casing-01.mp3",
   impact:"https://sfxmint.com/dl/bullet-impact-01.mp3",
   ricochet:"https://sfxmint.com/dl/bullet-ricochet-01.mp3"
  };
  for(const [name,src] of Object.entries(files)){
   this.sounds[name]=new this.Howl({src:[src],preload:true,volume:1,html5:false,pool:8,onloaderror:(_,error)=>console.warn("[DEAD ANGLE AUDIO] Howler load failed:",name,error)});
  }
 }
 unlock(){try{const context=this.Howler?.ctx;if(context?.state==="suspended")context.resume();}catch(error){console.warn("[DEAD ANGLE AUDIO] Context unlock failed",error)}}
 play(name,volume=1,pan=0,rate=1){
  const sound=this.sounds[name];if(!sound||sound.state()!=="loaded")return false;
  const id=sound.play();sound.stereo(Math.max(-1,Math.min(1,pan)),id);sound.volume(Math.max(0,Math.min(1,volume)),id);sound.rate(Math.max(.5,Math.min(2,rate)),id);return true;
 }
 setVolume(value){if(this.Howler)this.Howler.volume(Math.max(0,Math.min(1,Number(value)||0)))}
}