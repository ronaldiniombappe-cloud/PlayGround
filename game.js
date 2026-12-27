import * as THREE from 'three';

const $=s=>document.querySelector(s), canvas=$('#view');
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x89958d); scene.fog=new THREE.FogExp2(0x89958d,.0038);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,900);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,1.7)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
const hemi=new THREE.HemisphereLight(0xc3d1c9,0x353c32,2.1); scene.add(hemi);
const sun=new THREE.DirectionalLight(0xf1d6ac,2.8); sun.position.set(-80,120,40); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-120; sun.shadow.camera.right=120; sun.shadow.camera.top=120; sun.shadow.camera.bottom=-120; scene.add(sun);
const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const mats={asphalt:mat(0x353b38),sidewalk:mat(0x6a6b60),concrete:mat(0x64645b),brick:mat(0x65594f),glass:mat(0x313d3b,.3),window:mat(0x242d2b,.36),wood:mat(0x51483a),metal:mat(0x4c554d),rust:mat(0x75513c),plant:mat(0x3f5940),blood:mat(0x6c2824),yellow:mat(0xa68f5f)};
const boxGeo=new THREE.BoxGeometry(1,1,1), cylGeo=new THREE.CylinderGeometry(.4,.52,1,7), sphereGeo=new THREE.SphereGeometry(1,8,7);
function cube(x,y,z,w,h,d,m,cast=true,receive=true){const o=new THREE.Mesh(boxGeo,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=cast;o.receiveShadow=receive;scene.add(o);return o}
function rnd(a,b){return a+Math.random()*(b-a)} function pick(a){return a[Math.floor(Math.random()*a.length)]}
const world={size:440,buildings:[],loot:[],zombies:[],props:[],lastThreat:0};
// Ground and street grid
const ground=cube(0,-.8,0,world.size*2,1.2,world.size*2,mat(0x52584d)); ground.receiveShadow=true;
for(let v=-world.size;v<=world.size;v+=52){cube(v,-.12,0,11,.16,world.size*2,mats.asphalt,false);cube(0,-.08,v,world.size*2,.16,11,mats.asphalt,false);
  cube(v-7,.02,0,3,.27,world.size*2,mats.sidewalk,false);cube(v+7,.02,0,3,.27,world.size*2,mats.sidewalk,false);cube(0,.02,v-7,world.size*2,.27,3,mats.sidewalk,false);cube(0,.02,v+7,world.size*2,.27,3,mats.sidewalk,false);
  for(let n=-world.size+14;n<world.size;n+=13){cube(v,-.025,n,5,.02,.16,mat(0x9b997d),false,false);cube(n,-.025,v,.16,.02,5,mat(0x9b997d),false,false)} }
// Districts
const districts=[{name:'OLD TOWN',x:-190,z:-185,color:0x665d50},{name:'FINANCIAL DISTRICT',x:170,z:-185,color:0x5d6460},{name:'WESTERN RESIDENTIAL',x:-190,z:190,color:0x66564c},{name:'INDUSTRIAL QUARTER',x:170,z:190,color:0x5c6055}];
const buildingNames=['MERCY GENERAL','ROOK & SONS MARKET','HOLLOWAY APARTMENTS','NORTHLINE BANK','ST. AGNES CHAPEL','CITY TRANSIT DEPOT','EASTSIDE PHARMACY','DISTRICT 9 SUPPLY'];
const buildingColors=[0x635a51,0x626057,0x665c52,0x585f5b,0x715e50,0x525853,0x6d6657,0x595c54];
function makeBuilding(x,z,w,d,h,idx){const baseY=.16, col=buildingColors[idx%buildingColors.length], bmat=mat(col);
  const body=cube(x,baseY+h/2,z,w,h,d,bmat); const roof=cube(x,baseY+h+.05,z,w+.25,.25,d+.25,mats.concrete); roof.material=mat(0x55584f);
  const floors=Math.floor(h/3.3), front=z+d/2+.03; const windowMat=idx%3===0?mats.glass:mats.window;
  for(let f=0;f<floors;f++){const yy=baseY+2+f*3.25;if(yy>h-1)continue;for(let xx=-w/2+1.25;xx<w/2-1;xx+=2.5){if(Math.abs(xx)<1.1)continue;cube(x+xx,yy,front,.85,1.1,.07,windowMat,false);if(Math.random()<.14)cube(x+xx+.1,yy+.15,front+.05,.45,.5,.05,mats.wood,false)}}
  // side windows
  for(let f=0;f<floors;f++){const yy=baseY+2+f*3.25;if(yy>h-1)continue;for(let zz=-d/2+2;zz<d/2-1;zz+=3.2)if(Math.random()>.25)cube(x+w/2+.04,yy,z+zz, .08,1.05,1.1,windowMat,false)}
  // door and battered entry awning
  cube(x,baseY+1.1,z+d/2+.1,1.2,2.15,.17,mats.wood);cube(x,baseY+2.35,z+d/2+.25,2.4,.15,1,mats.rust);
  const name=buildingNames[idx%buildingNames.length]; const building={x,z,w,d,h,name,kind:idx%4,searched:false,body};world.buildings.push(building);
  // windows lit weakly, rubble, ivy
  if(h>22&&Math.random()<.65){cube(x+rnd(-w/3,w/3),baseY+h*.72,z+d/2+.11,rnd(1,3),rnd(.5,1.2),.12,mats.rust,false)}
  if(Math.random()<.35){for(let k=0;k<5;k++)cube(x+rnd(-w/2,w/2),baseY+rnd(2,h*.6),z+d/2+.12,.15,rnd(1,4),.15,mats.plant,false)}
  // rubble pile at entrance
  for(let k=0;k<5;k++){const r=cube(x+rnd(-3,3),.25,z+d/2+rnd(1.5,4),rnd(.3,1),rnd(.2,.8),rnd(.3,.9),pick([mats.concrete,mats.wood,mats.rust]));r.rotation.y=rnd(0,3)}
  return building;
}
let bi=0;
for(let gx=-world.size+26;gx<world.size-15;gx+=52)for(let gz=-world.size+26;gz<world.size-15;gz+=52){if(Math.random()<.18)continue;const x=gx+rnd(-5,5),z=gz+rnd(-5,5),w=rnd(18,30),d=rnd(18,30),h=rnd(10,48);makeBuilding(x,z,w,d,h,bi++);
 if(Math.random()<.4)makeBuilding(gx+rnd(-3,3)+23,gz+rnd(-3,3)+22,rnd(11,17),rnd(13,17),rnd(7,18),bi++);
}
// Street fixtures / abandoned cars / trees
for(let i=0;i<115;i++){const x=rnd(-world.size,world.size),z=rnd(-world.size,world.size);if(Math.abs((x+world.size)%52-26)<10||Math.abs((z+world.size)%52-26)<10)continue;
 if(Math.random()<.48){const car=cube(x,.75,z,2.2,1.15,4.4,pick([mats.rust,mats.metal,mat(0x404c49)]));car.rotation.y=rnd(-.3,.3);cube(x,.95,z,1.8,.7,2.2,mats.glass,false);for(const dx of [-1.12,1.12])for(const dz of [-1.25,1.25]){const wheel=new THREE.Mesh(cylGeo,mat(0x171b19));wheel.scale.set(.32,.23,.6);wheel.rotation.z=Math.PI/2;wheel.position.set(x+dx,.38,z+dz);scene.add(wheel)}}
 else {const trunk=cube(x,2,z,.42,4,.45,mats.wood);const crown=new THREE.Mesh(sphereGeo,pick([mats.plant,mat(0x475946),mat(0x4b5143)]));crown.position.set(x,5,z);crown.scale.set(rnd(2,4),rnd(2,4),rnd(2,4));crown.castShadow=true;scene.add(crown);}}
// utility poles and low street lamps
for(let i=0;i<45;i++){let x=rnd(-world.size,world.size),z=rnd(-world.size,world.size);if(Math.abs((x+world.size)%52-26)>6&&Math.abs((z+world.size)%52-26)>6)continue;cube(x,5,z,.2,10,.2,mats.wood);cube(x+.7,9,z,1.5,.18,.18,mats.metal);cube(x+1.35,8.8,z,.3,.22,.35,mat(0xaaa17d));}
// loot caches are exterior/interior search hotspots close to buildings
const itemDefs={scrap:{label:'Scrap metal',icon:'⛓',type:'material'},cloth:{label:'Clean cloth',icon:'▤',type:'material'},food:{label:'Canned food',icon:'◉',type:'supply'},water:{label:'Purified water',icon:'◌',type:'supply'},ammo:{label:'9mm rounds',icon:'⌁',type:'ammo'},meds:{label:'Medical supplies',icon:'✚',type:'medical'},wood:{label:'Salvaged lumber',icon:'▥',type:'material'},herbs:{label:'Wild herbs',icon:'♣',type:'material'}};
const inventory={scrap:3,cloth:1,food:2,water:2,ammo:36,meds:1,wood:3,herbs:0};
for(const b of world.buildings){if(Math.random()<.44){const x=b.x+rnd(-b.w*.32,b.w*.32),z=b.z+b.d/2+rnd(2,6);const crate=cube(x,.48,z,.75,.9,.75,mat(0x665744));cube(x,.96,z,.78,.08,.78,mats.wood);world.loot.push({x,z,kind:'cache',name:'SUPPLY CRATE',searched:false,mesh:crate})}}
for(const b of world.buildings){if(Math.random()<.22)world.loot.push({x:b.x,z:b.z+b.d/2+2,kind:'building',name:b.name,searched:false,building:b})}

// player and weapon model
const player={pos:new THREE.Vector3(0,1.7,0),yaw:0,pitch:0,health:100,stamina:100,hunger:82,thirst:76,alive:true,grounded:true,velocityY:0,ammo:12,runTime:0};
camera.position.copy(player.pos);scene.add(camera);camera.rotation.order='YXZ';
const gun=new THREE.Group();const gunMat=mat(0x252d29,.45);const gunBody=new THREE.Mesh(boxGeo,gunMat);gunBody.scale.set(.17,.13,.48);gunBody.position.set(.32,-.29,-.58);gun.add(gunBody);const barrel=new THREE.Mesh(boxGeo,mat(0x111513,.35));barrel.scale.set(.08,.07,.29);barrel.position.set(.32,-.25,-.91);gun.add(barrel);const grip=new THREE.Mesh(boxGeo,mat(0x453e31));grip.scale.set(.12,.23,.14);grip.position.set(.32,-.43,-.5);grip.rotation.x=-.25;gun.add(grip);camera.add(gun);
// Zombies: slow walker, fast runner, armored brute
const zombieTypes=[{name:'WALKER',speed:1.05,hp:3,color:0x65745c,scale:1,damage:6},{name:'RUNNER',speed:2.5,hp:2,color:0x9a5c4c,scale:.92,damage:9},{name:'BRUTE',speed:.7,hp:8,color:0x544d42,scale:1.45,damage:15}];
function spawnZombie(x,z,type=Math.random()<.68?0:Math.random()<.76?1:2){const t=zombieTypes[type],g=new THREE.Group();const skin=mat(t.color),dark=mat(0x30332b),cloth=mat(type===1?0x493934:0x3d4740);
 const torso=new THREE.Mesh(boxGeo,cloth);torso.scale.set(.66*t.scale,.9*t.scale,.36*t.scale);torso.position.y=1.25*t.scale;torso.castShadow=true;g.add(torso);
 const head=new THREE.Mesh(sphereGeo,skin);head.scale.set(.25*t.scale,.29*t.scale,.25*t.scale);head.position.set(0,1.92*t.scale,-.01);head.castShadow=true;g.add(head);
 for(const side of [-1,1]){const arm=new THREE.Mesh(boxGeo,skin);arm.scale.set(.19*t.scale,.72*t.scale,.2*t.scale);arm.position.set(side*.44*t.scale,1.28*t.scale,-.15*t.scale);arm.rotation.z=side*-.22;g.add(arm);const leg=new THREE.Mesh(boxGeo,dark);leg.scale.set(.24*t.scale,.72*t.scale,.27*t.scale);leg.position.set(side*.18*t.scale,.47*t.scale,0);g.add(leg)}
 const eyes=new THREE.Mesh(sphereGeo,mat(0xc28b6a));eyes.scale.set(.13*t.scale,.04*t.scale,.05);eyes.position.set(0,1.99*t.scale,-.23*t.scale);g.add(eyes);
 g.position.set(x,0,z);scene.add(g);const zombie={mesh:g,type,t,hp:t.hp,state:'idle',attack:0,walk:rnd(0,8),dead:false};world.zombies.push(zombie);return zombie}
for(let i=0;i<27;i++){let x=rnd(-210,210),z=rnd(-210,210);if(Math.abs(x)<20&&Math.abs(z)<20){x+=30}spawnZombie(x,z)}
// Interaction locations & mission supplies
const keyState={};let locked=false,started=false,paused=false,night=0.28,dayMinutes=6*60+42,nearest=null,activePanel=null,selectedBuild=null,toastTimer=0,steps=0,searches=0;
const buildingCost={barricade:{scrap:2,wood:2},spikes:{scrap:2,wood:1},campfire:{wood:3,scrap:1},storage:{wood:4,scrap:1}};

function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100)}
function totalItems(){return Object.values(inventory).reduce((a,b)=>a+b,0)}
function canPay(cost){return Object.entries(cost).every(([k,v])=>(inventory[k]||0)>=v)}
function pay(cost){for(const [k,v] of Object.entries(cost))inventory[k]-=v}
function showPanel(kicker,title,html){$('#panelKicker').textContent=kicker;$('#panelTitle').textContent=title;$('#panelContent').innerHTML=html;$('#panel').classList.remove('hidden');activePanel=true;document.exitPointerLock?.();}
function closePanel(){ $('#panel').classList.add('hidden');activePanel=false;if(started&&player.alive)canvas.requestPointerLock?.() }
function itemRow(key,count,action=''){const d=itemDefs[key];return `<div class="item-row"><div class="item-info"><div class="item-icon">${d.icon}</div><div><b>${d.label} <span style="color:#aabd8b">×${count}</span></b><small>${d.type.toUpperCase()}</small></div></div>${action}</div>`}
function openInventory(){const rows=Object.entries(inventory).filter(([,n])=>n>0).map(([k,n])=>itemRow(k,n)).join('');showPanel('FIELD KIT',`CARRY ${totalItems()} / 32`,`<div class="stat-line"><div class="stat-chip">CONDITION<b>${Math.round(player.health)}% · STABLE</b></div><div class="stat-chip">WEAPON<b>SERVICE PISTOL · ${player.ammo} / ${inventory.ammo}</b></div></div><div class="item-list">${rows||'<p class="loot-description">Nothing in your pack.</p>'}</div><div class="interact-note">Food and water can be consumed here. Keep a few supplies in reserve—the city gets mean after sundown.</div><div style="display:flex;gap:8px;margin-top:12px"><button class="action-button" data-consume="food">EAT CANNED FOOD</button><button class="action-button" data-consume="water">DRINK WATER</button><button class="action-button" data-consume="meds">USE MEDKIT</button></div>`);}
function consume(item){if(!inventory[item])return toast('You do not have that.');inventory[item]--;if(item==='food')player.hunger=Math.min(100,player.hunger+35);if(item==='water')player.thirst=Math.min(100,player.thirst+42);if(item==='meds')player.health=Math.min(100,player.health+35);renderHud();toast(item==='meds'?'Wounds dressed. +35 health':`${item==='food'?'Hunger':'Thirst'} restored.`);openInventory()}
function showCraft(){const recipes=[['Bandage','cloth:2 · herbs:1','meds',{cloth:2,herbs:1},1],['Ammo bundle','scrap:1 · 9mm:3','ammo',{scrap:1},8],['Purified water','herbs:1 · dirty water:1','water',{herbs:1},1],['Field ration','herbs:2 · canned food:1','food',{herbs:2},1]];const html=recipes.map(([name,req,out,cost,amount])=>{const ok=canPay(cost);return `<div class="recipe ${ok?'':'locked'}"><div><b>${name}</b><small>NEEDS ${req} · MAKES ${amount} ${itemDefs[out].label.toLowerCase()}</small></div><button class="action-button" data-craft="${out}" data-cost="${JSON.stringify(cost)}" data-amount="${amount}" ${ok?'':'disabled'}>CRAFT</button></div>`}).join('');showPanel('WORKBENCH · FIELD CRAFTING','CRAFTING',`<p class="loot-description">Improvise what you need from what the dead left behind.</p>${html}<div class="interact-note">Scrap and herbs turn up in buildings. Search the block, then make every supply count.</div>`)}
function showBuild(){const options=[['barricade','▥','BARRICADE','2 scrap · 2 lumber','Blocks and slows the dead'],['spikes','⌁','SPIKE TRAP','2 scrap · 1 lumber','Damages anything that crosses'],['campfire','♨','CAMPFIRE','3 lumber · 1 scrap','Warmth, cooking and rest'],['storage','▣','STORAGE CRATE','4 lumber · 1 scrap','A safe place for supplies']];const html=`<p class="loot-description">Choose a structure, then place it nearby with a left click. <b>Esc</b> cancels placement.</p><div class="build-options">${options.map(([id,icon,name,cost,note])=>`<div class="build-card" data-build="${id}"><span class="build-icon">${icon}</span><b>${name}</b><small>${cost}<br>${note}</small></div>`).join('')}</div><div class="interact-note">Suitable ground only. Fortifications make noise while building—stay alert.</div>`;showPanel('SURVIVOR CAMP · PLACEABLES','BUILD',html)}
function showMap(){showPanel('CITY GRID · SECTOR 04–12','DEAD CITY MAP',`<div class="mapbox"><div class="map-road one"></div><div class="map-road two"></div><div class="map-player"></div><span class="map-label a">OLD TOWN</span><span class="map-label b">HOSPITAL</span><span class="map-label c">INDUSTRIAL</span><span class="map-label d">CHECKPOINT 09</span></div><div class="interact-note">Current position: ${Math.round(player.pos.x)}, ${Math.round(player.pos.z)} · You are here. The old metro line runs beneath this district.</div>`)}
function searchLocation(target){let found=[];const rarity={food:1,water:1,ammo:2,scrap:2,cloth:1,meds:2,wood:2,herbs:2};const n=target.kind==='building'?Math.floor(rnd(2,5)):Math.floor(rnd(1,3));for(let i=0;i<n;i++){let choices=Object.keys(itemDefs);if(target.building?.kind===0)choices=['meds','cloth','meds','water','scrap'];if(target.building?.kind===1)choices=['food','food','water','cloth','ammo'];const key=pick(choices);const amount=key==='ammo'?Math.floor(rnd(5,13)):1;found.push({key,amount})}
 target.searched=true;searches++;target.mesh?.material&&(target.mesh.material=mat(0x302e29));let rows=found.map(o=>`<div class="item-row"><div class="item-info"><div class="item-icon">${itemDefs[o.key].icon}</div><div><b>${itemDefs[o.key].label} <span style="color:#bace97">×${o.amount}</span></b><small>SCAVENGED · COMMON</small></div></div><button class="action-button" data-take="${o.key}" data-count="${o.amount}">TAKE</button></div>`).join('');
 showPanel(target.kind==='building'?'STRUCTURE · SEARCH':'STREET CACHE · SEARCH',target.name,`<p class="loot-description">The place smells like wet concrete and old blood. You search what you can reach.</p><div class="item-list">${rows}</div><div class="interact-note">Searches attract attention. Stay ready.</div>`);toast('The search has drawn attention.');alertNearby(player.pos,55);}
