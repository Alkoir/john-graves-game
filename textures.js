// Процедурные тайлы 256×256. Создаются один раз на загрузку игры.
function hash(x,y,s=1){let n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n);}
function canvasTile(T,kind){
 const c=document.createElement("canvas");c.width=c.height=256;
 const x=c.getContext("2d"),img=x.createImageData(256,256);
 const base={concrete:[143,145,137],brick:[145,119,98],wood:[128,105,77],metal:[132,137,130],ground:[128,129,118],roof:[125,126,115]}[kind];
 for(let y=0;y<256;y++)for(let xx=0;xx<256;xx++){
  const n=(hash(xx,y,kind.length)-.5)*(kind==="ground"?30:18);
  const stain=(Math.sin(xx*.035+Math.sin(y*.021)*2)+Math.cos(y*.047+xx*.008))*.5*(kind==="ground"?7:4);
  const i=(y*256+xx)*4;
  for(let k=0;k<3;k++)img.data[i+k]=Math.max(0,Math.min(255,base[k]+n+stain*3));
  img.data[i+3]=255;
 }
 x.putImageData(img,0,0);
 if(kind==="concrete"){
  // Concrete aggregate, formwork marks and sharper hairline cracks.
  for(let i=0;i<1050;i++){const px=hash(i,31)*256,py=hash(i,37)*256,r=.35+hash(i,41)*1.15;x.fillStyle=hash(i,43)>.52?"rgba(225,220,205,.16)":"rgba(24,27,25,.19)";x.fillRect(px,py,r,r);}
  for(let i=0;i<18;i++){const px=hash(i,3)*256,py=hash(i,7)*256;x.fillStyle="rgba(28,29,26,.065)";x.beginPath();x.ellipse(px,py,8+hash(i,2)*22,4+hash(i,8)*15,hash(i,1)*3,0,Math.PI*2);x.fill();}
  x.strokeStyle="rgba(28,27,24,.32)";x.lineWidth=1.1;for(let i=0;i<9;i++){let px=hash(i,9)*256,py=hash(i,11)*256;x.beginPath();x.moveTo(px,py);x.lineTo(px+4+hash(i,14)*7,py+6+hash(i,15)*9);x.lineTo(px+2+hash(i,16)*6,py+17+hash(i,17)*13);x.stroke();}
  for(let i=0;i<12;i++){const px=hash(i,51)*256,py=hash(i,53)*256;x.fillStyle="rgba(25,27,25,.3)";x.beginPath();x.arc(px,py,1.2+hash(i,55)*1.1,0,Math.PI*2);x.fill();}
  // Fine form-tie marks and short chips add scale without large blurry stains.
  for(let i=0;i<28;i++){const px=hash(i,91)*256,py=hash(i,93)*256;x.fillStyle="rgba(26,29,27,.22)";x.fillRect(px,py,1.5+hash(i,95)*2,.6+hash(i,97)*1.2);}
 }
 if(kind==="brick"){
  for(let row=0;row<8;row++){const y=row*32;x.fillStyle="rgba(30,29,25,.52)";x.fillRect(0,y,256,2);for(let col=-1;col<5;col++){const xx=col*64+(row%2)*32;x.fillStyle="rgba(35,30,25,.42)";x.fillRect(xx,y,2,32);x.fillStyle="rgba(190,151,117,.045)";x.fillRect(xx+3,y+4,58,1);}}
  const shade=x.createLinearGradient(0,0,0,80);shade.addColorStop(0,"rgba(12,13,12,.28)");shade.addColorStop(1,"rgba(12,13,12,0)");x.fillStyle=shade;x.fillRect(0,0,256,80);
 }
 if(kind==="wood"){
  for(let y=0;y<256;y+=64){x.fillStyle="rgba(25,22,18,.35)";x.fillRect(0,y,256,2);for(let i=0;i<12;i++){const yy=y+hash(i,y)*62;x.strokeStyle="rgba(20,17,13,.10)";x.beginPath();x.moveTo(0,yy);x.bezierCurveTo(80,yy-2,170,yy+3,256,yy-1);x.stroke();}for(let xx=12;xx<256;xx+=64){x.fillStyle="rgba(16,15,13,.55)";x.beginPath();x.arc(xx,y+32,2,0,Math.PI*2);x.fill();}}
  x.strokeStyle="rgba(190,154,110,.12)";x.lineWidth=3;x.strokeRect(1,1,254,254);
 }
 if(kind==="metal"){
  // Irregular brushed steel: sparse fine scratches instead of evenly spaced horizontal bands.
  for(let i=0;i<190;i++){
   const px=hash(i,61)*256,py=hash(i,67)*256,len=2+hash(i,71)*27;
   x.strokeStyle=hash(i,73)>.5?"rgba(220,218,202,.10)":"rgba(15,19,17,.13)";
   x.lineWidth=.35+hash(i,79)*.65;x.beginPath();x.moveTo(px,py);x.lineTo(px+len,py+(hash(i,83)-.5)*1.4);x.stroke();
  }
  const rust=x.createLinearGradient(0,145,0,256);rust.addColorStop(0,"rgba(120,59,35,0)");rust.addColorStop(.55,"rgba(132,62,38,.12)");rust.addColorStop(1,"rgba(132,62,38,.38)");x.fillStyle=rust;x.fillRect(0,145,256,111);
  for(let i=0;i<24;i++){x.fillStyle="rgba(138,66,42,.16)";x.beginPath();x.ellipse(hash(i,4)*256,165+hash(i,5)*90,1.5+hash(i,6)*5,4+hash(i,7)*17,0,0,Math.PI*2);x.fill();}
 }
 if(kind==="ground"){
  // Fine aggregate, faint tyre scuffs and broad slab joints keep the floor readable at gameplay distance.
  x.strokeStyle="rgba(22,27,25,.42)";x.lineWidth=2;for(let p=0;p<=256;p+=64){x.beginPath();x.moveTo(p,0);x.lineTo(p,256);x.stroke();x.beginPath();x.moveTo(0,p);x.lineTo(256,p);x.stroke();}
  x.strokeStyle="rgba(218,211,190,.22)";x.lineWidth=1.25;for(let p=4;p<=256;p+=64){x.beginPath();x.moveTo(p,0);x.lineTo(p,256);x.stroke();}
  for(let i=0;i<1800;i++){const px=hash(i,2)*256,py=hash(i,3)*256,r=.35+hash(i,4)*1.8;x.fillStyle=hash(i,5)>.5?"rgba(190,177,145,.12)":"rgba(17,19,17,.18)";x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill();}
  for(let i=0;i<5;i++){x.fillStyle="rgba(17,27,26,.18)";x.beginPath();x.ellipse(hash(i,13)*256,hash(i,14)*256,12+hash(i,15)*30,4+hash(i,16)*9,0,0,Math.PI*2);x.fill();}
 }
 if(kind==="roof"){
  for(let xx=0;xx<256;xx+=16){x.fillStyle="rgba(12,14,13,.25)";x.fillRect(xx,0,2,256);x.fillStyle="rgba(190,180,150,.07)";x.fillRect(xx+2,0,1,256);}
  x.fillStyle="rgba(30,30,26,.25)";x.fillRect(0,0,256,4);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 const tiling={ground:[56,44],concrete:[28,28],brick:[16,16],wood:[3,3],metal:[12,12],roof:[18,18]}[kind]||[4,4];
 t.repeat.set(tiling[0],tiling[1]);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;return t;
}
function detailMaps(T,source,strength=2.2,roughBase=.88){
 const image=source.image,ctx=image.getContext("2d"),w=image.width,h=image.height,data=ctx.getImageData(0,0,w,h).data;
 const height=new Float32Array(w*h);
 for(let i=0;i<w*h;i++)height[i]=(data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255;
 const normalCanvas=document.createElement("canvas");normalCanvas.width=w;normalCanvas.height=h;
 const nctx=normalCanvas.getContext("2d"),normal=nctx.createImageData(w,h);
 const sample=(x,y)=>height[((y+h)%h)*w+((x+w)%w)];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const gx=(-sample(x-1,y-1)+sample(x+1,y-1)-2*sample(x-1,y)+2*sample(x+1,y)-sample(x-1,y+1)+sample(x+1,y+1))*strength;
  const gy=(-sample(x-1,y-1)-2*sample(x,y-1)-sample(x+1,y-1)+sample(x-1,y+1)+2*sample(x,y+1)+sample(x+1,y+1))*strength;
  let nx=-gx,ny=-gy,nz=1,len=Math.hypot(nx,ny,nz);nx/=len;ny/=len;nz/=len;
  const i=(y*w+x)*4;normal.data[i]=(nx*.5+.5)*255;normal.data[i+1]=(ny*.5+.5)*255;normal.data[i+2]=(nz*.5+.5)*255;normal.data[i+3]=255;
 }
 nctx.putImageData(normal,0,0);
 const normalMap=new T.CanvasTexture(normalCanvas);normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;normalMap.repeat.copy(source.repeat);normalMap.generateMipmaps=true;normalMap.minFilter=T.LinearMipmapLinearFilter;normalMap.magFilter=T.LinearFilter;normalMap.anisotropy=4;
 const roughCanvas=document.createElement("canvas");roughCanvas.width=w;roughCanvas.height=h;
 const rctx=roughCanvas.getContext("2d"),rough=rctx.createImageData(w,h);
 for(let i=0;i<w*h;i++){const lum=height[i],v=Math.max(0,Math.min(255,(roughBase+(lum-.5)*.16)*255));rough.data[i*4]=rough.data[i*4+1]=rough.data[i*4+2]=v;rough.data[i*4+3]=255;}
 rctx.putImageData(rough,0,0);
 const roughnessMap=new T.CanvasTexture(roughCanvas);roughnessMap.wrapS=roughnessMap.wrapT=T.RepeatWrapping;roughnessMap.repeat.copy(source.repeat);roughnessMap.generateMipmaps=true;roughnessMap.minFilter=T.LinearMipmapLinearFilter;roughnessMap.magFilter=T.LinearFilter;roughnessMap.anisotropy=4;
 return {normalMap,roughnessMap};
}
export function createSurfaceTextures(T){
 const textures={concrete:canvasTile(T,"concrete"),brick:canvasTile(T,"brick"),wood:canvasTile(T,"wood"),metal:canvasTile(T,"metal"),ground:canvasTile(T,"ground"),roof:canvasTile(T,"roof")};
 for(const kind of ["concrete","brick","ground","metal"]){const maps=detailMaps(T,textures[kind],kind==="brick"?3.1:kind==="ground"?1.6:2.2,kind==="metal"?.62:kind==="ground"?.96:.9);textures[kind+"Normal"]=maps.normalMap;textures[kind+"Roughness"]=maps.roughnessMap;}
 return Object.freeze(textures);
}
