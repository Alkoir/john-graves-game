// Материалы с мягкими процедурными тайлами и дешёвым vertex wear.
import { createSurfaceTextures } from "./textures.js?v=surface-texture-5";
function wearGeometry(T,g){
 if(g.attributes.color)return g;
 const p=g.attributes.position,n=g.attributes.normal,colors=[];
 const box=g.boundingBox||new T.Box3().setFromBufferAttribute(p);const size=new T.Vector3();box.getSize(size);
 for(let i=0;i<p.count;i++){
  const y=(p.getY(i)-box.min.y)/Math.max(.001,size.y),normalY=n?n.getY(i):0;
  const bottom=1-T.MathUtils.smoothstep(y,0,.22),top=T.MathUtils.smoothstep(y,.78,1)*Math.max(0,normalY)*.12;
  const edge=Math.max(Math.abs(n?.getX(i)||0),Math.abs(n?.getZ(i)||0))*.025;
  const v=T.MathUtils.clamp(.88-bottom*.13+top+edge,.68,1.08);
  colors.push(v,v*.99,v*.96);
 }
 g.setAttribute("color",new T.Float32BufferAttribute(colors,3));return g;
}
export function createMaterials(T){
 const tex=createSurfaceTextures(T);
 const make=(color,map,roughness=.92,metalness=0)=>{
  const key=Object.keys(tex).find(k=>tex[k]===map);
  const normalMap=key?(tex[key+"Normal"]||null):null,roughnessMap=key?(tex[key+"Roughness"]||null):null;
  const material=new T.MeshStandardMaterial({color,map,normalMap,normalScale:new T.Vector2(.42,.42),roughnessMap,roughness,metalness,vertexColors:true});
  material.userData.impactKind=key==="brick"?"brick":key==="wood"?"wood":key==="metal"?"metal":key==="concrete"?"stone":key==="ground"?"stone":key==="roof"?"stone":"generic";
  return material;
 };
 const plain=(color,roughness=.9,metalness=0)=>new T.MeshLambertMaterial({color});
 const out={
  brick:make(0xffffff,tex.brick),dark:make(0xaaa99f,tex.concrete),metal:make(0xb4b5ac,tex.metal,.68,.28),
  rust:make(0xb4a18d,tex.metal,.88,.08),ground:make(0xb7b3a4,tex.ground),wood:make(0xb8aa91,tex.wood),
  glass:plain(0x65716d,.28,.18),coat:plain(0x252a27),skin:plain(0x9a8068),
  lamp:new T.MeshLambertMaterial({color:0xffd19a,emissive:0xffa34f,emissiveIntensity:1.7}),
  paving:make(0xb2afa1,tex.concrete),curb:make(0xb2afa1,tex.concrete),mud:make(0xaaa99d,tex.ground),
  roof:make(0xb4b0a4,tex.roof),textures:tex
 };
 out.applyWear=(mesh)=>{if(mesh.isMesh&&!mesh.isInstancedMesh&&mesh.geometry){mesh.geometry.computeBoundingBox();wearGeometry(T,mesh.geometry);}};
 out.dispose=()=>Object.values(tex).forEach(t=>t.dispose());
 return out;
}
