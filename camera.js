// FP-камера без пружинного плеча и проверок дистанции до стен.
export class FirstPersonCamera {
 constructor(camera,{eyeHeight=1.62}={}){
  this.camera=camera;this.eyeHeight=eyeHeight;this.otsRemaining=0;this.otsTarget=null;
  camera.rotation.order="YXZ";camera.near=.05;camera.updateProjectionMatrix();
 }
 setOTS(position,yaw,target,duration=2.8){
  this.otsPosition=position.clone();this.otsYaw=yaw;this.otsTarget=target.clone();this.otsRemaining=Math.max(.1,duration);
 }
 clearScripted(){this.otsRemaining=0;this.otsTarget=null;}
 update(dt,position,yaw,pitch,{eyeHeight=this.eyeHeight,bob=0,landDip=0}={}){
  const fpPosition=position.clone();fpPosition.y+=eyeHeight+bob-landDip;
  if(this.otsRemaining>0&&this.otsTarget){
   this.otsRemaining=Math.max(0,this.otsRemaining-dt);
   const rightX=Math.cos(this.otsYaw),rightZ=-Math.sin(this.otsYaw);
   const backX=Math.sin(this.otsYaw),backZ=Math.cos(this.otsYaw);
   const otsPosition=this.otsPosition.clone();
   otsPosition.x+=rightX*.48+backX*.62;otsPosition.y+=1.48;otsPosition.z+=rightZ*.48+backZ*.62;
   const blend=this.otsRemaining<.24?1-this.otsRemaining/.24:0;
   this.camera.position.copy(otsPosition).lerp(fpPosition,blend);
   const lookTarget=this.otsTarget.clone();lookTarget.y+=1.25;
   this.camera.lookAt(lookTarget);
   if(this.otsRemaining===0){this.otsTarget=null;this.camera.rotation.set(pitch,yaw,0,"YXZ");}
   return;
  }
  this.camera.position.copy(fpPosition);this.camera.rotation.set(pitch,yaw,0,"YXZ");this.camera.updateMatrixWorld(true);
 }
}
