import * as THREE from 'three';
const $=id=>document.getElementById(id), scene=new THREE.Scene();
scene.background=new THREE.Color(0x9bc9e6);scene.fog=new THREE.Fog(0x9bc9e6,48,125);
const camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.1,200);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;document.body.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xdff3ff,0x344b3a,2.0));
const sun=new THREE.DirectionalLight(0xfff2d6,3);sun.position.set(-25,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
const mat=(c,r=.65,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const M={grass:mat(0x477d49),edge:mat(0x263642),floor:mat(0x52616c),steel:mat(0xaebbc5,.3,.72),dark:mat(0x26313c,.4,.65),blue:mat(0x2b587a,.45,.35),red:mat(0xf05a50,.35,.2),gold:mat(0xffc45b,.3,.3),white:mat(0xe5edf2,.35,.2)};
const plane=new THREE.Mesh(new THREE.PlaneGeometry(110,110),M.grass);plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;scene.add(plane);
const grid=new THREE.GridHelper(100,50,0x315f3a,0x639568);grid.position.y=.015;scene.add(grid);
function cube(x,y,z,w,h,d,material,group=scene){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o}
for(let i=-1;i<=1;i++){cube(i*36,3,-31,1,6,50,M.edge);cube(i*36,3,31,1,6,50,M.edge);cube(-31,3,i*31,50,6,1,M.edge);cube(31,3,i*31,50,6,1,M.edge)}
// Modular arena props
for(let i=0;i<8;i++){let a=i*Math.PI/4,x=Math.cos(a)*14,z=Math.sin(a)*14;cube(x,1,z,3.4,2,3.4,M.floor).rotation.y=a}
for(let i=0;i<5;i++){cube(-19+i*9,1.2,-9,5,2.4,3,M.floor).rotation.z=(i%2?-.12:.12)}
for(let x of [-24,24])for(let z of [-24,24]){cube(x,4,z,.45,8,.45,M.edge);cube(x,8.2,z,1.4,.4,1.4,M.gold);let l=new THREE.PointLight(0xffc45b,28,18);l.position.set(x,7.7,z);scene.add(l)}
const player={id:'local',name:'Player',pos:new THREE.Vector3(0,0,20),vel:new THREE.Vector3(),yaw:0,pitch:0,hp:100,ground:true,coins:0,weapon:0};
const avatar=new THREE.Group();scene.add(avatar);
function makeAvatar(group,color=M.blue){cube(0,1.25,0,.85,1.2,.48,color,group);cube(0,2.18,0,.63,.63,.63,mat(0xd7ad88),group);for(let s of [-1,1]){cube(s*.62,1.35,0,.28,.95,.3,color,group);cube(s*.23,.45,0,.35,.9,.38,M.dark,group)}}
makeAvatar(avatar);
const weaponNames=['BAT','SWORD','HAMMER','BLASTER','ELECTRO'];const weaponDmg=[22,15,40,18,28],weaponReach=[4.8,5.3,4.3,18,5.8];
const weaponButtons=weaponNames.map((n,i)=>{let b=document.createElement('button');b.textContent=(i+1)+' '+n;b.onclick=()=>selectWeapon(i);$('weaponbar').append(b);return b});
function selectWeapon(i){player.weapon=i;weaponButtons.forEach((b,j)=>b.classList.toggle('active',j===i));}
selectWeapon(0);
const robotMat=mat(0xb8c4cc,.32,.72), eyeMat=mat(0xff443b,.22,.4), robots=[];
function makeRobot(x,z,id='bot-'+robots.length){let g=new THREE.Group();scene.add(g);let parts=[];function p(w,h,d,y,m,x=0){let o=cube(x,y,0,w,h,d,m,g);parts.push({o,base:o.position.clone(),v:new THREE.Vector3(),rv:new THREE.Vector3()});return o}p(.95,1.05,.55,1.35,robotMat);p(.72,.68,.68,2.25,robotMat);for(let s of [-1,1]){p(.32,.95,.35,1.35,M.dark,s*.7);p(.38,.9,.42,.48,robotMat,s*.25);cube(s*.16,2.32,-.35,.13,.13,.05,eyeMat,g)}g.position.set(x,0,z);robots.push({id,g,parts,alive:true,hp:100,home:new THREE.Vector3(x,0,z),stun:0,kind:'robot'});return robots.at(-1)}
for(let i=0;i<12;i++){let a=i/12*Math.PI*2;makeRobot(Math.cos(a)*13,Math.sin(a)*13)}
const remotePlayers=new Map();let socket=null,online=false,mode='coop',keys={},locked=false,attackCd=0,kills=0;
function addFeed(s){$('feed').textContent=s}
function toast(s){$('toast').textContent=s;setTimeout(()=>{$('toast').textContent=''},700)}
function startGame(isOnline){$('menu').style.display='none';player.name=$('name').value.trim()||'Player';online=isOnline;if(isOnline){if(!window.io){toast('Server not connected');return}socket=io();socket.on('connect',()=>{player.id=socket.id;socket.emit('join',{name:player.name});addFeed('Connected to online arena.')});socket.on('connect_error',()=>addFeed('Could not reach multiplayer server.'));socket.on('state',state=>syncState(state));socket.on('event',e=>{addFeed(e.message);if(e.type==='kill'&&e.by===player.id)player.coins+=10});socket.on('disconnect',()=>addFeed('Disconnected from server.'))}else addFeed('Practice mode: local bots only.');renderer.domElement.requestPointerLock?.()}
$('join').onclick=()=>startGame(true);$('solo').onclick=()=>startGame(false);
function syncState(s){$('players').textContent=s.players.length+'/10';for(const p of s.players){if(p.id===player.id)continue;let r=remotePlayers.get(p.id);if(!r){let g=new THREE.Group();scene.add(g);makeAvatar(g,M.red);r={g};remotePlayers.set(p.id,r)}r.g.position.set(p.x,0,p.z);r.g.rotation.y=p.yaw;r.name=p.name}for(const [id,r] of remotePlayers){if(!s.players.some(p=>p.id===id)){scene.remove(r.g);remotePlayers.delete(id)}}}
addEventListener('keydown',e=>{keys[e.code]=true;if(/^Digit[1-5]$/.test(e.code))selectWeapon(Number(e.code.slice(5))-1);if(e.code==='Space')jump()});addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
document.addEventListener('mousemove',e=>{if(locked){player.yaw-=e.movementX*.0024;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.002,-.5,.5)}});
renderer.domElement.addEventListener('click',()=>{if(!$('menu').hidden&&$('menu').style.display!=='none' )return;if(!locked)renderer.domElement.requestPointerLock();else attack()});
function jump(){if(player.ground){player.vel.y=8;player.ground=false}}
function attack(){if(attackCd>0)return;attackCd=player.weapon===1?.28:.55;let dir=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));if(online&&socket?.connected){socket.emit('attack',{weapon:player.weapon,x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw});return}
let hit=false;for(let r of robots){if(!r.alive)continue;let d=r.g.position.clone().sub(player.pos);let dist=d.length();d.y=0;if(player.weapon===3?dist<weaponReach[3]:dist<weaponReach[player.weapon]&&d.clone().normalize().dot(dir)>.05){hit=true;r.hp-=weaponDmg[player.weapon];r.stun=1.2;let push=d.normalize().add(new THREE.Vector3(0,.55,0)).normalize();for(let p of r.parts){p.v.addScaledVector(push,player.weapon===2?15:9);p.rv.set(Math.random()*10,Math.random()*10,Math.random()*10)}if(r.hp<=0){r.alive=false;r.g.visible=false;kills++;player.coins+=10;setTimeout(()=>{r.parts.forEach(p=>{p.o.position.copy(p.base);p.o.rotation.set(0,0,0);p.v.set(0,0,0);p.rv.set(0,0,0)});r.g.position.copy(r.home);r.g.visible=true;r.hp=100;r.alive=true},4000)}}}toast(hit?'HIT!':'SWING!')}
$('mobileHit').onclick=attack;$('mobileJump').onclick=jump;
$('modeToggle').onclick=()=>{mode=mode==='coop'?'pvp':'coop';$('modeText').textContent=mode.toUpperCase();$('modeToggle').textContent=mode==='coop'?'SWITCH TO PVP':'SWITCH TO CO-OP';if(online&&socket?.connected)socket.emit('mode',{mode})};
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.04);attackCd=Math.max(0,attackCd-dt);
let f=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),rgt=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw)),m=new THREE.Vector3();if(keys.KeyW)m.add(f);if(keys.KeyS)m.sub(f);if(keys.KeyD)m.add(rgt);if(keys.KeyA)m.sub(rgt);if(m.lengthSq())m.normalize();
player.vel.x=THREE.MathUtils.damp(player.vel.x,m.x*8,12,dt);player.vel.z=THREE.MathUtils.damp(player.vel.z,m.z*8,12,dt);player.vel.y-=20*dt;player.pos.addScaledVector(player.vel,dt);if(player.pos.y<0){player.pos.y=0;player.vel.y=0;player.ground=true}player.pos.x=THREE.MathUtils.clamp(player.pos.x,-28,28);player.pos.z=THREE.MathUtils.clamp(player.pos.z,-28,28);avatar.position.copy(player.pos);avatar.rotation.y=player.yaw;
for(let b of robots){if(!b.alive)continue;if(b.stun>0)b.stun-=dt;else{let d=player.pos.clone().sub(b.g.position);d.y=0;if(d.length()>2.2){d.normalize();b.g.position.addScaledVector(d,dt*1.4);b.g.rotation.y=Math.atan2(d.x,d.z)}}for(let p of b.parts){p.v.y-=18*dt;p.o.position.addScaledVector(p.v,dt);p.o.rotation.x+=p.rv.x*dt;p.o.rotation.y+=p.rv.y*dt;p.o.rotation.z+=p.rv.z*dt;if(p.o.position.y<p.base.y){p.o.position.y=p.base.y;p.v.y=Math.abs(p.v.y)*.25;p.v.x*=.7;p.v.z*=.7;p.rv.multiplyScalar(.88)}p.v.multiplyScalar(.985);p.rv.multiplyScalar(.97)}}
if(online&&socket?.connected)socket.emit('move',{x:player.pos.x,z:player.pos.z,yaw:player.yaw});
let off=new THREE.Vector3(0,4.2,7.5).applyAxisAngle(new THREE.Vector3(0,1,0),player.yaw);camera.position.copy(player.pos).add(off);camera.lookAt(player.pos.x,player.pos.y+1.5,player.pos.z);
$('robots').textContent=robots.filter(b=>b.alive).length;$('coins').textContent=player.coins;$('health').textContent=player.hp;renderer.render(scene,camera)}
animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
