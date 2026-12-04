// Сетка карт: 1 unit = 1 метр. Каждый элемент — трансформ модульного набора.
export const MODULE_CATALOG = Object.freeze({
floor:{size:[1,.12,1],collider:false},wall:{size:[1,3,.25],collider:true},wallCorner:{size:[1,3,1],collider:true},roof:{size:[1,.18,1],collider:false},
crateS:{size:[.8,.8,.8],collider:true},crateM:{size:[1.2,1.2,1.2],collider:true},crateL:{size:[1.8,1.5,1.5],collider:true},
wagon:{size:[3,2.6,9],collider:true},rail:{size:[.12,.12,1],collider:false},sleeper:{size:[2.5,.12,.22],collider:false},
lamp:{size:[.25,4.8,.25],collider:false},pipe:{size:[1,.28,.28],collider:false},fence:{size:[1,1.8,.12],collider:true},
platform:{size:[1,.45,1],collider:true},machine:{size:[2.4,2.8,2.2],collider:true}
});
const p=(type,x,y,z,rotation=0,scale=[1,1,1],material=null)=>({type,at:[x,y,z],rotation,scale,material});
function depot(){const a=[];for(let x=-9;x<=9;x++)for(let z=-18;z<=14;z++)a.push(p("floor",x,-.08,z,0,[1,1,1],"mud"));for(let z=-18;z<=14;z++){a.push(p("fence",-10,.9,z),p("fence",10,.9,z));}for(let x=-9;x<=9;x++)a.push(p("fence",x,.9,15),p("wall",x,1.5,-19));for(let x=-8;x<=-4;x++)a.push(p("crateM",x,.6,3));for(let z=-18;z<=12;z+=2)a.push(p("rail",3,.06,z),p("rail",5,.06,z),p("sleeper",4,.02,z));for(const z of [-14,-5,4])a.push(p("wagon",4,1.3,z));for(const z of [-12,-4,4,12])a.push(p("lamp",1.8,2.4,z));for(let x=-8;x<=8;x+=4)a.push(p("pipe",x,2.8,-17,Math.PI/2));return a;}
function railYard(){const a=[];for(let x=-12;x<=12;x++)for(let z=-20;z<=16;z++)a.push(p("floor",x,-.08,z,0,[1,1,1],"gravel"));for(let t=-5;t<=7;t+=6){for(let z=-19;z<=15;z+=2)a.push(p("rail",t,.06,z),p("rail",t+2,.06,z),p("sleeper",t+1,.02,z));a.push(p("wagon",t+1,1.3,-8));}for(let x=-11;x<=11;x++)a.push(p("fence",x,.9,17));for(const x of [-10,0,10])a.push(p("lamp",x,2.4,-1));for(const q of [[-9,1.25,-12],[9,1.25,7],[3,1.25,11]])a.push(p("crateL",...q));return a;}
function consulate(){const a=[];for(let x=-10;x<=10;x++)for(let z=-14;z<=12;z++)a.push(p("floor",x,-.08,z,0,[1,1,1],"stone"));for(let x=-10;x<=10;x++)a.push(p("wall",x,1.5,-15),p("wall",x,1.5,13));for(let z=-14;z<=12;z++)a.push(p("wall",-11,1.5,z),p("wall",11,1.5,z));for(const q of [[-6,1.5,-7],[6,1.5,-7],[-6,1.5,7],[6,1.5,7]])a.push(p("wallCorner",...q));for(let x=-8;x<=8;x+=4)a.push(p("lamp",x,2.4,0));for(const q of [[-5,.6,-3],[5,.6,-3],[-5,.6,6]])a.push(p("crateM",...q));return a;}
export const MAPS=Object.freeze({
"kronburg-depot":{id:"kronburg-depot",name:"Кронбургское депо",unit:"m",grid:1,bounds:{min:[-11,-20],max:[11,16]},spawnPoints:{entry:[0,0,5],thomas:[-2,0,-2],satchel:[0,0,-5]},background:"#343A38",fogColor:"#343A38",fogDensity:.018,cameraFar:80,modules:depot()},
"eastern-rail-yard":{id:"eastern-rail-yard",name:"Восточный железнодорожный узел",unit:"m",grid:1,bounds:{min:[-13,-21],max:[13,18]},spawnPoints:{entry:[-8,0,9],platform:[0,0,-2],exit:[-10,0,13]},background:"#343A38",fogColor:"#343A38",fogDensity:.022,cameraFar:80,modules:railYard()},
"lothar-consulate":{id:"lothar-consulate",name:"Торговая миссия Лотара",unit:"m",grid:1,bounds:{min:[-12,-16],max:[12,14]},spawnPoints:{entry:[-6,0,8],archive:[0,0,-3],exit:[-6,0,10]},background:"#292E2C",fogColor:"#292E2C",fogDensity:.014,cameraFar:80,modules:consulate()}
});
export function getMap(id){const m=MAPS[id];if(!m)throw new Error("Неизвестная карта: "+id);return m;}