function nearestInteract(){let best=null,dist=4.8;for(const l of world.loot){if(l.searched)continue;const d=Math.hypot(l.x-player.pos.x,l.z-player.pos.z);if(d<dist){dist=d;best=l}}
 for(const b of world.buildings){if(b.searched)continue;const d=Math.hypot(b.x-player.pos.x,(b.z+b.d/2+1)-player.pos.z);if(d<dist){dist=d;best={x:b.x,z:b.z+b.d/2+1,kind:'building',name:b.name,searched:false,building:b}}}nearest=best;
 const marker=$('#worldMarker');if(best){marker.classList.add('visible');$('#markerTitle').textContent=best.name;$('#markerSub').textContent='[ E ] SEARCH'}else marker.classList.remove('visible');}
function alertNearby(pos,radius){for(const z of world.zombies){if(z.dead)continue;const d=Math.hypot(z.mesh.position.x-pos.x,z.mesh.position.z-pos.z);if(d<radius){z.state='alert';z.target=pos.clone()}}}
function shoot(){if(!started||!player.alive||activePanel)return;if(player.ammo<=0){toast('Empty. Press R to reload.');return}player.ammo--;gun.position.z=.06;setTimeout(()=>gun.position.z=0,80);alertNearby(player.pos,65);
 let hit=null,best=44;for(const z of world.zombies){if(z.dead)continue;const to=new THREE.Vector3(z.mesh.position.x-player.pos.x,1.35-player.pos.y,z.mesh.position.z-player.pos.z),d=to.length();to.normalize();const direction=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);if(direction.dot(to)>.965&&d<best){best=d;hit=z}}
 if(hit){hit.hp--;hit.mesh.rotation.z+=rnd(-.17,.17);if(hit.hp<=0){hit.dead=true;scene.remove(hit.mesh);inventory.scrap+=Math.random()<.33?1:0;toast(hit.type.name==='BRUTE'?'Mutant down.':'Target neutralized.')}else toast('Hit. Keep your distance.')}renderHud();}
