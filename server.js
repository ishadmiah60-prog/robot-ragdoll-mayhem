const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const app=express(),server=http.createServer(app),io=new Server(server,{cors:{origin:true}});
app.use(express.static('public'));
const players=new Map(),MAX=10,arena={robots:Array.from({length:12},(_,i)=>({id:'bot-'+i,x:Math.cos(i/12*Math.PI*2)*13,z:Math.sin(i/12*Math.PI*2)*13,hp:100,alive:true}))};
function broadcast(){io.emit('state',{players:[...players.values()],robots:arena.robots})}
io.on('connection',s=>{
 s.on('join',data=>{if(players.size>=MAX){s.emit('event',{message:'Arena full (10 player limit).'});s.disconnect(true);return}
 players.set(s.id,{id:s.id,name:String(data.name||'Player').slice(0,16),x:0,z:20,yaw:0,mode:'coop',hp:100});s.emit('event',{message:'Welcome to Robot Ragdoll Mayhem!'});broadcast()});
 s.on('move',d=>{let p=players.get(s.id);if(!p)return;p.x=Math.max(-28,Math.min(28,Number(d.x)||0));p.z=Math.max(-28,Math.min(28,Number(d.z)||0));p.yaw=Number(d.yaw)||0;broadcast()});
 s.on('mode',d=>{let p=players.get(s.id);if(p)p.mode=d.mode==='pvp'?'pvp':'coop'});
 s.on('attack',d=>{let p=players.get(s.id);if(!p)return;const weapon=Math.max(0,Math.min(4,Number(d.weapon)||0)),damage=[22,15,40,18,28][weapon],reach=weapon===3?18:[4.8,5.3,4.3,18,5.8][weapon],dx=-Math.sin(Number(d.yaw)||0),dz=-Math.cos(Number(d.yaw)||0);
 // Server-authoritative robot damage; only nearby targets in front are accepted.
 for(const b of arena.robots){if(!b.alive)continue;let vx=b.x-p.x,vz=b.z-p.z,dist=Math.hypot(vx,vz),dot=(vx*dx+vz*dz)/(dist||1);if(dist<=reach&&(weapon===3||dot>.05)){b.hp-=damage;if(b.hp<=0){b.hp=0;b.alive=false;io.emit('event',{type:'kill',by:s.id,message:p.name+' destroyed a robot!'});setTimeout(()=>{b.hp=100;b.alive=true;broadcast()},5000)}else io.emit('event',{message:p.name+' hit a robot for '+damage+' damage.'});break}}
 broadcast()});
 s.on('disconnect',()=>{players.delete(s.id);broadcast()});
});
setInterval(broadcast,1000);
const port=process.env.PORT||3000;server.listen(port,()=>console.log('Robot Ragdoll Mayhem running on '+port));
