const T=THREE,V=T.Vector3,$=id=>document.getElementById(id),scene=new T.Scene(),cam=new T.PerspectiveCamera(78,1,.035,450),renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
onresize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
onresize()
scene.add(cam,new T.HemisphereLight(0xffefff,0x998bdc,1.85))
const sun=new T.DirectionalLight(0xffcca0,2.2)
sun.position.set(-5,9,3);scene.add(sun)
scene.fog=new T.FogExp2(0xff9e96,.012)
const sky=new T.Mesh(new T.SphereGeometry(350,48,32),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v);float y=d.y;vec3 c=mix(vec3(1.,.68,.48),vec3(.83,.32,.57),smoothstep(.0,.27,y));c=mix(c,vec3(.15,.14,.47),smoothstep(.2,.72,y));if(distance(d,normalize(vec3(.39,.26,-1.)))<.148&&(y>.24||fract(y*47.)>.22))c=vec3(1.,.94,.65);gl_FragColor=vec4(c,1.);}`}))
scene.add(sky)
const cube=new T.BoxGeometry(),mats={},walls=[],glass=[],bots=[],effects=[],ray=new T.Raycaster()
function box(parent,x,y,z,w,h,d,c,lit=false){
 let key=c+'_'+lit
 let o=new T.Mesh(cube,mats[key]??=lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}))
 o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
const ink=0x1b2039,blue=0x354168,ice=0x54ffff,gold=0xdcff42,red=0xff3058
function wall(x,z,w,h,d){
 let o=box(scene,x,h/2,z,w,h,d,blue);walls.push(o)
 box(o,0,.46,0,1.006,.025,1.006,ice,true)
 box(o,0,-.39,0,1.01,.18,1.01,ink)
 for(let s of [-1,1])box(o,s*.46,0,0,.035,1.01,1.01,ink)
 box(o,0,.25,0,1.005,.05,1.005,ink)
 return o
}
const floor=box(scene,0,-.5,0,80,1,80,ink)
let buildHeight=16,wallTurn=false
let arenaEdge=1000
let slowMotion=false
let stuntTime=0
const gameRate=()=>stuntTime>0||(sandbox&&slowMotion) ? .2 : 1
function checkRendezook(attempt){
 if(!attempt?.kill||attempt.award||jet?.attempt!==attempt)return
 attempt.award=true
 stuntTime=2.4
 sound(820,.36)
 showStunt(0)
}
function showStunt(dt){
 stuntTime=Math.max(0,stuntTime-dt)
 const title=$('stunt')
 title.hidden=!stuntTime
 if(!stuntTime)return
 title.style.opacity=Math.min(1,stuntTime/.45)
 title.style.transform='translateX(-50%) scale('+(1+.42*Math.exp(-15*(2.4-stuntTime)))+')'
}
let enemyStyle=0
let sandboxFrozen=true,sandbox=false,pulse=0
function panes(){
 for(let [x,z] of sandbox?[]:[[0,6],[-14,17],[14,17],[0,-17],[-29,-1],[29,-1]])
 for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
 let o=box(scene,sectorOrigin.x+x+i*1.6,.8+j*1.6,sectorOrigin.z+z,1.55,1.55,.32,0x16bdd9)
 o.material.transparent=true;o.material.opacity=.65
 box(o,0,.47,0,1,.025,1.03,ice,true);glass.push(o)
 }}
const gun=new T.Group();cam.add(gun)
function weapon(big){
 gun.clear();gun.rotation.set(0,0,0)
 for(let s of big?[-1,1]:[1]){
 let g=new T.Group();gun.add(g);g.position.set(s*.32,-.29,-.53)
 box(g,0,0,0,.17,.19,.65,ink)
 box(g,0,.05,-.07,.18,.1,.42,big?kit().color:0xa4b7c9)
 box(g,0,.113,0,.11,.035,.32,ink)
 box(g,0,.12,.15,.065,.02,.03,gold,true)
 for(let i=0;i<6;i++)box(g,0,.06,-.24+i*.04,.19,.063,.018,ink)
 box(g,0,0,-.39,.105,.11,.24,blue)
 box(g,0,0,-.49,.13,.13,.035,ice,true)
 box(g,0,-.018,.33,.12,.075,.01,blue)
 box(g,0,-.018,.34,.085,.016,.01,ice,true)
 if(!big)detailRifle(g)
 if(big){
  g.clear()
  const barrel=makeWeapon(g,selected,s,kit().color)
  barrel.rotation.y=Math.PI;barrel.scale.setScalar(.62)
  g.position.set(s*.95,-.64,-1.38)
 }
 }}
let p,v,keys,yaw,pitch,hp,charge,mech,wave,kills,ammo,reload,cd,slide,dash,hook,ground,jumps,normal,fire,live=false,end=false,time,delay,hurt,hit,ac
// Embed the MP3s so double-clicking index.html works without a web server.
const samples={}
let decoding
function loadCombatAudio(){
 return decoding??=Promise.all(Object.entries(combatAudio).map(async ([name,data])=>{
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  samples[name]=await ac.decodeAudioData(bytes.buffer)
 }))
}
function playClip(name,offset,length,rate,volume){
 if(!ac||!samples[name])return
 const src=ac.createBufferSource(),gain=ac.createGain(),now=ac.currentTime
 src.buffer=samples[name];src.playbackRate.value=rate
 const end=now+length/rate
 gain.gain.setValueAtTime(0,now)
 gain.gain.linearRampToValueAtTime(volume,now+.002)
 gain.gain.setValueAtTime(volume,end-.018)
 gain.gain.linearRampToValueAtTime(0,end)
 src.connect(gain).connect(ac.destination)
 src.start(now,offset);src.stop(end)
}
function gunshot(rate,volume,interval=.2){
 rate*=.94+Math.random()*.14
 playClip('gun',.023,Math.min(.102,interval*rate*1.25),rate,volume)
}
function sound(f,d=.1){
 if(!ac)return
 let o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.18,ac.currentTime+d);g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)
}
function remove(a,o){if(o.shadow)scene.remove(o.shadow);scene.remove(o);a.splice(a.indexOf(o),1)}
function spawn(){
 wave++
 const count=sandbox?2+wave*2:Math.min(8,4+Math.floor(mission()/3)+Math.floor(stage()/4)+wave-1)
 for(let i=0;i<count;i++){
 let heavy=i===0||((wave>=2||(!sandbox&&stage()>=6))&&i===3)||((wave===3||(!sandbox&&mission()>=7&&stage()>=8))&&i===4);let b=robot(heavy);scene.add(b);bots.push(b)
 b.position.set(...[[0,3,14],[4,5,1],[-4,4,-7],[16,6,-11],[-17,6,-14],[24,7,9],[-24,7,9],[0,9,-32]][i])
 b.shadow=new T.Mesh(shadowDisk,shadowMat);b.shadow.rotation.x=-Math.PI/2;scene.add(b.shadow);b.hp=3+wave;b.timer=1+i*.36;b.phase=i
 if(heavy)armHeavy(b,i)
 if(!sandbox){
  b.hp+=heavy?mission()*2+Math.floor(stage()/2):Math.floor(mission()/4)
  if(stage()===10&&wave===3&&i===0){
   b.boss=true;b.position.y=6.79;b.hp+=45+mission()*3;b.scale.multiplyScalar(1.4)
   b.core.material=new T.MeshBasicMaterial({color:gold});commandCrown(b)
  }
  if(i!==0)b.position.z+=((stage()*3+i*5)%9)-4
  b.position.x*=1.65;b.position.z*=1.5
  if(wave===1)b.position.add(sectorOrigin)
  else{
   const a=yaw+((i%2?1:-1)*Math.ceil(i/2)*.55)
   b.position.x=T.MathUtils.clamp(p.x-48*Math.sin(a),-992,992)
   b.position.z=T.MathUtils.clamp(p.z-48*Math.cos(a),-992,992)
  }
  for(const w of walls)if(Math.abs(b.position.x-w.position.x)<w.scale.x/2+1.5&&Math.abs(b.position.z-w.position.z)<w.scale.z/2+1.5)b.position.y=Math.max(b.position.y,w.scale.y+(b.boss?6.79:heavy?4.85:3))
 }
 b.maxHP=b.hp
 b.bar=box(b,0,1.84,0,2,.09,.1,red,true);if(heavy)armorWalker(b)
 }
 if(!sandbox)for(let i=0;i<(stage()>4?3:2);i++){
  ejectPilot({position:bots[0].position.clone().add(new V(i%2?-6:6,0,3+i*3)),phase:i})
  const unit=bots.at(-1);unit.vy=3;unit.wait=1.5+i*.5
 }
}
let mount=null,cell=false,pull=0,remount=0,notice='',noticeTime=0
let grappleGrace=0,carry=false,hopCount=0,jumpBuffer=0,launchTime=0,taps=0,tapRemaining=0
let wallGrace=0,kickNormal=null,kickTime=0,catching=false,storedShots=0,fieldPower=1
function stopField(){
 catching=false;storedShots=0
}
function returnVolley(){
 if(!catching)return
 const count=storedShots
 stopField()
 if(!count||!mech||rig.reactor)return
 const hit=aim(fireTargets()),end=hit?.point||cam.position.clone().addScaledVector(dir(),150)
 for(let i=0;i<count;i++){
  const a=i*2.4
  line(cam.localToWorld(new V(Math.cos(a)*1.7,Math.sin(a)*1.1,-2)),end,ice,.085)
 }
 if(hit?.object.unit&&!catchEnemyShots(hit.object.unit,cam.position,count,18))damageBot(hit.object.unit,count*18)
 else if(hit?.object.built)fracture(hit.object.built,end,3)
 else if(hit&&glass.includes(hit.object))breakPane(hit.object)
 burst(end,ice);gunshot(.58,.48)
}
function updateField(dt){
 if(!mech||rig.reactor||paintMode){stopField();return}
 if(!catching){fieldPower=Math.min(1,fieldPower+dt*.2);return}
 fieldPower=Math.max(0,fieldPower-dt*.34)
 for(let i=0;i<storedShots;i++){
  const a=time*3+i*2.4
  const q=cam.localToWorld(new V(Math.cos(a)*1.6,Math.sin(a)*.95,-2.7))
  const orb=box(scene,...q.toArray(),.14,.14,.14,ice,true)
  orb.geometry=jointGeo;orb.life=.03;effects.push(orb)
 }
 if(!fieldPower)returnVolley()
}
function reset(){
 clearBase()
 stuntTime=0;showStunt(0)
 if(jet)leaveJet()
 clearChute()
 if(airframe?.bandit)airframe=null
 endRepair()
 endPull()
 resetFront()
 stopField();fieldPower=1;wallGrace=kickTime=0;kickNormal=null
 leaveFreecam()
 finisher=null;strike=0;setPaintMode(false);nextBall=0;loadScars()
 chase=false;outside=false
 if(rig?.ram?.throwArm)scene.remove(rig.ram.throwArm.arm)
 if(boarding)scene.remove(boarding.pickup.arm)
 if(leaving){scene.remove(leaving.arm);leaving=null}
 boarding=null
 slowMotion=false
 lastWheel=-1
 sandboxFrozen=true
 grappleGrace=0;carry=false;hopCount=jumpBuffer=0
 launchTime=0
 taps=0
 abilityCD=boost=0;clearCraters()
 buildSector()
 pulse=0
 mount=null;cell=false;pull=remount=noticeTime=0;gun.visible=true
 if(rig){scene.remove(rig,rig.pad);rig=null}
 for(let a of [glass,bots,effects])while(a.length)remove(a,a[0])
 panes();launcher=0;owned.clear();weapon(false);p=sandbox?new V():sectorOrigin.clone().add(new V(0,0,60));v=new V();keys={};hp=100;ammo=32
 yaw=pitch=charge=mech=wave=kills=reload=cd=slide=dash=jumps=time=delay=hurt=hit=0
 placeArsenal();charge=100;ground=true;normal=hook=null;fire=end=false;if(!sandbox){spawn();deploySquad()}
 if(!sandbox)brief()
 else $("brief").textContent="Sandbox • 1–3 Spawn • G Freeze/unfreeze • 0 Clear"
}
function menu(title){
 stopField()
 leaveFreecam()
 stopBrush()
 taps=0
 $('hangar').hidden=!end
 $('campaign').hidden=true
 $('dev').hidden=true;$('home').hidden=false
 live=false;fire=false;keys={};hook=null;$('hud').hidden=true;$('menu').style.display='flex';$('status').textContent=title;$('start').textContent=end?'REDEPLOY ↗':'RESUME ↗'
}
$('start').onclick=()=>{ac??=new AudioContext();ac.resume();loadCombatAudio().catch(console.error);document.body.requestPointerLock()}
document.onpointerlockchange=()=>{
 if(document.pointerLockElement){$('hangar').hidden=true;$('campaign').hidden=true;$('dev').hidden=true;if(end)reset();live=true;$('menu').style.display='none';$('hud').hidden=false}
 else if(live)menu('PAUSED / '+sectorName()+' / WAVE '+wave)
}
function finish(msg){end=true;menu(msg+' / '+kills+' KILLS');document.exitPointerLock()}
onmousemove=e=>{
 if(free){
  free.eye.rotation.y-=e.movementX*.0023
  free.eye.rotation.x=T.MathUtils.clamp(free.eye.rotation.x-e.movementY*.0023,-1.57,1.57)
  return
 }
 if(live&&!repair&&!finisher&&!boarding&&!leaving&&!rig?.ram?.throwArm){yaw-=e.movementX*.0023;pitch=T.MathUtils.clamp(pitch-e.movementY*.0023,-1.48,1.48)}}
const dir=()=>cam.getWorldDirection(new V())
function aim(targets){scene.updateMatrixWorld();ray.set(cam.position,dir());return ray.intersectObjects(targets,false)[0]}
oncontextmenu=e=>e.preventDefault()
onmousedown=e=>{
 if(free)return
 if(!live||repair||finisher||boarding||leaving||rig?.ram?.lift>0)return
 if(chute?.returning)return
 if(jet){if(!e.button)fire=true;if(e.button===2&&time>=jet.ready){fireRocket(2);jet.missile=time;jet.ready=time+1.6}return}
 if(paintMode){if(e.button===0||e.button===2){brush=e.button;paintStroke()}return}
 if(e.button===2&&mech&&!rig.reactor&&fieldPower>.1){catching=true;fire=false;return}
 if(!e.button&&!catching)fire=true
 if(e.button===2&&!mech&&!mount&&!chute)startGrapple()
}
function releaseGrapple(){
 if(!hook)return
 hook=null
 if(mech||mount||Math.hypot(v.x,v.z)<1)return
 carry=true;hopCount=0;grappleGrace=.18
}
onmouseup=e=>{if(e.button===brush)stopBrush();if(!e.button)fire=false;if(e.button===2){returnVolley();releaseGrapple()}}
onkeyup=e=>{keys[e.code]=false;if(free)free.keys[e.code]=false}
onkeydown=e=>{
 if(!live||repair||finisher||boarding||leaving||e.repeat)return
 if(!free&&sandbox&&e.code==='Digit7'){createBase();return}
 if(e.code==='KeyE'){
  if(insideBase()){keys.KeyE=true;return}
  const target=hijackTarget()
  if(target){hijack(target);return}
 }
 if(!free&&e.code==='Digit5'&&!mech&&!mount&&!rig?.ram){
  if(jet)leaveJet()
  else if(chute){
   if(!chute.returning){
    chute.returning=true;chute.start=p.clone();chute.t=0
    chute.duration=.3+Math.min(.7,p.distanceTo(airframe.position)/160)
    keys={};fire=false;gun.visible=false;sound(680,.25)
   }
  }else launchJet()
  return
 }
 if(chute&&(chute.returning||['KeyE','Space','KeyN'].includes(e.code)))return
 if(sandbox&&!free&&e.code==='Digit6'){spawnBandit();return}
 if(jet&&(!sandbox||!['KeyG','KeyL','Digit0','Digit1','Digit2','Digit3'].includes(e.code))){keys[e.code]=true;return}
 if(sandbox&&e.code==='KeyN'){
  if(free)leaveFreecam()
  else if(!rig?.ram?.throwArm)enterFreecam()
  return
 }
 if(free){
  if(e.code==='KeyJ')free.paused=!free.paused
  if(e.code==='KeyH')free.label.hidden=!free.label.hidden
  free.keys[e.code]=true
  if(e.code!=='KeyG'&&e.code!=='KeyL')return
 }
 if(sandbox&&mech&&e.code==='KeyI'){
  setPaintMode(!paintMode);fire=false;releaseGrapple();return
 }
 if(paintMode&&e.code==='KeyK'){stopBrush();clearPaint();return}
 if(paintMode&&['Minus','Equal'].includes(e.code)){
  brushSize=T.MathUtils.clamp(brushSize+(e.code==='Equal'?1:-1),0,4);return
 }
 if(sandbox&&['BracketLeft','BracketRight'].includes(e.code)){cycleRig(e.code==='BracketRight'?1:-1);return}
 if(sandbox&&['KeyB','KeyV','KeyT','KeyX','KeyZ','KeyH'].includes(e.code)){buildKey(e.code);return}
 if(sandbox&&e.code==='KeyL'){
  slowMotion=!slowMotion
  return
 }
 if(sandbox&&e.code==='KeyG'){
  sandboxFrozen=!sandboxFrozen
  for(const b of bots){b.frozen=sandboxFrozen;if(b.frozen)cancelCounter(b)}
  sound(sandboxFrozen?280:610)
  return
 }
 if(rig?.ram?.lift>0){if(e.code.startsWith('Shift')||e.code==='Space')keys[e.code]=true;return}
 keys[e.code]=true
 if(sandbox&&/^Digit[0123]$/.test(e.code)){sandboxTarget(Number(e.code.slice(-1)));return}
 if(mech&&rig.reactor&&e.code!=='KeyE'&&e.code!=='KeyP')return
 if(e.code==='KeyO'){firstExit=!firstExit;notice=firstExit?'EXIT • FIRST PERSON':'EXIT • EXTERIOR';noticeTime=2;return}
 if(!mount&&!mech&&!reload&&e.code==='Digit4'){
  const crate=nearArsenal()
  if(crate)owned.add(crate.kind)
  const next=crate?.kind||[...owned].find(id=>id!==launcher)
  if(next===launcher||(!next&&launcher))return
  if(!next){notice='FIND A WEAPON CRATE ON RADAR';noticeTime=2;return}
  mags[launcher?launcher+1:rail?1:0]=ammo
  launcher=next;ammo=mags[next+1];weapon(false);cd=Math.max(cd,.26);sound(640,.15);return
 }
 if(!mount&&!mech&&e.code==='KeyU'&&!reload){
  if(launcher){
   mags[launcher+1]=ammo;launcher=0
  }else{
   mags[rail?1:0]=ammo;rail=!rail
  }
  ammo=mags[rail?1:0];weapon(false);cd=Math.max(cd,.24);sound(420);return
 }
 if(!mount&&!mech&&e.code==='KeyC'&&surgeReady<=time){
  surgeEnd=time+3.2;surgeReady=time+(sandbox?3.2:13)
  hp=Math.min(100,hp+20);sound(580,.4);return
 }
 if(mech&&e.code==='KeyR'&&core>=100&&!paintMode&&!mount){
  if(!rig.cast)startCore(rig,selected);return
 }
 if(e.code==='KeyP'&&mech){chase=!chase;sound(310,.09);return}
 if(e.code==='KeyC'&&mech&&abilityCD<=0)activateKit()
 if(e.code==='KeyQ'&&rig&&!rig.drop&&pulse<=0)repel()
 if(mount){
  if(extraction?.grenade||pull>=.85)return
  if(e.code==='KeyR')throwMountedGrenade()
  if(e.code==='Space')dismount()
  return
 }
 if(e.code==='Space'&&!mech&&!ground&&(normal||wallGrace>0)&&!hook){
  const n=normal||kickNormal
  v.addScaledVector(n,15-v.dot(n));v.y=11.8
  wallGrace=slide=jumpBuffer=0;kickTime=.18;normal=null
  jumps=1;carry=true;grappleGrace=.3;sound(390,.11);return
 }
 if(e.code==='Space'&&!mech&&carry&&slideHeld()){
  if(ground)hop()
  else jumpBuffer=.16
  return
 }
 if(e.code==='Space'&&!mech&&(ground||normal||jumps<2)){
 if(normal){v.addScaledVector(normal,13);jumps=1}else jumps++
 ground=false;slide=0;v.y=11;sound(330)
 }
 if(e.code.startsWith('Shift')&&dash<=0&&(ground||mech)){
 dash=mech?2:.95;slide=mech?(sandbox?.58:.23):.58
 if(mech){
  const thrust=new V(+!!keys.KeyD-!!keys.KeyA,0,+!!keys.KeyS-!!keys.KeyW)
  if(!thrust.lengthSq())thrust.z=-1
  thrust.applyAxisAngle(new V(0,1,0),yaw).setLength(sandbox?44:29)
  v.x=thrust.x;v.z=thrust.z
 }else if(!carry&&Math.hypot(v.x,v.z)<26){
  v.x=-Math.sin(yaw)*26;v.z=-Math.cos(yaw)*26
 }
 if(!mech)carry=true
 sound(180)
 }
 if(e.code==='KeyR'&&!sandbox&&!mech&&ammo<capacity()&&!reload)reload=1.1
 if(e.code==='KeyM')callRig()
 if(e.code==='KeyF')melee()
 if(e.code==='KeyE'){if(mech)tapEject();else board()}
 if(e.code==='KeyY'&&!mech&&rig?.hatchOpen){rig.hatchOpen=false;sound(128,.4)}
}
function burst(at,c){
 for(let i=0;i<13;i++){
 let o=box(scene,...at.toArray(),.11,.22,.1,c,true)
 o.vel=new V().randomDirection().multiplyScalar(8);o.life=.42;effects.push(o)
 }}
function line(a,b,c,w=.025){
 let o=box(scene,...a.clone().lerp(b,.5).toArray(),w,w,a.distanceTo(b),c,true)
 o.lookAt(b);o.life=.055;effects.push(o);return o
}
function breakPane(o){burst(o.position,ice);remove(glass,o);sound(1200)}
// Pilot hits deplete the same reserve as the passive reactor burn.
function playerHit(b,amount,pilotRocket=false,attempt=chute){
 if(attempt&&b.bandit&&b.hp>0&&amount>=b.hp){
  attempt.kill=true
  checkRendezook(attempt)
 }
 if((mech&&!pilotRocket)||!b.reactor)return damageBot(b,amount)
 b.reactor=Math.max(0,b.reactor-amount*burnSeconds/120)
 b.bar.scale.x=2*b.reactor/burnSeconds
 hit=.16
 if(!b.reactor)destroyCore(b)
}
function destroyCore(b){
 if(mount===b)dismount()
 if(hook?.walker===b)releaseGrapple()
 if(!b.frozen)ejectPilot(b)
 damageBot(b,0,true)
}
function coreLabel(b){
 return (b.frozen?'FROZEN CORE ':'REACTOR ')+Math.ceil(100*b.reactor/burnSeconds)+'%'
}
function damageBot(b,amount,disableEjection=false,blastOrigin=null){
 if(b.heavy&&!blastOrigin&&!disableEjection){
  if(b.reactor)return
  amount=coreArmor(b,amount)
  if(!amount)return
  const absorbed=Math.min(amount,b.shield)
  b.shield-=absorbed;amount-=absorbed
  b.guard.scale.x=2*b.shield/50
  if(absorbed)burst(b.position,ice)
 }
 b.hp=Math.max(0,b.hp-amount)
 b.bar.scale.x=2*Math.max(0,b.hp)/b.maxHP
 if(b.pilot&&amount>0&&!b.executed)impactSpray(b.position.clone().add(new V(0,.36,0)),true,b.hp===0)
 if(b.heavy&&amount>0&&!b.shield)impactSpray(b.position,false,false)
 if(b.hp>0)return
 if(b.heavy&&!blastOrigin&&!disableEjection){enterReactor(b);return}
 if(b.heavy&&!b.frozen&&!disableEjection)ejectPilot(b)
 if(b.loot&&!cell){cell=true;notice='BATTERY RECOVERED';noticeTime=2}
 remove(bots,b);kills++
 if(b.bandit)crashBandit(b,blastOrigin)
 else if(blastOrigin)blastWreck(b,blastOrigin)
 else if(b.heavy)detonate(b.position,true)
 else if(b.pilot){scatterSuit(b);sound(65,.32)}
 else launchWreck(b)
 if(!rig)charge=Math.min(100,charge+25)
 if(!mech)hp=Math.min(100,hp+9)
}
function shoot(){
 lastShot=time
 if(!mech&&launcher)return fireRocket(launcher)
 const k=kit(),powered=mech&&boost>0
 cd=mech?k.interval*(powered&&selected===1?.44:1):rail?.62:.085;gunshot(mech?.78:rail?.52:1,mech?.48:.38,cd)
 if(!sandbox&&!mech&&!--ammo)reload=1.1
 let a=aim(fireTargets())
 let at=a?.point||cam.position.clone().addScaledVector(dir(),90)
 if(mech&&outside){
  poseDrivenRig()
  for(const {arm} of rig.limbs){
   const muzzle=arm.localToWorld(new V(0,-.75,rig.muzzle))
   line(muzzle,at,k.color,Math.min(.18,k.interval*.24))
   ember(muzzle,new V(0,.4,0),.29,.085)
  }
 }else for(let g of gun.children)line(g.localToWorld(new V(0,0,-.5)),at,mech?k.color:ice,mech?Math.min(.18,k.interval*.24):.018)
 if(disableCockpit(a?.object))return
 if(a?.object.unit&&catchEnemyShots(a.object.unit,cam.position,1,mech?k.damage:rail?12:1))return
 if(!mech){
  const flash=box(scene,...gun.children[0].localToWorld(new V(0,0,rail?-.88:-.55)).toArray(),.115,.095,.16,rail?0xff8f28:0xffdd77,true)
  flash.geometry=jointGeo;flash.quaternion.copy(cam.quaternion);flash.life=.048;effects.push(flash)
 }
 if(!mech&&rail)line(cam.localToWorld(new V(.28,-.18,-.75)),at,0xffb13b,.075)
 if(a&&glass.includes(a.object))breakPane(a.object)
 if(a&&(a.object===floor||walls.includes(a.object))&&!(mech&&a.object.built))markImpact(a)
 for(let b of [...bots]){
 if(a?.object.unit!==b&&!(mech&&b.position.distanceTo(at)<k.radius))continue
 hit=.13
 let damage=mech?k.damage:rail?(b.heavy?22:9):1
 if(mech&&selected===4)damage+=Math.max(0,9-Math.floor(cam.position.distanceTo(at)/2))
 if(powered&&selected===8)hp=Math.min(400,hp+3)

 if(!b.reactor&&!rig?.cast&&b.cast?.id!==7)core=Math.min(100,core+Math.min(22,damage*2))
 playerHit(b,a?.object===b.socket&&b.socket ? damage*2 : damage)
 }
 if(mech&&a){
  if(a.object.built)fracture(a.object.built,at,Math.min(6,2.3+k.damage*.18),false)
  if(k.interval>=.24)burst(at,k.color)
  if(!a.object.built&&k.radius>=4&&(a.object===floor||walls.includes(a.object))&&a.face.normal.y>.9)makeCrater(at,k.radius*.31)
  for(let o of [...glass])if(o.position.distanceTo(at)<k.radius)breakPane(o)
 }
}
function startGrapple(){
 const parts=[]
 for(const b of bots){
  if(b.heavy)b.traverseVisible(m=>{if(m.unit===b)parts.push(m)})
 }
 const hit=aim([...walls,floor,...glass,...parts])
 if(!hit)return
 hook=hit.point
 if(hit.object.built)hook.anchor=hit.object
 if(hit.object.unit){
  hook.walker=hit.object.unit
  slide=0
 }
 sound(800)
}
function reelWalker(){
 const b=hook.walker
 if(!bots.includes(b)){releaseGrapple();return}
 b.localToWorld(hook.copy(b.cell.position))
 const path=hook.clone().sub(cam.position)
 const blocker=new T.Raycaster(cam.position,path.clone().normalize(),0,path.length())
 if(blocker.intersectObjects(walls,false).length){releaseGrapple();return}
 // Aim the pilot's feet above the shoulders while keeping the cable on the pack.
 v.copy(hook).sub(p).multiplyScalar(9).clampLength(0,32)
}
function slideHeld(){return keys.ShiftLeft||keys.ShiftRight}
function hop(){
 hopCount++;ground=false;jumps=1;slide=jumpBuffer=0;v.y=6.8;sound(305,.055)
}
function move(dt){
 grappleGrace-=dt; jumpBuffer-=dt;wallGrace-=dt;kickTime-=dt
 if(mech||hook||mount){carry=false;hopCount=0}
 if(!chute&&!mech&&!hook&&slideHeld()&&Math.hypot(v.x,v.z)>12)carry=true
 if(carry&&ground&&!slideHeld()&&slide<=0&&grappleGrace<=0){carry=false;hopCount=0}
 let input=new V(+!!keys.KeyD-!!keys.KeyA,0,+!!keys.KeyS-!!keys.KeyW).normalize().applyAxisAngle(new V(0,1,0),yaw).multiplyScalar(mech?8:time<surgeEnd?23:normal?19:13)
 // Steer toward camera-relative input while preserving launch and grapple speed.
 if((carry||(mech&&slide>0))&&input.lengthSq()){
  const turn=Math.atan2(v.z*input.x-v.x*input.z,v.x*input.x+v.z*input.z)
  v.applyAxisAngle(new V(0,1,0),T.MathUtils.clamp(turn,-12*dt,12*dt))
 }
 if(carry){
  if(ground&&slideHeld())slide=Math.max(slide,.06)
  if(!ground&&slideHeld()&&launchTime>0&&launchTime<.26)v.y=Math.min(v.y,-38)
 }

 launchTime=Math.max(0,launchTime-dt)
 if(hook||mech)launchTime=0

 if(mech&&rig.reactor)input.set(0,0,0)
 if(!chute&&!hook&&!carry&&slide<=0&&launchTime<=0)for(let k of ['x','z'])v[k]+=(input[k]-v[k])*Math.min(1,dt*(ground?15:2.6))
 v.y-=dt*(normal&&v.y<=0?2:26)
 if(chute){
  carry=false;normal=null
  v.y=Math.max(-4.5,v.y)
  for(const k of ['x','z'])v[k]=T.MathUtils.lerp(v[k],input[k]*1.5,dt*1.25)
 }
 if(hook?.walker)reelWalker()
 else if(hook){
  const rope=hook.clone().sub(cam.position),length=rope.length()
  rope.normalize()
  const tangent=input.clone().addScaledVector(rope,-input.dot(rope))
  const cap=Math.max(46,v.length())
  v.addScaledVector(tangent,dt*3.1).addScaledVector(rope,dt*72).clampLength(0,cap)
  if(length<2.2)releaseGrapple()
 }
 normal=null;ground=false
 let height=mech?7.3:slide>0?1:1.85,r=mech?1.65:.46
 if(sandbox&&mech&&slide>0){
  const next=p.clone().addScaledVector(v,dt)
  const hits=new Set()
  for(const w of walls){
   if(w.built&&Math.abs(w.position.x-next.x)<w.scale.x/2+r+.12&&Math.abs(w.position.z-next.z)<w.scale.z/2+r+.12&&
     w.position.y+w.scale.y/2>p.y+.01&&w.position.y-w.scale.y/2<next.y+height)hits.add(w.built)
  }
  for(const structure of hits)fracture(structure,next,0,true)
 }
 for(let k of ['y','x','z']){
 let old=p[k];p[k]+=v[k]*dt
 if(!sandbox&&carry&&k!=='y'&&Math.abs(p[k])>arenaEdge-r&&p[k]*v[k]>0){
  p[k]=Math.sign(p[k])*(2*(arenaEdge-r)-Math.abs(p[k]))
  v[k]*=-1
 }
 if(p.y<=0){p.y=v.y=0;ground=true}
 for(let o of [...walls,...glass]){
 let q=o.position,s=o.scale,dx=Math.abs(p.x-q.x)-s.x/2,dz=Math.abs(p.z-q.z)-s.z/2
 if(p.y>=q.y+s.y/2||p.y+height<=q.y-s.y/2||dx>=r+.12||dz>=r+.12)continue
 if(glass.includes(o)&&(mech||carry||launchTime>0||slide>0||hook)){breakPane(o);continue}
 if(k!=='y'&&kickTime<=0&&!mech&&Math.hypot(v.x,v.z)>5&&Math.abs(dx-dz)>.1){
 let axis=dx>dz?'x':'z'
 if(Math.abs(v[axis==='x'?'z':'x'])>5){normal=new V();normal[axis]=Math.sign(p[axis]-q[axis])}
 }
 if(dx>=r-1e-6||dz>=r-1e-6)continue
 if(k!=='y'&&!mech&&!hook&&keys.KeyW&&keys.Space&&v.y<=5&&v.y>-17&&
    q.y+s.y/2-p.y<1.45&&Math.abs(input[k])>6&&!glass.includes(o)){
  const top=q.y+s.y/2
  const blocked=walls.some(w=>w!==o&&Math.abs(p.x-w.position.x)<w.scale.x/2+.47&&Math.abs(p.z-w.position.z)<w.scale.z/2+.47&&w.position.y+w.scale.y/2>top&&w.position.y-w.scale.y/2<top+1.9)
  if(!blocked){
   liftOffset=top-p.y;p.y=top+.01;v.y=2.6;v[k]=input[k];normal=null;jumps=1
   sound(255,.09);continue
  }
 }
 if(k==='y'){
 if(old>=q.y+s.y/2){p.y=q.y+s.y/2;ground=true}
 else if(old+height<=q.y-s.y/2)p.y=q.y-s.y/2-height
 else continue
 }else p[k]=q[k]+Math.sign(old-q[k])*(s[k]/2+r)
 v[k]=0
 }}
 if(rig&&!mech&&!rig.ram&&!rig.drop&&p.y<rig.position.y+3&&p.y+height>rig.pad.position.y){
 let offset=p.clone().sub(rig.position);offset.y=0
 if(offset.length()<2.55){if(!offset.length())offset.x=1;offset.setLength(2.55);p.x=rig.position.x+offset.x;p.z=rig.position.z+offset.z}
 }
 if(carry&&Math.hypot(v.x,v.z)<1){carry=false;hopCount=0}
 if(carry&&ground&&slideHeld()){
  slide=Math.max(slide,.06)
  if(keys.Space||jumpBuffer>0)hop()
 }
 if(ground){jumps=0;normal=null;wallGrace=0}else if(normal){
  kickNormal=normal.clone();wallGrace=.15
  v.y=Math.max(-1,v.y);jumps=1
  const axis=normal.x?'z':'x'
  if(Math.abs(v[axis])<19)v[axis]+=Math.sign(v[axis])*dt*26
 }
 for(const k of ['x','z']){
  const limit=arenaEdge-r
  if(sandbox&&Math.abs(p[k])>=limit&&p[k]*v[k]>0)v[k]=0
  p[k]=T.MathUtils.clamp(p[k],-limit,limit)
 }
 liftOffset*=Math.exp(-dt*14);cam.position.copy(p);cam.position.y+=height-.2-liftOffset
 const focus=!mech&&(keys.AltLeft||keys.KeyJ)&&!hook&&!slide
 const recoil=Math.max(0,1-(time-lastShot)/(rail&&!mech?.24:.11))
 lean+=((normal?.19*normal.dot(new V(Math.cos(yaw),0,-Math.sin(yaw))):0)-lean)*dt*12
 cam.rotation.set(pitch+recoil*(rail&&!mech?.046:.012),yaw,lean,'YXZ')
 cam.fov+=((focus?(rail?39:59):launchTime>0?108:slide>0||hook||time<surgeEnd?96:normal?88:78)-cam.fov)*dt*9;cam.updateProjectionMatrix()
 gun.rotation.x=strike?-.48*Math.sin(Math.PI*strike/.55):0
 gun.position.set(0,reload?-.22:ground&&input.length()?Math.sin(time*15)*.009:0,Math.max(0,Math.min(.33,cd))*(mech?.35:.65))
 if(!mech){
  gun.position.x=focus?-.32:.014*Math.sin(time*12)*Number(ground&&input.lengthSq()>0)
  gun.position.z=focus?-.09:recoil*.085
  gun.position.y+=focus?.135:0
  gun.rotation.z=reload?-.64*Math.sin(Math.PI*reload/1.1):0
 }
 if(hook)line(cam.localToWorld(new V(-.28,-.2,-.5)),hook,gold).life=.001
}
let jet=null,airframe
function buildJet(){
 const plane=new T.Group(),titanium=0xaac2ce
 function panel(points,color){
  const shape=new T.Shape()
  points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z))
  shape.closePath()
  const wing=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.13,bevelEnabled:false}),new T.MeshLambertMaterial({color}))
  wing.rotation.x=-Math.PI/2;plane.add(wing);return wing
 }
 panel([[0,-5],[-.88,-.6],[-.7,3],[.7,3],[.88,-.6]],titanium)
 box(plane,0,.22,0,1,.45,5.4,blue)
 const hood=box(plane,0,.61,-1,.92,.62,2.6,0x12617e)
 hood.geometry=jointGeo;plane.canopy=hood
 box(plane,0,.48,1.4,.56,.28,2.35,ink)
 plane.plumes=[]
 for(const d of [-1,1]){
  panel([[d*.5,-2.6],[d*5.4,2.1],[d*5.4,2.54],[d*.6,1.96]],titanium)
  panel([[d*3.3,.15],[d*5.4,2.1],[d*5.4,2.54],[d*4.4,2.47]],blue).position.y=.02
  panel([[d*.6,1],[d*2.8,3.5],[d*1,3.1]],blue)
  const fin=panel([[0,0],[1.5,1.38],[1.5,2.1],[0,1.88]],blue)
  fin.position.set(d,0,1)
  fin.quaternion.setFromUnitVectors(new V(1,0,0),new V(d*.38,.925,0).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2))
  box(plane,d*5.28,.12,2.24,.17,.13,.42,d===1?ice:red,true)
  box(plane,d*2.5,-.15,.65,.24,.26,2.5,ink)
  box(plane,d*2.5,-.15,-.6,.18,.18,.2,gold,true)
  box(plane,d*.98,.1,.5,.82,.75,4.7,ink)
  box(plane,d*.98,.49,.35,.19,.04,3.9,0xff7226,true)
  box(plane,d*.98,.1,2.88,.66,.56,.22,ice,true)
  plane.plumes.push(box(plane,d*.98,.1,3.35,.35,.32,1,0x32bcff,true))
 }
 return plane
}
let flightDeck
function flightControls(deck){
 const rubber=0x101925,cloth=0x354357,plate=0x889ca9
 function control(side){
  const right=side>0,accent=right?ice:0xff9e36
  const grip=new T.Group();deck.add(grip)
  grip.scale.set(.79*side,.9,.85)
  box(grip,0,-.17,0,.062,.37,.065,rubber)
  box(grip,0,-.11,0,.092,.038,.086,plate)
  box(grip,0,.077,0,right?.105:.165,.082,.085,rubber)
  box(grip,0,.119,0,right?.092:.15,.012,.075,plate)
  box(grip,.024,.086,.046,.034,.016,.01,accent,true)
  const button=box(grip,-.025,.086,.048,.03,.03,.015,right?red:gold,true)
  const palm=new T.Group();grip.add(palm)
  palm.position.set(.038,-.017,.045)
  box(palm,.007,0,0,.105,.14,.068,cloth)
  box(palm,.008,-.008,.037,.091,.092,.02,rubber)
  box(palm,.008,-.004,.05,.074,.069,.013,plate)
  for(let i=-1;i<=1;i++)box(palm,.008,i*.014,.058,.049,.005,.004,cloth)
  const fingers=[]
  for(let i=0;i<4;i++){
   const finger=new T.Group();palm.add(finger);fingers.push(finger)
   finger.position.set(.043,.055-i*.032,-.006)
   box(finger,0,0,-.032,.04,.029,.079,cloth)
   box(finger,-.036,0,-.07,.099,.028,.034,rubber)
   box(finger,0,0,.011,.033,.025,.022,plate)
  }
  const thumb=new T.Group();palm.add(thumb);thumb.position.set(-.034,.011,.014)
  box(thumb,-.024,.022,0,.039,.064,.041,cloth).rotation.z=.74
  box(thumb,-.046,.063,0,.037,.054,.039,rubber)
  box(thumb,-.046,.067,.021,.027,.033,.008,plate)
  const sleeve=new T.Group();palm.add(sleeve)
  sleeve.position.set(.019,-.065,0);sleeve.rotation.z=.48;sleeve.rotation.x=-.28
  box(sleeve,0,-.186,0,.147,.32,.125,cloth)
  box(sleeve,0,-.038,0,.14,.065,.12,rubber)
  box(sleeve,0,-.048,0,.144,.01,.123,accent,true)
  box(sleeve,0,-.15,.061,.113,.116,.018,plate)
  return {grip,thumb,button,trigger:fingers[0]}
 }
 const stick=control(1),throttle=control(-1)
 return (dt,turn)=>{
  const ease=1-Math.exp(-14*dt)
  const mouseX=T.MathUtils.clamp(((jet.lastYaw??yaw)-yaw)*10,-1,1)
  const mouseY=T.MathUtils.clamp((pitch-(jet.lastPitch??pitch))*12,-1,1)
  jet.lastYaw=yaw;jet.lastPitch=pitch
  jet.rollInput+=((mouseX-turn)*.85-jet.rollInput)*ease
  jet.pullInput+=(mouseY-jet.pullInput)*ease
  const kick=Math.max(0,1-(time-jet.shot)/.1)
  const launch=Math.max(0,1-(time-jet.missile)/.36)
  const power=jet.speed/155
  stick.grip.position.set(.358+.036*jet.rollInput,-.345+.038*kick-.025*jet.pullInput,-.6+.03*jet.pullInput+.018*launch)
  stick.grip.rotation.set(.04+.39*jet.pullInput+.17*kick,0,-.16-.34*jet.rollInput)
  stick.trigger.rotation.y=.63*kick
  stick.trigger.position.y=.055-.014*kick
  stick.thumb.rotation.z=-.31*launch
  stick.button.position.z=.048-.012*launch
  throttle.grip.position.set(-.37,-.352+.038*power,-.59-.04*power)
  throttle.grip.rotation.set(.35-.62*power,0,.2-.08*jet.rollInput)
 }
}
function buildFlightDeck(){
 const deck=new T.Group(),shell=0x192736,rim=0x495d6b,black=0x08121c
 cam.add(deck)
 function brace(x,y,u,w,width,color,z=-1){
  const m=box(deck,(x+u)/2,(y+w)/2,z,Math.hypot(x-u,y-w),width,.045,color)
  m.rotation.z=Math.atan2(w-y,u-x)
 }
 for(const side of [-1,1]){
  const path=[[.39,-.52],[.83,-.26],[.96,.34],[.81,.82],[.51,1.05]]
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i]
   brace(side*a,b,side*c,d,.085,black)
   brace(side*a,b,side*c,d,.059,rim,-.994)
   brace(side*a,b,side*c,d,.04,shell,-.982)
   box(deck,side*a,b,-.95,.017,.017,.012,0xb0bdc1)
  }
  brace(side*.47,-.48,side*1.05,-.34,.17,black)
  brace(side*.47,-.46,side*1.05,-.32,.025,rim,-.98)
  brace(side*.66,-.397,side*.85,-.35,.009,ice,-.95)
  box(deck,side*.69,-.79,-1,.72,.72,.21,shell)
  for(let i=0;i<8;i++)box(deck,side*(.54+i*.043),-.54,-.875,.025,.06,.025,i%4?black:0xffb34e,i%4===0)
  brace(side*.18,-.5,side*.28,-.26,.035,black,-.92)
  brace(side*.28,-.26,side*.28,-.12,.012,rim,-.92)
 }
 box(deck,0,-.786,-1,1,.64,.18,black)
 box(deck,0,-.766,-.96,.91,.55,.13,rim)
 box(deck,0,-.756,-.925,.875,.51,.112,shell)
 const screen=document.createElement('canvas');screen.width=960;screen.height=248
 const texture=new T.CanvasTexture(screen);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 const panel=new T.Mesh(new T.PlaneGeometry(.78,.202),new T.MeshBasicMaterial({map:texture}))
 panel.position.set(0,-.62,-.858);deck.add(panel)
 deck.refresh=()=>{
  const c=screen.getContext('2d')
  c.fillStyle='#04141d';c.fillRect(0,0,960,248)
  c.textAlign='center'
  for(const [x,label,value] of [[146,'ALT M',Math.round(p.y)],[480,'HDG',String((Math.round(-yaw*180/Math.PI)%360+360)%360).padStart(3,'0')],[814,'KM/H',Math.round(v.length()*3.6)]]){
   c.fillStyle='#74d6df';c.font='bold 30px monospace';c.fillText(label,x,54)
   c.fillStyle='#edffff';c.font='bold 76px monospace';c.fillText(value,x,133)
  }
  for(let i=0;i<40;i++){
   c.fillStyle=i<jet.speed/155*40?(i>29?'#ffaa38':'#59f6ef'):'#243a46'
   c.fillRect(26+i*23,172,17,29)
  }
  texture.needsUpdate=true
 }
 deck.controls=flightControls(deck)
 return deck
}
let chute=null,canopy,risers
function buildChute(){
 risers=new T.Group();cam.add(risers)
 for(const side of [-1,1]){
  const strap=new T.Group();risers.add(strap)
  strap.position.set(side*.86,.34,-1);strap.rotation.z=-side*.24
  box(strap,0,.14,0,.044,.89,.028,ink)
  box(strap,0,.32,.016,.012,.53,.005,0xff8d28,true)
  box(strap,0,-.12,0,.069,.08,.043,0x788996)
  box(strap,0,-.12,.023,.04,.035,.009,ink)
 }
 const root=new T.Group()
 for(let i=-5;i<=5;i++){
  const rib=box(root,i*.76,6.6-i*i*.069,0,.85,.48,3.7,Math.abs(i)===4?ice:i%2?0xff7122:0xd84619)
  rib.rotation.z=-i*.15
 }
 for(const side of [-1,1])for(const z of [-1.65,1.65]){
  const a=new V(.36*side,1.16,0),b=new V(3.8*side,4.9,z)
  const cord=box(root,...a.clone().lerp(b,.5).toArray(),.035,.035,a.distanceTo(b),ink)
  cord.quaternion.setFromUnitVectors(new V(0,0,1),b.sub(a).normalize())
 }
 scene.add(root);return root
}
function clearChute(){
 if(!chute)return
 risers.visible=false;canopy.visible=false;scene.remove(airframe);chute=null;gun.visible=true
}
function coastJet(dt){
 const c=chute,q=airframe.position
 c.age+=dt
 const speed=c.landed?0:c.speed*Math.max(0,1-c.age/3.2)
 q.addScaledVector(c.direction,speed*dt)
 q.x=T.MathUtils.clamp(q.x,-994,994);q.z=T.MathUtils.clamp(q.z,-994,994)
 let deck=.55
 for(const w of walls)if(Math.abs(q.x-w.position.x)<w.scale.x/2+3&&Math.abs(q.z-w.position.z)<w.scale.z/2+3)deck=Math.max(deck,w.position.y+w.scale.y/2+.55)
 // Ease into a descent while the engines spool down. Captured jets stay put during transfer.
 let nose=c.pitch*Math.exp(-3*c.age)
 if(c.glide){
  const sink=Math.min(8,1.05*c.age)
  q.y=Math.max(deck,q.y-sink*dt)
  c.landed=q.y<=deck
  const flare=T.MathUtils.smoothstep(q.y-deck,0,2)
  nose=(nose-.21*T.MathUtils.smoothstep(c.age,0,3.2))*flare
  for(const plume of airframe.plumes)plume.visible=c.age<1.2&&!c.landed
 }
 airframe.rotation.set(nose,c.yaw,c.bank*Math.exp(-3*c.age),'YXZ')
 canopy.position.copy(p);canopy.rotation.y=yaw
 canopy.scale.setScalar(.1+.9*T.MathUtils.smoothstep(c.age,0,.38))
 risers.visible=!c.returning
 const half=Math.tan(cam.fov*Math.PI/360)
 risers.scale.set(half*cam.aspect,half,1);risers.position.y=canopy.scale.x-1
 if(!c.returning)return
 c.t+=dt
 const f=Math.min(1,c.t/c.duration)
 canopy.visible=false
 p.lerpVectors(c.start,q,T.MathUtils.smoothstep(f,0,1))
 p.y+=Math.sin(Math.PI*f)*4
 cam.position.copy(p);cam.position.y+=1.65
 cam.lookAt(q)
 if(f>=1){
  clearChute();yaw=c.yaw;launchJet(true)
  jet.attempt=c;checkRendezook(c)
  jet.ready=c.ready;jet.speed=Math.max(28,speed);flyJet(0)
 }
}
function launchJet(reboarding=false){
 airframe??=buildJet()
 jet={speed:28,bank:0,ready:0,rollInput:0,pullInput:0,shot:-1,missile:-1}
 flightDeck??=buildFlightDeck();flightDeck.visible=true;$('hud').classList.add('flying');airframe.visible=false;scene.add(airframe);gun.visible=false;ground=false
 hook=normal=null;slide=0;carry=false;fire=false
 if(!reboarding)p.y=Math.max(9,p.y+5)
 pitch=.08
 sound(420,.45);flyJet(0)
}
function leaveJet(){
 flightDeck.visible=false;$('hud').classList.remove('flying')
 const direction=new V(-Math.sin(yaw),0,-Math.cos(yaw))
 chute={glide:true,direction,yaw,pitch,bank:jet.bank,ready:jet.ready,speed:Math.max(24,jet.speed),age:0}
 for(const plume of airframe.plumes)plume.visible=true
 canopy??=buildChute();canopy.visible=true;airframe.visible=true
 jet=null;gun.visible=true;fire=false
 ground=false;remount=1;carry=false;jumps=1;grappleGrace=0
 p.y+=2;v.copy(direction).multiplyScalar(12);v.y=24
 pitch=-.28;coastJet(0)
 cam.position.copy(p);cam.position.y+=1.65
 cam.rotation.set(pitch,yaw,0,'YXZ')
 sound(760,.18)
}
function flyJet(dt){
 const turn=Number(!!keys.KeyA)-Number(!!keys.KeyD)
 yaw+=turn*dt*1.7
 jet.bank+=(turn*.7-jet.bank)*Math.min(1,dt*5)
 const boost=slideHeld(),speed=keys.KeyS?0:boost?155:keys.KeyW?95:42
 jet.speed+=(speed-jet.speed)*Math.min(1,dt*2.6)
 airframe.rotation.set(pitch,yaw,jet.bank,'YXZ')
 v.set(0,0,-jet.speed).applyQuaternion(airframe.quaternion)
 if(keys.Space)v.y+=45
 if(keys.ControlLeft||keys.ControlRight)v.y-=35
 const next=p.clone().addScaledVector(v,dt)
 next.y=T.MathUtils.clamp(next.y,4,290)
 for(const axis of ['x','z'])next[axis]=T.MathUtils.clamp(next[axis],-993,993)
 for(const w of walls){
  if(Math.abs(next.x-w.position.x)<w.scale.x/2+2&&Math.abs(next.z-w.position.z)<w.scale.z/2+2)
   next.y=Math.max(next.y,w.position.y+w.scale.y/2+2)
 }
 p.copy(next);airframe.position.copy(p)
 for(const flame of airframe.plumes){
  flame.scale.z=(boost?4:1)+.26*Math.sin(time*54)
  flame.position.z=2.96+flame.scale.z/2
 }
 cam.quaternion.copy(airframe.quaternion)
 cam.position.set(0,.89,-1).applyQuaternion(cam.quaternion).add(p)
 const half=Math.tan(cam.fov*Math.PI/360)
 flightDeck.controls(dt,turn)
 flightDeck.scale.set(half*cam.aspect,half,1)
 if(!jet.refreshAt||time>=jet.refreshAt){flightDeck.refresh();jet.refreshAt=time+.05}
 cam.position.y=Math.max(1,cam.position.y)
 cam.fov+=((boost?92:74)-cam.fov)*dt*5;cam.updateProjectionMatrix()
}
function jetCannon(){
 jet.shot=time
 cd=.105
 const impact=aim(fireTargets()),at=impact?.point||cam.position.clone().addScaledVector(dir(),390)
 for(const d of [-1,1])line(airframe.localToWorld(new V(d*2.5,-.15,-.7)),at,gold,.065)
 gunshot(.68,.35,cd)
 const b=impact?.object.unit
 if(disableCockpit(impact?.object))return
 if(b&&!catchEnemyShots(b,p,2,5)){playerHit(b,10);hit=.12}
 if(glass.includes(impact?.object))breakPane(impact.object)
}
function tick(dt){
 if(repair){advanceRepair(dt/gameRate());return}
 if(finisher){advanceFinisher(dt);return}
 strike=Math.max(0,strike-dt)
 if(leaving){lowerPilot(dt/gameRate());return}
 if(rig?.ram?.throwArm){chargeWalker(dt);if(rig?.ram?.throwArm)liftPilot();return}
 if(boarding){embark(dt/gameRate());return}
 const lastPos=p.clone()
 abilityCD-=dt;boost-=dt; pulse-=dt;time+=dt;dash-=dt;slide-=dt;cd-=dt;hurt-=dt;hit-=dt
 if(mech&&taps&&(tapRemaining-=dt/gameRate())<=0){beginExit();return}
 updateRig(dt)
 if(reload&&(reload=Math.max(0,reload-dt))===0)ammo=capacity()
 if(jet)flyJet(dt)
 else if(chute){
  if(!chute.returning)move(dt)
  if(ground)clearChute()
  else coastJet(dt)
 }else if(!mount)move(dt)
 updateField(dt)
 updateCores(dt)
 if(!jet&&!chute)batteryTick(dt)
 if(repair)return
 if(mech)walkCycle+=dt*8
 const speed=mount?0:Math.round(p.distanceTo(lastPos)*3.6/dt)
 $('meter').dataset.chain=hopCount?'HOP × '+hopCount:'POWER SLIDE'
 $('speed').textContent=speed
 $('gauge').style.transform='scaleX('+Math.min(1,speed/300)+')'
 $('meter').className=launchTime>0?'fast':carry&&slideHeld()?'chain':''
 for(let o of [...effects]){
 if(sandbox&&sandboxFrozen&&(o.bolt||o.enemyWave))continue
 if(o.animate){if(o.animate(dt))remove(effects,o);continue}
 if(o.vel){o.position.addScaledVector(o.vel,dt);if(!o.damage){o.vel.y-=20*dt;o.rotation.x+=dt*11}}
 if(o.bolt){
 const ally=squad.find(u=>u.position.distanceTo(o.position)<.95)
 if(ally){ally.health-=o.damage||12;burst(ally.position,ice);remove(effects,o);continue}
 if(catching&&o.position.distanceTo(cam.position)<6&&o.vel.dot(dir())<0&&o.position.clone().sub(cam.position).dot(dir())>0){
  remove(effects,o);storedShots++;sound(610,.08)
  if(storedShots>=8)returnVolley()
  continue
 }
 if(mech&&boost>0&&selected===2&&o.position.distanceTo(cam.position)<5){remove(effects,o);continue}
 if(rig&&!mech&&!rig.ram&&!rig.drop&&o.position.distanceTo(rig.position)<2.55){
  damageRig(o.damage||12);remove(effects,o)
  continue
 }
 let a=p.clone();a.y+=mech?4.1:slide>0?.5:1
 if(a.distanceTo(o.position)<(mech?3.25:1.05)){if(mech)damageRig(o.damage||12);else{hp-=o.damage||12;impactSpray(p.clone().add(new V(0,1,0)),true,false)}hurt=.32;o.life=0;sound(95,.2)}
 for(let w of [...walls,...glass]){
 let d=o.position.clone().sub(w.position)
 if(['x','y','z'].every(k=>Math.abs(d[k])<w.scale[k]*.5+.12)){if(glass.includes(w))breakPane(w);o.life=0;break}
 }}
 if((o.life-=dt)<=0)remove(effects,o)
 }
 if(!mech&&hp<=0)return finish('SIGNAL LOST')
 updateReactors(dt)
 if(finisher)return
 if(!mount&&!(mech&&rig.reactor)&&!strike&&!(rig?.ram?.lift>0)&&fire&&cd<=0&&!reload){if(jet)jetCannon();else shoot()}
 updateRelay(dt)
 updateFront(dt)
 airWarning()
 baseTick(dt)
 if(!sandbox&&!bots.length){
  if(wave===waveCount()){
   if(!rig?.ram&&!relays.length&&!effects.some(o=>o.wreck||o.flash))if(finishObjective(dt))return
  }else{
   if(!delay)delay=3
   if((delay-=dt)<=0){delay=0;spawn()}
  }
 }
 for(let b of bots){
 if(b.reactor||b.frozen||b.stun>time)continue
 if(b.bandit){if(!b.disabled)dogfight(b,dt);continue}
 if(b.pilot){pilotAI(b,dt);continue}
 if(b.heavy){if(b!==mount)heavyAI(b,dt);continue}
 let q=b.position,d=cam.position.clone().sub(q),dist=d.length()
 b.rotation.y=Math.atan2(cam.position.x-b.position.x,cam.position.z-b.position.z)
 for(let {leg,arm,s} of b.limbs){
  leg.rotation.x=.32+s*.38*Math.sin(time*4+b.phase)
  arm.rotation.x=-Math.atan2(d.y,Math.hypot(d.x,d.z))+.05*s*Math.cos(time*3)
 }
 let step=d.clone().normalize().multiplyScalar(dt*(dist>13?4:dist<7?-3:0))
 step.x+=dt*2*Math.sin(time+b.phase)
 q.add(step);q.y=Math.max(3,q.y+dt*(4+Math.sin(time*2+b.phase)-q.y))
 for(let w of [...walls,...glass])if(Math.abs(q.x-w.position.x)<w.scale.x/2+1&&Math.abs(q.z-w.position.z)<w.scale.z/2+1)q.y=Math.max(q.y,w.position.y+w.scale.y/2+1)
 q.x=T.MathUtils.clamp(q.x,2-arenaEdge,arenaEdge-2);q.z=T.MathUtils.clamp(q.z,2-arenaEdge,arenaEdge-2)
 b.shadow.position.set(q.x,.025,q.z);b.shadow.scale.setScalar(1.25+q.y*.07)
 if((b.timer-=dt)<=0){
 b.timer=2.9-wave*.25+Math.random()
 let muzzle=b.limbs[0].arm.localToWorld(new V(0,-.75,1.4));let o=box(scene,...muzzle.toArray(),.36,.36,.65,red,true);const mark=squadTarget(q);o.lookAt(mark);o.bolt=true;o.life=5;o.vel=mark.clone().sub(muzzle).normalize().multiplyScalar(14+wave*2);effects.push(o)
 }}
 $('hud').style.background=hurt>0?'radial-gradient(transparent 45%,#ff174466)':''
 $('cross').textContent=hit>0?'✕':'+'
 $('top').innerHTML=sandbox?'SANDBOX • '+bots.length+(sandboxFrozen?' FROZEN':' ACTIVE')+(slowMotion?' • <b>[L] SLOW MOTION ×0.2</b>':' • [L] Slow motion • [N] Freecam'):sectorName()+'  •  WAVE '+wave+'/'+waveCount()+' &nbsp; ◆ &nbsp; '+bots.length+' HOSTILES &nbsp; ◆ &nbsp; '+bots.filter(b=>b.heavy).length+' HEAVY'
 if(paintMode)$('top').innerHTML='<span style="color:'+palette[pigment]+'">● PAINT '+radii[brushSize]*2+'m</span> · LMB Shoot · RMB Erase · Wheel Colour · −/+ Size · K Clear · I Exit'+(sandboxFrozen?' · G Unfreeze':' · G Freeze')
 $('left').innerHTML='<strong>'+hp+'</strong> '+(mech?'HP • '+rig.shield+' SH':'HP')+' &nbsp; <b>'+rigLabel()+'</b>'
 $('right').innerHTML=mech?kitHud():reload?'RELOADING':(launchNames[launcher]||(rail?'K-6':'VX-32'))+' &nbsp; <strong>'+(sandbox?'∞':ammo)+'</strong>'+(sandbox?'':' / '+capacity())
 $('hint').textContent=(mount||hook?.walker?batteryHint():pilotHint()||batteryHint())||(bots.some(b=>!b.frozen&&b.lock)?'⚠ CANNON LOCK — MOVE':delay?'NEXT WAVE IN '+Math.ceil(delay):hook?'GRAPPLE':normal?'WALL RUN':slide>0?mech?'DASH':'SLIDE':'')
 if(chute)$('hint').textContent=chute.kill&&!chute.returning?'JET DOWN  /  PRESS 5 TO COMPLETE RENDEZOOK':chute.returning?'RETURNING TO KITE':'PARACHUTE  /  WASD GLIDE  /  5 REBOARD KITE  '+Math.round(p.distanceTo(airframe.position))+' m'
 if(jet){
  $('gear').textContent='KITE  /  LMB CANNON'
  $('right').textContent='RMB MISSILE '+(jet.ready<=time?'READY':(jet.ready-time).toFixed(1)+'s')
  $('hint').textContent='W THROTTLE   S BRAKE   A/D BANK   SHIFT BOOST   SPACE/CTRL ALTITUDE   5 EJECT'+(sandbox?'   6 ENEMY JET':'')
 }
 if(!sandbox&&base&&!base.destroyed&&!bots.length)$('task').textContent='FINAL OBJECTIVE  /  DESTROY THE AIRBASE'
 if(hijackTarget())$('hint').textContent='COCKPIT DISABLED  /  E TO HIJACK'
 else if(jet&&airframe.bandit)$('right').textContent='CAPTURED  /  '+$('right').textContent
}
let last=performance.now()
function frame(now){
 let dt=Math.min(.06,(now-last)/1000);last=now
 if(live&&stuntTime>0&&!free?.paused)showStunt(dt)
 const cameraDelta=dt
 dt*=free?.paused?0:gameRate()
 while(live&&dt>0){tick(Math.min(dt,.012));dt-=.012}
 if(!live&&!end&&!time){cam.position.set(0,2.4,30);cam.rotation.set(.045,-.14,0,'YXZ');for(let b of bots)b.rotation.y=Math.atan2(cam.position.x-b.position.x,cam.position.z-b.position.z)}
 if(live&&paintMode&&brush!==null){
  if(finisher||boarding||leaving||rig?.ram)stopBrush()
  else paintStroke()
 }
 const transfer=rig?.ram?.throwArm||leaving
 const view=repair?repair.eye:free?flyCamera(cameraDelta):finisher?finisher.camera:boarding?cam:transfer?transferCamera(transfer):drivingView()
 if(transfer||view===cam){
  outside=false
  $('cross').style.left=$('cross').style.top='50%'
 }
 updateSeeker()
 sky.position.copy(view.position)
 renderer.autoClear=true
 if(!live&&!$('hangar').hidden&&innerWidth>=820){
  renderer.setClearColor(0x171c30);renderer.clear()
 }else renderer.render(scene,view)
 if(repair){
  const t=repair.t
  $('seal').style.opacity=live?Math.max(1-T.MathUtils.smoothstep(t,0,.18),T.MathUtils.smoothstep(t,1.96,2.14)):0
 }else if(!free)drawInterior()
 if(!live&&!$('hangar').hidden)previewMech(now)
 requestAnimationFrame(frame)
}

let rig=null,pilotHP=100
const jointGeo=new T.SphereGeometry(1,12,8),tubeGeo=new T.CylinderGeometry(1,1,1,12)
function robot(friendly){
 const body=new T.Group(),armor=friendly?0xeeeece:0xef4425,glow=friendly?gold:red
 body.limbs=[]
 function part(g,x,y,z,w,h,d,color,angle=0,bright=false){
  let m=box(g,x,y,z,w,h,d,color,bright);m.rotation.z=angle;m.unit=body;return m
 }
 function pivot(x,y,z){
  let g=new T.Group();g.position.set(x,y,z);body.add(g);return g
 }
 function ball(g,x,y,z,r){let m=part(g,x,y,z,r,r,r,blue);m.geometry=jointGeo}
 function barrel(g,x,y,z,r,len,c){
  let m=part(g,x,y,z,r,len,r,c);m.geometry=tubeGeo;m.rotation.x=Math.PI/2
 }
 body.chest=part(body,0,0,0,1.32,1.12,1.04,ink)
 part(body,0,-.68,0,.93,.35,.72,blue)
 body.chestPlate=part(body,0,.16,.49,1.32,.48,.33,armor);body.chestPlate.rotation.x=-.24
 body.chestLight=part(body,0,.12,.68,.62,.16,.05,glow,0,true)
 const headStart=body.children.length
 part(body,0,.76,.1,.84,.59,.8,ink)
 part(body,0,1.04,.09,.94,.18,.89,armor)
 part(body,0,.81,.53,.73,.14,.1,glow,0,true)
 part(body,0,.8,.59,.24,.1,.04,0xffffff,0,true)
 body.helmet=body.children.slice(headStart)
 for(let s of [-1,1]){
  part(body,s*.53,.12,-.61,.5,1.37,.57,blue)
  part(body,s*.53,-.59,-.61,.34,.14,.35,glow,0,true)
  part(body,s*.37,1.18,-.17,.06,.53,.07,ink,-s*.17)
  let arm=pivot(s*.96,.33,0),leg=pivot(s*.38,-.83,0)
  body.limbs.push({s,leg,arm})
  ball(arm,0,0,0,.42)
  part(arm,s*.08,.12,0,.69,.65,1,armor,s*.18)
  part(arm,0,-.44,0,.42,.65,.49,blue)
  part(arm,0,-.75,.27,.57,.55,.93,ink)
  barrel(arm,0,-.75,.95,.22,.72,blue)
  barrel(arm,0,-.75,1.28,.25,.2,ink)
  part(arm,0,-.75,1.39,.22,.22,.03,glow,0,true)
  ball(leg,0,0,0,.23)
  part(leg,0,-.31,.08,.46,.62,.47,blue).rotation.x=-.27
  ball(leg,0,-.63,.17,.28)
  part(leg,0,-.93,0,.5,.7,.55,armor).rotation.x=.27
  part(leg,0,-1.34,.12,.62,.29,.91,ink)
  if(!friendly)part(leg,0,-1.51,.12,.33,.1,.52,ice,0,true)
 }
 return body
}
function callRig(){
 if(rig||charge<100)return
 core=sandbox?100:Math.max(25,core);coreEnd=0
 let at
 const target=aim([...walls,floor])
 if(target?.object===floor&&target.distance<110&&target.point.distanceTo(p)>4&&
  Math.max(Math.abs(target.point.x),Math.abs(target.point.z))<arenaEdge-3&&
  !walls.some(w=>Math.abs(target.point.x-w.position.x)<w.scale.x/2+2.5&&Math.abs(target.point.z-w.position.z)<w.scale.z/2+2.5)){
   at=target.point.clone();at.y=0
 }
 for(let i=0;i<32&&!at;i++){
  let a=yaw+Math.ceil(i/2)*(i%2?1:-1)*.2
  let point=new V(p.x-6*Math.sin(a),0,p.z-6*Math.cos(a))
  if(Math.max(Math.abs(point.x),Math.abs(point.z))<arenaEdge-2&&!walls.some(w=>Math.abs(point.x-w.position.x)<w.scale.x/2+2.1&&Math.abs(point.z-w.position.z)<w.scale.z/2+2.1))at=point
 }
 if(!at)at=new V(p.x,0,p.z)
 rig=robot(true)
 installHatch(rig)
 paintRig()
 rig.scale.setScalar(2.1);rig.position.copy(at);rig.position.y=42;rig.rotation.y=yaw
 rig.cool=rig.stride=0;rig.shield=50;rig.armor=400;rig.drop=1.6;charge=0;scene.add(rig);sound(440,1.6)
 rig.pad=new T.Mesh(new T.RingGeometry(3.3,3.5,48),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide}))
 rig.pad.position.copy(at);rig.pad.position.y=.06;rig.pad.rotation.x=-Math.PI/2;scene.add(rig.pad)
}
function nearRig(){
 if(!rig||rig.ram||rig.drop||p.distanceTo(rig.pad.position)>5.5)return false
 let delta=rig.position.clone().sub(cam.position)
 return !new T.Raycaster(cam.position,delta.clone().normalize(),0,delta.length()).intersectObjects([...walls,...glass],false).length
}
let boarding=null,leaving=null
function suitForView(pickup){
 pickup.rider.pose.head.visible=false
 for(const {shin,wrist,side} of pickup.rider.pose.limbs){
  box(shin,0,-.03,.108,.164,.152,.055,steel)
  box(shin,0,-.02,.14,.095,.017,.012,ice,true)
  box(wrist,0,-.15,.085,.135,.115,.026,steel)
  box(wrist,0,-.13,.103,.09,.017,.01,ice,true)
  for(let i=0;i<4;i++)box(wrist,side*(i-1.5)*.034,-.386,.025,.032,.106,.058,bezel).rotation.x=-.45
 }
}
function board(){
 if(!nearRig()||rig.reactor)return
 if(!rig.hatchOpen){
  rig.hatchOpen=true;rig.attacking=false
  rig.face=Math.atan2(p.x-rig.position.x,p.z-rig.position.z)
  sound(240,.7);return
 }
 if(rig.openAmount<1){notice='HATCH OPENING';noticeTime=.35;return}
 lastShot=-10;walkCycle=0
 const base=rig.pad.position.clone();base.y-=.06
 const offset=cam.position.clone().sub(base)
 const facing=Math.atan2(-offset.x,-offset.z)
 const pickup=makePilotArm(base,facing,Math.hypot(offset.x,offset.z))
 chase=outside=false
 suitForView(pickup)
 boarding={elapsed:0,pickup,sealed:false,startView:cam.quaternion.clone(),startEye:cam.position.clone()}
 rig.rotation.y=facing+Math.PI
 rig.limbs[0].arm.visible=false
 fire=false;gun.visible=false;keys={};carry=false;launchTime=0;poseTransfer(pickup,3.02)
 pilotHP=hp;hp=rig.armor;mech=1;rig.pad.visible=false
 p.copy(rig.pad.position);p.y=Math.max(0,p.y-.06);v.set(0,0,0);slide=reload=dash=0;hook=null;weapon(true);sound(145,.43)
}
function exitRig(destroyed=false){
 stopCore(rig)
 stopField()
 setPaintMode(false)
 restorePose()
 boarding=null;gun.visible=true
 taps=0
 rig.position.copy(p);rig.position.y+=4.85;rig.rotation.y=yaw+Math.PI
 rig.pad.position.copy(p);rig.pad.position.y+=.06
 rig.visible=rig.pad.visible=true;rig.armor=hp
 mech=slide=dash=0;hp=pilotHP;weapon(false);sound(360,.32)
 p.y+=8.1;v.set(-Math.sin(yaw)*8,destroyed?16:7,-Math.cos(yaw)*8);ground=false;jumps=1
 if(destroyed){detonate(rig.position,true);scene.remove(rig,rig.pad);rig=null}
}
function updateRig(dt){
 if(!rig||mech)return
 if(rig.ram)return chargeWalker(dt)
 if(rig.reactor)return
 if(rig.hatchOpen||rig.openAmount>0){
  const amount=T.MathUtils.clamp(rig.openAmount+(rig.hatchOpen?1:-1)*dt*1.4,0,1)
  const turn=rig.face-rig.rotation.y
  rig.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*10)
  poseHatch(rig,amount)
  return
 }
 if(!rig.drop)return escort(dt)
 if(rig.drop){
  rig.pad.scale.setScalar(1+.12*Math.sin(18*time))
  rig.drop=Math.max(0,rig.drop-dt);rig.position.y=4.85+37.15*(1-(1-rig.drop/1.6)**2)
  if(!rig.drop){
   rig.pad.scale.setScalar(1);sound(78,.6);detonate(rig.pad.position,true)
   for(const b of [...bots]){
    const delta=b.position.clone().sub(rig.pad.position)
    if(Math.hypot(delta.x,delta.z)<3.6&&delta.y<10){
     damageBot(b,b.heavy?220:b.hp)
     notice='DIRECT DROP';noticeTime=1.5
    }
   }
   for(let pane of [...glass])if(pane.position.distanceTo(rig.position)<4)breakPane(pane)
  }
 }
}
function rigLabel(){return (cell?'▣ BATTERY  |  ':'')+rigStatus()}
function rigStatus(){
 if(rig?.ram)return 'CORE OVERLOAD'
 if(rig?.reactor)return 'REACTOR '+Math.ceil(rig.reactor)+'s'
 if(mech)return taps?'[E] '+taps+'/3 OVERLOAD':'[E] EXIT • 3× RAM'
 if(!rig)return charge===100?'[M] CALL MECH':'MECH '+charge+'%'
 if(rig.drop)return 'INBOUND '+rig.drop.toFixed(1)+'s'
 let mode=(rig.attacking?'AUTO FIRE ':'FOLLOW ')+rig.armor+' HP '+rig.shield+' SH ◆ ' 
 if(rig.hatchOpen)return rig.openAmount<1?'OPENING HATCH':(nearRig()?'[E] ENTER':'HATCH OPEN')+' • [Y] CLOSE'
 if(nearRig())return mode+'[E] OPEN HATCH'
 let d=rig.pad.position.clone().sub(p),a=Math.atan2(-d.x,-d.z)-yaw
 return mode+['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(a*4/Math.PI)%8+8)%8]+' '+Math.ceil(d.length())+'m'
}

const shadowDisk=new T.CircleGeometry(1,24),shadowMat=new T.MeshBasicMaterial({color:0x030311,transparent:true,opacity:.58,depthWrite:false})
$('home').onclick=()=>location.reload()
$('dev').onclick=()=>{
 if(live||$('dev').hidden)return
 $('dev').hidden=true;$('home').hidden=false
 sandbox=true;arenaEdge=1000
 clearLandscape()
 for(const w of [...walls])remove(walls,w)
 floor.scale.set(2000,1,2000)
 floor.material=new T.MeshLambertMaterial({color:0x243a4b})
 scene.fog.color.setHex(0xffab80);scene.fog.density=.002
 sky.scale.setScalar(10);cam.far=4000;cam.updateProjectionMatrix()
 for(const [steps,color,y] of [[500,0x42596d,.004],[40,0x6699ab,.012]]){
  const grid=new T.GridHelper(2000,steps,ice,color)
  grid.position.y=y;scene.add(grid)
 }
 for(const side of [-1,1]){
  box(scene,999.6*side,.015,0,.8,.02,2000,gold,true)
  box(scene,0,.015,999.6*side,2000,.02,.8,gold,true)
 }
 $('status').textContent='SANDBOX'
 reset();refreshHangar()
 $('campaign').hidden=true;$('hangar').hidden=false
 $('brief').textContent='6 Enemy jet / Shoot orange canopy + E to hijack / 7 Airbase / N Freecam · I Titan paintballs • B Building · V Wall · T Rotate · H Height · Z Undo · X Clear'
 $('start').textContent='DEPLOY IN SANDBOX ↗'
}
// Campaign setup runs after the gameplay declarations.



// Jump jets let the escort cross the same walls the pilot can vault.
function escort(dt){
 const q=rig.position,delta=p.clone().sub(q)
 delta.y=0
 const distance=delta.length(),step=delta.clone().normalize()
 const stop=q.y>p.y+5.05?2.6:4.3
 const next=q.clone().addScaledVector(step,Math.min(Math.max(distance-stop,0),dt*(distance>12?16:11)))
 let deck=0
 for(const w of walls){
  if(Math.abs(next.x-w.position.x)<w.scale.x/2+1.7&&Math.abs(next.z-w.position.z)<w.scale.z/2+1.7)
   deck=Math.max(deck,w.position.y+w.scale.y/2)
 }
 const moving=distance>stop+.001&&q.y>=deck+4.84
 if(moving){q.x=next.x;q.z=next.z;rig.stride+=dt*10}
 const rise=deck+4.85-q.y
 q.y+=T.MathUtils.clamp(rise,-14*dt,18*dt)
 rig.pad.position.copy(q);rig.pad.position.y-=4.79
 if(Math.abs(rise)>.15){
  for(let s of [-1,1])line(new V(q.x+s*.5,q.y-4.6,q.z),new V(q.x+s*.5,q.y-5.6,q.z),ice,.13).life=.01
 }
 for(let pane of [...glass]){
  if(Math.abs(q.x-pane.position.x)<2&&Math.abs(q.z-pane.position.z)<1.5&&Math.abs(q.y-pane.position.y)<3.6)breakPane(pane)
 }
 rig.cool-=dt
 let target=null,best=36
 for(let b of bots){
  if(b.reactor||b.frozen||b===mount||b===hook?.walker||b.attached||b.cable||(b.pilot&&b.wait>0&&!b.loot))continue
  let aim=b.position.clone().sub(q),range=aim.length()
  if(range>=best||range<.01)continue
  ray.set(q,aim.normalize())
  let block=ray.intersectObjects(walls,false)[0]
  if(block&&block.distance<range)continue
  best=range;target=b
 }
 let toward=target?target.position.clone().sub(q):delta
 let angle=Math.atan2(toward.x,toward.z)-rig.rotation.y
 angle=Math.atan2(Math.sin(angle),Math.cos(angle))
 rig.rotation.y+=T.MathUtils.clamp(angle,-6*dt,6*dt)
 for(let {leg,arm,s} of rig.limbs){
  leg.rotation.x=moving?s*.48*Math.sin(rig.stride):0
  arm.rotation.x=target?-Math.atan2(toward.y+.55,Math.hypot(toward.x,toward.z)):0
 }
 rig.attacking=!!target
 if(!target||rig.cool>0||Math.abs(angle)>.14)return
 rig.cool=Math.max(.24,kit().interval*1.65)
 let muzzle=rig.limbs[(rig.shot=1-(rig.shot||0))].arm.localToWorld(new V(0,-.75,rig.muzzle))
 let path=target.position.clone().sub(muzzle),range=path.length()
 ray.set(muzzle,path.normalize())
 let block=ray.intersectObjects([...walls,...glass],false)[0]
 if(block&&block.distance<range){
  line(muzzle,block.point,gold,.07)
  if(glass.includes(block.object))breakPane(block.object)
 }else{
  line(muzzle,target.position,kit().color,.07);if(!catchEnemyShots(target,muzzle,1,kit().damage,true))damageBot(target,Math.max(1,Math.round(kit().damage*.38)))
 }
 gunshot(.8,.25)
}



function armHeavy(b,i){
 b.heavy=true;b.hp=14+4*wave;b.timer=2+i*.28;b.stride=0
 b.position.set(...(i===0?[0,4.85,11]:i===3?[15,4.85,-10]:[-15,4.85,-10]))
 b.scale.set(2.38,2.1,2.1)
 b.traverse(m=>{
  if(!m.isMesh)return
  const c=m.material.color.getHex()
  if(c===0xeeeece)m.material=new T.MeshLambertMaterial({color:0xb62520})
  if(c===gold)m.material=new T.MeshBasicMaterial({color:0xff8a21})
 })
 for(let s of [-1,1]){
  box(b,s*.97,.92,-.19,.77,.61,1.17,ink).unit=b
  for(let k=-1;k<=1;k++)box(b,s*.97+k*.19,.94,.41,.11,.29,.05,0xff701c,true).unit=b
 }
 b.core=box(b,0,.1,.75,.4,.35,.1,red,true);b.core.unit=b
 buildBattery(b)
 box(b,0,1.085,-.57,.68,.05,.64,bezel)
 styleChassis(b,sandbox?(enemyStyle++%11):[2,4,7,6,3,5,1,8,9,10][(mission()+i*3)%10],true)
}
const counterRing=new T.RingGeometry(.94,1,48)
const counterFace=new T.CircleGeometry(1,48)
const counterGlow=new T.MeshBasicMaterial({color:0xff6526,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false})
const counterEdge=new T.MeshBasicMaterial({color:0xffa32c,side:T.DoubleSide})
function cancelCounter(b){
 if(!b.counter)return
 b.remove(b.counter);b.counter=null;b.counterReady=time+5
 b.timer=1.9
}
function catchEnemyShots(b,source,count,power,auto=false){
 if(!b.heavy||b.cast||b.reactor||b.frozen||paintMode||b===mount||b.stun>time||b.counterReady>time)return false
 const toward=source.clone().sub(b.position);toward.y=0
 const front=new V(Math.sin(b.rotation.y),0,Math.cos(b.rotation.y))
 if(toward.normalize().dot(front)<.55)return false
 if(!b.counter){
  const field=new T.Group()
  field.position.set(0,0,1.49)
  field.add(new T.Mesh(counterFace,counterGlow),new T.Mesh(counterRing,counterEdge))
  field.scale.set(1.54,1.65,1)
  field.rounds=[];field.remaining=1.55;field.auto=auto
  b.add(field);b.counter=field;b.lock=null
  sound(310,.24)
 }
 const field=b.counter
 if(field.aim||field.rounds.length>=8)return false
 if(!auto)field.auto=false
 for(let i=0;i<count&&field.rounds.length<8;i++){
  const orb=box(field,0,0,.08,.07,.075,.12,0xffec83,true)
  orb.geometry=jointGeo;orb.power=Math.min(16,Math.max(5,power))
  field.rounds.push(orb)
 }
 if(field.rounds.length===8)field.remaining=Math.min(field.remaining,.4)
 sound(480+field.rounds.length*40,.08)
 return true
}
function updateCounter(b,dt,pilot,ally){
 const f=b.counter
 f.remaining-=dt
 f.rounds.forEach((orb,i)=>{
  const a=time*4+i*2*Math.PI/f.rounds.length
  orb.position.set(.76*Math.cos(a),.76*Math.sin(a),.08)
 })
 if(f.remaining>.4)return
 if(!f.aim){
  f.aim=(f.auto&&ally?ally:pilot).clone()
  f.children[0].visible=false;sound(920,.16)
 }
 const start=f.getWorldPosition(new V())
 line(start,f.aim,0xff4510,.045).life=.016
 if(f.remaining>0)return
 for(const orb of f.rounds){
  const from=orb.getWorldPosition(new V())
  const shot=box(scene,...from.toArray(),.21,.21,.82,0xffae21,true)
  shot.lookAt(f.aim);shot.vel=f.aim.clone().sub(from).normalize().multiplyScalar(38)
  shot.bolt=shot.titanShell=shot.returned=true;shot.life=4;shot.damage=orb.power
  effects.push(shot)
 }
 gunshot(.83,.32);cancelCounter(b)
}
function heavyAI(b,dt){
 const q=b.position
 const pilot=p.clone();pilot.y+=mech?4.85:slide>0?.65:1.1
 const ally=rig&&!rig.drop&&!mech?rig.position:null
 if(b.counter){updateCounter(b,dt,pilot,ally);return}
 if(b.cast&&b.cast.id!==2&&b.cast.id!==7)return
 function clear(point){
  const delta=point.clone().sub(q),range=delta.length()
  ray.set(q,delta.normalize())
  const obstruction=ray.intersectObjects(walls,false)[0]
  return !obstruction||obstruction.distance>=range
 }
 const huntRig=ally&&clear(ally)&&(!clear(pilot)||q.distanceTo(ally)<q.distanceTo(pilot)+4)
 const target=b.lock||(huntRig?ally:pilot)
 const dir=target.clone().sub(q),distance=Math.hypot(dir.x,dir.z)
 b.rotation.y=Math.atan2(dir.x,dir.z)
 const speed=b.lock?0:distance>14||!clear(target)?4.6:distance<8?-3:0
 const next=q.clone().addScaledVector(new V(dir.x,0,dir.z).normalize(),speed*dt)
 next.x=T.MathUtils.clamp(next.x,3-arenaEdge,arenaEdge-3);next.z=T.MathUtils.clamp(next.z,3-arenaEdge,arenaEdge-3)
 let deck=0
 for(const w of walls)if(Math.abs(next.x-w.position.x)<w.scale.x/2+1.35&&Math.abs(next.z-w.position.z)<w.scale.z/2+1.35)deck=Math.max(deck,w.position.y+w.scale.y/2)
 const stance=b.boss?6.79:4.85
 q.y+=T.MathUtils.clamp(deck+stance-q.y,-12*dt,12*dt)
 if(q.y>=deck+stance-.01){q.x=next.x;q.z=next.z}
 for(const pane of [...glass])if(pane.position.distanceTo(q)<3.3)breakPane(pane)
 b.shadow.position.set(q.x,deck+.03,q.z);b.shadow.scale.setScalar(3.25)
 b.stride+=dt*speed*1.8
 for(const {leg,arm,s} of b.limbs){
  leg.rotation.x=s*.37*Math.sin(b.stride)
  arm.rotation.x=-Math.atan2(dir.y+1,distance)
 }
 if(paintMode){
  b.paintDelay-=dt
  if(b.paintDelay<=0&&distance<120&&clear(target)){
   b.paintDelay=.65+Math.random()*.5
   const origin=b.core.getWorldPosition(new V())
   const goal=target.clone().addScaledVector(new V().randomDirection(),.65)
   launchPaint(origin,goal,.82,b.ink,b)
   sound(285,.06)
  }
  return
 }
 b.timer-=dt
 if(!b.lock&&b.timer<=.85&&clear(target)){
  b.lock=target.clone();b.timer=.85;sound(620,.18)
 }
 if(!b.lock)return
 const muzzle=b.core.getWorldPosition(new V())
 line(muzzle,b.lock,red,.045).life=.001
 if(b.timer>0)return
 let shell=box(scene,...muzzle.toArray(),.55,.55,1.3,0xff6514,true)
 shell.lookAt(b.lock);shell.vel=b.lock.clone().sub(muzzle).normalize().multiplyScalar(32)
 shell.titanShell=true;shell.damage=36;shell.bolt=true;shell.life=3;effects.push(shell)
 gunshot(.68,.22);b.timer=b.boss?1.95:3.6-wave*.3;b.lock=null
}

function buildBattery(b){
 b.cell=box(b,0,1.33,-.57,.62,.48,.6,gold,true);b.cell.unit=b
 for(let x of [-.23,.23])box(b.cell,x/.62,0,0,.13,1.08,1.06,ink)
 // Carry handles are part of the removable pack.
 for(const side of [-1,1]){
  for(const z of [-.25,.25])box(b.cell,side*.36,.64,z,.09,.29,.09,steel)
  box(b.cell,side*.36,.78,0,.1,.105,.61,trim)
  for(const z of [-.24,.24])box(b.cell,side*.36,.78,z,.11,.115,.045,ice,true)
 }
 box(b.cell,0,.51,0,.43,.04,.65,bezel)
 for(let i=-1;i<=1;i++)box(b.cell,0,.54,i*.16,.28,.026,.08,gold,true)
}
let extraction=null,repair=null
function gripModel(b){
 const root=new T.Group();b.add(root)
 const arms=[]
 for(const side of [-1,1]){
  const hand=new T.Group();root.add(hand)
  const glove=0x253043
  box(hand,0,.052,0,.106,.076,.154,glove)
  box(hand,0,.095,0,.088,.018,.112,steel)
  box(hand,0,.105,.026,.064,.008,.013,ice,true)
  const fingers=[]
  for(let i=0;i<4;i++){
   const knuckle=new T.Group();hand.add(knuckle)
   knuckle.position.set(-side*.042,.05,(i-1.5)*.037)
   box(knuckle,0,-.041,0,.033,.083,.031,glove)
   box(knuckle,side*.015,-.085,0,.057,.031,.03,bezel)
   box(knuckle,0,.005,0,.035,.019,.032,steel)
   fingers.push(knuckle)
  }
  const thumb=box(hand,side*.052,.006,-.04,.036,.104,.048,bezel)
  const arm=box(root,0,0,0,.12,.125,1,glove)
  const cuff=box(root,0,0,0,.137,.142,.05,bezel)
  const band=box(root,0,0,0,.14,.145,.013,ice,true)
  arms.push({hand,side,fingers,thumb,arm,cuff,band})
 }
 return {root,arms}
}
function beginPull(b){
 const {root,arms}=gripModel(b)
 const hidden=[b.bar,b.guard,b.badge].filter(m=>m?.visible)
 for(const m of hidden)m.visible=false
 extraction={b,root,arms,hidden,base:b.cell.position.clone(),pose:0,elapsed:0,release:0}
}
function endPull(){
 if(!extraction)return
 const {b,root,base,hidden}=extraction
 root.removeFromParent()
 b.cell.position.copy(base);b.cell.rotation.set(0,0,0)
 for(const m of hidden)m.visible=true
 extraction=null
}
function animatePull(dt){
 if(!extraction)beginPull(mount)
 const state=extraction,{base,b,arms}=state
 const previous=state.pose
 state.elapsed+=dt
 if(pull>=.85)state.release+=dt
 const ready=.18*T.MathUtils.smoothstep(state.elapsed,0,.24)
 const t=state.pose=ready+.30*(pull/.85)+.52*Math.min(1,state.release/.94)
 const ease=(a,c)=>T.MathUtils.smoothstep(t,a,c)
 const reach=ease(0,.32),grip=ease(.21,.41),lift=ease(.43,.94)
 if(previous<.35&&t>=.35)sound(240,.095)
 if(previous<.58&&t>=.58){
  sound(115,.23)
  const at=b.localToWorld(base.clone())
  for(let n=0;n<10;n++)ember(at,new V().randomDirection().multiplyScalar(3),.046,.26)
 }
 const pack=b.cell
 pack.position.copy(base);pack.position.y+=.72*lift
 pack.position.z-=.06*lift
 pack.rotation.y=.22*Math.sin(Math.PI*ease(.31,.66))
 pack.rotation.x=-.17*lift
 poseBatteryGrip(pack,base,arms,reach,grip,lift)
 state.root.visible=t>.01
 const top=b.localToWorld(base.clone())
 p.copy(top);p.y+=.42
 const unit=b.scale.y/2.1
 cam.position.copy(top).add(new V(0,2.06+.91*lift,-1.75-.65*lift).multiplyScalar(unit).applyQuaternion(b.quaternion))
 cam.lookAt(b.localToWorld(pack.position.clone()).add(new V(0,(.47-.49*lift)*unit,0)))
 cam.rotateZ(.035*Math.sin(Math.PI*ease(.32,.66)))
}
function poseBatteryGrip(pack,base,arms,reach,grip,lift){
 pack.updateMatrix()
 for(const {side,hand,fingers,thumb,arm,cuff,band} of arms){
  const target=new V(side*.36,.78,0).applyMatrix4(pack.matrix)
  const elbow=base.clone().add(new V(side*.61,.17+.33*lift,-1.14))
  hand.position.lerpVectors(elbow,target,reach)
  hand.quaternion.copy(pack.quaternion)
  hand.rotation.z=side*(1-reach)*.5
  fingers.forEach((finger,i)=>finger.rotation.z=-side*(1.18+i*.06)*(1-grip))
  thumb.rotation.z=side*.86*(1-grip)
  const wrist=hand.position.clone().add(new V(side*.038,.05,-.058))
  arm.position.lerpVectors(elbow,wrist,.5);arm.scale.z=elbow.distanceTo(wrist)
  arm.quaternion.setFromUnitVectors(new V(0,0,1),wrist.clone().sub(elbow).normalize())
  cuff.position.lerpVectors(elbow,wrist,.88);band.position.lerpVectors(elbow,wrist,.81)
  cuff.quaternion.copy(arm.quaternion);band.quaternion.copy(arm.quaternion)
 }
}
function dismount(){
 endPull()
 mount=null;pull=0;remount=.85;gun.visible=true
 v.set(-Math.sin(yaw)*8,8,-Math.cos(yaw)*8);jumps=1;ground=false
 cam.rotation.set(pitch,yaw,0,'YXZ')
}
// The same pack, handles and articulated fingers are used for theft and repair.
function startRepair(){
 const bay=new T.Group(),eye=new T.PerspectiveCamera(73,cam.aspect,.025,4000)
 if(mech){
  // A recessed service tray below the cockpit instruments.
  bay.position.copy(cam.position);bay.position.y+=36
  scene.add(bay)
  box(bay,0,-.34,0,6,.2,6,bezel)
  box(bay,0,.34,.84,16,5,.14,trim)
  box(bay,0,.91,.69,6,.12,.24,steel)
  box(bay,0,.85,.56,3,.026,.02,ice,true)
  box(bay,0,.39,.7,.8,.46,.13,bezel)
  for(let j=0;j<6;j++)box(bay,0,.24+j*.06,.62,.69,.025,.045,steel)
  for(const side of [-1,1]){
   box(bay,side*1.4,.4,-.63,.24,3.4,3,trim)
   box(bay,side*1.26,.3,-.17,.07,.03,2,kit().color,true)
   box(bay,side*1.24,.1,-.17,.09,.23,2,steel)
   box(bay,side*.83,.21,.71,.59,.52,.13,steel)
   for(let i=0;i<5;i++)box(bay,side*.83,.06+i*.073,.63,.39-i*.046,.028,.02,ice,true)
  }
 }else{
  rig.add(bay);bay.position.set(0,1.21,-1.12)
  box(bay,0,-.3,.31,1.15,.24,1.26,steel)
 }
 buildBattery(bay)
 const pack=bay.cell
 const base=new V(0,.05,0)
 const {root,arms}=gripModel(bay)
 const locks=[],lights=[]
 box(bay,0,-.21,0,1.18,.14,1.06,trim)
 box(bay,0,-.135,0,.72,.02,.72,bezel)
 for(const side of [-1,1]){
  box(bay,side*.49,-.045,0,.18,.24,1,kit().color)
  locks.push(box(bay,side*.46,.12,0,.14,.12,.54,steel))
  for(let i=0;i<4;i++)lights.push(box(bay,side*.49,.08,-.34+i*.22,.11,.024,.13,amber,true))
  for(let i=0;i<3;i++)box(bay,side*.26,-.12,-.07+i*.1,.064,.075,.05,amber,true)
 }
 repair={bay,eye,pack,base,arms,root,locks,lights,t:0,locked:false,visible:rig.visible}
 gun.visible=false;rig.visible=!mech;fire=false;keys={};taps=0;hook=null
 stopBrush();stopField()
 $('hud').classList.add('entering')
 sound(310,.16);advanceRepair(0)
}
function endRepair(){
 if(!repair)return
 repair.bay.removeFromParent()
 if(rig)rig.visible=repair.visible
 repair=null;gun.visible=!mech||!chase
 $('seal').style.opacity=0
 $('hud').classList.remove('entering')
}
function advanceRepair(dt){
 const r=repair,{bay,eye,pack,base,arms,locks,lights}=r
 const t=r.t+=dt,ease=(a,b)=>T.MathUtils.smoothstep(t,a,b)
 const align=ease(.12,.74),insert=ease(.75,1.33),turn=ease(1.3,1.56),lock=ease(1.49,1.62)
 const lift=1-insert
 pack.position.copy(base)
 pack.position.y+=.56*lift-.3*(1-align)
 pack.position.z-=.78*(1-align)
 pack.rotation.set(-.23*(1-align),.21*(1-turn),.13*(1-align))
 poseBatteryGrip(pack,base,arms,1-ease(1.65,1.95),1-ease(1.56,1.79),lift)
 locks.forEach((m,i)=>m.position.x=(i?1:-1)*(.475-.116*lock))
 if(t>=1.31&&!r.seated){r.seated=true;sound(103,.19)}
 if(t>=1.56&&!r.locked){
  r.locked=true
  const armor=mech?hp:rig.armor,gain=Math.min(120,400-armor)
  rig.armor=armor+gain
  if(mech)hp=rig.armor
  cell=false;notice='BATTERY INSTALLED  +'+gain+' ARMOR';noticeTime=2.4
  sound(900,.42)
 }
 for(let i=0;i<lights.length;i++)lights[i].material=terrainPaint(t>=1.56+(i%4)*.074?0x62ff9b:amber,true)
 eye.position.copy(bay.localToWorld(new V(0,1.36+.12*lift,-1.24-.22*lift)))
 eye.lookAt(bay.localToWorld(new V(0,.22+.33*lift,-.14*(1-align))))
 eye.rotateZ(.04*(1-turn)*align)
 eye.aspect=cam.aspect;eye.fov=Math.max(73,2*Math.atan(.83/cam.aspect)*180/Math.PI);eye.updateProjectionMatrix()
 if(t>=2.14)endRepair()
}
function throwMountedGrenade(){
 if(!extraction)beginPull(mount)
 const g=new T.Group()
 extraction.root.add(g)
 box(g,0,0,0,.19,.25,.19,ink)
 for(const y of [-.08,0,.08])box(g,0,y,0,.21,.042,.21,0xff6611,true)
 box(g,0,.15,0,.1,.07,.1,blue)
 box(g,.04,.2,0,.21,.035,.06,red,true)
 extraction.grenade=g;extraction.fuse=0;pull=0
 sound(630,.09)
}
function advanceGrenade(dt){
 const {grenade:g,base,b,arms,root}=extraction
 const t=extraction.fuse+=dt
 root.visible=true
 const reach=T.MathUtils.smoothstep(t,0,.34)
 poseBatteryGrip(b.cell,base,arms,reach,1-T.MathUtils.smoothstep(t,.29,.39),0)
 const arc=T.MathUtils.clamp((t-.34)/.38,0,1)
 g.position.copy(base).add(new V(.61-.25*reach,.35+.45*reach,-.98+.8*reach))
 g.position.x-=.36*arc
 g.position.y+=.34*Math.sin(Math.PI*arc)-(b.cell.visible ? .44 : .85)*arc
 g.rotation.x=arc*Math.PI*2
 if(t<1)return
 const at=g.getWorldPosition(new V())
 if(b.cell.visible&&!b.reactor&&b.hp+b.shield>100)dismount()
 else{
  g.removeFromParent()
  extraction.grenade=null
  extraction.elapsed=0
 }
 detonate(at,false);playerHit(b,100)
 notice='GRENADE DETONATED';noticeTime=1.4
}
function batteryTick(dt){
 noticeTime-=dt;remount-=dt
 if(!mount&&cell&&rig&&!rig.reactor&&!rig.ram&&!rig.drop&&!free&&(mech||nearRig())&&(mech?hp:rig.armor)<400){
  startRepair();return
 }
 if(!mount&&!mech&&!ground&&!rig?.ram&&remount<=0){
  for(const b of bots){
   if(!b.heavy||(hook?.walker&&hook.walker!==b))continue
   let d=b.position.clone().sub(p)
   if(d.y>1.05||d.y< -3.3||Math.hypot(d.x,d.z)>3.45)continue
   const top=b.localToWorld(b.cell.position.clone()),path=top.clone().sub(cam.position)
   if(new T.Raycaster(cam.position,path.clone().normalize(),0,path.length()).intersectObjects([...walls,...glass],false).length)continue
   carry=false;hopCount=0;mount=b;b.lock=null;b.timer=2.6;gun.visible=false
   hook=normal=null;slide=0;v.set(0,0,0);sound(210,.18);break
  }
 }
 if(!mount)return
 cam.fov=76;cam.updateProjectionMatrix()
 if(!bots.includes(mount)){dismount();return}
 if(pull>=.85||(keys.KeyE&&!cell&&mount.cell.visible&&!extraction?.grenade))pull=Math.min(.85,pull+dt)
 else pull=Math.max(0,pull-dt*3.825)
 animatePull(dt)
 if((mount.reactor||!mount.cell.visible)&&keys.KeyR&&!extraction.grenade)throwMountedGrenade()
 if(extraction.grenade){advanceGrenade(dt);return}
 if(extraction.release>=.94){
  const victim=mount,top=victim.cell.getWorldPosition(new V())
  const packParts=new Set()
  victim.cell.traverse(m=>packParts.add(m))
  victim.remove(victim.cell);victim.hitParts=victim.hitParts.filter(m=>!packParts.has(m));victim.cell.visible=false
  cell=true;notice='BATTERY STOLEN • +120 REPAIR AVAILABLE';noticeTime=2;burst(top,gold);sound(800,.3)
  endPull();pull=0
  const slot=victim.cell.position
  victim.socket=box(victim,slot.x,slot.y,slot.z,.58,.16,.56,0xff5015,true)
  victim.socket.unit=victim;victim.hitParts.push(victim.socket)
  for(const x of [-.19,0,.19])box(victim.socket,x/.58,.52,0,.16,.06,.8,ink)
  playerHit(victim,12)
 }
}
function batteryHint(){
 if(mount&&pull>=.85)return 'BATTERY UNLOCKED  •  PULLING FREE'
 if(mount?.reactor)return coreLabel(mount)+' | HOLD R TO BOMB | SPACE TO JUMP OFF'
 if(mount&&!mount.cell.visible)return 'EXPOSED  |  HOLD R TO BOMB  |  SPACE TO JUMP OFF  |  '+Math.ceil(mount.hp+mount.shield)+' HP + SHIELD'
 if(mount&&extraction?.grenade)return 'GRENADE ARMED'
 if(mount&&cell)return 'R  •  THROW GRENADE     SPACE  •  JUMP OFF'
 if(mount)return 'R  •  GRENADE     HOLD E  •  '+(pull<.42?'GRAB BATTERY ':'UNLOCK BATTERY ')+Math.floor(100*pull/.85)+'%     SPACE  •  JUMP OFF'
 if(hook?.walker)return 'GRAPPLE LOCKED  •  HOLD RMB TO MOUNT'
 if(noticeTime>0)return notice
 if(cell&&!mech&&(!rig||rig.armor<400))return rig?'BRING BATTERY TO YOUR MECH':'BATTERY STORED  •  CALL YOUR MECH'
 if(!mech&&bots.some(b=>b.heavy&&!b.reactor&&b.position.distanceTo(p)<8))return 'HOLD RMB TO MOUNT  •  R FOR GRENADE'
 return ''
}
function ejectPilot(walker){
 const b=new T.Group()
 b.position.copy(walker.position);b.position.y+=2
 b.pilot=true;b.hp=b.maxHP=4;b.vy=14;b.wait=.9;b.timer=2;b.progress=0
 b.phase=walker.phase;b.attached=false
 function suit(x,y,z,w,h,d,c,lit=false){const m=box(b,x,y,z,w,h,d,c,lit);m.unit=b;return m}
 suit(0,.14,0,.61,.81,.44,0xc12c20)
 suit(0,.82,0,.54,.49,.5,ink)
 suit(0,.86,.26,.49,.14,.06,0xff8421,true)
 suit(0,.24,-.3,.55,.7,.27,blue)
 b.pack=suit(0,.35,-.48,.44,.59,.2,gold,true);b.pack.visible=false
 b.legs=[]
 for(const side of [-1,1]){
  b.legs.push(suit(.18*side,-.61,0,.26,.8,.3,ink))
  suit(.43*side,.18,.12,.21,.66,.27,blue).rotation.x=-.5
  suit(.43*side,.46,.03,.3,.23,.39,0xff5225)
 }
 suit(.39,.02,.51,.16,.18,.78,ink)
 b.bar=box(b,0,1.34,0,1.3,.075,.05,0xff871c,true)
 bots.push(b);scene.add(b);sound(530,.35)
}
function rigCenter(){
 return mech?p.clone().add(new V(0,4.85,0)):rig.position.clone()
}
function releasePilot(b){
 b.attached=b.cable=false;b.progress=0;b.wait=2;b.vy=9
}
function repel(){
 const center=rigCenter()
 const attackers=bots.filter(b=>b.pilot&&(b.attached||b.cable)&&b.position.distanceTo(center)<32)
 if(!attackers.length)return
 pulse=6;burst(center,ice);sound(270,.45)
 for(const b of attackers){
  releasePilot(b);b.wait=4;b.vy=15
  damageBot(b,2)
 }
 notice='PILOT REPELLED';noticeTime=1.5
}
function pilotAI(b,dt){
 const q=b.position
 b.wait-=dt;b.timer-=dt
 const hunting=rig&&!rig.ram&&!rig.drop&&!b.loot
 const goal=hunting?rigCenter():cam.position.clone()
 const delta=goal.clone().sub(q),distance=delta.length()
 b.rotation.y=Math.atan2(delta.x,delta.z)
 if(!hunting&&(b.attached||b.cable))releasePilot(b)
 if(hunting&&!b.attached&&b.wait<=0){
  const obstacle=new T.Raycaster(q,delta.clone().normalize(),0,distance).intersectObjects([...walls,...glass],false)[0]
  b.cable=!obstacle&&distance<32
  if(b.cable){
   goal.y+=2.2
   line(q,goal,red,.05).life=.001
   q.lerp(goal,Math.min(1,dt*17/Math.max(.01,q.distanceTo(goal))))
   if(q.distanceTo(goal)<.55){b.attached=true;b.cable=false;sound(1100,.22)}
   return
  }
 }
 if(b.attached){
  q.copy(goal);q.y+=2.2
  if(mech){q.x+=Math.sin(yaw);q.z+=Math.cos(yaw)}
  b.progress+=dt
  if(b.progress>=3){
   b.loot=b.pack.visible=true;releasePilot(b)
   damageRig(100)
   notice='BATTERY STOLEN • DOWN THE PILOT TO RECOVER';noticeTime=3;sound(90,.45)
  }
  return
 }
 const toward=delta.clone();toward.y=0;toward.normalize()
 if(!sandbox&&!hunting&&!b.loot&&distance<32&&distance>7){
  toward.applyAxisAngle(new V(0,1,0),(b.phase%2?1:-1)*.82)
  if(b.wait<=0&&b.vy===0&&b.timer<.45)b.vy=7
 }
 q.addScaledVector(toward,dt*(b.wait>0?-4:hunting?7:distance>12?4:distance<7?-4:0))
 q.x=T.MathUtils.clamp(q.x,2-arenaEdge,arenaEdge-2);q.z=T.MathUtils.clamp(q.z,2-arenaEdge,arenaEdge-2)
 let base=1
 for(const w of [...walls,...glass])if(Math.abs(q.x-w.position.x)<w.scale.x/2+.35&&Math.abs(q.z-w.position.z)<w.scale.z/2+.35)base=Math.max(base,w.position.y+w.scale.y/2+1)
 b.vy-=25*dt;q.y+=b.vy*dt
 if(q.y<=base){q.y=base;b.vy=0}
 if(b.shadow)b.shadow.position.set(q.x,base-.97,q.z)
 b.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(time*11)*(i?-.55:.55))
 if(b.timer<=0&&b.wait<=0){
  b.timer=2.1
  const shot=box(scene,...q.toArray(),.21,.21,.45,red,true)
  const mark=squadTarget(q);shot.lookAt(mark);shot.bolt=true;shot.life=3;shot.damage=9
  shot.vel=mark.clone().sub(q).normalize().multiplyScalar(21);effects.push(shot)
 }
}
function pilotHint(){
 const crate=!mech&&nearArsenal()
 if(crate)return '[4] EQUIP '+launchNames[crate.kind]+'  |  '+(crate.kind===1?'HEAVY ROCKET':'GUIDED ROCKET')
 if(catching)return 'FIELD '+Math.ceil(fieldPower*100)+'% • '+storedShots+' ROUNDS • RELEASE RMB TO RETURN FIRE'

 if(mech&&rig?.reactor)return 'REACTOR CRITICAL • E EXIT / E ×3 OVERLOAD'
 const origin=mech?rigCenter():cam.position
 if(!mech&&!mount&&bots.some(b=>b.pilot&&canStrike(b,origin)))return '[F] EXECUTE PILOT'
 const threat=bots.find(b=>b.counter?.aim&&!b.counter.auto)
 if(threat)return 'RETURN FIRE • DODGE NOW'
 const guard=bots.find(b=>b.counter&&!b.counter.auto)
 if(guard)return 'ENEMY SHIELD • '+guard.counter.rounds.length+'/8 CAUGHT • FLANK OR HOLD FIRE'
 const cores=bots.filter(b=>b.reactor&&b.position.distanceTo(origin)<16)
 if(cores.length&&!mount){
  const ready=cores.find(b=>canStrike(b,origin)),core=ready||cores[0]
  return coreLabel(core)+' • '+(!mech?'SHOOT / F MELEE / GRAPPLE + R':ready?'[F] EXECUTE TITAN':'APPROACH AND FACE CORE')
 }
 if(mech&&!paintMode&&fieldPower<.99&&!rig.reactor)return '[RMB] FIELD '+Math.ceil(fieldPower*100)+'%'
 if(rig?.hatchOpen&&rig.openAmount===1&&nearRig())return '[E] CLIMB INSIDE    •    [Y] CLOSE HATCH'
 if(rig?.ram)return rig.ram.lift>0?'⚠ CORE CRITICAL • LAUNCHING PILOT':rig.ram.target?'RAMMING ENEMY WALKER':'CORE DETONATING'
 const thief=bots.find(b=>!b.frozen&&b.attached)
 if(thief)return 'BATTERY THEFT '+Math.floor(thief.progress*100/3)+'%  •  '+(pulse>0?'PULSE '+pulse.toFixed(1)+'s':'[Q] REPEL PILOT')
 if(bots.some(b=>!b.frozen&&b.cable))return 'ENEMY GRAPPLE  •  [Q] REPEL PILOT'
 return ''
}


// Reuse the noise sample, but shape a fresh crack, low rumble and bass hit per blast.
let blastNoise
function boom(at,large){
 if(!ac)return
 if(!blastNoise){
  blastNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*2),ac.sampleRate)
  const data=blastNoise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const now=ac.currentTime,level=(large?1:.72)/(1+at.distanceTo(cam.position)*.026)
 for(const [frequency,seconds,volume] of [[6500,.19,.42],[760,large?1.55:.92,.85],[0,large?.68:.4,.23]]){
  let source,gain=ac.createGain()
  if(frequency){
   source=ac.createBufferSource();source.buffer=blastNoise
   const filter=ac.createBiquadFilter();filter.type='lowpass'
   filter.frequency.setValueAtTime(frequency,now);filter.frequency.exponentialRampToValueAtTime(105,now+seconds)
   source.connect(filter);filter.connect(gain)
  }else{
   source=ac.createOscillator();source.frequency.setValueAtTime(large?126:175,now)
   source.frequency.exponentialRampToValueAtTime(32,now+seconds);source.connect(gain)
  }
  gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(level*volume,now+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,now+seconds)
  gain.connect(ac.destination);source.start(now);source.stop(now+seconds)
 }
}
function ember(at,velocity,size,duration,smoke=false){
 const m=box(scene,...at.toArray(),size,size,size,smoke?0x373443:0xfff698,true)
 m.geometry=jointGeo
 let age=0
 m.animate=dt=>{
  age+=dt
  const f=age/duration
  m.position.addScaledVector(velocity,dt)
  velocity.y+=dt*(smoke?2:-8)
  if(!smoke){
   const tint=f<.19?0xfff698:f<.52?0xffad17:0xff420b
   m.material=mats[tint+'_true']??=new T.MeshBasicMaterial({color:tint})
  }
  m.scale.setScalar(size*(smoke?.45+f:1)*Math.min(1,Math.max(0,(1-f)*3)))
  return f>=1
 }
 effects.push(m)
}
function detonate(at,large){
 makeCrater(at,large?3.6:1.9)
 boom(at,large)
 const scale=large?1.5:1
 const light=new T.PointLight(0xff7722,260*scale,17*scale)
 light.position.copy(at);scene.add(light);light.flash=true
 let age=0
 light.animate=dt=>{age+=dt;light.intensity=260*scale*Math.exp(-age*11);return age>.55}
 effects.push(light)
 for(let i=0;i<42;i++){
  const speed=new V().randomDirection()
  speed.y=Math.abs(speed.y)
  const smoke=i<9,spark=i>=22
  speed.multiplyScalar(scale*(smoke?3:spark?10+Math.random()*11:4))
  ember(at,speed,scale*(smoke?1.05:spark?.085:.76),(.72+Math.random()*.5)*(smoke?1.5:spark?.82:.56),smoke)
 }
 burst(at,0xff8622)
}
function launchWreck(b){
 b.bar.visible=false;b.wreck=true
 scene.add(b);scene.add(b.shadow);effects.push(b)
 let vy=10,trail=0
 sound(460,.47)
 b.animate=dt=>{
  vy-=23*dt;b.position.y+=vy*dt
  b.rotation.z+=dt*1.5;b.rotation.x+=dt*.75
  let deck=0
  for(const w of [...walls,...glass])if(Math.abs(b.position.x-w.position.x)<w.scale.x/2+.5&&Math.abs(b.position.z-w.position.z)<w.scale.z/2+.5)deck=Math.max(deck,w.position.y+w.scale.y/2)
  b.shadow.position.set(b.position.x,deck+.03,b.position.z)
  if(vy<0&&b.position.y<=deck+.8){detonate(b.position,false);return true}
  if((trail-=dt)<=0){
   trail=.045
   for(let i=0;i<3;i++)ember(b.position,new V().randomDirection().multiplyScalar(1.65).add(new V(0,3,0)),.51,.32+Math.random()*.19)
   ember(b.position,new V(.3,2,0),.65,.88,true)
  }
  return false
 }
}

// Campaign checkpoints count cleared levels. Sandbox never writes one.
const megas=[
 ['Greenwood Forest',0xff9e96,[[7,18,2,6,22],[21,-8,3,8,20],[27,20,9,4,7],[9,-26,11,5,4],[13,0,6,2,6]]],
 ['Polar Ice',0x91cfff,[[15,24,18,3,4],[24,5,6,9,19],[11,-10,3,6,25],[21,-29,14,4,5]]],
 ['Orbital Station',0xff7845,[[9,20,6,8,6],[20,10,6,10,6],[9,0,6,8,6],[20,-10,6,10,6],[9,-20,6,8,6],[20,-30,6,10,6]]],
 ['Red Planet',0x83dcca,[[8,12,2,7,36],[19,0,2,10,46],[27,-12,2,6,36],[10,-26,12,3,4]]],
 ['Present City',0x817bae,[[16,26,20,6,3],[17,12,3,9,24],[12,-6,16,5,4],[25,-17,4,10,23],[11,-24,10,6,9]]],
 ['Future City',0xffbc62,[[14,21,17,3,5],[17,10,19,5,5],[14,-1,17,7,5],[17,-12,19,9,5],[14,-23,17,11,5]]],
 ['Volcanic Rift',0x609ebd,[[25,18,6,8,29],[9,9,8,5,8],[16,-3,21,7,3],[10,-19,3,11,21],[23,-24,9,5,9]]],
 ['Desert Ruins',0xb687db,[[10,23,5,13,5],[23,15,7,12,7],[12,2,6,14,6],[25,-10,7,13,7],[10,-20,5,14,5],[20,-30,6,10,6]]],
 ['Crystal Fields',0xc07964,[[12,25,4,8,12],[23,19,10,5,3],[16,4,21,6,4],[7,-9,3,8,20],[23,-17,9,9,14],[14,-28,15,6,3]]],
 ['Midnight Citadel',0xf45368,[[8,24,4,10,7],[22,23,9,5,9],[15,10,3,12,18],[24,-2,9,8,5],[10,-12,11,5,5],[19,-24,4,14,19],[8,-31,5,10,6]]]
]
const kits=[
 ['Atlas','Twin cannon',6,.32,5,0xff9742,'Repair','Restore 70 armor'],
 ['Viper','Rotary gun',2,.088,.6,0x6bff9a,'Overdrive','Double fire rate for 5s'],
 ['Bastion','Siege gun',16,.86,7,0x75caff,'Dome','Block incoming shots for 5s'],
 ['Volt','Arc cannon',5,.29,8,0xffe43b,'EMP','Stun enemies within 28m for 5s'],
 ['Fang','Scatter cannon',6,.47,3,0xff5845,'Pounce','Leap forward and upward'],
 ['Aurora','Railgun',25,1.04,.4,0x8efaff,'Lance','Pierce enemies along your aim'],
 ['Ruin','Quake shells',12,.68,10,0xe67b45,'Quake','Blast enemies within 16m'],
 ['Wraith','Pulse laser',3,.13,1,0xbf83ff,'Purge','Destroy enemy shots and repel thieves'],
 ['Siphon','Plasma stream',2,.105,2,0xff4799,'Drain','Hits restore armor for 6s'],
 ['Tempest','Storm blaster',9,.36,6,0x559bff,'Chain lightning','Strike the 5 closest enemies'],
 ['Zenith','Nova cannon',20,.64,9,0xffce69,'Solar flare','Blast all hostiles and restore 100 armor']
].map(([name,weapon,damage,interval,radius,color,ability,description])=>({name,weapon,damage,interval,radius,color,ability,description}))
let selected=0,abilityCD=0,boost=0
const kit=()=>kits[selected]
function paintRig(body=rig){
 styleChassis(body,selected)
 body.traverse(m=>{
  if(!m.isMesh||(!m.paintable&&m.material.color.getHex()!==0xeeeece))return
  m.paintable=true
  m.material=mats['paint'+selected]??=new T.MeshLambertMaterial({color:kit().color})
 })
}
function cycleRig(step){
 if(!live||repair||finisher||boarding||leaving||!sandbox||rig?.ram)return
 stopCore(rig)
 equip((selected+step+kits.length)%kits.length)
 if(rig)paintRig()
 if(mech){weapon(true);cd=0;fire=false}
 boost=abilityCD=taps=0
 notice=kit().name+' • [C] '+kit().ability+' • [R] '+coreTypes[selected].name
 noticeTime=2;sound(420,.09)
}
let lastWheel=-1
onwheel=e=>{
 if(repair)return
 if(free){free.speed=T.MathUtils.clamp(free.speed*Math.pow(1.3,-Math.sign(e.deltaY)),2,160);return}
 if(!sandbox||!live||!e.deltaY||time-lastWheel<.12)return
 if(paintMode){pigment=(pigment+Math.sign(e.deltaY)+palette.length)%palette.length;return}
 lastWheel=time;cycleRig(Math.sign(e.deltaY))
}
function equip(id){
 selected=(sandbox||id<=Math.floor(cleared/10))&&kits[id]?id:0
 $('loadout').value=String(selected)
 $('spec').textContent=kit().weapon+' • [C] '+kit().ability+' • R '+coreTypes[selected].name+' — '+coreTypes[selected].info
 if(!sandbox)try{localStorage.setItem('rift-loadout',String(selected))}catch{}
}
function refreshHangar(){
 $('loadout').replaceChildren()
 kits.forEach((k,i)=>{
  const locked=!sandbox&&i*10>cleared
  const option=new Option(k.name+(locked?' • Beat Mega '+i:''),i)
  option.disabled=locked;$('loadout').add(option)
 })
 equip(selected)
}
$('loadout').onchange=()=>equip(Number($('loadout').value))
function kitHud(){
 return kit().name+' / '+kit().weapon+'<br><b>[C] '+kit().ability+' '+(boost>0?'ACTIVE '+Math.ceil(boost)+'s':abilityCD>0?Math.ceil(abilityCD)+'s':'READY')+'</b>'
}
function activateKit(){
 abilityCD=sandbox?0:selected===10?25:selected===4?5:14
 const origin=cam.position.clone(),axis=dir(),color=kit().color
 sound(290+selected*32,.45)
 notice=kit().ability.toUpperCase();noticeTime=1.2
 if(selected===0)hp=Math.min(400,hp+70)
 if([1,2,8].includes(selected))boost=selected===8?6:5
 if(selected===4){v.set(-Math.sin(yaw)*24,17,-Math.cos(yaw)*24);ground=false;slide=.45}
 if(selected===7){
  for(const o of [...effects])if(o.bolt)remove(effects,o)
  repel();pulse=0
 }
 if(selected===6||selected===10)detonate(p,true)
 if(selected===10)hp=Math.min(400,hp+100)
 if(selected===5)line(origin.clone().add(new V(0,-.25,0)),origin.clone().addScaledVector(axis,100),color,.32).life=.3
 const ordered=[...bots].sort((a,b)=>a.position.distanceTo(origin)-b.position.distanceTo(origin))
 for(const [i,b] of ordered.entries()){
  const delta=b.position.clone().sub(origin),dist=delta.length()
  if(selected===3&&dist<=28){cancelCounter(b);b.stun=time+5;b.lock=null;burst(b.position,color)}
  if(selected===5&&delta.dot(axis)>0&&delta.cross(axis).length()<2.5)damageBot(b,45)
  if(selected===6&&dist<16)damageBot(b,30)
  if(selected===9&&i<5){line(origin.clone().add(new V(0,-.3,0)),b.position,color,.12).life=.35;damageBot(b,22)}
  if(selected===10)damageBot(b,32)
 }
}
const craters=[],craterMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
function dropCrater(){
 const c=craters.shift();scene.remove(c);c.geometry.dispose()
}
function clearCraters(){while(craters.length)dropCrater()}
function makeCrater(at,radius){
 let y=0,base=floor
 for(const w of walls){
  const top=w.position.y+w.scale.y/2
  if(top>y&&top<=at.y+.1&&Math.abs(at.x-w.position.x)<w.scale.x/2&&Math.abs(at.z-w.position.z)<w.scale.z/2){base=w;y=top}
 }
 if(craters.some(c=>c.position.distanceTo(new V(at.x,y,at.z))<radius*.48&&c.size>=radius))return
 if(craters.length>=90)dropCrater()
 const positions=[],colors=[],indices=[],n=36
 const rings=[[0,0,0x09090e],[.45,.01,0x110e14],[.72,.04,0x322628],[.84,.105,0x795443],[.93,.05,0x46373a],[1,0,0x211e27]]
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,r=radius*(.87+.13*Math.random())
  for(let j=0;j<rings.length;j++){
   const [width,height,tint]=rings[j]
   const edge=(dim,val)=>T.MathUtils.clamp(val,base.position[dim]-base.scale[dim]/2-at[dim],base.position[dim]+base.scale[dim]/2-at[dim])
   positions.push(edge('x',Math.sin(a)*width*r),height*r*(.5+Math.random()),edge('z',Math.cos(a)*width*r))
   colors.push(...new T.Color(tint).multiplyScalar(.55+Math.random()*.75).toArray())
   if(j){let u=i*6+j,w=((i+1)%n)*6+j;indices.push(u-1,u,w,w,w-1,u-1)}
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
 const c=new T.Mesh(geo,craterMat);c.position.set(at.x,y+.036+Math.random()*.005,at.z);c.size=radius
 craters.push(c);scene.add(c)
}

const saveKey='rift-drive-clear-v1'
let cleared=0
try{cleared=Math.min(100,Math.max(0,parseInt(localStorage.getItem(saveKey))||0))}catch{}
try{selected=Number(localStorage.getItem('rift-loadout'))||0}catch{}
let levelIndex=Math.min(99,cleared)
const mission=()=>Math.floor(levelIndex/10),stage=()=>levelIndex%10+1
const waveCount=()=>sandbox?3:stage()===10?3:stage()>=5?2:1
const sectorName=()=>sandbox?'SANDBOX':'M'+(mission()+1)+' • '+megas[mission()][0].toUpperCase()+'  /  LV '+stage()+' of 10'
const relays=[]
const relayRing=new T.RingGeometry(3.6,4,48),relayMat=new T.MeshBasicMaterial({color:gold,side:T.DoubleSide})
function buildSector(){
 while(relays.length)scene.remove(relays.pop())
 if(sandbox)return
 clearLandscape()
 for(const w of [...walls])remove(walls,w)
 const id=mission(),layout=megas[id][2]
 const [cx,cz]=districts[stage()-1]
 sectorOrigin.set(cx,0,cz)
 createLandscape(id)
 for(const side of [-1,1])for(const [x,z,width,h,d] of layout){
  const offset=side*((stage()*3+id)%7-3)
  const o=wall(cx+x*side*1.8,cz+z*1.8+offset,width*1.25,h+stage()%4+2,d*1.25)
  o.material=stationMaterial(id)
  o.children[0].material=terrainPaint(worlds[id][4],true)
 }
 const range=75+stage()*6
 const spots=[[0,-range],[range,3],[-range,3]]
 for(let i=0;i<[0,1,0,2,1,0,2,1,3,0][stage()-1];i++){
  const [x,z]=spots[(i+mission()+stage())%3]
  const relay=new T.Group();relay.position.set(cx+x,.08,cz+z);relay.progress=0
  const ring=new T.Mesh(relayRing,relayMat);ring.rotation.x=-Math.PI/2;relay.add(ring)
  box(relay,0,7,0,.13,14,.13,gold,true)
  box(relay,0,14,0,1,1,1,gold,true).rotation.z=.785
  relays.push(relay);scene.add(relay)
 }
}
function updateRelay(dt){
 if(sandbox){
  $('task').textContent='[1] Drone   •   [2] Walker   •   [3] Pilot   •   [0] Clear   •   [G] '+(sandboxFrozen?'Unfreeze':'Freeze')
  const edge=Math.floor(arenaEdge-Math.max(Math.abs(p.x),Math.abs(p.z)))
  $('task').textContent+='  •  [ ] Switch: '+kit().name+(edge<40?'  •  EDGE '+edge+'m':'')
  $('task').innerHTML+='<br>[B] Building · [V] Wall · [T] Rotate · [H] '+buildHeight+'m · [Z] Undo · [X] Clear structures<br>Mech: shoot to break • Shift to smash through'
  if(!rig)charge=100
  return
 }
 const boss=bots.find(b=>b.boss)
 let label=boss?'COMMAND WALKER  '+Math.ceil(100*boss.hp/boss.maxHP)+'%':sandbox?'':stage()===10?'MEGA FINALE • COMMAND WALKER IN WAVE 3':'CLEAR ALL HOSTILES'
 if(relays.length){
  const r=relays.reduce((a,b)=>a.position.distanceTo(p)<b.position.distanceTo(p)?a:b)
  const d=r.position.clone().sub(p),angle=Math.atan2(-d.x,-d.z)-yaw
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(angle*4/Math.PI)%8+8)%8]
  if(d.length()<4)r.progress+=dt
  label='CAPTURE '+relays.length+' RELAY'+(relays.length>1?'S':'')+'  '+arrow+' '+Math.ceil(d.length())+'m  •  '+Math.floor(r.progress*50)+'%'
  if(r.progress>=2){remove(relays,r);sound(840,.35);burst(r.position,gold)}
 }
 if(!relays.length&&bots.length){
  const enemy=bots.reduce((a,b)=>a.position.distanceToSquared(p)<b.position.distanceToSquared(p)?a:b)
  const d=enemy.position.clone().sub(p)
  const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round((Math.atan2(-d.x,-d.z)-yaw)*4/Math.PI)%8+8)%8]
  label+='  •  '+arrow+' '+Math.round(d.length())+'m'
 }
 $('task').textContent=label
}
function brief(){
 $('status').textContent=sectorName()+'  •  '+cleared+'/100 CLEARED'
 $('brief').innerHTML=(stage()===10?'Defeat the command walker in the final wave.':'Clear '+waveCount()+' wave'+(waveCount()>1?'s':'')+'.'+(relays.length?' Hold each lime ring for 2 seconds.':''))+(levelIndex===99?' Destroy the airbase.':'')+(needsEvac()?' Reach the dropship after combat.':'')+'<br>Fireteam Kestrel • '+orders[mission()]
}
function completeSector(){
 if(sandbox)return finish('SANDBOX CLEAR')
 const reward=stage()===10&&levelIndex>=cleared?mission()+1:0
 const done=stage()===10,final=levelIndex===99
 cleared=Math.max(cleared,levelIndex+1)
 let saved=true
 try{localStorage.setItem(saveKey,String(cleared))}catch{saved=false}
 finish(final?'CAMPAIGN COMPLETE • 100 LEVELS':done?'MEGA '+(mission()+1)+' COMPLETE':'LEVEL '+stage()+' CLEAR')
 if(reward){selected=reward;refreshHangar();$('status').textContent+=' • UNLOCKED '+kit().name}
 if(!final)levelIndex++
 $('start').textContent=final?'REPLAY FINALE ↗':done?'NEXT MEGA ↗':'NEXT LEVEL ↗'
 $('brief').textContent=(final?'All ten Megas complete.':'Next up • '+sectorName())+(saved?'':' • Save unavailable')
}
function chooseLevel(){
 levelIndex=Number($('mega').value)*10+Number($('level').value)
 reset()
}
function fillLevels(selected){
 const base=Number($('mega').value)*10
 $('level').replaceChildren()
 for(let j=0;j<10;j++){
  const option=new Option('Level '+(j+1)+(j===9?' • BOSS':''),j)
  option.disabled=base+j>cleared
  $('level').add(option)
 }
 $('level').value=String(selected)
 chooseLevel()
}
megas.forEach(([name],i)=>{
 const option=new Option('Mega '+(i+1)+' / '+name,i)
 option.disabled=i*10>cleared
 $('mega').add(option)
})
$('mega').value=String(mission())
$('mega').onchange=()=>fillLevels(0)
$('level').onchange=chooseLevel




function closestWalker(origin){
 let best=null,range=Infinity
 for(const enemy of bots){
  if(!enemy.heavy)continue
  const distance=enemy.position.distanceToSquared(origin)
  if(distance<range){range=distance;best=enemy}
 }
 return best
}
function tapEject(){
 if(++taps<3){
  tapRemaining=.38
  sound(390*taps,.09)
  return
 }
 taps=0
 const target=closestWalker(p.clone().add(new V(0,4.85,0)))

 exitRig()
 const base=rig.position.clone();base.y-=4.85
 const throwArm=makePilotArm(base,yaw,3)
 throwArm.throwing=true
 throwArm.startPitch=pitch
 suitForView(throwArm)
 rig.ram={target,lift:1.78,elapsed:0,flare:0,throwArm}
 rig.limbs[0].arm.visible=false
 rig.pad.visible=false
 rig.rotation.y=yaw+Math.PI
 rig.traverse(m=>{
  if(m.isMesh&&m.material.color.getHex()===gold)m.material=mats[red+'_true']??=new T.MeshBasicMaterial({color:red})
 })
 fire=false;hook=null;gun.visible=false;v.set(0,0,0)
 burst(rig.position,red);sound(640,.65);liftPilot()
}
function liftPilot(){
 const r=rig.ram,a=r.throwArm
 const t=a.t=1.78-Math.max(0,r.lift)
 poseTransfer(a,t)
 p.copy(a.arm.localToWorld(a.rider.position.clone()));p.y-=.88
 for(const k of ['x','z'])p[k]=T.MathUtils.clamp(p[k],.46-arenaEdge,arenaEdge-.46)
 const ease=(l,h)=>T.MathUtils.smoothstep(t,l,h)
 const grab=ease(.04,.52)*(1-ease(1.19,1.76))
 const launch=ease(1.25,1.55)*(1-ease(1.56,1.78))
 cam.position.copy(a.rider.localToWorld(new V(0,.77,.31*grab)))
 cam.position.lerp(p.clone().add(new V(0,1.65,0)),ease(1.55,1.78))
 cam.position.y+=1.95*(1-ease(0,.32))
 const look=T.MathUtils.lerp(a.startPitch,-1.13,grab)
 cam.rotation.set(look+.21*launch,yaw-.19*grab,.12*Math.sin(t*5)*grab,'YXZ')
 if(t>.48&&!a.held){a.held=true;sound(110,.17)}
 if(t>1.46&&!a.released){a.released=true;sound(510,.28)}
}
function chargeWalker(dt){
 const r=rig.ram,q=rig.position
 if((r.flare-=dt)<=0){
  r.flare=.06
  ember(q,new V().randomDirection().multiplyScalar(4),.58,.46)
  ember(q,new V(0,5,0),.55,.65,true)
 }
 if(r.lift>0){
  r.lift-=dt
  if(r.lift<=0){
   liftPilot();scene.remove(r.throwArm.arm);r.throwArm=null
   rig.limbs[0].arm.visible=true;poseHatch(rig,0)
   carry=true;hopCount=0;launchTime=.55
   v.set(-Math.sin(yaw)*80,23,-Math.cos(yaw)*80)
   gun.visible=true;ground=false;jumps=1;remount=1.5
   sound(410,.38);burst(q,gold)
  }
  return
 }
 r.elapsed+=dt
 if(!bots.includes(r.target))r.target=closestWalker(q)
 if(!r.target&&r.elapsed<.55)return
 if(r.target&&r.elapsed<9){
  const to=r.target.position.clone().sub(q)
  rig.rotation.y=Math.atan2(to.x,to.z)
  const stride=Math.sin(r.elapsed*16)
  for(const {leg,arm,s} of rig.limbs){
   leg.rotation.x=s*stride*.72;arm.rotation.x=-.6-s*stride*.42
  }
  const next=q.clone().addScaledVector(to.normalize(),dt*22)
  let deck=0
  for(const w of walls)if(Math.abs(next.x-w.position.x)<w.scale.x/2+1&&Math.abs(next.z-w.position.z)<w.scale.z/2+1)deck=Math.max(deck,w.position.y+w.scale.y/2)
  q.y+=T.MathUtils.clamp(deck+4.85-q.y,-24*dt,26*dt)
  if(q.y>=deck+4.83){q.x=next.x;q.z=next.z}
  for(const pane of [...glass])if(pane.position.distanceTo(q)<3.5)breakPane(pane)
  if(q.distanceTo(r.target.position)>3.7)return
 }
 const at=q.clone()
 scene.remove(rig,rig.pad);rig=null
 detonate(at,true)
 if(sandbox){
  // Snapshot unique structures before fracture replaces their collision boxes.
  const nearby=new Set()
  for(const w of walls){
   if(w.built&&new T.Box3().setFromCenterAndSize(w.position,w.scale).distanceToPoint(at)<=22)nearby.add(w.built)
  }
  for(const structure of nearby)fracture(structure,at,22,false,true)
 }
 const victims=bots.filter(b=>b.position.distanceToSquared(at)<=22*22)
 for(const b of victims){
  if(hook?.walker===b)releaseGrapple()
  damageBot(b,b.hp,true,at)
 }
 notice=victims.length?'CORE BLAST • '+victims.length+' ELIMINATED':'CORE DETONATED'
 noticeTime=2.5
}



function crashBandit(b,origin){
 const velocity=b.heading.clone().multiplyScalar(52)
 velocity.y=T.MathUtils.clamp(velocity.y,-8,6)
 if(origin)velocity.addScaledVector(b.position.clone().sub(origin).normalize(),32)
 const spin=b.side*(1.35+Math.random()*.7)
 let trail=0
 b.bar.visible=false;b.wreck=true
 for(const plume of b.plumes)plume.visible=false
 scene.add(b);effects.push(b)
 sound(570,1.35)
 b.animate=dt=>{
  velocity.multiplyScalar(Math.exp(-.17*dt));velocity.y-=25*dt
  const q=b.position
  q.addScaledVector(velocity,dt)
  for(const axis of ['x','z'])if(Math.abs(q[axis])>arenaEdge-5){
   q[axis]=Math.sign(q[axis])*(arenaEdge-5);velocity[axis]*=-.3
  }
  b.rotation.order='YXZ'
  b.rotation.x+=(Math.atan2(velocity.y,Math.hypot(velocity.x,velocity.z))-b.rotation.x)*Math.min(1,dt*4)
  b.rotation.z+=spin*dt
  // Check the nose, fuselage and both wing tips as the wreck rolls.
  for(const point of [new V(0,0,-5),new V(),new V(-5,0,2),new V(5,0,2)]){
   point.applyQuaternion(b.quaternion).add(q)
   const obstacle=point.y>0&&[...walls,...glass].find(w=>Math.abs(point.x-w.position.x)<=w.scale.x/2+.35&&Math.abs(point.z-w.position.z)<=w.scale.z/2+.35&&Math.abs(point.y-w.position.y)<=w.scale.y/2+.35)
   if(point.y>0&&!obstacle)continue
   if(obstacle?.built)fracture(obstacle.built,point,6,false)
   else if(glass.includes(obstacle))breakPane(obstacle)
   point.y=Math.max(0,point.y)
   detonate(point,true);return true
  }
  if((trail-=dt)<=0){
   trail=.032
   const engine=new V(b.side,0,2.6).applyQuaternion(b.quaternion).add(q)
   ember(engine,new V(0,3,0),1.55,.44)
   ember(engine,new V().randomDirection().multiplyScalar(6),.55,.6)
   ember(engine,new V(.6,3,0),1.75,1.65,true)
  }
 }
}
let base=null
function clearBase(){
 if(!base)return
 scene.remove(base.group)
 for(const w of base.parts)if(walls.includes(w))remove(walls,w)
 base=null
}
function createBase(){
 if(base&&!base.destroyed)return
 clearBase()
 const group=new T.Group()
 const origin=sandbox?p:sectorOrigin
 const x=T.MathUtils.clamp(origin.x,-935,935),z=origin.z< -745?origin.z+180:origin.z-180
 group.position.set(x,0,z);scene.add(group)
 base={group,parts:[],charge:0,fuse:0,destroyed:false}
 function block(dx,dz,w,h,d,y=h/2){
  const m=wall(x+dx,z+dz,w,h,d)
  m.position.y=y;m.basePart=true;base.parts.push(m);return m
 }
 box(group,0,.06,58,24,.09,88,0x283444)
 for(let i=0;i<10;i++)box(group,0,.13,23+i*8,.48,.03,4,0xe9efe4,true)
 for(const side of [-1,1]){
  block(side*17,0,1,14,32)
  block(side*12,16,10,14,1)
  block(side*34,-3,16,9,24)
  for(let i=0;i<12;i++)box(group,side*11,.22,18+i*7,.48,.28,.55,ice,true)
  for(let i=0;i<5;i++)box(group,side*7,1+i*2,16.6,.48,1.5,.5,gold,true)
  const parked=buildJet();parked.position.set(side*9,1.3,0);group.add(parked)
 }
 block(0,-16,35,14,1);block(0,0,36,1,34,14)
 block(36,21,6,26,6);block(36,21,12,5,11,27)
 box(group,36,27,21,12.1,2,11.1,ice,true)
 box(group,36,34,21,.45,11,.45,ink)
 box(group,36,40,21,1,1,1,red,true)
 box(group,0,15,0,.25,42,.25,gold,true)
 box(group,0,1,0,2,2,2,ink)
 box(group,0,1.4,1.04,1.6,.74,.1,red,true)
 const ring=new T.Mesh(relayRing,relayMat);group.add(ring);ring.rotation.x=-Math.PI/2;ring.position.y=.18
 scene.updateMatrixWorld()
 if(!sandbox)for(let i=0;i<2;i++)spawnBandit()
}
function insideBase(){
 return base&&!base.destroyed&&!jet&&!mech&&!mount&&!chute&&!free&&ground&&p.distanceTo(base.group.position)<4
}
function baseTick(dt){
 if(!base||base.destroyed)return
 const q=base.group.position,d=q.clone().sub(p)
 const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round((Math.atan2(-d.x,-d.z)-yaw)*4/Math.PI)%8+8)%8]
 let msg='AIRBASE '+arrow+' '+Math.ceil(d.length())+' m  /  ENTER THE LIT HANGAR ON FOOT'
 if(!base.fuse){
  base.charge=insideBase()&&keys.KeyE?base.charge+dt:0
  if(insideBase())msg='HOLD E TO PLANT CHARGE  '+Math.min(100,Math.floor(base.charge*50))+'%'
  if(base.charge>=2){base.fuse=8;sound(780,.45)}
 }else{
  base.fuse-=dt
  msg='CLEAR THE AIRBASE  /  '+Math.ceil(base.fuse)+'s  /  '+(d.length()>45?'SAFE':'GET 45 m AWAY')
  if(base.fuse<=0){
   base.destroyed=true
   for(const w of base.parts){
    if(walls.includes(w))remove(walls,w)
    burst(w.position,0xff8120)
   }
   scene.remove(base.group)
   for(const x of [-34,-12,0,12,34])detonate(q.clone().add(new V(x,1,0)),true)
   if(d.length()<=45){if(mech)damageRig(180);else hp-=100;hurt=.5}
   msg='AIRBASE DESTROYED'
   notice=msg;noticeTime=3
  }
 }
 $('radio').textContent=($('radio').textContent?$('radio').textContent+' / ':'')+msg
}
function disableCockpit(obj){
 const b=obj?.unit
 if(!b?.bandit||b.disabled||b.canopy!==obj)return false
 b.disabled=true;b.progress=0;fire=false;hit=.18
 obj.material=terrainPaint(ice,true)
 burst(obj.getWorldPosition(new V()),ice);sound(570,.25)
 return true
}
function hijackTarget(){
 if(mech||mount||free||rig?.ram||chute?.returning)return
 const forward=dir()
 return bots.find(b=>{
  if(!b.disabled)return false
  const delta=b.position.clone().sub(cam.position)
  return delta.length()<300&&(delta.length()<10||delta.normalize().dot(forward)>.91)&&openPath(cam.position,b.position)
 })
}
function hijack(b){
 if(jet)leaveJet()
 clearChute()
 remove(bots,b)
 airframe=b;scene.add(b);b.bar.visible=false
 b.canopy.material=terrainPaint(0x12617e)
 canopy??=buildChute();canopy.visible=false
 const facing=Math.atan2(-b.heading.x,-b.heading.z)
 chute={returning:true,start:p.clone(),duration:.75,t:0,speed:0,age:4,direction:b.heading,yaw:facing,pitch:0,bank:0,ready:0}
 hook=null;ground=false;keys={};fire=false;gun.visible=false;sound(680,.32)
}
function spawnBandit(){
 const b=buildJet(),n=bots.filter(o=>o.bandit).length
 b.canopy.material=terrainPaint(0xff8b21,true);b.canopy.scale.multiplyScalar(1.35)
 b.bandit=true;b.frozen=sandbox&&sandboxFrozen;b.hp=b.maxHP=100
 b.progress=0;b.nextShot=0;b.escape=0;b.side=n%2?1:-1
 const ahead=dir().applyAxisAngle(new V(0,1,0),n?b.side*(.34+.23*Math.floor(n/2)):0)
 b.position.copy(cam.position).addScaledVector(ahead,145)
 if(Math.max(Math.abs(b.position.x),Math.abs(b.position.z))>985)b.position.addScaledVector(ahead,-290)
 b.position.clamp(new V(-980,jet?15:32,-980),new V(980,285,980))
 b.heading=p.clone().sub(b.position).normalize()
 b.quaternion.setFromUnitVectors(new V(0,0,-1),b.heading)
 b.hitParts=[]
 b.traverse(m=>{
  if(!m.isMesh)return
  m.unit=b;b.hitParts.push(m)
  if(m.material.color.getHex()===0xaac2ce)m.material=terrainPaint(0xce253c,false)
 })
 b.bar=box(b,0,1.9,0,2,.13,.16,red,true)
 scene.add(b);bots.push(b);sound(465,.15)
 notice='ENEMY JET  /  '+(b.frozen?'G TO UNFREEZE':'ACTIVE');noticeTime=2
}
function dogfight(b,dt){
 const q=b.position,delta=p.clone().sub(q),range=delta.length()
 const aimAt=delta.normalize(),close=range<38
 if(close&&time>=b.escape){
  b.escape=time+1.45
  b.exit=b.heading.clone().add(new V(.4*b.side,.55,0)).normalize()
 }
 if(time>=b.escape)b.exit=null
 const goal=(b.exit||aimAt).clone()
 if(q.y<16)goal.y=Math.max(.45,goal.y)
 if(q.y>270)goal.y=-.6
 if(Math.max(Math.abs(q.x),Math.abs(q.z))>920)goal.set(-q.x,0,-q.z).normalize()
 const turn=new T.Quaternion().setFromUnitVectors(b.heading,goal.normalize())
 const bank=T.MathUtils.clamp(turn.y*2,-.95,.95)
 b.heading.applyQuaternion(new T.Quaternion().rotateTowards(turn,dt*1.85)).normalize()
 q.addScaledVector(b.heading,dt*(jet?63:44))
 q.y=Math.max(10,q.y)
 for(const w of walls)if(Math.abs(q.x-w.position.x)<w.scale.x/2+5&&Math.abs(q.z-w.position.z)<w.scale.z/2+5)q.y=Math.max(q.y,w.position.y+w.scale.y/2+3)
 b.rotation.set(Math.asin(b.heading.y),Math.atan2(-b.heading.x,-b.heading.z),bank,'YXZ')
 const tracking=time>=b.nextShot&&range>32&&range<355&&b.heading.dot(aimAt)>.91&&openPath(q,p)
 b.progress=tracking?b.progress+dt:0
 if(b.progress>=.85){
  banditMissile(b);b.progress=0;b.nextShot=time+4
 }
}
function banditMissile(b){
 const m=new T.Group(),heading=b.heading.clone()
 m.position.copy(b.position);m.bolt=true;m.hostileMissile=true
 box(m,0,0,0,.34,.34,1.8,ink)
 box(m,0,0,-1,.39,.39,.52,red,true)
 box(m,0,0,1.6,.26,.26,1.5,0xff8426,true)
 let age=0
 m.animate=dt=>{
  age+=dt
  const target=p.clone();target.y+=jet?0:mech?4:1
  const delta=target.sub(m.position),distance=delta.length()
  if(distance<(jet||mech?4:2)){
   if(mech)damageRig(24);else hp-=24
   hurt=.35;detonate(m.position,false);return true
  }
  if(age>4||!openPath(m.position,m.position.clone().addScaledVector(heading,dt*125))){
   detonate(m.position,false);return true
  }
  delta.normalize()
  if(heading.dot(delta)<=.25){m.hostileMissile=false;return true}
  heading.applyQuaternion(new T.Quaternion().rotateTowards(new T.Quaternion().setFromUnitVectors(heading,delta),dt*1.75))
  const from=m.position.clone()
  m.position.addScaledVector(heading,dt*125);m.lookAt(m.position.clone().add(heading))
  line(from,m.position,red,.14)
  return false
 }
 scene.add(m);effects.push(m);sound(210,.35)
}
let alarmAt=0
function airWarning(){
 if(!sandbox||sandboxFrozen)return
 const incoming=effects.some(o=>o.hostileMissile)
 if(!incoming&&!bots.some(b=>b.bandit&&b.progress>0))return
 $('radio').textContent=incoming?'MISSILE INBOUND / BREAK HARD':'ENEMY JET LOCKING ON'
 if(time>=alarmAt){sound(incoming?940:550,.13);alarmAt=time+(incoming?.28:.5)}
}
function sandboxTarget(type){
 if(!type){
  if(mount)dismount()
  if(hook?.walker)hook=null
  while(bots.length)remove(bots,bots[0])
  for(const o of [...effects])if(o.bolt||o.bandit)remove(effects,o)
  notice='TARGETS CLEARED';noticeTime=1
  return
 }
 const heavy=type===2
 let spot
 for(const distance of [13,20,7,27,34]){
  const pos=p.clone().addScaledVector(new V(-Math.sin(yaw),0,-Math.cos(yaw)),distance)
  if(Math.max(Math.abs(pos.x),Math.abs(pos.z))>arenaEdge-3)continue
  if(bots.some(b=>Math.hypot(b.position.x-pos.x,b.position.z-pos.z)<4))continue
  if(rig&&Math.hypot(rig.position.x-pos.x,rig.position.z-pos.z)<4)continue
  let deck=0
  for(const w of walls)if(Math.abs(w.position.x-pos.x)<w.scale.x/2+1&&Math.abs(w.position.z-pos.z)<w.scale.z/2+1)deck=Math.max(deck,w.position.y+w.scale.y/2)
  pos.y=deck+(heavy?4.85:type===1?4:1)
  const path=pos.clone().sub(cam.position)
  if(new T.Raycaster(cam.position,path.clone().normalize(),0,path.length()).intersectObjects([...walls,...glass],false).length)continue
  spot=pos;break
 }
 if(!spot){notice='TURN TOWARD OPEN SPACE';noticeTime=1.4;return}
 let b
 if(type===3){
  ejectPilot({position:spot,phase:0});b=bots.at(-1)
 }else{
  b=robot(heavy);scene.add(b);bots.push(b)
  if(heavy)armHeavy(b,0)
  b.maxHP=b.hp=heavy?24:5
  b.bar=box(b,0,1.84,0,2,.09,.1,red,true);if(heavy)armorWalker(b)
 }
 b.frozen=sandboxFrozen
 if(type===1){b.timer=1;b.phase=bots.length}
 if(type===3){b.vy=0;b.wait=0}
 b.position.copy(spot);b.rotation.y=yaw
 b.shadow=new T.Mesh(shadowDisk,shadowMat);b.shadow.rotation.x=-Math.PI/2
 b.shadow.position.set(spot.x,spot.y-(heavy?4.85:type===1?4:1)+.03,spot.z)
 b.shadow.scale.setScalar(heavy?2.4:type===1?1.1:.55);scene.add(b.shadow)
}


function buildKey(code){
 if(code==='KeyT'){
  wallTurn=!wallTurn
  notice=wallTurn?'WALL ALONG VIEW':'WALL ACROSS VIEW'
 }else if(code==='KeyH'){
  buildHeight=buildHeight===16?28:buildHeight===28?8:16
  notice='HEIGHT '+buildHeight+'m'
 }else if(code==='KeyX'||code==='KeyZ'){
  const editable=walls.filter(w=>!w.basePart)
  const targets=code==='KeyX'?editable:editable.filter(w=>w.built===editable.at(-1).built)
  trimScars(new Set(targets.map(w=>w.built)),[])
  for(const w of targets){
   if(hook?.anchor===w)releaseGrapple()
   for(const c of [...craters]){
    if(Math.abs(c.position.y-w.position.y-w.scale.y/2)<.1&&Math.abs(c.position.x-w.position.x)<=w.scale.x/2&&Math.abs(c.position.z-w.position.z)<=w.scale.z/2){
     remove(craters,c);c.geometry.dispose()
    }
   }
   remove(walls,w)
  }
  normal=null
  notice=code==='KeyX'?'STRUCTURES CLEARED':'LAST STRUCTURE REMOVED'
 }else{
  const tower=code==='KeyB'
  const across=(Math.abs(Math.cos(yaw))>=Math.abs(Math.sin(yaw)))!==wallTurn
  const w=tower?12:across?32:1.5,d=tower?12:across?1.5:32
  const point=aim([floor])?.point||p.clone().add(new V(-Math.sin(yaw)*26,0,-Math.cos(yaw)*26))
  const x=Math.round(point.x),z=Math.round(point.z)
  const overlaps=(q,rx,rz=rx)=>Math.abs(q.x-x)<w/2+rx&&Math.abs(q.z-z)<d/2+rz
  if(Math.abs(x)+w/2>arenaEdge||Math.abs(z)+d/2>arenaEdge)notice='OUTSIDE ARENA'
  else if(overlaps(p,mech?2:.7)||(!mech&&rig&&overlaps(rig.position,3))||bots.some(b=>overlaps(b.position,b.heavy?3:1)))notice='AIM AT OPEN GROUND'
  else if(walls.some(o=>overlaps(o.position,o.scale.x/2,o.scale.z/2)))notice='SPACE OCCUPIED'
  else{
   const o=wall(x,z,w,buildHeight,d);o.built=structureGrid(o,tower)
   if(tower){
    for(let y=2;y<buildHeight-1;y+=3){
     box(o,0,y/buildHeight-.5,0,1.004,.9/buildHeight,1.004,ink)
     box(o,0,(y+.31)/buildHeight-.5,0,1.006,.1/buildHeight,1.006,0xffaf65,true)
    }
    for(let side of [-1,1])box(o,0,0,side*.49,.06,1,.04,blue)
   }
   sound(190,.23);notice=tower?'BUILDING PLACED':'WALL PLACED'
  }
 }
 noticeTime=1.2
}


// Damage is tracked in two-metre cells, then solid runs are merged for collision and raycasts.
function structureGrid(o,tower){
 const size=o.scale.clone().divideScalar(2).ceil()
 const step=o.scale.clone().divide(size)
 const origin=o.position.clone().sub(o.scale.clone().multiplyScalar(.5))
 const cells=new Map()
 for(let x=0;x<size.x;x++)for(let y=0;y<size.y;y++)for(let z=0;z<size.z;z++){
  const id=x+32*y+1024*z
  cells.set(id,{id,x,y,z,center:new V(x+.5,y+.5,z+.5).multiply(step).add(origin)})
 }
 return {origin,step,cells,tower,height:o.scale.y}
}
function fracture(g,at,radius,dashHit,overload=false,impact=null){
 const removed=[]
 for(const c of g.cells.values()){
  const q=c.center
  const hit=dashHit?
   Math.abs(q.x-at.x)<2.2+g.step.x/2&&Math.abs(q.z-at.z)<2.2+g.step.z/2&&q.y+1>at.y+.005&&q.y-1<at.y+7.6:
   q.distanceToSquared(at)<radius*radius
  if(hit){removed.push(c);g.cells.delete(c.id)}
 }
 if(!removed.length)return
 // Anything disconnected from the ground falls away.
 const queue=[...g.cells.values()].filter(c=>c.y===0),supported=new Set(queue)
 for(const c of queue)for(const offset of [1,-1,32,-32,1024,-1024]){
  const n=g.cells.get(c.id+offset)
  if(n&&!supported.has(n)){supported.add(n);queue.push(n)}
 }
 for(const c of g.cells.values())if(!supported.has(c)){removed.push(c);g.cells.delete(c.id)}
 rebuildStructure(g)
 const center=removed[0].center
 if(!overload&&time>(g.nextSound||0)){boom(center,false);g.nextSound=time+.18}
 const direction=impact?impact.clone().normalize():dashHit?v.clone().normalize():dir()
 for(let i=0;i<Math.min(36,removed.length*3);i++){
  const point=removed[overload?Math.floor(Math.random()*removed.length):i%removed.length].center.clone().addScaledVector(new V().randomDirection(),.55)
  if(overload)direction.copy(point).sub(at).normalize()
  const size=.15+Math.random()*.52
  const piece=box(scene,...point.toArray(),size,size*.72,size*.86,i%5===0?ice:i%2?blue:ink,i%5===0)
  piece.vel=new V().randomDirection().multiplyScalar(5+Math.random()*6).addScaledVector(direction,overload?22:impact?18:dashHit?15:5)
  piece.vel.y+=4;piece.life=.5+Math.random()*.65
  if(i%4===0)ember(point,new V(0,2,0),.9,.65,true)
  effects.push(piece)
 }
}
function rebuildStructure(g){
 const first=walls.findIndex(w=>w.built===g)
 for(const w of [...walls])if(w.built===g)remove(walls,w)
 const pending=new Set(g.cells.keys()),parts=[]
 for(const c of g.cells.values()){
  if(!pending.has(c.id))continue
  let sx=1,sy=1,sz=1
  while(pending.has(c.id+sx))sx++
  depth:while(true){
   for(let x=0;x<sx;x++)if(!pending.has(c.id+x+sz*1024))break depth
   sz++
  }
  height:while(true){
   for(let x=0;x<sx;x++)for(let z=0;z<sz;z++)if(!pending.has(c.id+x+z*1024+sy*32))break height
   sy++
  }
  for(let x=0;x<sx;x++)for(let y=0;y<sy;y++)for(let z=0;z<sz;z++)pending.delete(c.id+x+y*32+z*1024)
  const size=new V(sx,sy,sz).multiply(g.step)
  const center=new V(c.x,c.y,c.z).multiply(g.step).add(g.origin).addScaledVector(size,.5)
  const w=box(scene,...center.toArray(),...size.toArray(),blue)
  w.built=g;parts.push(w)
  const top=center.y+size.y/2
  if(top===g.height)box(w,0,.5-.48/size.y,0,1.003,.19/size.y,1.003,ice,true)
  for(let y=2;y<g.height-1;y+=3){
   const local=(y-center.y)/size.y
   if(local<-.5||local>=.5)continue
   box(w,0,local,0,1.002,.25/size.y,1.002,g.tower?0xffaf65:ink,g.tower)
  }
 }
 walls.splice(first,0,...parts)
 trimScars(new Set([g]),parts)
}

function blastWreck(b,origin){
 const q=b.position,flight=q.clone().sub(origin)
 const power=1-flight.length()/22
 flight.y=0
 if(flight.lengthSq()<.001){
  const angle=Math.random()*Math.PI*2
  flight.set(Math.sin(angle),0,Math.cos(angle))
 }
 flight.setLength((22+power*21)*(b.heavy?.8:1))
 flight.y=14+power*11
 const spin=new V(flight.z,0,-flight.x).normalize()
 b.bar.visible=false;b.wreck=true
 scene.add(b);effects.push(b)
 if(b.shadow)scene.add(b.shadow)
 let trail=0
 b.animate=dt=>{
  const oldY=q.y
  flight.y-=26*dt
  q.addScaledVector(flight,dt)
  b.rotateOnWorldAxis(spin,dt*(b.heavy?3:6))
  const radius=b.heavy?1.9:.65
  // One hit per structure per step, even when a wreck overlaps several fragments.
  const impacts=new Set()
  let deck=0
  for(const w of [...walls,...glass]){
   const top=w.position.y+w.scale.y/2
   if(Math.abs(q.x-w.position.x)>w.scale.x/2+radius||Math.abs(q.z-w.position.z)>w.scale.z/2+radius)continue
   if(w.built||glass.includes(w)){
    if(Math.abs(q.y-w.position.y)<=w.scale.y/2+radius){
     if(w.built)impacts.add(w.built)
     else breakPane(w)
    }
    continue
   }
   if(top<=oldY+radius)deck=Math.max(deck,top)
   else if(q.y+radius>w.position.y-w.scale.y/2){
    flight.x=flight.z=0
   }
  }
  for(const structure of impacts){
   fracture(structure,q,b.heavy?6.5:b.pilot?3.1:4,false,false,flight)
  }
  for(const axis of ['x','z']){
   const edge=arenaEdge-radius
   if(Math.abs(q[axis])>edge){q[axis]=Math.sign(q[axis])*edge;flight[axis]*=-.36}
  }
  if(b.shadow)b.shadow.position.set(q.x,deck+.03,q.z)
  if(flight.y<0&&q.y<=deck+radius){
   if(b.pilot)burst(q,ice)
   else detonate(q,b.heavy)
   return true
  }
  if(!b.pilot&&(trail-=dt)<=0){
   trail=.06
   ember(q,new V(0,2,0),b.heavy?1.2:.65,.36)
   ember(q,new V(0,3,0),b.heavy?1.4:.8,.7,true)
  }
  return false
 }
}

// The boarding camera moves in world space. The cockpit has its own near plane
// so the windshield and instruments never clip through buildings or the guns.
function embark(dt){
 const entry=boarding
 entry.elapsed+=dt
 const t=entry.elapsed
 const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b)
 const a=entry.pickup
 if(t<3.02){
  poseTransfer(a,3.02-t)

  if(t>=.52&&!a.held){a.held=true;sound(110,.21)}
  if(t>=2.55&&!a.released){a.released=true;sound(210,.34)}
 }else{
  if(!entry.sealed){
   scene.remove(a.arm);rig.limbs[0].arm.visible=true
   rig.visible=false;entry.sealed=true;rig.hatchOpen=false;poseHatch(rig,0);pitch=0;yaw=a.facing;sound(85,.32)
  }
  const sit=ease(3.02,3.72)
  cam.position.copy(p).addScaledVector(new V(-Math.sin(yaw),0,-Math.cos(yaw)),.7*(1-sit));cam.position.y+=5.15+1.95*sit
  cam.rotation.set(-.16*(1-sit),yaw,.025*Math.sin(Math.PI*sit),'YXZ')
  gun.visible=true
  if(t>=3.58&&!entry.gripped){entry.gripped=true;sound(186,.085)}
  if(t>=3.82){
   boarding=null;keys={};gun.visible=true;ground=true
   sound(335,.13);notice=kit().name.toUpperCase()+' • SYSTEMS ONLINE';noticeTime=1
  }
 }
}
const cabin=new T.Scene(),insideCam=new T.PerspectiveCamera(64,1,.025,8)
const consoleRig=new T.Group(),roof=new T.Group()
cabin.add(consoleRig,roof,new T.HemisphereLight(0xe7f8ff,0x576785,1.55))
const panelLight=new T.DirectionalLight(0xb1dfff,1.4)
panelLight.position.set(1,3,2);cabin.add(panelLight)
const steel=0x354456,trim=0x101923,bezel=0x060e15,amber=0xffa642
const panels=[],rails=[]
function instrument(x,y,w,h,side){
 const frame=new T.Group()
 consoleRig.add(frame);frame.position.set(x,y,-1.6)
 frame.rotation.set(-.18,-side*.17,0)
 box(frame,0,0,-.06,w+.085,h+.083,.12,steel)
 box(frame,0,0,.003,w+.043,h+.045,.032,bezel)
 const canvas=document.createElement('canvas')
 canvas.width=640;canvas.height=240
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const screen=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
 screen.position.z=.021;frame.add(screen)
 panels.push({frame,side,tex,ctx:canvas.getContext('2d')})
}
box(consoleRig,0,-1.22,-1.84,7,.58,.34,trim)
box(consoleRig,0,-.93,-1.83,7,.06,.12,steel)
box(roof,0,1.05,-1.6,7,.21,.23,trim)
box(roof,0,.945,-1.63,7,.026,.13,steel)
box(roof,0,.97,-1.42,.85,.2,.22,bezel)
for(let i=-4;i<=4;i++)box(roof,i*.078,.86,-1.44,.044,.012,.02,i===0?amber:ice,true)
instrument(0,-.779,.68,.219,0)
for(const side of [-1,1]){
 const rail=new T.Group();cabin.add(rail);rails.push({side,rail})
 // Angled canopy posts, inner seals, fasteners and recessed status strips.
 for(const upper of [-1,1]){
  const post=new T.Group();rail.add(post)
  post.position.set(-side*.10,upper*.56,-1.61)
  post.rotation.z=side*upper*.38
  box(post,0,0,0,.19,1.32,.16,trim)
  box(post,side*.035,0,.082,.098,1.29,.038,steel)
  box(post,-side*.083,0,.074,.017,1.26,.026,bezel)
  for(let k=-2;k<=2;k++){
   const bolt=box(post,0,k*.236,.109,.018,.018,.013,0x8e9eae)
   bolt.rotation.z=.785
  }
  box(post,-side*.047,.08,.09,.011,.35,.015,ice,true)
 }
 box(rail,0,0,-1.6,.24,.31,.26,bezel)
 for(let i=-1;i<=1;i++)box(rail,-side*.066,.05*i,-1.463,.052,.02,.018,amber,true)
 box(rail,side*.35,0,-1.7,.66,2.3,.2,trim)
 box(rail,-side*.17,-.85,-1.61,.65,.5,.28,steel).rotation.z=-side*.32
 instrument(side*.83,-.77,.62,.224,side)
 for(let j=0;j<6;j++){
  box(consoleRig,side*(.46+j*.092),-.99,-1.7,.065,.062,.11,bezel)
  box(consoleRig,side*(.46+j*.092),-.96,-1.638,.039,.014,.015,j<4?ice:amber,true)
 }
}
let panelUpdate=-1
function instrumentData(){
 for(const {ctx:c,side,tex} of panels){
  const hue=coreEnd>time?'#ffc94a':side<0&&hp<80?'#ff6448':'#'+kit().color.toString(16).padStart(6,'0')
  c.fillStyle='#051823';c.fillRect(0,0,640,240)
  c.fillStyle='#12343e'
  for(let i=0;i<240;i+=12)c.fillRect(0,i,640,1)
  const print=(txt,x,y,size,color=hue)=>{
   c.fillStyle=color;c.font='bold '+size+'px Consolas,monospace';c.fillText(txt,x,y,588)
  }
  const ready=abilityCD<=0
  print(side<0?'HULL   /   '+kit().name.toUpperCase():side>0?kit().weapon.toUpperCase():'DRIVE    //    '+(slide>0?'DASH':'LINKED'),24,52,41)
  if(side<0)print(rig.reactor?'CORE '+Math.ceil(100*rig.reactor/burnSeconds)+'%':Math.ceil(hp)+' HP  '+rig.shield+' SH',24,147,80,'#f3ffff')
  else if(side>0)print('[C] '+kit().ability.toUpperCase(),24,136,56,'#f3ffff')
  else print(Math.round(v.length()*3.6)+' KM/H',24,145,81,'#f3ffff')
  if(side>0)print(boost>0?'ACTIVE '+Math.ceil(boost)+'s':ready?'READY':'CHARGING '+Math.ceil(abilityCD)+'s',24,206,42,ready?'#daff55':'#ffad44')
  else if(side<0)for(let j=0;j<30;j++){c.fillStyle=j<(rig.reactor?rig.reactor/burnSeconds:hp/400)*30?hue:'#1a4250';c.fillRect(25+j*19.7,177,15,36)}
  else print(taps?'OVERLOAD '+taps+'/3':'E EXIT   /   3x RAM',24,210,42,'#ffbd56')
  tex.needsUpdate=true
 }
}
function drawInterior(){
 const active=!!mech&&!!live&&(!outside||!!finisher),entry=boarding?boarding.elapsed-2.2:2
 $('hud').classList.toggle('seated',active)
 $('hud').classList.toggle('entering',!!finisher||!!boarding||!!leaving||!!rig?.ram?.throwArm)
 $('seal').style.opacity=live&&boarding?T.MathUtils.smoothstep(entry,.72,.81)*(1-T.MathUtils.smoothstep(entry,.86,1.08)):0
 if(live&&leaving)$('seal').style.opacity=1-T.MathUtils.smoothstep(leaving.t,.01,.19)
 if(!active||entry<.82)return
 const aspect=cam.aspect
 insideCam.aspect=aspect;insideCam.updateProjectionMatrix()
 const settle=T.MathUtils.smoothstep(entry,.84,1.64)
 const sway=Math.min(1,Math.hypot(v.x,v.z)/8)
 animateSticks(aspect,entry,sway)
 consoleRig.position.y=(1-settle)*.46+Math.sin(time*8)*.008*sway
 roof.position.y=(1-settle)*.48
 consoleRig.position.z=(1-settle)*.22
 for(const {rail,side} of rails)rail.position.x=side*(aspect*.98+.05+(1-settle)*.42)
 const fit=Math.min(1,aspect/1.55)
 for(const {frame,side} of panels){
  frame.position.x=side*.82*fit
  frame.scale.x=fit
 }
 if(performance.now()-panelUpdate>60||boarding){instrumentData();panelUpdate=performance.now()}
 renderer.autoClear=false;renderer.clearDepth();renderer.render(cabin,insideCam)
}

const pilotSticks=[]
function buildStick(side){
 const root=new T.Group(),stick=new T.Group(),hand=new T.Group()
 cabin.add(root);root.add(stick);stick.add(hand)
 const rubber=0x111722,cloth=0x344254,plate=0x687a89
 function shape(parent,x,y,z,w,h,d,c){
  const m=box(parent,x,y,z,w,h,d,c)
  m.geometry=jointGeo
  return m
 }
 function shaft(parent,x,y,z,r,length,c){
  const m=box(parent,x,y,z,r,length,r,c);m.geometry=tubeGeo;return m
 }
 shaft(root,0,-.015,0,.14,.09,steel)
 for(let i=0;i<4;i++)shaft(stick,0,.025*i,0,.117-i*.014,.022,rubber)
 shaft(stick,0,.2,0,.04,.27,plate)
 shaft(stick,0,.35,0,.063,.27,bezel)
 box(stick,0,.483,0,.168,.106,.138,trim).rotation.z=side*.12
 box(stick,0,.488,.073,.15,.072,.014,steel)
 const trigger=box(stick,-side*.036,.498,.088,.048,.037,.027,amber,true)
 box(stick,side*.036,.491,.086,.038,.013,.015,ice,true)
 hand.position.y=.335
 // Padded palm, four fingers curling around the shaft, and a thumb on the switch.
 shape(hand,side*.054,0,.062,.1,.131,.079,cloth)
 const fingers=[]
 for(let i=0;i<4;i++){
  const finger=new T.Group(),y=.078-i*.052
  finger.position.set(side*.105,y,.05)
  hand.add(finger);fingers.push(finger)
  const x=side*(.053-i*.004)
  shape(finger,x,y,.082,.077,.031,.063,rubber)
  shape(finger,x,y,.124,.048,.024,.027,plate)
  shape(finger,side*.102,y,.024,.042,.029,.082,cloth)
  shape(finger,side*.052,y,-.046,.076,.027,.034,rubber)
  for(const part of finger.children)part.position.sub(finger.position)
 }
 const thumb=new T.Group();hand.add(thumb)
 thumb.position.set(-side*.018,.006,.107)
 shape(thumb,-side*.04,.041,.027,.047,.088,.04,cloth).rotation.z=side*.62
 shape(thumb,-side*.067,.115,.012,.04,.054,.04,rubber).rotation.z=-side*.4
 shape(thumb,-side*.048,.146,0,.03,.038,.034,plate)
 const arm=new T.Group();hand.add(arm)
 arm.position.set(side*.062,-.066,.088);arm.rotation.set(-.55,0,side*.42)
 shaft(arm,0,-.19,0,.093,.32,cloth)
 shaft(arm,0,-.08,0,.106,.083,rubber)
 shaft(arm,0,-.122,0,.104,.019,plate)
 box(arm,0,-.216,.078,.145,.154,.054,trim)
 box(arm,0,-.18,.108,.105,.018,.01,ice,true)
 for(let i=0;i<3;i++)box(arm,0,-.216-i*.023,.108,.092,.009,.01,steel)
 pilotSticks.push({root,stick,hand,thumb,fingers,arm,side,trigger})
}
buildStick(-1);buildStick(1)
let lastShot=-10,walkCycle=0
function animateSticks(aspect,entry,sway){
 const forward=T.MathUtils.clamp((-v.x*Math.sin(yaw)-v.z*Math.cos(yaw))/8,-1,1)
 const strafe=T.MathUtils.clamp((v.x*Math.cos(yaw)-v.z*Math.sin(yaw))/8,-1,1)
 const kick=Math.exp(-15*Math.max(0,time-lastShot))
 for(const {root,stick,hand,thumb,fingers,arm,side,trigger} of pilotSticks){
  const phase=entry-(side===1?.045:0)
  const reach=T.MathUtils.smoothstep(phase,.87,1.32)
  const grip=T.MathUtils.smoothstep(phase,1.18,1.53)
  const open=1-grip
  const step=side*Math.sin(walkCycle)*sway
  const recoil=kick*(side===1?1:.62)
  const seated=T.MathUtils.smoothstep(entry,1.46,1.62)
  root.position.set(side*Math.min(1.06,aspect*(.34+.1*seated)),-.68-.105*seated+.012*step,-1.14)
  root.scale.x=Math.min(1,aspect/1.55)
  stick.rotation.x=-.13*forward+.068*step+.21*recoil
  stick.rotation.z=-.115*strafe-side*.045+side*.025*recoil
  hand.position.set(side*(.125*open-.38*(1-reach)),.335-.105*(1-reach)+.06*Math.sin(reach*Math.PI),.15*(1-reach)+.035*open)
  hand.rotation.z=-side*.32*(1-reach)
  arm.rotation.x=-.55-.25*open
  for(let i=0;i<4;i++){
   const finger=fingers[i]
   finger.rotation.y=side*1.06*(1-T.MathUtils.smoothstep(phase,1.19+i*.026,1.46+i*.026))
   finger.rotation.x=(i-1.5)*.12*open
   finger.position.y=.078-i*.052-(i===0?.015*recoil:0)
  }
  thumb.rotation.x=-.23*recoil+.46*open
  thumb.rotation.z=-side*(.13*recoil+.46*open)
  trigger.position.z=.088-.014*recoil
 }
}


// Exterior cockpit bay and top-hinged armored door. Only the player's rig has this assembly.
function installHatch(body){
 body.remove(body.chest,body.chestPlate,body.chestLight)
 body.openAmount=0;body.hatchOpen=false
 const door=body.hatch=new T.Group()
 door.position.set(0,.53,.56);body.add(door)
 const paint=0xeeeece
 box(door,0,-.53,0,1.31,1.06,.11,ink)
 box(door,0,-.42,.08,1.24,.69,.1,paint)
 box(door,0,-.43,.14,.82,.2,.04,bezel)
 box(door,0,-.43,.17,.66,.09,.025,gold,true)
 box(door,0,-.88,.07,.94,.105,.05,steel)
 box(door,0,-.53,-.075,1.02,.76,.055,trim)
 box(door,0,-.92,-.085,.88,.035,.04,ice,true)
 box(body,0,0,-.46,1.3,1.1,.13,bezel)
 box(body,0,-.54,.04,1.34,.1,1.1,steel)
 box(body,0,.51,.03,1.33,.08,1.06,trim)
 box(body,0,-.43,.54,1.07,.045,.13,amber,true)
 // Seat pan, bolsters, headrest and four-point restraints.
 box(body,0,-.055,-.24,.55,.66,.19,steel).rotation.x=-.1
 box(body,0,.295,-.25,.34,.17,.19,trim)
 box(body,0,.287,-.14,.23,.065,.03,0x829ab2)
 box(body,0,-.305,-.005,.59,.14,.53,trim)
 box(body,0,-.225,.016,.48,.05,.4,steel)
 box(body,0,-.13,-.035,.14,.105,.055,bezel)
 box(body,0,-.13,.001,.068,.05,.02,0xff4623,true)
 for(const s of [-1,1]){
  box(door,s*.54,-.51,-.086,.048,.89,.06,steel)
  box(body,s*.612,0,.02,.102,1.07,1.04,paint)
  box(body,s*.552,0,.49,.042,.83,.08,trim)
  box(body,s*.53,.09,.495,.018,.58,.034,ice,true)
  box(body,s*.306,-.017,-.16,.095,.54,.21,trim)
  box(body,s*.127,.058,-.067,.065,.42,.04,0xe77924).rotation.z=-s*.36
  box(body,s*.147,-.188,.018,.067,.25,.04,0xee8427).rotation.z=s*1.19
  box(body,s*.4,-.23,.135,.19,.45,.51,bezel)
  box(body,s*.397,.03,.24,.18,.19,.09,steel).rotation.x=-.38
  box(body,s*.397,.04,.295,.138,.118,.015,0x136a84,true).rotation.x=-.38
  for(let i=0;i<3;i++)box(body,s*.397,.01+i*.031,.313,.09-i*.019,.009,.012,ice,true)
  box(body,s*.32,-.119,.37,.04,.22,.047,steel)
  box(body,s*.32,-.013,.37,.079,.077,.078,trim)
  box(body,s*.32,.022,.402,.045,.022,.02,red,true)
  box(body,s*.15,-.4,.35,.18,.046,.2,bezel).rotation.x=-.38
 }
}
function poseHatch(body,amount){
 body.openAmount=amount
 const t=T.MathUtils.smoothstep(amount,0,1)
 body.hatch.rotation.x=-1.97*t
 body.position.y=body.pad.position.y+4.79-2.08*t
 for(const {arm,leg,s} of body.limbs){
  leg.rotation.x=0;leg.scale.y=1-.675*t
  arm.rotation.x=-.22*t;arm.rotation.z=s*.38*t
 }
}

// The arm and camera share a landing path in the mech's forward frame.
function beginExit(){
 stopCore(rig)
 stopField()
 setPaintMode(false)
 const base=p.clone()
 let facing=yaw,reach=0
 for(const distance of [4.5,3.4,2.8]){
  for(let i=0;i<24;i++){
   const a=yaw+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12
   const forward=new V(-Math.sin(a),0,-Math.cos(a))
   let clear=true
   for(let n=1;n<=8;n++){
    const point=base.clone().addScaledVector(forward,distance*n/8)
    if(Math.max(Math.abs(point.x),Math.abs(point.z))>arenaEdge-.5||
       [...walls,...glass].some(w=>w.position.y+w.scale.y/2>base.y+.01&&
        w.position.y-w.scale.y/2<base.y+6&&Math.abs(point.x-w.position.x)<w.scale.x/2+.52&&
        Math.abs(point.z-w.position.z)<w.scale.z/2+.52)){clear=false;break}
   }
   if(clear){reach=distance;facing=a;break}
  }
  if(reach)break
 }
 taps=0
 if(!reach){notice='MOVE TO OPEN GROUND TO EXIT';noticeTime=2;return}
 restorePose()
 leaving=makePilotArm(base,facing,reach)
 if(firstExit)suitForView(leaving)
 pilotHP=Math.min(100,pilotHP)
 rig.armor=hp;hp=pilotHP;mech=0
 rig.position.copy(base);rig.position.y+=4.85
 rig.pad.position.copy(base);rig.pad.position.y+=.06
 rig.rotation.y=rig.face=facing+Math.PI
 rig.visible=rig.hatchOpen=true;rig.pad.visible=false
 rig.limbs[0].arm.visible=false
 gun.visible=false;weapon(false);fire=false;keys={};hook=null
 v.set(0,0,0);slide=dash=launchTime=0;carry=false
 sound(185,.48);lowerPilot(0)
}
function lowerPilot(dt){
 const a=leaving,t=a.t+=dt
 poseTransfer(a,t)
 if(t>=3.02){
  p.copy(cam.position);p.y=a.base.y
  rig.limbs[0].arm.visible=true;rig.pad.visible=true
  scene.remove(a.arm);leaving=null;gun.visible=true;ground=true;jumps=0;normal=null
 }
}
function poseTransfer(a,t){
 const ease=(lo,hi)=>T.MathUtils.smoothstep(t,lo,hi)
 const lift=ease(.49,1.15),down=ease(1.13,2.32),turn=ease(.86,2.13)
 const close=ease(.31,.55),release=ease(2.31,2.58),withdraw=ease(2.53,3.02)
 poseHatch(rig,a.throwing?0:ease(.99,1.98))
 rig.hatch.rotation.x=-1.97*ease(0,.38)
 const eye=new V(0,5.15+.21*lift-3.71*down,-.7-(a.reach-.7)*lift)
 const wind=ease(.82,1.29),swing=ease(1.26,1.64),fly=Math.max(0,t-1.56)/.22
 if(a.throwing){
  eye.set(2.85*wind-1.72*swing,5.15+.3*lift+2.15*wind+1.05*swing,-.7-2.3*lift+2.6*wind-3.48*swing)
 }
 poseRider(a,eye,lift,a.throwing?0:down,a.throwing?0:turn)
 if(a.throwing){
  a.rider.position.add(new V(-.9*fly,1.44*fly,-4.25*fly))
  a.rider.rotation.x=-1.05*(swing*.65+fly*.35)
 }
 const hand=eye.clone().add(new V(0,-1.04,0))
 if(a.throwing){hand.z-=.36*close;hand.y+=.09*close}
 hand.lerp(new V(2.27,2.15,-2.68),1-ease(.02,.34))
 hand.lerp(new V(2.25,1.65,-1.22),withdraw)
 a.palm.position.copy(hand)
 for(const {finger,side} of a.fingers)finger.rotation.z=-side*(1.22-.96*close+1.06*(a.throwing?ease(1.45,1.6):release))
 const shoulder=new V(2.02,rig.position.y-a.base.y+.7,0)
 const elbow=new V(3.03,hand.y+.47,hand.z*.63)
 a.joint.position.copy(elbow)
 function link(mesh,from,to){
  mesh.position.lerpVectors(from,to,.5)
  mesh.scale.z=from.distanceTo(to)
  mesh.quaternion.setFromUnitVectors(new V(0,0,1),to.clone().sub(from).normalize())
 }
 link(a.upper,shoulder,elbow);link(a.fore,elbow,hand)
 if(a.throwing)return
 cam.position.copy(a.arm.localToWorld(eye))
 yaw=a.facing-Math.PI*turn
 pitch=-.16-.96*ease(.25,.79)+1.12*ease(.86,1.91)-.44*ease(1.94,2.34)+.67*ease(2.42,3.02)
 if(boarding||leaving&&firstExit){
  const glance=ease(.15,.65)*(1-ease(2.13,2.74))
  pitch=T.MathUtils.lerp(pitch,-1.14+.06*Math.sin(t*4),glance)
  cam.position.addScaledVector(new V(-Math.sin(yaw),0,-Math.cos(yaw)),.31*glance)
 }
 cam.rotation.set(pitch,yaw,.04*Math.sin(turn*Math.PI),'YXZ')
 if(boarding){
  if(boarding){
   const blend=T.MathUtils.smoothstep(boarding.elapsed,0,.42)
  cam.quaternion.slerp(boarding.startView,1-blend)
  cam.position.lerp(boarding.startEye,1-blend)
  return
  }
 }
 if(close===1&&!a.held){a.held=true;sound(94,.19)}
 if(release>0&&!a.released){a.released=true;sound(150,.23)}
}


function makePilotArm(base,facing,reach){
 const arm=new T.Group();scene.add(arm);arm.position.copy(base);arm.rotation.y=facing
 const group=parent=>{const g=new T.Group();parent.add(g);return g}
 const upper=group(arm),fore=group(arm),palm=group(arm),fingers=[]
 for(const segment of [upper,fore]){
  box(segment,0,0,0,.51,.49,1,trim)
  box(segment,0,.04,0,.59,.51,.66,kit().color)
  box(segment,0,.307,0,.33,.04,.56,steel)
  for(const side of [-1,1])box(segment,side*.3,0,0,.03,.07,.5,ice,true)
 }
 const joint=box(arm,0,0,0,.43,.43,.43,steel);joint.geometry=jointGeo
 box(palm,0,0,0,.75,.23,.61,steel)
 box(palm,0,.13,0,.59,.08,.52,trim)
 for(const side of [-1,1])for(let i=-1;i<=1;i++){
  const finger=group(palm)
  finger.position.set(side*.36,0,i*.218)
  box(finger,0,.18,0,.145,.4,.174,trim)
  box(finger,0,.24,0,.16,.21,.18,kit().color)
  box(finger,-side*.055,.44,0,.155,.21,.172,steel).rotation.z=side*.45
  box(finger,-side*.084,.445,0,.14,.033,.181,ice,true)
  fingers.push({finger,side})
 }
 const rider=buildRider(arm)
 return {base,arm,upper,fore,joint,palm,fingers,rider,facing,reach,t:0,held:false,released:false}
}


// The transfer camera is independent of the pilot's gameplay camera and landing position.
const exteriorCam=new T.PerspectiveCamera(49,1,.04,4000)
function transferCamera(a){
 if(a.throwing||firstExit)return cam
 const focus=a.arm.localToWorld(new V(0,2.65+.48*a.rider.position.y,-a.reach*.43))
 if(a.throwing)focus.lerp(a.arm.localToWorld(a.rider.position.clone()),.46)
 const candidates=a.throwing?[[9,6,-9],[-9,6,-9],[5,5,-13],[-5,6,-13],[0,10,-14]]:[[-4.6,4.2,-10.8],[4.6,4.2,-10.8],[0,4,-12],[-7,6,-8],[7,6,-8],[0,10,-8]]
 if(!a.shot){
  scene.updateMatrixWorld()
  const check=new T.Raycaster()
  let best=-1
  for(const xyz of candidates){
   const eye=a.arm.localToWorld(new V(...xyz))
   let score=0
   for(const point of [focus,a.arm.localToWorld(new V(0,1,-a.reach)),rig.position]){
    const path=eye.clone().sub(point)
    check.far=path.length();check.set(point,path.normalize())
    if(!check.intersectObjects([...walls,...glass],false).length)score++
   }
   if(score>best){a.shot=eye;best=score}
   if(best===3)break
  }
 }
 exteriorCam.aspect=cam.aspect
 exteriorCam.fov=Math.max(49,2*Math.atan(.64/cam.aspect)*180/Math.PI)
 exteriorCam.updateProjectionMatrix()
 exteriorCam.position.copy(a.shot)
 exteriorCam.lookAt(focus)
 return exteriorCam
}
function buildRider(parent){
 const pivot=(obj,x,y,z)=>{
  const g=new T.Group();obj.add(g);g.position.set(x,y,z);return g
 }
 const hips=pivot(parent,0,0,0),torso=pivot(hips,0,0,0)
 const suit=0x212c3d,armor=0xe2e6d9
 const limb=(g,x,y,z,w,h,d,c)=>{
  const m=box(g,x,y,z,w,h,d,c);m.geometry=jointGeo;return m
 }
 limb(hips,0,0,0,.225,.15,.157,suit)
 box(hips,0,.055,0,.443,.088,.307,bezel)
 limb(torso,0,.315,0,.265,.342,.166,suit)
 box(torso,0,.395,.105,.39,.265,.133,armor)
 box(torso,0,.4,.176,.21,.044,.015,ice,true)
 box(torso,0,.34,-.17,.32,.4,.125,steel)
 box(torso,0,.37,-.24,.18,.08,.02,amber,true)
 const head=pivot(torso,0,.724,0)
 limb(head,0,0,0,.18,.209,.19,armor)
 limb(head,0,0,.065,.184,.125,.168,bezel)
 limb(head,0,.011,.11,.161,.069,.129,ice).material=mats[ice+'_true']
 box(head,0,-.114,.14,.145,.079,.09,steel)
 const limbs=[]
 for(const side of [-1,1]){
  const thigh=pivot(hips,side*.127,-.015,0),shin=pivot(thigh,0,-.385,0)
  const sleeve=pivot(torso,side*.266,.517,0),wrist=pivot(sleeve,0,-.31,0)
  limb(thigh,0,-.18,0,.11,.231,.12,suit)
  limb(shin,0,0,.05,.104,.117,.092,armor)
  limb(shin,0,-.18,0,.094,.221,.098,steel)
  box(shin,0,-.375,.047,.19,.14,.32,bezel)
  limb(sleeve,0,-.122,0,.089,.19,.099,suit)
  limb(sleeve,0,0,0,.119,.111,.13,kit().color)
  limb(wrist,0,-.13,0,.081,.172,.085,armor)
  limb(wrist,0,-.287,0,.081,.112,.082,bezel)
  limbs.push({thigh,shin,sleeve,wrist,side})
 }
 hips.pose={torso,head,limbs}
 return hips
}
function poseRider(a,eye,lift,down,turn){
 const body=a.rider,{torso,head,limbs}=body.pose
 body.position.copy(eye);body.position.y-=.77
 body.rotation.y=Math.PI*(1-turn)
 const seat=1-lift,hang=lift*(1-down)
 torso.rotation.x=-.15*seat+.13*hang
 head.rotation.x=.24*hang
 for(const {thigh,shin,sleeve,wrist,side} of limbs){
  const ride=!head.visible
  thigh.rotation.x=-1.52*seat-(.51+side*.28)*hang
  shin.rotation.x=1.54*seat+.96*hang
  sleeve.rotation.x=-.43*seat-.58*hang
  sleeve.rotation.z=side*(.12+.46*hang)
  wrist.rotation.x=-.23-.82*seat-.64*hang
  if(ride){
   const swing=Math.sin((boarding?.elapsed??a.t)*5+side)*hang
   thigh.rotation.x-=1.07*hang+.13*swing
   thigh.rotation.z=side*(.14*hang+.24*seat)
   shin.rotation.x-=.14*hang
   sleeve.rotation.x=-.51-.35*hang-.28*seat+.15*swing
   sleeve.rotation.z=side*(.13+.16*hang)
   wrist.rotation.x=-.63-.35*seat-.25*hang
  }
 }
}


// The same weapon geometry is visible on the arm and through the windshield.
const ventRing=new T.TorusGeometry(1,.115,6,24)
const muzzleLengths=[1.28,1.51,1.62,1.36,1.14,2.05,1.3,1.46,1.49,1.45,1.58]
function makeWeapon(parent,id,s,accent){
 const g=new T.Group();parent.add(g)
 const L=muzzleLengths[id],metal=0x596679,black=0x101622
 const plate=(x,y,z,w,h,d,c,lit=false)=>box(g,x,y,z,w,h,d,c,lit)
 function tube(x,y,z,r,len,c,lit=false){
  const m=plate(x,y,z,r,len,r,c,lit);m.geometry=tubeGeo;m.rotation.x=Math.PI/2
 }
 function band(z,r,c){plate(0,0,z,r,r,r,c,true).geometry=ventRing}
 plate(0,0,.16,.62,.57,.76,black)
 plate(0,.21,.1,.64,.23,.56,accent)
 for(let j=0;j<4;j++)plate(0,.325,-.09+j*.117,.48,.04,.049,metal)
 plate(0,.12,-.23,.28,.056,.035,accent,true)
 if(id===1||id===4||id===9){
  const count=id===1?6:id===4?4:3
  tube(0,0,.56,.385,.33,metal)
  for(let i=0;i<count;i++){
   const a=(i+.5)*2*Math.PI/count,x=Math.cos(a)*.224,y=Math.sin(a)*.224,r=id===1?.09:.148
   tube(x,y,(L+.62)/2,r,L-.62,black);tube(x,y,L-.08,r*1.1,.138,metal);tube(x,y,L,r*.65,.019,accent,true)
  }
  if(id===1){band(.82,.32,accent);band(1.32,.33,metal)}
 }else if([3,5,7].includes(id)){
  const sep=id===3?.32:.21
  for(const sign of [-1,1]){
   const x=id===7?0:sign*sep,y=id===7?sign*sep:0
   plate(x,y,(L+.35)/2,id===7?.46:.15,id===7?.14:.34,L-.35,metal)
   plate(x,y+.09,(L+.47)/2,.11,.21,L-.45,accent,true)
   plate(x,y,L,.19,.36,.13,black)
  }
  if(id===3)for(let j=0;j<4;j++)band(.51+j*.16,.28,accent)
 }else{
  const r=[.19,0,.37,0,0,0,.42,0,.24,0,.33][id]
  tube(0,0,(L+.28)/2,r,L-.28,metal)
  tube(0,0,L-.12,r*1.1,.25,black);tube(0,0,L+.01,r*.68,.04,accent,true)
  for(let j=0;j<(id===8?6:2);j++)band(.56+j*.15,r*1.06,accent)
  if(id===6)plate(s*.33,0,.28,.23,.78,.85,accent)
  if(id===10)for(let j=0;j<6;j++){
   const a=j*Math.PI/3
   plate(.38*Math.cos(a),.38*Math.sin(a),1,.12,.14,1.03,accent).rotation.z=a
  }
 }
 return g
}
const buildWidths=[1,.81,1.28,.93,.89,.86,1.25,.78,.96,1.09,1.18]
function styleChassis(body,id,hostile=false){
 body.weaponId=id
 for(const piece of body.mods||[])piece.removeFromParent()
 body.mods=[]
 function attach(g,m){body.mods.push(m);return m}
 const paint=hostile?0xb92e27:kits[id].color
 const glow=hostile?0xff471e:paint
 const dark=0x171f30,alloy=0x57677d,white=0xd9e7ea
 const width=buildWidths[id]
 function panel(g,x,y,z,w,h,d,c,tilt=0,lit=false){
  const m=attach(g,box(g,x,y,z,w,h,d,c,lit));m.rotation.z=tilt;return m
 }
 function eye(x,y,z,r){
  const m=panel(body,x,y,z,r,r,r,glow,0,true);m.geometry=jointGeo
 }
 for(const m of body.helmet)m.visible=false
 const dome=[1,3,8,10].includes(id)
 const head=panel(body,0,.83,.06,dome?.5:.89*width,dome?.39:.55,dome?.51:.79,dark)
 if(dome)head.geometry=jointGeo
 if([2,6,9].includes(id)){
  panel(body,0,1.11,.08,1.06*width,.24,1,paint)
  for(let i=-1;i<=1;i++)eye(i*.24,.84,.47,.098)
 }else if(dome){
  panel(body,0,.84,.47,.52,.38,.18,alloy)
  eye(0,.84,.58,.163)
  eye(.04,.9,.703,.044)
 }else{
  panel(body,0,1.09,.07,.98*width,.16,.86,paint)
  for(const s of [-1,1])panel(body,s*.179,.86,.468,.34,.074,.06,glow,s*(id===0?0:.29),true)
 }
 body.muzzle=muzzleLengths[id]+.23
 for(const {s,arm,leg} of body.limbs){
  if(!arm.stock)arm.stock=arm.children.slice(3)
  for(const part of arm.stock)part.visible=false
  arm.position.x=s*(.95+Math.max(0,width-1)*.66)
  leg.position.x=s*.39*width
  leg.scale.x=width
  arm.children[1].scale.x=.68*width
  const barrel=attach(arm,makeWeapon(arm,id,s,glow));barrel.position.set(0,-.75,.23)
  const fin=(x,y,z,w,h,d,c,angle=0,lit=false)=>panel(body,s*x,y,z,w,h,d,c,s*angle,lit)
  const shoulder=(x,y,z,w,h,d,c,angle=0,lit=false)=>panel(arm,s*x,y,z,w,h,d,c,s*angle,lit)
  panel(leg,0,-.93,.31,.39,.49,.08,dark)
  panel(leg,s*.19,-.91,.28,.067,.46,.09,glow,0,true)
  switch(id){
   case 0: // Atlas: armored utility frame and searchlight
    shoulder(.18,.22,0,.47,.53,1.14,white,.12)
    for(let j=0;j<3;j++)shoulder(.16,.11+j*.105,.588,.36,.051,.035,dark)
    if(s===1){fin(.69,1.16,-.42,.13,.86,.12,alloy);fin(.69,1.56,-.42,.14,.1,.13,glow,0,true)}
    break
   case 1: // Viper: swept flight surfaces
    fin(1.11,.94,-.77,.33,2.19,.57,paint,-.84)
    fin(1.31,.66,-.74,.17,1.48,.43,dark,-1.09)
    fin(.54,1.2,-.16,.095,.89,.19,paint,-.39)
    shoulder(.27,.19,.1,.15,.71,.69,dark,-.43)
    break
   case 2: // Bastion: paired tower shields
    shoulder(.61,-.18,.04,.41,2.09,1.26,paint,-.09)
    shoulder(.61,-.23,.69,.29,1.41,.1,dark,-.09)
    shoulder(.62,.23,.75,.15,.39,.04,glow,0,true)
    fin(.67,1,-.58,.35,.98,.59,alloy)
    break
   case 3: // Volt: forked electrical conductors
    for(let i=0;i<2;i++){
     const x=.83+i*.46
     fin(x,1.17,-.52,.13,1.19-i*.46,.17,alloy,-.18)
     eye(s*(x+.093),1.75-i*.23,-.52,.144)
     for(let j=0;j<3;j++)fin(x,.92+j*.13,-.52,.33,.064,.32,paint,-.18)
    }
    break
   case 4: // Fang: predatory cheek plates and forearm blades
    fin(.39,.8,.4,.14,.53,.27,white,-.25)
    fin(.45,1.26,.04,.23,.65,.34,paint,-.43)
    shoulder(.43,-.51,.45,.15,.31,1.63,white).rotation.x=.38
    shoulder(.29,.32,0,.32,.89,.8,paint,-.69)
    break
   case 5: // Aurora: rangefinder and offset dorsal accelerator
    if(s===1){
     fin(.87,1.29,-.42,.34,2.38,.43,alloy,-.17)
     fin(.91,1.51,-.18,.095,1.88,.07,glow,-.17,true)
    }else{
     fin(1.09,.93,-.12,.86,.42,.83,white)
     for(let j=0;j<3;j++)eye(-.87-j*.21,.93,.32,.08)
    }
    shoulder(.2,.21,0,.26,.45,1.3,white)
    break
   case 6: // Ruin: exhaust stacks and heavy industrial armor
    fin(.74,1.07,-.63,.43,1.39,.46,alloy)
    fin(.74,1.72,-.63,.51,.24,.57,dark)
    shoulder(.25,.19,0,.94,.85,1.2,paint)
    for(let j=0;j<4;j++)shoulder(.02+j*.17,.19,.612,.081,.52,.04,dark,.31)
    panel(leg,0,-1.28,.26,.62,.4,.93,alloy)
    break
   case 7: // Wraith: faceted cowl and swept shoulder vanes
    fin(.39,1,.01,.22,.81,1,dark,.49)
    for(let j=0;j<3;j++)fin(1.02+j*.21,1-j*.22,-.61,.22,1.74-j*.18,.39,j===1?paint:dark,-.64)
    shoulder(.34,.07,.08,.12,.66,.9,glow,-.5,true)
    break
   case 8: // Siphon: luminous cylindrical reservoirs
    fin(.91,.8,-.55,.38,1.47,.38,glow,0,true).geometry=tubeGeo
    for(let j=0;j<4;j++)fin(.91,.2+j*.42,-.55,.41,.11,.41,alloy).geometry=tubeGeo
    shoulder(.1,.15,.32,.5,.49,.47,dark).geometry=jointGeo
    shoulder(.1,.15,.68,.38,.38,.19,paint).geometry=jointGeo
    break
   case 9: // Tempest: six-cell launcher pods
    fin(1.14,1,-.35,1.05,.77,1.06,dark,-.12)
    fin(1.14,1.38,-.35,1.14,.11,1.14,paint,-.12)
    for(let i=0;i<6;i++)eye(s*(.82+i%3*.31),.86+Math.floor(i/3)*.27,.19,.107)
    break
   case 10: // Zenith: segmented corona
    for(let j=0;j<5;j++){
     const a=.16+j*.31
     fin(1.46*Math.sin(a),.41+1.46*Math.cos(a),-.72,.205,.86,.3,paint,-a)
     fin(1.86*Math.sin(a),.41+1.86*Math.cos(a),-.72,.15,.21,.22,glow,-a,true)
    }
    shoulder(.12,.32,.07,.85,.43,1.06,white,-.29)
  }
 }
 if(hostile){
  body.hitParts=[]
  body.traverseVisible(m=>{if(m.isMesh){m.unit=body;body.hitParts.push(m)}})
  for(const child of body.cell.children)child.unit=undefined
 }
}
function commandCrown(b){
 const ring=box(b,0,1.07,-.96,1.6,1.6,1.6,0xff4220,true);ring.geometry=ventRing
 for(const s of [-1,1])box(b,s*.24,1.74,-.8,.11,1.55,.24,0xffb332,-s*.22,true)
}
const showroom=new T.Scene(),displayCam=new T.PerspectiveCamera(38,1,.1,30)
showroom.add(new T.HemisphereLight(0xffffff,0xa3c7fc,1.5))
const stagePad=new T.Mesh(new T.CylinderGeometry(2.5,2.6,.18,48),new T.MeshLambertMaterial({color:0x364459}))
stagePad.position.y=-2.46;showroom.add(stagePad)
const stageRing=new T.Mesh(new T.RingGeometry(2.32,2.38,64),new T.MeshBasicMaterial({color:ice,side:T.DoubleSide}))
stageRing.rotation.x=-Math.PI/2;stageRing.position.y=-2.36;showroom.add(stageRing)
const keyLight=new T.DirectionalLight(0xffebcf,2.7)
keyLight.position.set(4,6,5);showroom.add(keyLight)
const rimLight=new T.DirectionalLight(0x71cdff,3.4)
rimLight.position.set(-5,3,-4);showroom.add(rimLight)
for(let i=0;i<48;i++){
 const a=Math.PI*i/24
 const tick=box(showroom,Math.sin(a)*2.16,-2.355,Math.cos(a)*2.16,.027,.012,i%4?.1:.24,i%4?0x8293a7:0xeaffff,true)
 tick.rotation.y=a
}
let sample=null,sampleId=-1
function previewMech(now){
 if(innerWidth<820)return
 if(sampleId!==selected){
  if(sample)showroom.remove(sample)
  sample=robot(true);installHatch(sample);paintRig(sample);showroom.add(sample)
  stageRing.material.color.setHex(kit().color)
  sampleId=selected
 }
 sample.rotation.y=-.52+.28*Math.sin(now*.00055)
 sample.position.y=-.04
 const w=Math.floor(innerWidth*.46),h=Math.floor(innerHeight*.85)
 displayCam.aspect=w/h;displayCam.position.set(0,.8,Math.max(8.5,8.3/displayCam.aspect));displayCam.lookAt(0,0,0);displayCam.updateProjectionMatrix()
 renderer.autoClear=false;renderer.clearDepth();renderer.setViewport(innerWidth-w,(innerHeight-h)/2,w,h)
 renderer.render(showroom,displayCam)
 renderer.setViewport(0,0,innerWidth,innerHeight)
}


let chase=false,outside=false
const chaseCam=new T.PerspectiveCamera(66,1,.08,450)
function fireTargets(){
 return [...walls,...glass,floor,...bots.flatMap(b=>b.hitParts||b.children.flatMap(c=>c.isGroup?c.children:c).filter(m=>m.unit))]
}
function restorePose(){
 chase=outside=false
 rig.rotation.set(0,yaw+Math.PI,0)
 for(const {leg,arm} of rig.limbs){
  leg.rotation.set(0,0,0);arm.rotation.set(0,0,0);arm.position.z=0
 }
}
function poseDrivenRig(){
 const stride=Math.min(1,Math.hypot(v.x,v.z)/8),step=Math.sin(walkCycle)*stride
 const kick=Math.exp(-17*Math.max(0,time-lastShot))
 const lateral=(v.x*Math.cos(yaw)-v.z*Math.sin(yaw))/8
 rig.position.copy(p);rig.position.y+=4.85+.115*Math.abs(step)
 rig.rotation.set(slide>0?.13:.025*stride,yaw+Math.PI,.045*lateral,'YXZ')
 for(const {leg,arm,s} of rig.limbs){
  leg.rotation.x=s*step*.49
  leg.rotation.z=s*.045-step*.18*lateral
  arm.rotation.x=-pitch+.095*s*step-.17*kick
  arm.position.z=-.19*kick+(s===1&&strike?Math.sin(Math.PI*strike/.55)*.74:0)
 }
}
function drivingView(){
 if(!mech||boarding)return cam
 rig.visible=false;gun.visible=true
 if(!chase)return cam
 const pivot=cam.position.clone()
 const offset=new V(7.4,3.25,16.3).applyQuaternion(cam.quaternion)
 const dest=pivot.clone().add(offset)
 dest.y=Math.max(.8,dest.y)
 offset.subVectors(dest,pivot)
 const distance=offset.length()
 const blocker=new T.Raycaster(pivot,offset.normalize(),0,distance).intersectObjects([...walls,...glass],false)[0]
 const travel=blocker?blocker.distance-.65:distance
 if(travel<6)return cam
 chaseCam.position.copy(pivot).addScaledVector(offset,travel)
 chaseCam.aspect=cam.aspect;chaseCam.far=cam.far
 chaseCam.fov=66+(slide>0?7:0);chaseCam.updateProjectionMatrix()
 chaseCam.lookAt(pivot.clone().addScaledVector(dir(),38).add(new V(0,-6,0)))
 chaseCam.updateMatrixWorld()
 // Project the actual weapon hit point to account for the offset camera.
 const point=aim(paintMode?paintTargets():fireTargets())?.point||pivot.clone().addScaledVector(dir(),90)
 const screen=point.project(chaseCam)
 $('cross').style.left=(50+screen.x*50)+'%'
 $('cross').style.top=(50-screen.y*50)+'%'
 outside=rig.visible=true;gun.visible=false
 poseDrivenRig()
 return chaseCam
}


// Each operation uses a different district of the same 2 km square.
const sectorOrigin=new V(),districts=[[0,0],[-580,-540],[560,470],[-510,520],[600,-550],[0,-690],[685,0],[-690,0],[0,650],[310,-280]]
// Horizon, zenith, ground, local cover, light strip, fog.
const worlds=[
 [0xffdea2,0x368bad,0x668443,0x52684c,0xffb55e,.005],
 [0xc5ebff,0x4277d6,0xb4d8eb,0x5887b2,0xaeffff,.004],
 [0x191c42,0x010317,0x353c58,0x7b839b,0x56faff,.0022],
 [0xff9460,0x642961,0xa24b2d,0x733527,0xffda88,.0037],
 [0xffdec1,0x669acf,0x474d57,0x807a71,0xffcd68,.003],
 [0x7446a9,0x0c1238,0x202436,0x353659,0x37fff2,.0028],
 [0xf65d2d,0x230e25,0x35252c,0x4d2d30,0xff5009,.004],
 [0xffdea1,0x448aa7,0xc99357,0x975d36,0xffcc78,.0043],
 [0xe2a2fc,0x32225d,0x594276,0x483266,0xff87fa,.0034],
 [0xa83151,0x080d26,0x242135,0x35324d,0xff3457,.0029]
]
const originalSky=sky.material,landscape=new T.Group(),terrainCache=new Map()
scene.add(landscape)
const terrainPaint=(color,light=false)=>{
 const key=color+'-'+light
 if(!terrainCache.has(key))terrainCache.set(key,light?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color}))
 return terrainCache.get(key)
}
const atmosphere=new T.ShaderMaterial({
 side:T.BackSide,uniforms:{low:{value:new T.Color()},high:{value:new T.Color()},kind:{value:0}},
 vertexShader:originalSky.vertexShader,
 fragmentShader:`varying vec3 v;uniform vec3 low,high;uniform float kind;
 void main(){
 vec3 d=normalize(v);float y=max(0.,d.y);
 vec3 color=mix(low,high,smoothstep(0.,.63,y));
 float angle=distance(d,normalize(vec3(.44,.32,-1.)));
 bool night=kind==2.||kind==5.||kind>=8.;
 if(night||kind==3.){
 vec3 grid=floor(d*440.);
 float star=fract(sin(dot(grid,vec3(31.4,72.82,15.1)))*4321.);
 if(star>.998)color+=vec3(.72)*smoothstep(.03,.35,y);
 }
 if(kind==2.||kind==3.||kind==8.){
 vec2 q=vec2(dot(d,normalize(vec3(1.,0.,.44))),dot(d,normalize(vec3(-.13,1.,.27))))/.255;
 float ring=length(vec2(q.x,(q.y+.26*q.x)*4.3));
 if(length(q)<1.){
 float nz=sqrt(max(0.,1.-dot(q,q)));
 float light=clamp(.38-.54*q.x+.5*q.y+.33*nz,.05,1.);
 color=mix(vec3(.14,.31,.84),vec3(.86,.91,1.),.48+.31*sin(24.*q.y+3.*nz)+.19*sin(53.*q.y+q.x*4.))*light;
 if(kind==8.)color=color.brg;
 }
 if(ring>1.14&&ring<1.82&&(length(q)>1.||q.y+.26*q.x<0.))color=mix(color,vec3(1.,.8,.58),.4+.25*sin(ring*84.));
 }else{
 color+=vec3(1.,.7,.36)*exp(-angle*9.)*.57;
 if(angle<.068)color=vec3(1.,.91,.69);
 }
 gl_FragColor=vec4(color,1.);}`
})
const pineGeo=new T.ConeGeometry(1,1,7),rockGeo=new T.DodecahedronGeometry(1),crystalGeo=new T.OctahedronGeometry(1)
const unlitBatch=new T.MeshBasicMaterial(),litBatch=new T.MeshLambertMaterial()
const terrainTile=new Map()
function groundSkin(id,color){
 if(terrainTile.has(id))return terrainTile.get(id)
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')
 ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,512)
 for(let j=0;j<4800;j++){
  ctx.fillStyle=j%2?'#ffffff0e':'#00000010'
  ctx.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*8,1+Math.random()*4)
 }
 if([2,4,5,9].includes(id)){
  ctx.fillStyle='#05081955';ctx.fillRect(0,0,512,3);ctx.fillRect(0,0,3,512)
  ctx.fillStyle=id===4?'#ffcf71':'#7ee7fd77'
  for(let i=0;i<512;i+=64){ctx.fillRect(i,254,29,3);ctx.fillRect(254,i,3,29)}
 }else if([1,6,8].includes(id)){
  ctx.strokeStyle=['','#519ad566','','','','','#ff4c0a99','','#e19dff88'][id]
  for(let j=0;j<13;j++){
   ctx.beginPath();let x=Math.random()*512,y=Math.random()*512;ctx.moveTo(x,y)
   for(let i=0;i<7;i++){x+=Math.random()*47-20;y+=Math.random()*31;ctx.lineTo(x,y)}
   ctx.stroke()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(40,40)
 const material=new T.MeshLambertMaterial({map})
 terrainTile.set(id,material);return material
}
function clearLandscape(){
 for(const o of [...landscape.children]){landscape.remove(o);o.dispose?.()}
 sky.material=originalSky
}
function createLandscape(id){
 const [horizon,zenith,ground,cover,glow,density]=worlds[id]
 floor.scale.set(2000,1,2000);floor.material=groundSkin(id,ground)
 cam.far=4000;cam.updateProjectionMatrix();sky.scale.setScalar(10)
 sky.material=atmosphere
 atmosphere.uniforms.low.value.setHex(horizon).convertLinearToSRGB()
 atmosphere.uniforms.high.value.setHex(zenith).convertLinearToSRGB()
 atmosphere.uniforms.kind.value=id
 scene.fog.color.setHex(horizon);scene.fog.density=density
 let seed=9237+levelIndex*571
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const matrix=new T.Object3D(),batches=new Map()
 function add(geo,x,y,z,w,h,d,color,lit=false,lean=0){
  const key=geo.uuid+lit
  if(!batches.has(key))batches.set(key,{geo,lit,items:[]})
  matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(0,0,lean);matrix.updateMatrix()
  batches.get(key).items.push([matrix.matrix.clone(),color])
 }
 function solid(x,z,w,h,d){
  const o=new T.Mesh(cube,terrainPaint(cover));o.position.set(x,h/2,z);o.scale.set(w,h,d)
  o.updateMatrixWorld();walls.push(o)
 }
 const cx=sectorOrigin.x,cz=sectorOrigin.z
 function rSafe(k){return 6+12*k}
 function prop(x,z,k){
  const u=x-cx,v=z-cz
  const relayRange=75+stage()*6
  if(levelIndex===99&&Math.abs(u)<55&&v< -72&&v> -215)return
  if(Math.hypot(u, v+relayRange)<rSafe(k)||Math.hypot(Math.abs(u)-relayRange,v-3)<rSafe(k))return
  if(Math.max(Math.abs(x),Math.abs(z))>980||Math.abs(u)<6||Math.abs(v-3)<6||Math.abs(u)<54&&Math.abs(v)<68)return
  const h=k*(12+rnd()*20),r=k*(3+rnd()*4)
  if(id===0){
   add(tubeGeo,x,h*.22,z,r*.17,h*.44,r*.17,0x60412c)
   const pine=[0x19493d,0x205643,0x367448,0x40652f][Math.floor(rnd()*4)]
   for(let i=0;i<3;i++)add(pineGeo,x,h*(.42+i*.185),z,r*(1.26-i*.26),h*.51,r*(1.26-i*.26),pine)
   solid(x,z,r*.32,h*.42,r*.32)
  }else if(id===1||id===8){
   for(let j=-1;j<=1;j++)add(crystalGeo,x+j*r*.78,h*.35,z,r*.77,h*(j?.53:.79),r*.86,id===1?(j?0x76bde9:0xcdefff):(j?0x9251e0:0xfc8ada),false,-j*.26)
   solid(x,z,r*1.5,h*.79,r*1.45)
  }else if(id===3||id===6){
   const stone=id===3?0x9f4126:0x312233
   for(let j=0;j<4;j++)add(tubeGeo,x,h*(.115+j*.21),z,r*(1.5-j*.18),h*.225,r*(1.5-j*.18),j%2?stone:cover)
   if(id===6)add(tubeGeo,x,h*.84,z,r*.87,h*.1,r*.87,glow,true)
   solid(x,z,r*1.95,h*.86,r*1.95)
  }else if(id===7){
   for(const s of [-1,1]){
    add(cube,x+s*r,h/2,z,r*.8,h,r*.87,cover)
    solid(x+s*r,z,r*.8,h,r*.87)
    add(cube,x+s*r,h*.91,z,r*1.1,h*.11,r*1.1,0xe1b978)
   }
   add(cube,x,h,z,r*3.1,2,r*.9,0xb07948)
  }else if(id===2){
   add(tubeGeo,x,h*.4,z,r*.45,h*.8,r*.45,cover)
   add(rockGeo,x,h*.85,z,r,r,r,0x9da9c4)
   for(const s of [-1,1]){
    add(cube,x+s*r*1.85,h*.58,z,r*2.85,h*.29,.52,0x263889)
    for(let j=-2;j<=2;j++)add(cube,x+s*r*1.85+j*r*.55,h*.58,z,.1,h*.29,.61,ice,true)
   }
   solid(x,z,r*.9,h*.85,r*.9)
   add(rockGeo,x,h*3,z,r,r*.65,r*.8,0x595676,false,rnd())
  }else{
   const high=h*(id===5?2.9:1.65),w=r*2
   add(cube,x,high/2,z,w,high,w,cover)
   solid(x,z,w,high,w)
   if(id===4){
    for(let j=3;j<high;j+=4)add(cube,x,j,z,w+.14,1.8,w+.14,j%3?0x30435b:0x6594ac)
    add(cube,x,high+1,z,r,2,r,0x747988)
   }else{
    for(const s of [-1,1])add(cube,x+s*r*.86,high*.52,z,.35,high*.93,w+.14,glow,true)
    add(id===9?pineGeo:cube,x,high*1.1,z,r,high*.25,r,0x171b37)
    add(cube,x,high*.92,z,w+.4,.45,w+.4,glow,true)
   }
  }
 }
 if(id===0){
  for(const side of [-1,1])for(let i=0;i<35;i++){
   const x=cx+side*(9+rnd()*25),z=cz+64-i*4
   const h=13+12*rnd(),r=3+2*rnd()
   if(megas[0][2].some(([a,b,w,ht,d])=>Math.abs(Math.abs(x-cx)-a*1.8)<w*.625+2&&Math.abs(z-cz-b*1.8)<d*.625+4))continue
   solid(x,z,1.2,h*.44,1.2)
   add(tubeGeo,x,h*.22,z,.6,h*.44,.6,0x694122)
   for(let j=0;j<3;j++)add(pineGeo,x,h*(.42+j*.2),z,r*(1.2-j*.26),h*.54,r*(1.2-j*.26),[0x163f32,0x225b3c,0x39804c][j])
  }
 }
 for(let x=-950;x<=950;x+=100)for(let z=-950;z<=950;z+=100){
  const urban=[4,5,9].includes(id)
  prop(x+(urban?0:rnd()*70-35),z+(urban?0:rnd()*70-35),1.4+rnd())
 }
 for(let i=0;i<(id===0?450:100);i++){
  const a=rnd()*Math.PI*2,r=63+rnd()*205
  prop(cx+Math.sin(a)*r,cz+Math.cos(a)*r,.6+rnd()*.85)
 }
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24
  add(pineGeo,Math.sin(a)*1190,0,Math.cos(a)*1190,180,240+rnd()*450,180,cover)
 }
 for(const s of [-1,1]){
  add(cube,s*999,.016,0,1,.02,2000,glow,true)
  add(cube,0,.016,s*999,2000,.02,1,glow,true)
 }
 for(const {geo,lit,items} of batches.values()){
  const batch=new T.InstancedMesh(geo,lit?unlitBatch:litBatch,items.length)
  items.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c))})
  landscape.add(batch)
 }
}


let finisher=null,strike=0
function armorWalker(b){
 b.coreWait=5+(b.weaponId%4)*.85
 b.hp+=100;b.maxHP=b.hp;b.shield=50
 b.guard=box(b,0,1.99,0,2,.08,.1,ice,true)
 if(sandbox){
  const used=new Set(bots.map(o=>o.ink))
  let i=0
  do{
   const hue=(198+i++*137.508)%360
   b.ink='#'+new T.Color().setHSL(hue/360,1,.54,T.SRGBColorSpace).getHexString()
  }while(used.has(b.ink)||palette.includes(b.ink))
  b.badge=new T.Mesh(ballGeo,inkSet(b.ink).ball)
  b.badge.scale.setScalar(.19);b.badge.position.y=2.32;b.add(b.badge)
  preparePainter(b)
 }
}
function damageRig(amount){
 if(!rig||rig.ram||rig.reactor)return
 amount=coreArmor(rig,amount)
 const absorb=Math.min(amount,rig.shield)
 rig.shield-=absorb
 rig.armor=Math.max(0,(mech?hp:rig.armor)-(amount-absorb))
 if(mech)hp=rig.armor
 if(rig.armor===0)enterReactor(rig)
}
const burnSeconds=30
function burnReactor(b,dt){
 b.nextEmber-=dt
 if(b.nextEmber>0)return
 const heat=1-b.reactor/burnSeconds
 b.nextEmber=.12-.075*heat
 const at=b===rig?rigCenter():b.position.clone()
 const angle=b===rig&&mech?yaw+Math.PI:b.rotation.y
 const side=(Math.random()<.5?-1:1)*(1.1+.65*Math.random())
 at.x+=Math.cos(angle)*side-.9*Math.sin(angle)
 at.z-=Math.sin(angle)*side+.9*Math.cos(angle)
 at.y+=1.05
 ember(at,new V(Math.random()-.5,5+heat*2,Math.random()-.5),.36+heat*.43,.52)
 if(Math.random()<.55)ember(at.clone().add(new V(0,1,0)),new V(.55,2.2,.25),.55+heat*.5,1.3,true)
}
function enterReactor(b){
 stopCore(b)
 cancelCounter(b)
 b.nextEmber=0;b.reactor=burnSeconds;b.lock=null
 if(b===rig){boost=slide=0;fire=false}
 else{
  b.bar.scale.x=2;b.guard.visible=false
  b.core.material=terrainPaint(0xff7619,true)
  b.limbs.forEach(({arm})=>arm.rotation.x=.86)
 }
 sound(230,.72)
}
function updateReactors(dt){
 for(const b of [...bots,rig]){
  if(!b?.reactor||b.ram)continue
  burnReactor(b,dt)
  if(b!==rig){
   b.bar.material=terrainPaint(Math.sin(time*9)>0?0xff5600:0xffe89b,true)
   b.bar.scale.x=2*b.reactor/burnSeconds
  }
  if(b.frozen)continue
  b.reactor-=dt
  if(b.reactor<=0){
   if(b!==rig)destroyCore(b)
   else loseRig()
  }
 }
 if(!rig?.reactor||rig.ram||rig.reactor>burnSeconds-3)return
 const victim=rigCenter()
 const attacker=bots.find(b=>b.heavy&&!b.frozen&&!b.reactor&&b.stun!==Infinity&&!(b.stun>time)&&b!==mount&&b.position.distanceTo(victim)<9&&openPath(b.position,victim))
 if(attacker&&!mount)startFinisher(attacker,true)
}
function loseRig(){
 if(mech){exitRig(true);return}
 detonate(rig.position,true);scene.remove(rig,rig.pad);rig=null
}
function openPath(a,b){
 const path=b.clone().sub(a)
 return !new T.Raycaster(a,path.clone().normalize(),0,path.length()).intersectObjects([...walls,...glass],false).length
}
function canStrike(b,origin){
 const d=b.position.clone().sub(origin)
 return d.length()<=(mech?10:b.heavy?7:3.5)&&d.normalize().dot(dir())>-.05&&openPath(origin,b.position)
}
function executable(b){
 return mech?b.heavy&&!!b.reactor:!!b.pilot
}
function melee(){
 if(strike||mount||rig?.ram?.throwArm)return
 const origin=mech?rigCenter():cam.position.clone()
 const targets=bots.filter(b=>canStrike(b,origin)).sort((a,b)=>Number(executable(b))-Number(executable(a))||a.position.distanceTo(origin)-b.position.distanceTo(origin))
 const target=targets[0]
 if(target&&executable(target)){startFinisher(target,false);return}
 strike=.55;cd=.42;sound(150,.18)
 if(!target)return
 burst(target.position,amber);playerHit(target,mech?40:target.heavy?12:5);hit=.16
}
const finishes=['Hydraulic crush','Rotary barrage','Shield breaker','Arc overload','Twin slash','Core lance','Hammer drop','Phase strike','Reactor drain','Storm volley','Solar eruption']
function startFinisher(enemy,reverse){
 stopField()
 if(!reverse&&!executable(enemy))return
 leaveFreecam()
 const onFoot=!mech&&!reverse
 if(mech){poseDrivenRig();rig.visible=true}
 const actor=onFoot?buildRider(scene):rig
 if(onFoot)actor.position.copy(p).y+=.88
 const attacker=reverse?enemy:actor,victim=reverse?actor:enemy
 const from=attacker.position.clone(),to=victim.position.clone()
 const d=to.clone().sub(from);d.y=0
 if(!d.lengthSq())d.z=1
 d.normalize()
 const side=new V(-d.z,0,d.x)
 const camera=new T.PerspectiveCamera(83,cam.aspect,.045,4000)
 const hidden=[]
 if(mech){
  for(const part of rig.children)if(part.visible&&!rig.limbs.some(l=>l.arm===part)){
   hidden.push(part);part.visible=false
  }
 }else if(onFoot)actor.visible=false
 const id=onFoot?-1:reverse?enemy.weaponId:selected
 finisher={enemy,actor,attacker,victim,from,to,d,side,hidden,camera,id,onFoot,reverse,t:0,r0:attacker.rotation.clone(),r1:victim.rotation.clone()}
 attacker.rotation.set(0,Math.atan2(d.x,d.z),0)
 victim.rotation.set(0,attacker.rotation.y+Math.PI,0)
 fire=false;gun.visible=false;taps=0;hook=null;keys={};v.set(0,0,0)
 advanceFinisher(0)
}
// Ballistic fragments and surface stains share the ordinary effects lifecycle.
function scatterSuit(b){
 b.updateMatrixWorld(true)
 for(const part of [...b.children]){
  if(!part.visible||part===b.bar||part===b.pack||part.scale.y<.16)continue
  scene.attach(part);part.unit=null
  const velocity=new V().randomDirection().multiplyScalar(3)
  velocity.y=Math.abs(velocity.y)+1.6
  const spin=Math.random()*11-5
  let life=9
  part.animate=dt=>{
   life-=dt
   velocity.y-=19*dt;part.position.addScaledVector(velocity,dt)
   part.rotateX(spin*dt);part.rotateZ(velocity.x*dt)
   if(part.position.y<.14){
    part.position.y=.14
    velocity.multiplyScalar(.48);velocity.y=Math.abs(velocity.y)
   }
   if(life<1)part.scale.multiplyScalar(Math.exp(-5*dt))
   return life<=0
  }
  effects.push(part)
 }
}
function bloodStain(point,n,r,surface,pool=false){
 const mark=new T.Mesh(paintGeo,inkSet(pool?'#67000c':Math.random()<.5?'#94000e':'#b80916').stain)
 mark.position.copy(point).addScaledVector(n,.032+Math.random()*.006)
 mark.quaternion.setFromUnitVectors(new V(0,0,1),n)
 mark.rotateZ(Math.random()*6.28)
 mark.blood=[...point.toArray(),...n.toArray()]
 mark.blood.structure=surface?.built
 mark.scale.setScalar(pool?r*.24:r)
 let age=0
 mark.animate=dt=>{
  age+=dt
  const size=r*(pool?.24+.76*T.MathUtils.smoothstep(age,0,2):1)*Math.min(1,(60-age)/2)
  mark.scale.set(size,size*.88,1)
  return age>=60
 }
 scene.add(mark);effects.push(mark)
}
function splatterNearby(at,heavy){
 const surfaces=[floor,...walls.filter(w=>w.parent&&Math.abs(at.x-w.position.x)<w.scale.x/2+7&&Math.abs(at.z-w.position.z)<w.scale.z/2+7)]
 for(const w of surfaces)w.updateWorldMatrix(true,false)
 const cast=new T.Raycaster(at,new V(0,-1,0),0,heavy?25:6)
 const deck=cast.intersectObjects(surfaces,false)[0]
 if(deck)bloodStain(deck.point,new V(0,1,0),heavy?1.65:.38,deck.object,true)
 cast.far=heavy?6:3
 const count=heavy?18:6
 for(let i=0;i<count;i++){
  const angle=i*2*Math.PI/count
  cast.ray.direction.set(Math.sin(angle),Math.random()*.85-.35,Math.cos(angle)).normalize()
  const h=cast.intersectObjects(surfaces,false)[0]
  if(!h||h.object===floor)continue
  const n=h.face.normal.clone().transformDirection(h.object.matrixWorld)
  bloodStain(h.point,n,(heavy?.72:.29)*(.55+Math.random()),h.object)
 }
}
function impactSpray(at,blood,heavy){
 if(blood)splatterNearby(at,heavy)
 const bits=[]
 const count=blood?(heavy?94:21):(heavy?38:8)
 for(let i=0;i<count;i++){
  const chunk=heavy&&i%5===0
  const size=(chunk?.11:.032)*(blood?1.45:2.4)*(.65+Math.random())
  const tint=blood?(chunk?0x56000c:i%2?0xcb001c:0x8c0012):(chunk?0x26303d:i%2?0xff7217:0xffdb78)
  const m=box(scene,...at.toArray(),size,size*(chunk?1.25:2.6),size,tint,!chunk)
  if(blood)m.geometry=chunk?rockGeo:jointGeo
  const vel=new V().randomDirection().multiplyScalar((blood?5.1:10)*(.4+Math.random()))
  vel.y=Math.abs(vel.y)+1
  let age=0
  m.animate=dt=>{
   age+=dt;vel.y-=20*dt;m.position.addScaledVector(vel,dt)
   m.rotation.x+=dt*11;m.rotation.z+=dt*7
   if(m.position.y<.04&&blood&&i%5===0){
    bloodStain(new V(m.position.x,0,m.position.z),new V(0,1,0),.15+Math.random()*.32,floor)
    if(chunk){
     const scrap=box(scene,m.position.x,.07,m.position.z,size,.13,size*1.35,0x65000a)
     scrap.geometry=rockGeo;scrap.rotation.y=i;scrap.life=14;effects.push(scrap)
    }
   }
   return m.position.y<.04||age>2
  }
  effects.push(m);bits.push(m)
 }
 return bits
}
function advanceFinisher(dt){
 const f=finisher,{attacker:a,victim:b,id,d,side,from,to,camera}=f
 const t=f.t+=dt,step=(l,h)=>T.MathUtils.smoothstep(t,l,h)
 const prep=step(0,.42),impact=step(.42,.78),fall=step(.8,1.4)
 const ranged=[1,3,5,8,9,10].includes(id)
 const goal=to.clone().addScaledVector(d,f.onFoot?-1.18:ranged?-6:-4.3)
 a.position.lerpVectors(from,goal,step(.07,.71))
 if(f.onFoot){
  a.position.y-=.19*prep-.15*impact
  if(!f.fist){
   f.fist=new T.Group();scene.add(f.fist)
   box(f.fist,0,-.02,.34,.22,.23,.72,0x283448)
   box(f.fist,0,0,0,.26,.25,.29,0x141927)
   for(let j=0;j<4;j++)box(f.fist,(j-1.5)*.065,.055,-.14,.058,.13,.088,0xb2b8ac)
  }
  for(const limb of a.pose.limbs){limb.sleeve.rotation.x=-1.5*impact;limb.thigh.rotation.x=-.6*limb.side}
 }else{
  if(id===6||id===10)a.position.y+=Math.sin(Math.PI*step(0,.78))*(id===6?4:2)
  if(id===7)a.position.addScaledVector(side,Math.sin(impact*Math.PI)*3)
  a.rotation.z=(id===2?.36:.12)*(prep-impact)
  for(const {arm,s} of a.limbs){
   arm.rotation.x=-(id===6?2.5:.9)*prep+(id===6?2.8:.93)*impact
   arm.rotation.z=s*(id===4?1:.4)*(prep-1.4*impact)
   arm.position.z=(id===0||id===2?1.1:.38)*impact
  }
 }
 if(f.beams){for(const beam of f.beams)scene.remove(beam);f.beams.length=0}
 if(ranged&&t>.43&&t<1.13){
  for(const {arm} of a.limbs){
   const m=arm.localToWorld(new V(0,-.75,a.muzzle))
   const end=to.clone()
   if(id===1||id===9)end.addScaledVector(new V().randomDirection(),1)
   if(id===8)end.y+=Math.cos(18*t)
   if(id===9){m.y+=6}
   const beam=box(scene,...m.clone().lerp(end,.5).toArray(),.1,.1,m.distanceTo(end),kits[id].color,true)
   beam.lookAt(end);beam.scale.x=beam.scale.y=id===5?.35:id===10?.54:.13
   ;(f.beams??=[]).push(beam)
  }
 }
 if(t>.74&&!f.hit){
  f.hit=true
  if(f.onFoot){b.executed=true;b.bar.visible=false}
  f.bits=impactSpray(to.clone().add(new V(0,f.onFoot?.78:.4,0)),f.onFoot,true)
  sound(f.onFoot?85:52,.38)
  const punches=[.65,1.40,2.03,2.71,3.23,3.96,4.91,5.54]
  playClip('punch',punches[(id+1)%punches.length],.32,.9,.78)
  f.flash=new T.PointLight(f.onFoot?0xff2635:0xff8221,f.onFoot?12:850,18);f.flash.position.copy(to);scene.add(f.flash)
 }
 if(f.bits)for(const m of [...f.bits])if(m.animate(dt)){
  remove(effects,m);f.bits.splice(f.bits.indexOf(m),1)
 }
 if(f.flash)f.flash.intensity=(f.onFoot?12:850)*(1-fall)
 b.rotation.x=-fall*(f.onFoot?1.48:.91)
 b.rotation.z=.18*Math.sin(fall*Math.PI)
 b.position.copy(to).addScaledVector(d,fall*(f.onFoot?1:2))
 b.position.y-=fall*(f.onFoot?.72:1.45)
 // Track the player's eyes through the lunge or the receiving Titan's fall.
 const eye=f.actor.position.clone(),other=f.reverse?a:b
 const kick=Math.sin(Math.PI*step(.74,1.04))
 if(f.reverse&&!mech)eye.copy(cam.position)
 else{
  eye.y+=f.onFoot?.78:1.18
  eye.addScaledVector(d,(f.reverse?-1:1)*((f.onFoot?.08:.42)-kick*.3))
 }
 camera.position.copy(eye);camera.aspect=cam.aspect
 camera.fov=83+kick*7;camera.updateProjectionMatrix()
 const aimPoint=other.position.clone()
 aimPoint.y+=.45
 camera.lookAt(aimPoint)
 camera.rotateZ((f.reverse?-.15:.055)*kick)
 if(f.fist){
  const reach=step(.53,.74)-step(.79,1.16)
  f.fist.position.set(.42-.39*reach,-.34+.31*reach,-.34-.62*reach).applyQuaternion(camera.quaternion).add(eye)
  f.fist.quaternion.copy(camera.quaternion)
  f.fist.rotateY(.5*reach)
 }
 if(t<1.42)return
 for(const m of f.beams||[])scene.remove(m)
 if(f.fist)scene.remove(f.fist)
 if(f.flash)scene.remove(f.flash)
 for(const part of f.hidden)part.visible=true
 a.position.copy(from);a.rotation.copy(f.r0)
 b.position.copy(to);b.rotation.copy(f.r1)
 if(f.onFoot){scene.remove(a);b.position.addScaledVector(d,1)}
 else for(const {arm} of a.limbs){arm.rotation.set(0,0,0);arm.position.z=0}
 finisher=null;gun.visible=true
 if(f.reverse)loseRig()
 else{
  damageBot(b,b.hp,true)
  if(mech)rig.visible=chase
 }
 notice=f.reverse?'MECH LOST':(f.onFoot?'PILOT FINISHER':finishes[id].toUpperCase())+' • EXECUTION'
 noticeTime=2
}

let scars=[],scarBatch,scarKey,scarTimer
const scarGeo=new T.CircleGeometry(1,12)
const scarMat=new T.MeshBasicMaterial({color:0x09090b,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide})
function drawScars(start=0){
 if(!scarBatch||scarBatch.instanceMatrix.count<scars.length){
  if(scarBatch){scene.remove(scarBatch);scarBatch.dispose()}
  scarBatch=new T.InstancedMesh(scarGeo,scarMat,Math.max(256,2*scars.length))
  scarBatch.frustumCulled=false;scene.add(scarBatch);start=0
 }
 const stamp=new T.Object3D()
 for(let i=start;i<scars.length;i++){
  const [x,y,z,a,b,c,r]=scars[i],normal=new V(a,b,c)
  stamp.position.set(x,y,z).addScaledVector(normal,.025)
  stamp.quaternion.setFromUnitVectors(new V(0,0,1),normal)
  stamp.scale.set(r,r*.88,1);stamp.updateMatrix()
  scarBatch.setMatrixAt(i,stamp.matrix)
 }
 scarBatch.count=scars.length;scarBatch.instanceMatrix.needsUpdate=true
}
function saveScars(){
 if(!scarTimer)return
 clearTimeout(scarTimer);scarTimer=null
 try{localStorage.setItem(scarKey,JSON.stringify(scars.filter(s=>!s.structure)))}catch{}
}
addEventListener('pagehide',saveScars)
function loadScars(){
 saveScars()
 scarKey='rift.scars.'+(sandbox?'sandbox':levelIndex)
 try{scars=JSON.parse(localStorage.getItem(scarKey)||'[]')}catch{scars=[]}
 drawScars()
}
function markImpact(hit){
 if(!hit.object.parent||!hit.face)return
 const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
 const s=[...hit.point.toArray(),...normal.toArray(),mech?.32:.105]
 s.structure=hit.object.built
 scars.push(s);drawScars(scars.length-1)
 if(!s.structure&&!scarTimer)scarTimer=setTimeout(saveScars,1200)
}
function trimScars(groups,parts){
 const keep=s=>!s.structure||!groups.has(s.structure)||parts.some(w=>
  ['x','y','z'].every((axis,i)=>Math.abs(s[i]-s[i+3]*.02-w.position[axis])<=w.scale[axis]/2+.005))
 for(const m of [...effects])if(m.blood&&!keep(m.blood))remove(effects,m)
 const count=paintDots.length
 paintDots=paintDots.filter(keep)
 if(count!==paintDots.length)drawPaint()
 const old=scars.length
 scars=scars.filter(keep)
 if(old!==scars.length)drawScars()
}

const palette=['#ff3956','#ff922e','#fff141','#78ff45','#20ffef','#3580ff','#b560ff','#ff68cd','#ffffff','#101020']
const radii=[.08,.2,.45,1,2]
let paintMode=false,brush=null,pigment=0,brushSize=2,paintDots=[],paintBatch
const paintGeo=new T.PlaneGeometry(2,2)
const splatter=(()=>{
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.translate(128,128);ctx.fillStyle='white'
 function blob(x,y,a,b){ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()}
 blob(0,0,66,61)
 for(let i=0;i<32;i++){
  ctx.rotate(2.4)
  const r=14+Math.random()*37
  blob(56,0,r,4+Math.random()*13)
  blob(95+Math.random()*25,14,3+Math.random()*5,2+Math.random()*4)
 }
 return new T.CanvasTexture(canvas)
})()
const ballGeo=new T.SphereGeometry(1,14,10),inks=new Map()
let nextBall=0
function inkSet(color){
 if(!inks.has(color))inks.set(color,{
  ball:new T.MeshBasicMaterial({color}),
  stain:new T.MeshBasicMaterial({color,map:splatter,alphaTest:.45,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 })
 return inks.get(color)
}
const paintMat=new T.MeshBasicMaterial({map:splatter,alphaTest:.45,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-3,polygonOffsetFactor:-1})
function stopBrush(){brush=null}
function drawPaint(start=0){
 if(!paintBatch||paintBatch.instanceMatrix.count<paintDots.length){
  if(paintBatch){scene.remove(paintBatch);paintBatch.dispose()}
  paintBatch=new T.InstancedMesh(paintGeo,paintMat,Math.max(512,paintDots.length*2))
  paintBatch.frustumCulled=false;scene.add(paintBatch);start=0
 }
 const stamp=new T.Object3D()
 for(let i=start;i<paintDots.length;i++){
  const [x,y,z,a,b,c,r,color]=paintDots[i],n=new V(a,b,c)
  stamp.position.set(x,y,z).addScaledVector(n,.018)
  stamp.quaternion.setFromUnitVectors(new V(0,0,1),n)
  stamp.rotateZ(paintDots[i].angle);stamp.scale.setScalar(r);stamp.updateMatrix()
  paintBatch.setMatrixAt(i,stamp.matrix)
  paintBatch.setColorAt(i,new T.Color(color))
 }
 paintBatch.count=paintDots.length;paintBatch.instanceMatrix.needsUpdate=true
 if(paintBatch.instanceColor)paintBatch.instanceColor.needsUpdate=true
}

function paintTargets(){
 return [floor,...walls,...bots.flatMap(b=>b.heavy?b.hitParts:[])]
}
function preparePainter(b){
 cancelCounter(b)
 b.badge.visible=paintMode
 b.lock=null;b.timer=1.8
 b.paintDelay=.25+Math.random()*.55
}
function setPaintMode(active){
 stopBrush()
 if(active===paintMode)return
 paintMode=active
 if(active){stopCore(rig);for(const b of bots)stopCore(b)}
 for(const b of bots)if(b.badge)preparePainter(b)
 for(const o of [...effects])if(active?(o.titanShell||o.coreWave):o.painter)remove(effects,o)
 if(!active)wipeVisor()
}
function wipeVisor(){
 for(const m of document.querySelectorAll('.visorInk'))m.remove()
}
function visorHit(color){
 if(outside)return
 const marks=document.querySelectorAll('.visorInk')
 if(marks.length>=5)marks[0].remove()
 const mark=document.createElement('canvas')
 mark.className='visorInk';mark.width=mark.height=256
 const ctx=mark.getContext('2d')
 ctx.drawImage(splatter.image,0,0);ctx.globalCompositeOperation='source-in'
 ctx.fillStyle=color;ctx.fillRect(0,0,256,256)
 const x=(Math.random()<.5?19:81)+Math.random()*14-7
 mark.style.cssText='position:absolute;width:26vmin;left:'+x+'%;top:'+(22+Math.random()*52)+'%;transform:translate(-50%,-50%) rotate('+Math.random()*360+'deg)'
 $('hud').prepend(mark)
 const fade=mark.animate([{opacity:.94},{opacity:.8,offset:.38},{opacity:0}],1700)
 fade.onfinish=()=>mark.remove()
}
function clearPaint(){
 wipeVisor()
 paintDots=[];drawPaint()
 for(const b of [...bots,rig].filter(Boolean))for(const stain of b.stains?.splice(0)||[])stain.removeFromParent()
 for(const o of [...effects])if(o.paintBall)remove(effects,o)
}
function paintImpact(h,r,color,erase,owner=null){
 const surface=h.object,b=owner||surface.unit||bots.find(bot=>bot.heavy&&bot.hitParts.includes(surface))
 const q=h.point,n=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(surface.matrixWorld))
 if(erase){
  if(b){
   b.stains=(b.stains||[]).filter(m=>{
    if(m.getWorldPosition(new V()).distanceTo(q)>r+m.radius*.65)return true
    m.removeFromParent();return false
   })
  }else{
   paintDots=paintDots.filter(d=>d.structure!==surface.built||d[3]*n.x+d[4]*n.y+d[5]*n.z<.99||
    (d[0]-q.x)**2+(d[1]-q.y)**2+(d[2]-q.z)**2>(r+d[6]*.65)**2)
   drawPaint()
  }
  return
 }
 const angle=Math.random()*Math.PI*2
 if(b){
  if(b===rig){
   visorHit(color)
   if(b.stains?.length>=64)b.stains.shift().removeFromParent()
  }
  // Store the full inverse transform so nonuniform armour scales don't distort the paint.
  const stain=new T.Mesh(paintGeo,inkSet(color).stain)
  stain.position.copy(q).addScaledVector(n,.022)
  stain.quaternion.setFromUnitVectors(new V(0,0,1),n)
  stain.rotateZ(angle);stain.radius=Math.min(r,1.1)
  stain.scale.setScalar(stain.radius);stain.updateMatrix()
  stain.matrix.premultiply(surface.matrixWorld.clone().invert())
  stain.matrixAutoUpdate=false;surface.add(stain)
  ;(b.stains??=[]).push(stain)
 }else{
  const dot=[...q.toArray(),...n.toArray(),r,color]
  dot.structure=surface.built;dot.angle=angle
  paintDots.push(dot);drawPaint(paintDots.length-1)
 }
 sound(190,.09)
 for(let i=0;i<12;i++){
  const drop=new T.Mesh(ballGeo,inkSet(color).ball)
  drop.position.copy(q);drop.scale.setScalar(.03+Math.random()*.075)
  drop.vel=new V().randomDirection().multiplyScalar(4+Math.random()*3)
  drop.vel.addScaledVector(n,2+Math.abs(drop.vel.dot(n)))
  drop.life=.16+Math.random()*.22;drop.paintBall=true
  scene.add(drop);effects.push(drop)
 }
}
function paintStroke(){
 if(!sandbox||!mech||!paintMode)return
 const r=radii[brushSize],color=palette[pigment]
 if(brush===2){
  const h=aim(paintTargets())
  if(h)paintImpact(h,r,color,true)
  return
 }
 if(time<nextBall)return
 nextBall=time+.16;lastShot=time;sound(360,.07)
 const target=aim(paintTargets()),goal=target?.point||cam.position.clone().addScaledVector(dir(),2400)
 const origin=new V()
 if(outside&&(!target||target.distance>6)){
  poseDrivenRig()
  origin.copy(rig.limbs[1].arm.localToWorld(new V(0,-.75,rig.muzzle)))
 }else origin.copy(cam.position).add(new V(.48,-.38,0).applyQuaternion(cam.quaternion))
 launchPaint(origin,goal,r,color)
}
function launchPaint(origin,goal,r,color,painter=null){
 const ball=new T.Mesh(ballGeo,inkSet(color).ball)
 ball.paintBall=true;ball.painter=painter;ball.scale.setScalar(.12+r*.12)
 ball.position.copy(origin)
 const travel=goal.clone().sub(ball.position).normalize()
 const path=new T.Raycaster(ball.position,travel)
 let remaining=painter?160:3000
 ball.animate=dt=>{
  if(painter&&(!paintMode||!mech))return true
  if(painter&&sandboxFrozen)return false
  const distance=dt*(painter?36:86)
  path.ray.origin.copy(ball.position);path.far=distance
  const targets=[floor,...walls]
  for(const b of bots)if(b.heavy&&b!==painter){
   b.updateMatrixWorld(true);targets.push(...b.hitParts)
  }
  const playerStart=targets.length
  if(painter){
   poseDrivenRig();rig.updateMatrixWorld(true)
   for(const part of rig.children)part.traverseVisible(m=>{
    if(m.isMesh&&m.geometry!==paintGeo)targets.push(m)
   })
  }
  const hit=path.intersectObjects(targets,false)[0]
  if(hit){paintImpact(hit,r,color,false,painter&&targets.indexOf(hit.object)>=playerStart?rig:null);return true}
  ball.position.addScaledVector(travel,distance)
  remaining-=distance
  return remaining<=0||Math.max(Math.abs(ball.position.x),Math.abs(ball.position.z),ball.position.y)>1010
 }
 scene.add(ball);effects.push(ball)
}

let free=null,observerPilot
function enterFreecam(){
 stopField()
 const eye=new T.PerspectiveCamera(75,cam.aspect,.04,4000)
 eye.rotation.order='YXZ'
 eye.position.copy(cam.position)
 eye.quaternion.copy(cam.quaternion)
 const center=mech?rigCenter():p.clone().add(new V(0,1,0))
 const back=new V(Math.sin(yaw),.36,Math.cos(yaw)).normalize()
 const range=mech?13:5
 const block=new T.Raycaster(center,back,0,range).intersectObjects(walls,false)[0]
 eye.position.copy(center).addScaledVector(back,block?Math.max(.4,block.distance-.25):range)
 eye.lookAt(center)
 observerPilot??=buildRider(scene)
 const label=document.createElement('div')
 label.style.cssText='position:fixed;z-index:20;bottom:4%;left:50%;transform:translateX(-50%);color:white;background:#081429de;padding:12px 18px;border-left:4px solid #54ffff;text-align:center;line-height:1.6;width:max-content;max-width:90vw;pointer-events:none'
 document.body.append(label)
 free={eye,label,keys:{},speed:20,paused:true}
 fire=false;keys={};taps=0;stopBrush();releaseGrapple()
 $('hud').hidden=true;gun.visible=false
}
function leaveFreecam(){
 if(!free)return
 free.label.remove();free=null;keys={}
 observerPilot.visible=false
 $('hud').hidden=!live;gun.visible=!mount
 if(mech)rig.visible=chase
}
function flyCamera(dt){
 const {eye,keys:k,speed,label,paused}=free
 const motion=new V((+!!k.KeyD)-(+!!k.KeyA),0,(+!!k.KeyS)-(+!!k.KeyW)).applyQuaternion(eye.quaternion)
 motion.y+=Number(!!k.Space)-Number(!!(k.ControlLeft||k.ControlRight))
 const rate=speed*(k.ShiftLeft||k.ShiftRight?4:1)
 eye.position.addScaledVector(motion.normalize(),rate*dt)
 eye.position.clamp(new V(-1000,.12,-1000),new V(1000,1000,1000))
 if(eye.aspect!==cam.aspect){eye.aspect=cam.aspect;eye.updateProjectionMatrix()}
 gun.visible=false
 if(mech){poseDrivenRig();rig.visible=true}
 observerPilot.visible=!mech
 observerPilot.position.copy(p);observerPilot.position.y+=.88
 observerPilot.rotation.y=yaw+Math.PI
 const text='FREECAM  •  '+(paused?'PAUSED':slowMotion?'SLOW MOTION':'LIVE')+'  •  '+Math.round(rate)+' m/s  •  J '+(paused?'Play':'Pause')+'  •  H Hide  •  N Return  |  WASD Fly · Space / Ctrl Up / Down · Shift Boost · Wheel Speed'
 if(label.textContent!==text)label.textContent=text
 return eye
}

// Frontline systems
let liftOffset=0,rail=false,mags=[32,6,2,3],lean=0,surgeEnd=0,surgeReady=0,firstExit=true,core=0,coreEnd=0
const squad=[],stationSkins=[]
const orders=['Cut through the timber line.','Break the polar blockade.','Secure the orbital docks.','Clear the red basin.','Take back the freight district.','Breach the elevated city.','Destroy the caldera guard.','Sweep the ruined outpost.','Secure the crystal fields.','End the siege at midnight.']
const needsEvac=()=>[3,6,10].includes(stage())
let evac=null,radarAt=0
function resetFront(){
 alarmAt=0
 for(const u of squad)scene.remove(u)
 squad.length=0
 if(evac)scene.remove(evac)
 evac=null;liftOffset=0;rail=false;mags=[32,6,2,3];lean=surgeEnd=surgeReady=coreEnd=radarAt=0
 core=sandbox?100:0;lastShot=-10
 $('radio').textContent=$('gear').textContent=''
}
const arsenal=[],owned=new Set(),launchNames=['','BREAKER','SEEKER'],launchColors=[0,0xffad32,ice]
let launcher=0
function capacity(){return launcher===1?2:launcher===2?3:rail?6:32}
function nearArsenal(){
 return arsenal.find(o=>p.distanceTo(o.position)<3.6&&openPath(cam.position,o.position))
}
function placeArsenal(){
 while(arsenal.length)scene.remove(arsenal.pop())
 scene.updateMatrixWorld()
 const bounds=walls.map(w=>new T.Box3().setFromObject(w).expandByScalar(2))
 for(const [x,z,kind] of [[-11,-10,1],[11,-10,2],[42,-64,1],[-42,-64,2]]){
  const crate=new T.Group(),color=launchColors[kind]
  crate.kind=kind
  for(let i=0;i<48;i++){
   crate.position.copy(p).add(new V(x+Math.cos(i*2.4)*i*.55,.55,z+Math.sin(i*2.4)*i*.55))
   if(!bounds.some(b=>b.containsPoint(crate.position))&&arsenal.every(a=>a.position.distanceTo(crate.position)>6))break
  }
  box(crate,0,0,0,2.1,1,1.18,ink)
  box(crate,0,.48,0,2.22,.18,1.28,blue)
  box(crate,0,.34,0,2.18,.065,1.24,color,true)
  for(const side of [-1,1]){
   box(crate,side*.77,0,0,.13,1.16,1.32,color,true)
   box(crate,0,0,side*.61,.84,.14,.05,color,true)
   box(crate,-.22,-.13,side*.61,.17,.25,.05,color,true)
   box(crate,0,.12,side*.61,.28,.09,.05,color,true)
   box(crate,side*.18,1.47,0,.52,.1,.11,color,true).rotation.z=side*.6
  }
  scene.add(crate);arsenal.push(crate)
 }
}
const lockBox=document.createElement('div')
lockBox.style.cssText='position:absolute;transform:translate(-50%,-50%);border:2px solid #ff263d;box-shadow:0 0 6px #ff122477,inset 0 0 6px #ff122477;pointer-events:none'
lockBox.innerHTML='<span style="position:absolute;left:50%;transform:translateX(-50%);top:4px;background:#bf1027;color:white;font:bold 12px monospace;padding:3px 7px;letter-spacing:2px">LOCKED</span>'
lockBox.hidden=true
$('hud').append(lockBox)
let seekerLock=null,nextPing=0
function seekerTarget(){
 const heading=dir(),origin=cam.position
 let best=null,score=0
 for(const b of bots){
  if((!b.heavy&&!b.bandit)||b.disabled)continue
  const offset=b.position.clone().sub(origin),distance=offset.length()
  const dot=heading.dot(offset.normalize())
  // Include the Titan's torso even when the pilot aims below its center.
  const radius=b.scale.y*1.55
  if(dot<=score||distance>385||(dot<.995&&distance*Math.sqrt(Math.max(0,1-dot*dot))>radius))continue
  if(!openPath(origin,b.position))continue
  best=b;score=dot
 }
 return best
}
function updateSeeker(){
 const b=live&&(jet||launcher===2)&&!mech&&!mount&&!free&&!repair&&!finisher&&!boarding&&!leaving&&!rig?.ram?seekerTarget():null
 lockBox.hidden=!b
 if(!b){seekerLock=null;return}
 if(ac&&(b!==seekerLock||ac.currentTime>=nextPing)){
  const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain()
  o.frequency.value=1150
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.065,t+.006)
  g.gain.exponentialRampToValueAtTime(.0001,t+.095)
  o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.1)
  nextPing=t+.48
 }
 seekerLock=b
 cam.updateMatrixWorld()
 const center=b.position.clone().project(cam)
 const depth=-b.position.clone().applyMatrix4(cam.matrixWorldInverse).z
 const size=T.MathUtils.clamp(innerHeight*cam.projectionMatrix.elements[5]*(b.bandit?5.6:2.45*b.scale.y)/depth,84,Math.max(84,Math.min(innerHeight,innerWidth)-12))
 const clamp=(x,max)=>T.MathUtils.clamp(x,size/2+4,max-size/2-4)+'px'
 lockBox.style.left=clamp((1+center.x)*innerWidth/2,innerWidth)
 lockBox.style.top=clamp((1-center.y)*innerHeight/2,innerHeight)
 lockBox.style.width=lockBox.style.height=size+'px'
}
function fireRocket(kind){
 const attempt=chute
 const color=launchColors[kind],damage=kind===1?110:78
 cd=kind===1?1.12:.74
 if(!jet&&!sandbox&&!--ammo)reload=1.65
 sound(95,.32);gunshot(.82,.55,cd)
 const rocket=new T.Group(),heading=dir(),origin=cam.position.clone()
 const target=kind===2?seekerTarget():null
 rocket.position.copy(origin)
 box(rocket,0,0,0,.16,.16,.62,ink)
 box(rocket,0,0,-.36,.13,.13,.24,color,true)
 scene.add(rocket);effects.push(rocket)
 let age=0
 rocket.animate=dt=>{
  age+=dt
  if(age>5)return true
  if(target&&bots.includes(target))heading.lerp(target.position.clone().sub(rocket.position).normalize(),Math.min(1,dt*9)).normalize()
  const step=dt*(kind===1?110:target?.bandit?155:78),from=rocket.position.clone()
  scene.updateMatrixWorld()
  const impact=new T.Raycaster(from,heading,0,step).intersectObjects(fireTargets(),false)[0]
  rocket.position.copy(impact?.point||from.clone().addScaledVector(heading,step))
  rocket.lookAt(rocket.position.clone().add(heading))
  line(from,rocket.position,color,.055)
  if(!impact)return false
  const obj=impact.object,at=impact.point
  if(disableCockpit(obj))return true
  if(obj.unit&&catchEnemyShots(obj.unit,origin,1,damage))return true
  if(glass.includes(obj))breakPane(obj)
  if(obj.unit?.bandit)burst(at,0xff7620)
  else detonate(at,false)
  for(const b of [...bots]){
   const d=b.position.distanceTo(at)
   if(b!==obj.unit&&(d>=6||!openPath(from,b.position)))continue
   const power=b===obj.unit?damage:Math.ceil(damage*.5*(1-d/6))
   playerHit(b,b.heavy||b.bandit?power:Math.min(12,power),true,attempt);hit=.16
  }
  return true
 }
}
function detailRifle(g){
 if(launcher){
  g.clear()
  const c=launchColors[launcher]
  box(g,0,-.12,0,.2,.2,.54,ink)
  for(const x of launcher===1?[0]:[-.088,.088]){
   const w=launcher===1?.28:.16
   box(g,x,0,-.21,w,.24,.94,blue)
   for(const z of [-.65,-.44,.14,.23])box(g,x,0,z,w+.012,.26,.065,ink)
   box(g,x,.125,-.18,.035,.012,.56,c,true)
   box(g,x,0,.27,w*.8,.12,.02,c,true)
  }
  box(g,-.11,.16,-.15,.13,.12,.21,ink)
  box(g,-.11,.16,-.04,.095,.07,.012,c,true)
  return
 }
 const hue=rail?0xffaa32:ice
 const grip=box(g,-.02,-.17,-.04,.12,.26,.15,0x394451);grip.rotation.x=-.23
 box(g,-.12,-.14,-.18,.18,.16,.23,0x202c3a)
 box(g,-.24,-.24,.03,.16,.18,.59,0x394754).rotation.y=-.46
 for(let i=0;i<4;i++)box(g,-.112,-.055,-.26+i*.05,.074,.09,.037,0x111826)
 for(const x of [-.05,.05])box(g,x,.16,.1,.012,.085,.018,hue,true)
 box(g,0,.135,-.24,.018,.05,.019,hue,true)
 if(!rail)return
 for(const x of [-.075,.075]){
  box(g,x,0,-.48,.055,.155,.66,0x475469)
  box(g,x,.082,-.48,.02,.01,.62,hue,true)
 }
 for(let i=0;i<5;i++)box(g,0,.012,-.4-.075*i,.22,.17,.026,0x1d2636)
 box(g,0,.014,-.79,.23,.19,.095,0x222c3a)
}
function stationMaterial(id){
 if(stationSkins[id])return stationSkins[id]
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d'),hue=n=>'#'+n.toString(16).padStart(6,'0')
 g.fillStyle=hue(worlds[id][3]);g.fillRect(0,0,512,512)
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const x=i*128,y=j*170
  g.fillStyle='#08182680';g.fillRect(x,y,128,5);g.fillRect(x,y,4,171)
  g.fillStyle='#ffffff29';g.fillRect(x+4,y+5,124,3)
  for(const n of [13,116])g.fillRect(x+n,y+14,4,4)
  if((i+j)%3===0){
   g.fillStyle='#101c2c';g.fillRect(x+16,y+36,100,49)
   g.fillStyle='#394959';for(let n=0;n<5;n++)g.fillRect(x+20,y+39+9*n,92,4)
  }
 }
 g.fillStyle=hue(worlds[id][4]);g.fillRect(0,66,512,9)
 g.fillStyle='#eef6ffba';g.font='bold 72px monospace';g.fillText('D'+String(id+1).padStart(2,'0'),148,271)
 g.fillStyle='#101c29';g.fillRect(0,416,512,38)
 g.fillStyle='#ffae32';for(let i=0;i<16;i++){g.beginPath();g.moveTo(i*32,450);g.lineTo(i*32+16,420);g.lineTo(i*32+29,420);g.lineTo(i*32+13,450);g.fill()}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return stationSkins[id]=new T.MeshLambertMaterial({map})
}
function deploySquad(){
 for(const side of [-1,1]){
  const u=buildRider(scene)
  u.side=side;u.health=72;u.cool=.8;u.position.copy(p).add(new V(side*3,.9,-2))
  box(u,0,1.35,0,.17,.17,.17,ice,true).rotation.z=.785
  box(u,.24,.27,.43,.11,.13,.75,ink)
  u.pose.limbs[1].sleeve.rotation.x=-1.45
  squad.push(u)
 }
}
function squadTarget(q){
 let best=cam.position
 for(const u of squad)if(q.distanceTo(u.position)<q.distanceTo(best)&&openPath(q,u.position))best=u.position
 return best
}
function advanceSquad(dt){
 for(const u of [...squad]){
  if(u.health<=0){burst(u.position,ice);remove(squad,u);continue}
  const q=u.position
  const delta=p.clone().add(new V(u.side*4,0,-3).applyAxisAngle(new V(0,1,0),yaw)).sub(q)
  delta.y=0
  const speed=Math.min(19,delta.length()*2)
  const next=q.clone().addScaledVector(delta.normalize(),speed*dt)
  let deck=.9
  for(const w of walls)if(Math.abs(next.x-w.position.x)<w.scale.x/2+.36&&Math.abs(next.z-w.position.z)<w.scale.z/2+.36)deck=Math.max(deck,w.position.y+w.scale.y/2+.9)
  q.y+=T.MathUtils.clamp(deck-q.y,-dt*14,dt*14)
  if(q.y>=deck-.01){q.x=next.x;q.z=next.z}
  for(const l of u.pose.limbs)l.thigh.rotation.x=l.side*Math.sin(time*11)*Math.min(.68,speed*.08)
  u.cool-=dt
  if(u.cool>0)continue
  u.cool=.26
  const b=bots.filter(o=>!o.reactor&&o!==mount&&q.distanceTo(o.position)<38).sort((a,b)=>a.position.distanceTo(q)-b.position.distanceTo(q)).find(o=>openPath(q,o.position))
  if(!b)continue
  u.rotation.y=Math.atan2(b.position.x-q.x,b.position.z-q.z)
  u.cool=1.45
  const muzzle=u.localToWorld(new V(.24,.27,.8))
  line(muzzle,b.position,ice,.045)
  if(!b.counter)damageBot(b,1)
 }
}
function drawRadar(){
 const c=$('radar').getContext('2d')
 c.clearRect(0,0,280,280);c.save();c.translate(140,140)
 c.fillStyle='#04111bc9';c.strokeStyle='#91e9ff8c';c.lineWidth=2
 for(const r of [130,65]){
  c.beginPath();c.arc(0,0,r,0,Math.PI*2);if(r===130)c.fill();c.stroke()
 }
 c.fillStyle='#6eddef28';c.beginPath();c.moveTo(0,0);c.arc(0,0,130,-2.25,-.89);c.fill()
 function dot(q,color,r){
  const d=q.clone().sub(p);d.y=0;d.applyAxisAngle(new V(0,1,0),-yaw).multiplyScalar(1.65).clampLength(0,121)
  c.fillStyle=color;c.beginPath();c.arc(d.x,d.z,r,0,Math.PI*2);c.fill()
 }
 for(const crate of arsenal){
  const d=crate.position.clone().sub(p);d.y=0;d.applyAxisAngle(new V(0,1,0),-yaw).multiplyScalar(1.65).clampLength(0,114)
  c.save();c.translate(d.x,d.z)
  c.fillStyle='#061421';c.fillRect(-14,-10,28,21)
  c.strokeStyle=c.fillStyle=crate.kind===1?'#ffad32':'#54ffff';c.lineWidth=2.5
  c.strokeRect(-12,-8,24,17);c.fillRect(-5,-12,10,4)
  c.fillRect(-8,-2,17,3);c.fillRect(-5,1,4,4);c.fillRect(-3,-5,6,3)
  c.restore()
 }
 for(const b of bots)if(b.bandit){
  const pos=b.position.clone().sub(p);pos.y=0;pos.applyAxisAngle(new V(0,1,0),-yaw).multiplyScalar(1.65).clampLength(0,116)
  c.save();c.translate(pos.x,pos.z);c.rotate(yaw-Math.atan2(-b.heading.x,-b.heading.z))
  c.fillStyle='#ff485e';c.beginPath();c.moveTo(0,-13);c.lineTo(11,10);c.lineTo(0,5);c.lineTo(-11,10);c.fill();c.restore()
 }else dot(b.position,b.reactor?'#ffb73b':'#ff4d53',b.heavy?9:5)
 for(const u of squad)dot(u.position,'#51f5ff',5)
 for(const r of relays)dot(r.position,'#deff46',8)
 if(base&&!base.destroyed)dot(base.group.position,gold,11)
 if(evac)dot(evac.position,'#deff46',10)
 if(rig&&!mech)dot(rig.position,'#58f7ff',9)
 dot(p,'white',6);c.restore()
}
function updateFront(dt){
 if(!sandbox)advanceSquad(dt)
 if(time>=radarAt){radarAt=time+.075;drawRadar()}
 if(sandbox&&time>=coreEnd)core=100
 const secs=t=>Math.ceil(t-time)+'s'
 $('gear').textContent=mech?(rig.cast?rig.cast.type.name+' '+secs(coreEnd):'R • '+coreTypes[selected].name+' '+Math.floor(core)+'%'):(surgeEnd>time?'SURGE '+secs(surgeEnd):'C • SURGE '+(surgeReady>time?secs(surgeReady):'READY'))+'   /   U • '+(launcher?'GUN':rail?'RIFLE':'RAIL')+'   /   4 '+(owned.size?'LAUNCHER':'AT CRATE')
 const danger=bots.find(b=>b.cast&&!b.frozen&&b.cast.delay>0)||bots.find(b=>b.cast&&!b.frozen)
 $('radio').textContent=danger?'⚠ '+kits[danger.weaponId].name+' • '+danger.cast.type.name+' • '+(danger.cast.delay>0?danger.cast.type.counter: 'ACTIVE'):!sandbox&&time<4?'KESTREL  /  '+orders[mission()].toUpperCase():''
}
function finishObjective(dt){
 if(levelIndex===99){
  if(!base)createBase()
  if(!base.destroyed)return false
 }
 if(!needsEvac()){completeSector();return true}
 if(!evac){
  evac=new T.Group();scene.add(evac)
  evac.position.copy(sectorOrigin).add(new V(0,.1,60))
  const ship=new T.Group();evac.add(ship);evac.ship=ship;evac.arrival=0;evac.hold=0
  box(ship,0,0,0,4,2.3,9,0x33475b)
  box(ship,0,.1,-4.6,3.6,1.5,2,0x142535).rotation.x=.24
  box(ship,0,0,0,13,.6,3,0x536473)
  for(const x of [-5,5]){
   box(ship,x,0,0,2,2,5,ink)
   box(ship,x,-1,0,1.65,.13,3.8,ice,true)
   box(ship,x,1,1.7,.25,2.5,2,0xff8133).rotation.x=.35
  }
  const ring=new T.Mesh(relayRing,relayMat);ring.rotation.x=-Math.PI/2;evac.add(ring)
  box(evac,0,6,0,.14,12,.14,gold,true);sound(330,.5)
 }
 evac.arrival+=dt
 const drift=1-T.MathUtils.smoothstep(evac.arrival,0,3)
 evac.ship.position.set(drift*55,14+drift*24+Math.sin(time*2)*.4,0)
 const d=evac.position.clone().sub(p)
 d.y=0
 const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round((Math.atan2(-d.x,-d.z)-yaw)*4/Math.PI)%8+8)%8]
 if(d.length()<5&&drift===0)evac.hold+=dt
 else evac.hold=0
 $('task').textContent='EXTRACT '+arrow+' '+Math.ceil(d.length())+'m • '+(drift?'DROPSHIP INBOUND':evac.hold?'BOARDING '+Math.floor(evac.hold*50)+'%':'HOLD THE LIME RING')
 if(evac.hold>=2){completeSector();return true}
 return false
}

// Both factions use the same core timings and targeting rules.
const coreTypes=[
 ['Barrage','Three blasts at the marked point','LEAVE THE MARK',3,.45,100],
 ['Swarm','Tracking burst of 16 rounds','TAKE COVER',16,.14,70],
 ['Citadel','Rebuild shields and cut damage by 75%','WAIT OUT ARMOR',6,1,80],
 ['Blackout','Shock and disable nearby weapons','BACK AWAY',1,1,26],
 ['Crosscut','Three close-range blade sweeps','DASH AWAY',3,.32,16],
 ['Skewer','Piercing rail strike through enemies','SIDESTEP',1,.75,150],
 ['Aftershock','Expanding ground shockwaves','JUMP',3,.75,33],
 ['Ghost','Phase through damage for four seconds','HOLD FIRE',8,.5,80],
 ['Bloodlink','Drain nearby armor to repair hull','BREAK CONTACT',8,.45,32],
 ['Thunderhead','Lightning strikes up to five targets','KEEP MOVING',4,.7,60],
 ['Daybreak','Steer a sustained cutting beam','STRAFE',20,.15,110]
].map(([name,info,counter,pulses,interval,range])=>({name,info,counter,pulses,interval,range}))
const coreBand=new T.RingGeometry(.94,1,48)
function coreRing(point,color,radius){
 const m=box(scene,...point.toArray(),radius,radius,1,color,true)
 m.geometry=coreBand;m.rotation.x=-Math.PI/2;m.life=.15;effects.push(m)
 return m
}
function stopCore(owner){
 if(!owner)return
 owner.cast=null
 if(owner===rig)coreEnd=0
}
function coreArmor(owner,amount){
 if(!owner.cast||owner.cast.delay>0||owner.frozen)return amount
 if(owner.cast.id===7)return 0
 return owner.cast.id===2?Math.ceil(amount*.25):amount
}
function coreOrigin(owner){return owner===rig?rigCenter():owner.position.clone()}
function coreTargets(owner){
 if(owner===rig)return bots.filter(b=>!b.reactor).map(b=>({body:b,pos:b.position}))
 const list=[]
 if(!mech)list.push({body:null,pos:p.clone().add(new V(0,slide>0?.6:1,0))})
 if(rig&&!rig.drop&&!rig.ram&&!rig.reactor)list.push({body:rig,pos:rigCenter()})
 return list
}
function startCore(owner,id,target){
 const player=owner===rig,type=coreTypes[id]
 const from=coreOrigin(owner)
 const goal=player?(aim(fireTargets())?.point||cam.position.clone().addScaledVector(dir(),type.range)):target.clone()
 const axis=goal.clone().sub(from).normalize()
 const delay=player?(id===0?.45:0):1.45
 const point=from.clone().addScaledVector(axis,Math.min(type.range,goal.distanceTo(from)))
 owner.cast={type,id,axis,point,delay,age:0,n:0,glow:0,color:kits[id].color}
 if(player){core=0;coreEnd=time+delay+type.pulses*type.interval}
 else{
  owner.coreWait=18+id%5;owner.lock=null;owner.timer=2
  owner.rotation.y=Math.atan2(axis.x,axis.z)
 }
 sound(player?760:395,.42)
}
function updateCores(dt){
 if(paintMode)return
 for(const b of [...bots,rig]){
  if(!b||b.reactor||b.frozen||b.stun>time||b===mount||b.ram)continue
  const player=b===rig
  if(player?!mech:!b.heavy||!bots.includes(b))continue
  if(!b.cast&&!player&&!b.counter){
   b.coreWait-=dt
   if(b.coreWait<=0){
    const limit=coreTypes[b.weaponId].range
    const target=coreTargets(b).find(t=>t.pos.distanceTo(b.position)<=limit&&openPath(b.position,t.pos))
    if(target)startCore(b,b.weaponId,target.pos)
   }
  }
  const f=b.cast
  if(!f)continue
  const from=coreOrigin(b)
  f.glow-=dt
  if(f.glow<=0){
   f.glow=.1
   const base=from.clone();base.y-=4.73
   coreRing(base,f.color,3.4+.32*Math.sin(time*12))
   if(f.id===0){
    const marker=f.point.clone();marker.y=.11
    coreRing(marker,f.color,8)
    line(marker,f.point.clone().add(new V(0,7,0)),f.color,.09).life=.13
   }
   if(f.delay>0&&!player){
    line(from,f.point,red,.055).life=.12
    if([3,4,6,8].includes(f.id))coreRing(base,red,f.type.range)
   }
   if(f.id===2||f.id===7)for(let h=0;h<3;h++)coreRing(base.clone().add(new V(0,(time*6+h*3)%9,0)),f.color,3.5)
  }
  if(f.delay>0){f.delay-=dt;continue}
  if(f.n<f.type.pulses&&f.age>=f.n*f.type.interval){
   corePulse(b,f,from,player);f.n++
  }
  f.age+=dt
  if(f.age>=f.type.pulses*f.type.interval)stopCore(b)
 }
}
function corePulse(owner,f,from,player){
 const {id,color,type}=f
 const targets=coreTargets(owner).filter(t=>t.pos.distanceTo(from)<=type.range+1&&openPath(from,t.pos))
 targets.sort((a,b)=>a.pos.distanceToSquared(from)-b.pos.distanceToSquared(from))
 function strike(t,damage){
  if(player)damageBot(t.body,damage)
  else if(t.body)damageRig(Math.ceil(damage*.42))
  else{hp=Math.max(0,hp-Math.ceil(damage*.24));hurt=.3}
 }
 function beam(end,width=.13,duration=.16){
  const muzzle=from.clone().add(new V(0,.58,0))
  line(muzzle,end,color,width).life=duration
 }
 if(!f.n)sound(105+id*12,.32)
 if(id===0){
  const q=f.point.clone();q.x+=(f.n-1)*1.6
  line(q.clone().add(new V(0,42,0)),q,color,.4).life=.25
  detonate(q,false)
  for(const t of targets)if(t.pos.distanceTo(q)<8)strike(t,38)
 }else if(id===1){
  const t=targets[0]
  if(!t)return
  beam(t.pos,.085,.09)
  if(player)strike(t,7)
  else{
   const shot=box(scene,...from.toArray(),.18,.18,.6,color,true)
   shot.lookAt(t.pos);shot.vel=t.pos.clone().sub(from).normalize().multiplyScalar(39)
   shot.life=2;shot.bolt=shot.titanShell=true;shot.damage=4;effects.push(shot)
  }
 }else if(id===2){
  owner.shield=Math.min(50,owner.shield+18)
  if(!player)owner.guard.scale.x=owner.shield/25
 }else if(id===3){
  for(const t of targets){
   beam(t.pos,.28,.5);strike(t,42)
   if(player){cancelCounter(t.body);stopCore(t.body);t.body.stun=time+4;t.body.lock=null}
   else{cd=Math.max(cd,1.75);notice='WEAPONS DISABLED';noticeTime=1.75;stopCore(rig)}
  }
 }else if(id===4){
  const axis=player?dir():f.axis
  const side=new V(-axis.z,0,axis.x).normalize().multiplyScalar(6)
  const q=from.clone().addScaledVector(axis,9)
  const up=f.n%2?3:-3
  line(q.clone().add(side).add(new V(0,up,0)),q.clone().sub(side).add(new V(0,-up,0)),color,.42).life=.26
  for(const t of targets)if(t.pos.clone().sub(from).normalize().dot(axis)>.35)strike(t,48)
 }else if(id===5||id===10){
  const start=player?cam.position:from
  if(id===10&&!player&&targets.length)f.axis.lerp(targets[0].pos.clone().sub(from).normalize(),.12).normalize()
  const axis=player?dir():f.axis
  const ray=new T.Raycaster(start,axis,0,type.range)
  const end=ray.intersectObjects([...walls,...glass,floor],false)[0]?.point||start.clone().addScaledVector(axis,type.range)
  beam(end,id===5?.48:.29,id===5?.46:.17)
  for(const t of targets){
   const along=t.pos.clone().sub(start).dot(axis)
   if(along>0&&along<=start.distanceTo(end)+1&&ray.ray.distanceToPoint(t.pos)<(t.body&&(t.body.heavy||t.body===rig)?3.3:1.4)){
    strike(t,id===5?145:8)
    if(id===10)break
   }
  }
 }else if(id===6){
  const wave=coreRing(from,color,1)
  wave.position.y-=owner.boss?6.66:4.72
  wave.coreWave=true;wave.enemyWave=!player
  const struck=new Set()
  let radius=1
  wave.animate=dt=>{
   if(!player&&(!bots.includes(owner)||owner.reactor))return true
   radius+=dt*46;wave.scale.set(radius,radius,1)
   for(const t of coreTargets(owner)){
    const dist=Math.hypot(t.pos.x-from.x,t.pos.z-from.z)
    if(dist>radius||struck.has(t.body))continue
    struck.add(t.body)
    const feet=t.body===null?p.y:t.pos.y-(t.body.heavy||t.body===rig?4.85:1)
    if(Math.abs(feet-wave.position.y)<1.7&&openPath(from,t.pos))strike(t,36)
   }
   return radius>=type.range
  }
 }else if(id===7){
  burst(from,color)
 }else if(id===8){
  for(const t of targets.slice(0,2)){
   beam(t.pos,.19,.34);strike(t,10)
   if(player)rig.armor=hp=Math.min(400,hp+6)
   else owner.hp=Math.min(owner.maxHP,owner.hp+6)
   if(!player)owner.bar.scale.x=2*owner.hp/owner.maxHP
  }
 }else if(id===9){
  for(const t of targets.slice(0,5)){
   const q=t.pos.clone()
   if(!player)q.copy(f.previous?.get(t.body)||f.point)
   const apex=q.clone().add(new V(4,16,-3))
   line(apex,q,color,.25).life=.23
   line(apex.clone().add(new V(-6,18,5)),apex,color,.18).life=.23
   burst(q,color)
   if(q.distanceTo(t.pos)<4)strike(t,24)
  }
  if(!player)f.previous=new Map(targets.map(t=>[t.body,t.pos.clone()]))
 }
}
refreshHangar()
fillLevels(stage()-1)
requestAnimationFrame(frame)
