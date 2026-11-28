const loadThree = async () => {
  const sources = [
    'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
    'https://unpkg.com/three@0.160.0/build/three.module.js',
    'https://esm.sh/three@0.160.0'
  ];
  let lastError;
  for (const source of sources) {
    try { return await import(source); }
    catch (error) { lastError = error; console.warn('Kairos: Three.js source failed:', source, error); }
  }
  throw new Error('Could not load the 3D engine from the available CDNs. Check network access to jsDelivr, unpkg and esm.sh. ' + (lastError?.message || ''));
};

async function init(){
  const game = document.getElementById('aevum-spiritual-game');
  if (!game || game.dataset.cathedral3d === 'ready') return false;
  const sceneHost = game.querySelector('.aevum-scene');
  if (!sceneHost) throw new Error('The Heaven scene container was not found.');
  const THREE = await loadThree();

  sceneHost.innerHTML = '<canvas class="aevum-three-canvas" aria-label="Explore the cathedral in first person"></canvas><div class="cathedral-vignette"></div><div class="cathedral-crosshair">＋</div><div class="cathedral-start"><div class="cathedral-start-card"><span>✦ &nbsp; KAIROS · FOR HEAVEN</span><h2>Enter the sanctuary.</h2><p>Walk slowly. Look around. Find a quiet place to pray.</p><button type="button" data-cathedral-start>ENTER CATHEDRAL</button><small>W A S D to walk · Mouse to look · E to interact · Esc to pause</small></div></div><div class="cathedral-dock"><span>VISIT A PLACE</span><button data-cathedral-zone="altar">✝ Altar</button><button data-cathedral-zone="rosary">✧ Marian Chapel</button><button data-cathedral-zone="bible">▤ Scripture</button><button data-cathedral-zone="journal">✎ Reflection</button><button data-cathedral-zone="confession">☼ Reconciliation</button><button data-cathedral-zone="calendar">◷ Church year</button><button data-cathedral-zone="mass">✝ Holy Mass</button><button data-cathedral-zone="prayer">☼ Prayer</button></div><div class="cathedral-mobile-pad"><button data-cat-move="forward">↑</button><button data-cat-move="left">←</button><button data-cat-move="back">↓</button><button data-cat-move="right">→</button></div><div class="cathedral-status">THE NAVE <span>·</span> A PLACE OF STILLNESS</div>';

  game.querySelectorAll('.aevum-zones,.aevum-player,.aevum-minimap,.aevum-hint').forEach(el => el.style.display='none');
  const canvas=sceneHost.querySelector('canvas');
  canvas.tabIndex=0;
  let renderer;
  try { renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false}); }
  catch (error) { throw new Error('This browser or device could not create a WebGL graphics context. Enable hardware acceleration or try a current Chrome/Edge browser. ' + (error?.message || '')); }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));
  renderer.setSize(sceneHost.clientWidth,sceneHost.clientHeight,false);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.15;

  const world=new THREE.Scene();
  world.background=new THREE.Color(0x100d0a);
  world.fog=new THREE.FogExp2(0x17130f,0.012);
  const camera=new THREE.PerspectiveCamera(72,sceneHost.clientWidth/sceneHost.clientHeight,0.1,110);
  camera.position.set(0,1.68,13);
  let yaw=0,pitch=0,locked=false,started=false;
  const clock=new THREE.Clock(),keys={},raycaster=new THREE.Raycaster();
  const clickable=[];
  const mats={
    stone:new THREE.MeshStandardMaterial({color:0x8c7962,roughness:.92}),
    darkStone:new THREE.MeshStandardMaterial({color:0x40372e,roughness:.95}),
    floor:new THREE.MeshStandardMaterial({color:0x756653,roughness:.8}),
    wood:new THREE.MeshStandardMaterial({color:0x402717,roughness:.72}),
    woodLight:new THREE.MeshStandardMaterial({color:0x76502e,roughness:.68}),
    gold:new THREE.MeshStandardMaterial({color:0xb38b4c,metalness:.55,roughness:.35}),
    ivory:new THREE.MeshStandardMaterial({color:0xe6d5b4,roughness:.65}),
    glassRed:new THREE.MeshStandardMaterial({color:0x8f3434,emissive:0x4c1111,emissiveIntensity:.6,roughness:.3}),
    glassBlue:new THREE.MeshStandardMaterial({color:0x284e83,emissive:0x142f5e,emissiveIntensity:.65,roughness:.3}),
    glassAmber:new THREE.MeshStandardMaterial({color:0xb47b36,emissive:0x754315,emissiveIntensity:.55,roughness:.3}),
    glow:new THREE.MeshBasicMaterial({color:0xffd58a})
  };
  const add=(geo,mat,x,y,z,parent=world)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
  const box=(w,h,d,mat,x,y,z,parent=world)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const cylinder=(rt,rb,h,mat,x,y,z,parent=world,segments=12)=>add(new THREE.CylinderGeometry(rt,rb,h,segments),mat,x,y,z,parent);
  const ambient=new THREE.HemisphereLight(0xd7d0c2,0x302015,1.0);world.add(ambient);
  const sun=new THREE.DirectionalLight(0xffd9a0,2.15);sun.position.set(-8,15,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);world.add(sun);
  const altarLight=new THREE.PointLight(0xffc77a,38,22,2);altarLight.position.set(0,3.5,-21);world.add(altarLight);

  // Long nave, side aisles and a raised sanctuary.
  box(15,.45,52,mats.floor,0,-.25,-8);
  box(15,.35,52,mats.darkStone,0,-.62,-8);
  box(.55,8,52,mats.stone,-7.5,3.8,-8);
  box(.55,8,52,mats.stone,7.5,3.8,-8);
  box(15,.5,1,mats.stone,0,7.7,-8);
  for(let side of [-1,1]){
    for(let z=13;z>=-30;z-=7){
      const x=side*6.3;
      box(.8,7.4,.9,mats.darkStone,x,3.65,z);
      box(1.05,.34,1.12,mats.gold,x,6.85,z);
      box(1.25,.3,1.3,mats.stone,x,7.08,z);
      // side chapel bays and tall stained-glass panels
      const winMat=[mats.glassBlue,mats.glassRed,mats.glassAmber][Math.abs(Math.round(z/7))%3];
      const win=box(.08,3.0,1.7,winMat,side*7.18,4.6,z-3.35);
      win.material=winMat;
      box(.12,3.2,.12,mats.gold,side*7.1,4.6,z-4.2);
      box(.12,3.2,.12,mats.gold,side*7.1,4.6,z-2.5);
      box(.12,.12,1.8,mats.gold,side*7.1,4.6,z-3.35);
      const beam=new THREE.PointLight(winMat.color,3.5,12,2);beam.position.set(side*5.8,4.4,z-3.35);world.add(beam);
    }
  }
  // Repeating pointed arches: curved rib pairs across the nave.
  for(let z=14;z>=-28;z-=7){
    for(let side of [-1,1]){
      const curve=new THREE.CatmullRomCurve3([
        new THREE.Vector3(side*7,7.25,z),
        new THREE.Vector3(side*5.3,8.2,z),
        new THREE.Vector3(side*2.6,9.1,z),
        new THREE.Vector3(0,10.2,z)
      ]);
      const rib=add(new THREE.TubeGeometry(curve,28,.13,8,false),mats.ivory,0,0,0);
      const rib2=add(new THREE.TubeGeometry(curve,28,.07,7,false),mats.gold,0,0,0);
    }
    box(15,.16,.2,mats.darkStone,0,7.8,z);
  }
  // A continuous barrel-vault ceiling above the nave, with a raised crown.
  {
    const verts=[],indices=[],nx=36,nz=100;
    for(let iz=0;iz<=nz;iz++){
      const z=17-(iz/nz)*52;
      for(let ix=0;ix<=nx;ix++){
        const x=-7.45+(ix/nx)*14.9;
        const y=7.55+2.45*(1-Math.pow(x/7.45,2));
        verts.push(x,y,z);
      }
    }
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
      const a=iz*(nx+1)+ix,b=a+1,c=a+(nx+1),d=c+1;
      indices.push(a,c,b,b,c,d);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const ceiling=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x514638,roughness:.96,side:THREE.DoubleSide}));
    ceiling.receiveShadow=true;world.add(ceiling);
  }
  // Far apse and sanctuary.
  box(15,7,.5,mats.stone,0,3.5,-34);
  box(12,.45,8,mats.woodLight,0,.02,-25);
  box(8,.28,4,mats.gold,0,.38,-26);
  box(4,.6,1.2,mats.ivory,0,.83,-27);
  box(3.2,.15,.25,mats.gold,0,1.2,-27);
  // Altar canopy, reredos and cross.
  box(5,.28,.7,mats.woodLight,0,2.0,-29);
  box(.22,4,.22,mats.gold,0,4.0,-29.3);
  box(1.9,.22,.22,mats.gold,0,4.8,-29.3);
  for(let x of [-2.5,2.5]){cylinder(.12,.17,4,mats.gold,x,3.9,-29,world,16);cylinder(.22,.22,.18,mats.gold,x,1.95,-29,world,16);}
  // Candles with animated flame lights.
  const flames=[];
  for(let x of [-1.7,-.85,.85,1.7]){
    cylinder(.09,.1,.8,mats.ivory,x,2.5,-27.9);
    const flame=add(new THREE.SphereGeometry(.075,10,8),new THREE.MeshBasicMaterial({color:0xffc36b}),x,2.95,-27.9);
    const light=new THREE.PointLight(0xffb95f,3.5,5,2);light.position.set(x,3,-27.8);world.add(light);flames.push(light);
  }
  // Cross silhouette above the sanctuary.
  box(.2,2.6,.16,mats.gold,0,6.1,-32);
  box(1.35,.2,.16,mats.gold,0,6.65,-32);
  // Rows of detailed pews, kept clear down the centre aisle.
  for(let z=8;z>=-14;z-=3.1){
    for(let side of [-1,1]){
      const x=side*2.55;
      box(3.0,.22,.62,mats.woodLight,x,.9,z);
      box(3.0,.22,.35,mats.wood,x,1.28,z+.12);
      box(.16,1.25,.48,mats.wood,x- side*1.36, .48,z);
      box(.16,1.25,.48,mats.wood,x+ side*1.36, .48,z);
      box(.18,.45,.75,mats.gold,x- side*1.36,.25,z);
      box(.18,.45,.75,mats.gold,x+ side*1.36,.25,z);
      box(.12,.4,.16,mats.wood,x- side*1.36,1.0,z-.28);
      box(.12,.4,.16,mats.wood,x+ side*1.36,1.0,z-.28);
    }
  }
  // Entry doors and rear gallery.
  box(4.8,5,.45,mats.wood,0,2.5,17);
  box(4.9,.2,.55,mats.gold,0,5.1,17);
  for(let x of [-2.4,2.4])box(.18,5,.6,mats.gold,x,2.5,17);
  // Marian chapel on left, Scripture lectern on right, reflection alcove.
  const mary=cylinder(.2,.28,1.8,mats.ivory,-5.4,1,-17);
  const maryBody=add(new THREE.SphereGeometry(.48,18,16),new THREE.MeshStandardMaterial({color:0x536b7b,roughness:.7}),-5.4,2.25,-17);
  const maryHead=add(new THREE.SphereGeometry(.2,16,12),mats.ivory,-5.4,2.9,-17);
  const maryHalo=add(new THREE.TorusGeometry(.36,.035,8,36),mats.gold,-5.4,3.0,-17);maryHalo.rotation.y=Math.PI/2;
  // Lectern and open Bible.
  const lectern=box(.95,.18,.75,mats.woodLight,5.25,1.2,-17);
  box(.18,1.15,.18,mats.wood,5.25,.62,-17);
  box(.7,.12,.55,mats.wood,5.25,.08,-17);
  const bible=box(.68,.1,.5,mats.ivory,5.25,1.34,-17);bible.rotation.x=-.18;
  box(.025,.12,.48,mats.gold,5.25,1.39,-17);
  // Confessional and writing desk.
  box(1.9,2.8,.8,mats.wood,-5.2,1.4,-5);
  box(1.2,1.5,.1,mats.darkStone,-5.2,1.8,-4.56);
  box(1.95,.14,.88,mats.gold,-5.2,2.85,-5);
  box(1.25,.14,.8,mats.woodLight,5.1,1.0,-5);
  box(.14,1.0,.14,mats.wood,4.55,.5,-5);
  box(.14,1.0,.14,mats.wood,5.65,.5,-5);
  box(.85,.1,.6,mats.ivory,5.1,1.1,-5);
  // Floating devotional interaction markers.
  const hotspot=(id,label,x,y,z,color=0xe4c27d)=>{
    const group=new THREE.Group();group.position.set(x,y,z);world.add(group);
    const halo=add(new THREE.TorusGeometry(.42,.025,8,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.85}),0,0,0,group);
    const orb=add(new THREE.SphereGeometry(.13,16,12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95}),0,0,0,group);
    const pick=add(new THREE.SphereGeometry(.75,12,10),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),0,0,0,group);
    pick.userData={zone:id,label};clickable.push(pick);
    return group;
  };
  const points=[
    ['altar','The Altar',0,2.1,-27,0xffd58a],
    ['rosary','Marian Chapel',-5.4,3.5,-17,0xf0c9a0],
    ['bible','Scripture Lectern',5.25,2.0,-17,0xb8d5ff],
    ['confession','Reconciliation',-5.2,3.3,-5,0xd9c5a1],
    ['journal','Reflection Desk',5.1,1.8,-5,0xe4c27d],
    ['calendar','The Church Year',0,2.2,8,0xb5d2a7],
    ['mass','The Nave',0,1.6,0,0xe4c27d],
    ['prayer','Quiet Prayer',0,1.6,-22,0xffd58a]
  ];
  points.forEach(p=>hotspot(...p));
  // Floating dust in warm shafts of light.
  const dustGeo=new THREE.BufferGeometry(),dustCount=360,dustPos=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){dustPos[i*3]=(Math.random()-.5)*13;dustPos[i*3+1]=Math.random()*9;dustPos[i*3+2]=-30+Math.random()*47;}
  dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xf2d7a4,size:.035,transparent:true,opacity:.48}));world.add(dust);

  const start=game.querySelector('.cathedral-start');
  const interact=id=>{if(window.AevumSpiritualWalk)window.AevumSpiritualWalk.interact(id);};
  const startWalk=()=>{started=true;start.classList.add('is-hidden');canvas.focus();};
  game.querySelector('[data-cathedral-start]').addEventListener('click',()=>{startWalk();if(innerWidth>760)canvas.requestPointerLock?.();});
  canvas.addEventListener('click',()=>{if(started&&innerWidth>760&&!locked)canvas.requestPointerLock?.();});
  document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;});
  document.addEventListener('mousemove',e=>{if(!locked||!started)return;yaw-=e.movementX*.0022;pitch=Math.max(-1.15,Math.min(1.15,pitch-e.movementY*.0018));});
  document.addEventListener('keydown',e=>{if(game.hidden)return;if(e.key==='Escape'&&started){started=false;start.classList.remove('is-hidden');return;}if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow'))keys[e.key.toLowerCase()]=true;}if(e.key.toLowerCase()==='e'&&started){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hit=raycaster.intersectObjects(clickable)[0];if(hit&&hit.distance<5.5)interact(hit.object.userData.zone);else{let nearest=null,dist=6;for(const p of points){const d=camera.position.distanceTo(new THREE.Vector3(p[2],p[3],p[4]));if(d<dist){dist=d;nearest=p[0];}}if(nearest)interact(nearest);}}});
  document.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
  let touchStart=null;
  canvas.addEventListener('touchstart',e=>{if(e.touches.length){touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};}},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(!started||!touchStart||!e.touches.length)return;const t=e.touches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;yaw-=dx*.004;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.003));touchStart={x:t.clientX,y:t.clientY};},{passive:true});
  canvas.addEventListener('touchend',()=>touchStart=null);
  game.querySelectorAll('[data-cathedral-zone]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.cathedralZone;const map={altar:[0,1.68,-25],rosary:[-3.8,1.68,-14],bible:[3.7,1.68,-14],journal:[3.6,1.68,-3],confession:[-3.6,1.68,-3],calendar:[0,1.68,5]};const pos=map[id];if(pos){camera.position.set(...pos);yaw=id==='altar'?0:id==='rosary'?-Math.PI/2:id==='bible'?Math.PI/2:0;pitch=0;}interact(id);}));
  game.querySelectorAll('[data-cat-move]').forEach(b=>{const k={forward:'w',back:'s',left:'a',right:'d'}[b.dataset.catMove];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});

  function resize(){const w=sceneHost.clientWidth,h=sceneHost.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(sceneHost);
  const forward=new THREE.Vector3(),right=new THREE.Vector3(),move=new THREE.Vector3();
  function animate(){
    requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),.04);
    if(started&&!game.hidden){
      camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
      forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));move.set(0,0,0);
      if(keys.w||keys.arrowup)move.add(forward);if(keys.s||keys.arrowdown)move.sub(forward);if(keys.d||keys.arrowright)move.add(right);if(keys.a||keys.arrowleft)move.sub(right);
      if(move.lengthSq()){move.normalize().multiplyScalar(dt*4.2);camera.position.add(move);}
      camera.position.x=THREE.MathUtils.clamp(camera.position.x,-6.5,6.5);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-31.5,15.5);camera.position.y=1.68;
      flames.forEach((l,i)=>l.intensity=3.2+Math.sin(clock.elapsedTime*5+i*1.7)*.55);
      dust.rotation.y=clock.elapsedTime*.012;
    }
    renderer.render(world,camera);
  }
  animate();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)Object.keys(keys).forEach(k=>keys[k]=false);});
  game.dataset.cathedral3d = 'ready';
  return true;
}

await init();