function melee(){if(!started||activePanel)return;let hit=null,dist=3;for(const z of world.zombies){if(z.dead)continue;const d=Math.hypot(z.mesh.position.x-player.pos.x,z.mesh.position.z-player.pos.z);if(d<dist){dist=d;hit=z}}if(hit){hit.hp-=2;hit.state='alert';hit.target=player.pos.clone();if(hit.hp<=0){hit.dead=true;scene.remove(hit.mesh);toast('Zombie down.')}else toast('Melee hit.');alertNearby(player.pos,28)}else toast('Nothing in reach.')}

let placement=null,ghost=null;
function beginPlace(id){closePanel();const cost=buildingCost[id];if(!canPay(cost))return toast('Not enough materials.');placement=id;const color=id==='spikes'?0xa88056:0xb8c896;ghost=new THREE.Mesh(boxGeo,new THREE.MeshStandardMaterial({color,transparent:true,opacity:.48}));ghost.scale.set(id==='barricade'?2.4:1.6,id==='barricade'?1.5:.8,id==='barricade'?.45:1.5);scene.add(ghost);toast('Left click to place · Esc to cancel')}
function placeBuild(){if(!placement||!ghost)return;const id=placement,cost=buildingCost[id];if(!canPay(cost))return toast('Not enough materials.');const pos=ghost.position.clone();pay(cost);let mesh;
 if(id==='barricade'){mesh=cube(pos.x,.8,pos.z,2.4,1.5,.45,mats.wood);for(let x=-.8;x<=.8;x+=.8)cube(pos.x+x,.8,pos.z,.1,1.9,.12,mats.rust)}
 if(id==='spikes'){mesh=cube(pos.x,.16,pos.z,1.6,.25,1.5,mats.wood);for(let x=-.55;x<=.55;x+=.35)for(let z=-.5;z<=.5;z+=.4){const spike=new THREE.Mesh(new THREE.ConeGeometry(.12,.8,4),mats.rust);spike.position.set(pos.x+x,.64,pos.z+z);spike.castShadow=true;scene.add(spike)}}
 if(id==='campfire'){const flame=new THREE.Mesh(new THREE.ConeGeometry(.42,.9,6),new THREE.MeshBasicMaterial({color:0xe37c38}));flame.position.set(pos.x,.55,pos.z);scene.add(flame);mesh=flame;const light=new THREE.PointLight(0xff9a52,2.3,17);light.position.set(pos.x,1.4,pos.z);scene.add(light)}
 if(id==='storage'){mesh=cube(pos.x,.5,pos.z,1.2,1,.95,mats.wood);cube(pos.x,.94,pos.z,1.25,.12,1,mats.rust)}
 world.props.push({id,x:pos.x,z:pos.z,mesh});scene.remove(ghost);ghost=null;placement=null;toast(`${id.toUpperCase()} placed.`);renderHud();}
function updateGhost(){if(!ghost)return;const dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);const pos=player.pos.clone().add(dir.multiplyScalar(3.2));pos.y=.65;pos.x=Math.round(pos.x*2)/2;pos.z=Math.round(pos.z*2)/2;ghost.position.copy(pos);ghost.rotation.y=player.yaw}
function takeItem(key,count){if(totalItems()+Number(count)>32)return toast('Pack is full.');inventory[key]=(inventory[key]||0)+Number(count);toast(`${itemDefs[key].label} added to pack.`);openPanelRefresh()}
function openPanelRefresh(){if($('#panelTitle').textContent==='INVENTORY')openInventory();else if(activePanel){const title=$('#panelTitle').textContent;if(title==='CRAFTING')showCraft()}}
function bindUi(){
 $('#startButton').addEventListener('click',()=>{started=true;$('#overlay').classList.add('hidden');canvas.requestPointerLock?.();toast('Find a building. Search for supplies.');});
 $('#closePanel').addEventListener('click',closePanel);$('#panel').addEventListener('click',e=>{if(e.target===$('#panel'))closePanel();if(e.target.dataset.take)takeItem(e.target.dataset.take,e.target.dataset.count);if(e.target.dataset.consume)consume(e.target.dataset.consume);if(e.target.dataset.craft){const out=e.target.dataset.craft,cost=JSON.parse(e.target.dataset.cost),amount=Number(e.target.dataset.amount);if(canPay(cost)){pay(cost);inventory[out]=(inventory[out]||0)+amount;toast(`${amount} ${itemDefs[out].label.toLowerCase()} crafted.`);showCraft();renderHud()}else toast('Missing materials.')}if(e.target.dataset.build)beginPlace(e.target.dataset.build)});
 $('#inventoryButton').onclick=openInventory;$('#craftButton').onclick=showCraft;$('#buildButton').onclick=showBuild;$('#mapButton').onclick=showMap;
 $('#restartButton').onclick=()=>location.reload();
 document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas});
 document.addEventListener('mousemove',e=>{if(!locked||!started||activePanel)return;player.yaw-=e.movementX*.0022;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch-e.movementY*.0022));camera.rotation.set(player.pitch,player.yaw,0,'YXZ')});
 canvas.addEventListener('click',()=>{if(!started)return;if(placement){placeBuild();return}if(!locked&&!activePanel){canvas.requestPointerLock?.();return}if(locked)shoot()});
 document.addEventListener('keydown',e=>{keyState[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;
  if(e.code==='KeyE'&&nearest&&!activePanel){searchLocation(nearest);nearest=null;$('#worldMarker').classList.remove('visible')}
  if(e.code==='KeyI')activePanel?closePanel():openInventory();if(e.code==='KeyC')activePanel?closePanel():showCraft();if(e.code==='KeyB')activePanel?closePanel():showBuild();if(e.code==='KeyM')activePanel?closePanel():showMap();
  if(e.code==='KeyF')melee();if(e.code==='KeyR'){const need=12-player.ammo,amount=Math.min(need,inventory.ammo);if(amount>0){player.ammo+=amount;inventory.ammo-=amount;renderHud();toast('Reloaded.')}else toast('No ammunition.')}
  if(e.code==='Escape'&&placement){scene.remove(ghost);ghost=null;placement=null;toast('Placement cancelled.')}
  if(e.code.startsWith('Digit')){const n=Number(e.code.slice(5));document.querySelectorAll('.slot').forEach((el,i)=>el.classList.toggle('active',i===n-1));if(n===3)consume('meds');if(n===4)consume('food')}
 });document.addEventListener('keyup',e=>keyState[e.code]=false);
}
bindUi();

function renderHud(){const h=Math.max(0,player.health),s=Math.max(0,player.stamina),f=Math.max(0,player.hunger),w=Math.max(0,player.thirst);$('#healthNum').textContent=Math.round(h);$('#healthBar').style.width=h+'%';$('#staminaNum').textContent=Math.round(s);$('#staminaBar').style.width=s+'%';$('#foodNum').textContent=Math.round(f);$('#foodBar').style.width=f+'%';$('#waterNum').textContent=Math.round(w);$('#waterBar').style.width=w+'%';$('#ammo').textContent=player.ammo;$('#reserve').textContent=inventory.ammo;$('#objectiveHint').textContent=`SCAVENGE THE BLOCK · ${Math.min(searches,3)} / 3 SUPPLIES`;}
function damage(amount){player.health=Math.max(0,player.health-amount);$('#damageFlash').style.opacity='.75';setTimeout(()=>$('#damageFlash').style.opacity='0',180);renderHud();if(player.health<=0){player.alive=false;document.exitPointerLock?.();$('#deathDay').textContent=String(Math.floor(dayMinutes/1440)+1).padStart(2,'0');$('#deathScreen').classList.remove('hidden')}}
function isBlocked(x,z){if(Math.abs(x)>world.size-4||Math.abs(z)>world.size-4)return true;for(const b of world.buildings){if(Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)return true}for(const p of world.props){if(p.id==='barricade'&&Math.abs(x-p.x)<1.4&&Math.abs(z-p.z)<.6)return true}return false}

let lastFrame=performance.now(),survivalTimer=0,autosaveTimer=0,weatherTimer=0;
function updatePlayer(dt){if(!started||!player.alive||activePanel)return;const forward=(keyState.KeyW||keyState.ArrowUp?1:0)-(keyState.KeyS||keyState.ArrowDown?1:0),strafe=(keyState.KeyD?1:0)-(keyState.KeyA?1:0),moving=forward!==0||strafe!==0,running=(keyState.ShiftLeft||keyState.ShiftRight)&&player.stamina>1&&moving;const speed=running?7.8:4.5;
 if(running)player.stamina=Math.max(0,player.stamina-dt*18);else player.stamina=Math.min(100,player.stamina+dt*11);
 const len=Math.hypot(forward,strafe)||1,fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw),rx=Math.cos(player.yaw),rz=-Math.sin(player.yaw),dx=(fx*forward+rx*strafe)/len*speed*dt,dz=(fz*forward+rz*strafe)/len*speed*dt;
 if(!isBlocked(player.pos.x+dx,player.pos.z))player.pos.x+=dx;if(!isBlocked(player.pos.x,player.pos.z+dz))player.pos.z+=dz;
 if(keyState.Space&&player.grounded){player.velocityY=5;player.grounded=false}if(!player.grounded){player.velocityY-=14*dt;player.pos.y+=player.velocityY*dt;if(player.pos.y<1.7){player.pos.y=1.7;player.velocityY=0;player.grounded=true}}
 camera.position.copy(player.pos);if(moving){player.runTime+=dt*(running?13:8);camera.position.y+=Math.sin(player.runTime)*.035*(running?2:1)}
 survivalTimer+=dt;if(survivalTimer>9){survivalTimer=0;player.hunger=Math.max(0,player.hunger-.16);player.thirst=Math.max(0,player.thirst-.24);if(player.hunger===0||player.thirst===0)damage(1.2);renderHud()}
}
function updateZombies(dt){if(!started||!player.alive)return;for(const z of world.zombies){if(z.dead)continue;const p=z.mesh.position,dx=player.pos.x-p.x,dz=player.pos.z-p.z,d=Math.hypot(dx,dz),nightBonus=night>.68?1.32:1;const sees=d<(z.type.name==='RUNNER'?37:26);if(sees){z.state='chase';z.target=player.pos}
 if(z.state==='alert'&&z.target){const a=Math.hypot(z.target.x-p.x,z.target.z-p.z);if(a>1){p.x+=(z.target.x-p.x)/a*z.type.speed*dt;p.z+=(z.target.z-p.z)/a*z.type.speed*dt}else z.state='idle'}
 else if(z.state==='chase'&&d>1.55){const speed=z.type.speed*nightBonus;p.x+=dx/d*speed*dt;p.z+=dz/d*speed*dt;z.mesh.rotation.y=Math.atan2(dx,dz);z.walk+=dt*speed*5;z.mesh.rotation.z=Math.sin(z.walk)*.025}
 else if(z.state==='chase'&&d<=1.55){z.attack-=dt;if(z.attack<=0){damage(z.type.damage);z.attack=1.05;toast(z.type.name==='BRUTE'?'Mutant tears into you!':'A zombie bites you!')}}
 else {z.walk+=dt*.8;p.x+=Math.sin(z.walk*.35)*dt*.18;p.z+=Math.cos(z.walk*.31)*dt*.18;z.mesh.rotation.y=Math.atan2(Math.sin(z.walk*.35),Math.cos(z.walk*.31))}
 // spike traps hurt passing zombies
 for(const trap of world.props.filter(q=>q.id==='spikes'))if(Math.hypot(p.x-trap.x,p.z-trap.z)<1.8){z.hp-=dt*2;if(z.hp<=0){z.dead=true;scene.remove(z.mesh)}}
 }
}
function updateWorld(dt){dayMinutes=(dayMinutes+dt*1.5)%1440;const hr=Math.floor(dayMinutes/60),mn=Math.floor(dayMinutes%60);night=hr<6||hr>19?1:hr<8?(8-hr)/2:hr>17?(hr-17)/2:0;$('#clock').textContent=`${String(hr).padStart(2,'0')}:${String(mn).padStart(2,'0')}`;
 const dawn=Math.max(0,Math.sin((hr-6)/13*Math.PI));const dark=Math.min(1,Math.max(.12,1-dawn*.82));scene.fog.color.setRGB(.13+dark*.21,.18+dark*.22,.16+dark*.2);scene.fog.density=.0028+dark*.002;scene.background.copy(scene.fog.color);hemi.intensity=1.2+2.1*(1-dark);sun.intensity=.32+2.6*(1-dark);sun.color.set(dark>.65?0x748aa5:0xf1d6ac);$('#weather').textContent=dark>.72?'NIGHTFALL':'OVERCAST';const d=districts.reduce((a,b)=>Math.hypot(player.pos.x-a.x,player.pos.z-a.z)<Math.hypot(player.pos.x-b.x,player.pos.z-b.z)?a:b);$('#districtName').textContent=d.name;$('#coords').textContent=`SECTOR ${String(Math.floor((player.pos.x+world.size)/52)+1).padStart(2,'0')}—${String(Math.floor((player.pos.z+world.size)/52)+1).padStart(2,'0')}`;}
function update(dt){updatePlayer(dt);updateZombies(dt);nearestInteract();updateGhost();updateWorld(dt);autosaveTimer+=dt;if(autosaveTimer>30){autosaveTimer=0;try{localStorage.setItem('afterlight-save',JSON.stringify({inventory,health:player.health,hunger:player.hunger,thirst:player.thirst,pos:player.pos.toArray(),searches}))}catch{}$('#saveStatus').textContent='SAVED · JUST NOW'}const dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);sun.position.set(player.pos.x-60,100,player.pos.z+50);sun.target.position.copy(player.pos);}
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-lastFrame)/1000,.05);lastFrame=now;if(!paused)update(dt);renderer.render(scene,camera)}
renderHud();requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
// Restore a recent survivor state; freshly generated city remains deterministic per session.
try{const saved=JSON.parse(localStorage.getItem('afterlight-save')||'null');if(saved){Object.assign(inventory,saved.inventory||{});player.health=saved.health??100;player.hunger=saved.hunger??82;player.thirst=saved.thirst??76;searches=saved.searches||0;if(saved.pos)player.pos.fromArray(saved.pos);camera.position.copy(player.pos);renderHud()}}catch{}
