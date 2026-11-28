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

  sceneHost.innerHTML = '<canvas class="aevum-three-canvas" aria-label="Explore the cathedral in first person"></canvas><div class="cathedral-vignette"></div><div class="cathedral-crosshair">＋</div><div class="cathedral-start"><div class="cathedral-start-card"><span>✦ &nbsp; KAIROS · FOR HEAVEN</span><h2>Enter the sanctuary.</h2><p>Walk slowly. Look around. Find a quiet place to pray.</p><button type="button" data-cathedral-start>ENTER CATHEDRAL</button><button type="button" class="cathedral-start-home" data-cathedral-home>← RETURN TO KAIROS HOME</button><small>W A S D to walk · Mouse to look · E to interact · Esc to pause</small></div></div><button type="button" class="cathedral-home" data-cathedral-home aria-label="Return to Kairos Home">⌂ <span>HOME</span></button><div class="cathedral-dock"><span>VISIT A PLACE</span><button data-cathedral-zone="altar">✝ Altar</button><button data-cathedral-zone="rosary">✧ Marian Chapel</button><button data-cathedral-zone="bible">▤ Scripture</button><button data-cathedral-zone="journal">✎ Reflection</button><button data-cathedral-zone="confession">☼ Reconciliation</button><button data-cathedral-zone="calendar">◷ Church year</button><button data-cathedral-zone="mass">✝ Holy Mass</button><button data-cathedral-zone="prayer">☼ Prayer</button></div><div class="cathedral-mobile-pad"><button data-cat-move="forward">↑</button><button data-cat-move="left">←</button><button data-cat-move="back">↓</button><button data-cat-move="right">→</button></div><div class="cathedral-status">THE NAVE <span>·</span> A PLACE OF STILLNESS</div>';

  game.querySelectorAll('.aevum-zones,.aevum-player,.aevum-minimap,.aevum-hint').forEach(el => el.style.display='none');
  const canvas=sceneHost.querySelector('canvas');
  canvas.tabIndex=0;
  let renderer;
  try { renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'}); }
  catch (error) { throw new Error('This browser or device could not create a WebGL graphics context. Enable hardware acceleration or try a current Chrome/Edge browser. ' + (error?.message || '')); }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.3));
  renderer.setSize(sceneHost.clientWidth,sceneHost.clientHeight,false);
  renderer.shadowMap.enabled=false;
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
  const add=(geo,mat,x,y,z,parent=world)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;};
  const box=(w,h,d,mat,x,y,z,parent=world)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const cylinder=(rt,rb,h,mat,x,y,z,parent=world,segments=12)=>add(new THREE.CylinderGeometry(rt,rb,h,segments),mat,x,y,z,parent);
  const ambient=new THREE.HemisphereLight(0xd7d0c2,0x302015,1.0);world.add(ambient);
  const sun=new THREE.DirectionalLight(0xffd9a0,2.15);sun.position.set(-8,15,5);sun.castShadow=false;world.add(sun);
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
    const verts=[],indices=[],uvs=[],nx=36,nz=100;
    for(let iz=0;iz<=nz;iz++){
      const z=17-(iz/nz)*52;
      for(let ix=0;ix<=nx;ix++){
        const x=-7.45+(ix/nx)*14.9;
        const y=7.55+2.45*(1-Math.pow(x/7.45,2));
        verts.push(x,y,z);uvs.push(ix/nx,iz/nz);
      }
    }
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
      const a=iz*(nx+1)+ix,b=a+1,c=a+(nx+1),d=c+1;
      indices.push(a,c,b,b,c,d);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    const ceilingMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.96,side:THREE.DoubleSide});
    const ceiling=new THREE.Mesh(geo,ceilingMat);ceiling.receiveShadow=false;world.add(ceiling);
    // Complete biblical fresco cycle across the barrel vault: Gaudenzio Ferrari, 1513.
    const vaultFrescoLoader=new THREE.TextureLoader();vaultFrescoLoader.setCrossOrigin('anonymous');
    vaultFrescoLoader.load('https://upload.wikimedia.org/wikipedia/commons/thumb/6/6750e740f89cc3d12982d1d6adff10ce/GaudenzioFerrari_StorieCristo_Varallo2.jpg/960px-GaudenzioFerrari_StorieCristo_Varallo2.jpg',tex=>{
      tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=1;ceilingMat.map=tex;ceilingMat.needsUpdate=true;
    },undefined,error=>console.warn('Kairos ceiling fresco unavailable:',error));
  }
  // Richly carved vault: longitudinal ribs, gilded bosses and hanging chandeliers.
  {
    const vaultY=x=>7.55+2.45*(1-Math.pow(x/7.45,2));
    for(const x of [-5.8,-3.8,0,3.8,5.8]){
      const pts=[];
      for(let i=0;i<=32;i++){const z=15-i*1.5;pts.push(new THREE.Vector3(x,vaultY(x)-.075,z));}
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.055,8,false),mats.gold,0,0,0);
    }
    for(const z of [12,5,-2,-9,-16,-23,-30]){
      const boss=add(new THREE.TorusGeometry(.34,.045,8,32),mats.gold,0,9.92,z);boss.rotation.x=Math.PI/2;
      add(new THREE.SphereGeometry(.13,12,10),mats.ivory,0,9.88,z);
      for(const x of [-3.8,3.8]){
        const small=add(new THREE.TorusGeometry(.19,.025,7,24),mats.ivory,x,vaultY(x)-.02,z);small.rotation.x=Math.PI/2;
      }
    }
    for(const z of [9,-7,-23]){
      cylinder(.035,.035,1.05,mats.gold,0,8.95,z,world,8);
      cylinder(.17,.22,.22,mats.gold,0,8.35,z,world,12);
      for(let a=0;a<6;a++){
        const angle=a*Math.PI/3,x=Math.cos(angle)*.72,zz=z+Math.sin(angle)*.72;
        const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,8.35,z),new THREE.Vector3(x*.55,8.12,z+Math.sin(angle)*.4),new THREE.Vector3(x,7.98,zz)]);
        add(new THREE.TubeGeometry(curve,16,.035,6,false),mats.gold,0,0,0);
        cylinder(.045,.055,.28,mats.ivory,x,7.88,zz,world,8);
        add(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffc879}),x,8.08,zz);
      }
      const crown=add(new THREE.TorusGeometry(.5,.035,8,40),mats.gold,0,8.22,z);crown.rotation.x=Math.PI/2;
      const chandelierLight=new THREE.PointLight(0xffc879,5.5,13,2);chandelierLight.position.set(0,8.05,z);world.add(chandelierLight);
    }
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
    
  }
  // Framed Sacred Heart of Jesus above the sanctuary.
  // N. Currier, 1848; public-domain image from the Library of Congress.
  {
    box(3.45,4.45,.2,mats.gold,0,5.15,-33.68);
    box(3.22,4.22,.08,mats.wood,0,5.15,-33.55);
    const jesus=new THREE.Mesh(new THREE.PlaneGeometry(3.05,4.02),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
    jesus.position.set(0,5.15,-33.48);world.add(jesus);
    const jt=new THREE.TextureLoader();jt.setCrossOrigin('anonymous');
    jt.load('https://upload.wikimedia.org/wikipedia/commons/6/60/HeiligHart.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;jesus.material.map=t;jesus.material.needsUpdate=true;},undefined,e=>console.warn('Kairos Sacred Heart image unavailable:',e));
  }
  // Cross silhouette above the sanctuary, in front of the Sacred Heart image.
  box(.2,2.6,.16,mats.gold,0,6.1,-32);
  box(1.35,.2,.16,mats.gold,0,6.65,-32);
  // Realistic altar dressing: linen, open missal, chalice, paten, candles and flowers.
  box(4.12,.12,1.34,mats.ivory,0,1.17,-27);
  box(4.14,.16,.08,new THREE.MeshStandardMaterial({color:0xf2e9d6,roughness:.95}),0,1.08,-27.66);
  const altarBible=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.72),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  altarBible.rotation.x=-Math.PI/2;altarBible.position.set(.9,1.245,-27.05);world.add(altarBible);
  const bt=new THREE.TextureLoader();bt.setCrossOrigin('anonymous');
  bt.load('https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb4546eefc8f10d68f482cd752c568da/Bible-open.jpg/960px-Bible-open.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;altarBible.material.map=t;altarBible.material.needsUpdate=true;},undefined,e=>console.warn('Kairos altar Bible image unavailable:',e));
  const chaliceMat=new THREE.MeshStandardMaterial({color:0xc9a34f,metalness:.82,roughness:.22});
  cylinder(.13,.19,.07,chaliceMat,-.85,1.29,-27.05,world,24);
  cylinder(.045,.06,.36,chaliceMat,-.85,1.48,-27.05,world,20);
  add(new THREE.SphereGeometry(.2,24,12,0,Math.PI*2,0,Math.PI/2),chaliceMat,-.85,1.7,-27.05);
  cylinder(.22,.22,.035,chaliceMat,-.25,1.27,-27.05,world,32);
  for(const x of [-1.52,1.52]){
    cylinder(.07,.08,.46,mats.ivory,x,1.43,-27.3,world,18);
    add(new THREE.SphereGeometry(.055,12,10),new THREE.MeshBasicMaterial({color:0xffc36b}),x,1.69,-27.3);
    
  }
  for(const x of [-1.85,1.85]){
    cylinder(.13,.16,.22,mats.gold,x,1.3,-26.55,world,16);
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;add(new THREE.SphereGeometry(.09,10,8),new THREE.MeshStandardMaterial({color:[0xb94b48,0xf1dfbd,0xd5a34b][i%3],roughness:.7}),x+Math.cos(a)*.18,1.52+Math.sin(i*2)*.05,-26.55+Math.sin(a)*.18);}
  }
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
  // Marian chapel: a real, high-resolution photograph replaces the placeholder figure.
  // Source: HenryPho17, Wikimedia Commons, CC0 1.0.
  const maryPhoto='https://upload.wikimedia.org/wikipedia/commons/thumb/1/179c3a30c33f0a8289382665a0f79fda/Statue_of_Mary%2C_the_Blessed_Virgin.jpg/960px-Statue_of_Mary%2C_the_Blessed_Virgin.jpg';
  box(.18,3.55,2.05,mats.wood,-5.78,2.78,-17);
  box(.13,.12,2.15,mats.gold,-5.65,4.56,-17);
  box(.13,.12,2.15,mats.gold,-5.65,1.00,-17);
  box(.13,3.65,.12,mats.gold,-5.65,2.78,-18.02);
  box(.13,3.65,.12,mats.gold,-5.65,2.78,-15.98);
  const maryLoader=new THREE.TextureLoader();
  maryLoader.setCrossOrigin('anonymous');
  maryLoader.load(maryPhoto,texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;
    const portrait=add(new THREE.PlaneGeometry(1.68,2.98),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}),-5.56,2.78,-17);
    portrait.rotation.y=Math.PI/2;
    portrait.castShadow=false;portrait.receiveShadow=false;
  },undefined,error=>console.warn('Kairos: Marian chapel photograph could not be loaded:',error));
  // Two small votive candles beneath the image.
  for(const z of [-17.48,-16.52]){
    cylinder(.055,.065,.42,mats.ivory,-5.25,.24,z,world,12);
    const flame=add(new THREE.SphereGeometry(.045,8,8),new THREE.MeshBasicMaterial({color:0xffc36b}),-5.25,.49,z);
    
  }
  // Lectern and open Bible.
  const lectern=box(.95,.18,.75,mats.woodLight,5.25,1.2,-17);
  box(.18,1.15,.18,mats.wood,5.25,.62,-17);
  box(.7,.12,.55,mats.wood,5.25,.08,-17);
  const bible=box(.68,.1,.5,mats.ivory,5.25,1.34,-17);bible.rotation.x=-.18;
  const lecternBible=new THREE.Mesh(new THREE.PlaneGeometry(.66,.48),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
  lecternBible.rotation.x=-Math.PI/2+.18;lecternBible.position.set(5.25,1.405,-17);world.add(lecternBible);
  const lbt=new THREE.TextureLoader();lbt.setCrossOrigin('anonymous');
  lbt.load('https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb4546eefc8f10d68f482cd752c568da/Bible-open.jpg/960px-Bible-open.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;lecternBible.material.map=t;lecternBible.material.needsUpdate=true;},undefined,e=>console.warn('Kairos lectern Bible image unavailable:',e));
  box(.025,.12,.48,mats.gold,5.25,1.39,-17);
  // Confessional and writing desk.
  box(1.9,2.8,.8,mats.wood,-5.2,1.4,-5);
  box(1.2,1.5,.1,mats.darkStone,-5.2,1.8,-4.56);
  box(1.95,.14,.88,mats.gold,-5.2,2.85,-5);
  box(1.25,.14,.8,mats.woodLight,5.1,1.0,-5);
  box(.14,1.0,.14,mats.wood,4.55,.5,-5);
  box(.14,1.0,.14,mats.wood,5.65,.5,-5);
  box(.85,.1,.6,mats.ivory,5.1,1.1,-5);
  // Human figures seated in the pews make the nave feel inhabited.
  const skinTones=[0xb77d58,0xd1a17a,0x8d5d43,0xe0b58e,0x9b694d];
  const robeColors=[0x283b55,0x6b3d36,0x6b604e,0x394b3d,0x75604c,0x433b55,0x8b745a];
  const between=(a,b,r,mat,parent)=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);
    const mesh=add(new THREE.CylinderGeometry(r*.82,r,delta.length(),16),mat,...start.clone().add(end).multiplyScalar(.5).toArray(),parent);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    return mesh;
  };
  const makeWorshipper=(x,z,index)=>{
    const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
    const skin=new THREE.MeshStandardMaterial({color:skinTones[index%skinTones.length],roughness:.82});
    const cloth=new THREE.MeshStandardMaterial({color:robeColors[index%robeColors.length],roughness:.9});
    const hair=new THREE.MeshStandardMaterial({color:index%3===0?0x30251d:0x514033,roughness:1});
    between([-.13,.92,-.05],[-.22,.28,-.35],.13,cloth,g);
    between([.13,.92,-.05],[.22,.28,-.35],.13,cloth,g);
    const torso=add(new THREE.CylinderGeometry(.22,.31,.86,24),cloth,0,1.57,0,g);torso.rotation.x=-.08;
    add(new THREE.CylinderGeometry(.09,.11,.2,18),skin,0,1.98,-.015,g);
    add(new THREE.SphereGeometry(.235,32,24),skin,0,2.18,-.015,g);
    add(new THREE.SphereGeometry(.24,24,16),hair,0,2.27,.025,g);
    const eyes=new THREE.MeshBasicMaterial({color:0x211a15});
    add(new THREE.SphereGeometry(.018,10,8),eyes,-.075,2.19,-.22,g);
    add(new THREE.SphereGeometry(.018,6,6),eyes,.075,2.19,-.22,g);
    add(new THREE.SphereGeometry(.055,12,10),skin,-.225,2.16,-.005,g);
    add(new THREE.SphereGeometry(.055,12,10),skin,.225,2.16,-.005,g);
    add(new THREE.SphereGeometry(.035,10,8),skin,0,2.13,-.235,g);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.17,.035,8,24),new THREE.MeshStandardMaterial({color:0xd8cdb9,roughness:.9}));
    collar.position.set(0,1.98,-.01);g.add(collar);
    between([-.22,1.88,-.02],[-.34,1.25,-.25],.075,cloth,g);
    between([.22,1.88,-.02],[.34,1.25,-.25],.075,cloth,g);
    add(new THREE.SphereGeometry(.075,8,8),skin,-.34,1.23,-.25,g);
    add(new THREE.SphereGeometry(.075,8,8),skin,.34,1.23,-.25,g);
  };
  let worshipperIndex=0;
  for(let row=0;row<6;row++){
    const z=7.8-row*3.1;
    for(const side of [-1,1]){
      for(const offset of [1.72,3.25]){
        if((row+Math.round(offset*10))%5===0)continue;
        makeWorshipper(side*offset,z,worshipperIndex++);
      }
    }
  }
  // A celebrant stands near the sanctuary, facing the congregation.
  {
    const g=new THREE.Group();g.position.set(0,0,-23.6);g.rotation.y=Math.PI;world.add(g);
    const alb=new THREE.MeshStandardMaterial({color:0xe8dfca,roughness:.82});
    const skin=new THREE.MeshStandardMaterial({color:0xc18c68,roughness:.8});
    const trim=new THREE.MeshStandardMaterial({color:0xb99a60,metalness:.35,roughness:.5});
    add(new THREE.CylinderGeometry(.23,.48,1.65,28),alb,0,1.45,0,g);
    const stoleMat=new THREE.MeshStandardMaterial({color:0xb9a16b,metalness:.28,roughness:.58});
    box(.13,1.05,.035,stoleMat,-.12,1.53,-.245,g);
    box(.13,1.05,.035,stoleMat,.12,1.53,-.245,g);
    box(.23,.22,.045,stoleMat,0,1.03,-.28,g);
    add(new THREE.TorusGeometry(.34,.035,8,32),trim,0,1.95,0,g);
    add(new THREE.SphereGeometry(.21,28,20),skin,0,2.48,0,g);
    add(new THREE.CylinderGeometry(.09,.11,.18,20),skin,0,2.30,0,g);
    add(new THREE.SphereGeometry(.025,10,8),new THREE.MeshBasicMaterial({color:0x201915}),-.07,2.49,-.19,g);
    add(new THREE.SphereGeometry(.025,10,8),new THREE.MeshBasicMaterial({color:0x201915}),.07,2.49,-.19,g);
    add(new THREE.SphereGeometry(.04,10,8),skin,0,2.45,-.205,g);
    add(new THREE.SphereGeometry(.22,12,8),new THREE.MeshStandardMaterial({color:0x514033}),0,2.57,.025,g);
    between([-.22,2.02,0],[-.48,1.55,.12],.085,alb,g);
    between([.22,2.02,0],[.48,1.55,.12],.085,alb,g);
    add(new THREE.SphereGeometry(.08,8,8),skin,-.48,1.55,.12,g);
    add(new THREE.SphereGeometry(.08,8,8),skin,.48,1.55,.12,g);
    box(.12,.45,.1,trim,0,1.45,-.25,g);
  }
  // Photographic saint statues in carved side-chapel niches.
  // Saint Joseph photo by Yair-haklai (CC BY-SA 4.0); Saint Francis by Romainbehar (CC0 1.0).
  const photoLoader=new THREE.TextureLoader();photoLoader.setCrossOrigin('anonymous');
  const saintPhotos=[
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d9c3768a84a72d1daacce70e59a5c4f/Saint_Joseph_statue.jpg/960px-Saint_Joseph_statue.jpg',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/2/24bb3685b52f3eaaf138f9d755610c3f/Chalon-sur-Sa%C3%B4ne_-_%C3%89glise_Saint-Pierre_-_Statue_saint_Fran%C3%A7ois.jpg/960px-Chalon-sur-Sa%C3%B4ne_-_%C3%89glise_Saint-Pierre_-_Statue_saint_Fran%C3%A7ois.jpg',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f354a30dafa61b60918109c78f9fbdbf/St.antony_statue_in_avadi_church.jpg/960px-St.antony_statue_in_avadi_church.jpg',
    'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d9c3768a84a72d1daacce70e59a5c4f/Saint_Joseph_statue.jpg/960px-Saint_Joseph_statue.jpg'
  ];  const makeSaint=(x,z,robeColor,pose=0,index=0)=>{
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=x<0?Math.PI/2:-Math.PI/2;world.add(g);
    box(1.45,.52,1.15,mats.darkStone,x,.02,z);
    box(1.28,.12,1.02,mats.gold,x,.34,z);
    box(1.9,3.25,.18,mats.darkStone,0,2.08,0,g);
    box(1.68,3.02,.12,mats.woodLight,0,2.08,.08,g);
    const arch=add(new THREE.TorusGeometry(.83,.07,10,40,Math.PI),mats.gold,0,3.35,.12,g);arch.rotation.z=Math.PI;
    const photo=new THREE.Mesh(new THREE.PlaneGeometry(1.5,2.65),new THREE.MeshBasicMaterial({color:0xddd0bb,side:THREE.DoubleSide}));
    photo.position.set(0,2.02,.16);g.add(photo);
    photoLoader.load(saintPhotos[index%saintPhotos.length],tex=>{tex.colorSpace=THREE.SRGBColorSpace;photo.material.map=tex;photo.material.color.set(0xffffff);photo.material.needsUpdate=true;},undefined,e=>console.warn('Kairos saint photograph unavailable:',e));
    
  };
  makeSaint(-5.8,10,0x40516d,0,0);
  makeSaint(5.8,10,0x633d36,1,1);
  makeSaint(-5.8,-2,0x526044,1,2);
  makeSaint(5.8,-24,0x4c3c60,0,3);
  // Fourteen Stations of the Cross, arranged in devotional order around both nave walls.
  // Paintings photographed at St Mary's Cathedral, Sydney; released into the public domain by Jason7825.
  {
    const stationNames=[
      'JESUS IS CONDEMNED','JESUS TAKES THE CROSS','THE FIRST FALL','JESUS MEETS HIS MOTHER',
      'SIMON HELPS JESUS','VERONICA WIPES HIS FACE','THE SECOND FALL','JESUS MEETS THE WOMEN',
      'THE THIRD FALL','JESUS IS STRIPPED','JESUS IS NAILED TO THE CROSS','JESUS DIES ON THE CROSS',
      'JESUS IS TAKEN DOWN','JESUS IS LAID IN THE TOMB'
    ];
    const fileOrder=[7,6,5,4,3,2,1,14,13,12,11,10,9,8];
    const zLeft=[13,6,-1,-8,-15,-22,-29],zRight=[-29,-22,-15,-8,-1,6,13];
    const stationLoader=new THREE.TextureLoader();stationLoader.setCrossOrigin('anonymous');
    const roman=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV'];
    const hashes=['d59a3d23694c5fafe4d1034edc45357d','fedc8e451d550ad62926473a953592ab','224da1ba5bed35067da5881b3f15adf3','f1ceecbd81a29ec0d2e504492b206825','a27c2dbe3d7833bfd5f4797372b1f379','d8589d43a569bb6af575a273bd05f081','545960bfb8f012ee6caada441b9e4abf','ae2e48525ad31a483440ca664be29ae2','1fe48f484f950f205061d3a3c673bd26','6bf7025316a2e2695acbe664c480750a','b789fc19eb75694750f68cfc55d48d87','e7b6b3b3f4f10d26e1bd1c81763248ab','ca2c1d939c81dba747e6ea62089517c4','25f6a16c56422564eb0a140a0833a1d7'];
    for(let i=0;i<14;i++){
      const side=i<7?-1:1,slot=i<7?i:i-7,z=side<0?zLeft[slot]:zRight[slot];
      const x=side*7.08,faceX=side*6.985,rotation=side<0?Math.PI/2:-Math.PI/2;
      box(.18,2.9,1.72,mats.wood,x,4.15,z);
      box(.12,.1,1.78,mats.gold,side*6.96,5.62,z);
      box(.12,.1,1.78,mats.gold,side*6.96,2.68,z);
      box(.12,2.95,.1,mats.gold,side*6.96,4.15,z-.84);
      box(.12,2.95,.1,mats.gold,side*6.96,4.15,z+.84);
      const image=new THREE.Mesh(new THREE.PlaneGeometry(1.48,2.52),new THREE.MeshBasicMaterial({color:0x563b2b,side:THREE.DoubleSide}));
      image.position.set(faceX,4.18,z);image.rotation.y=rotation;image.castShadow=false;world.add(image);
      const fileNo=fileOrder[i],num=String(fileNo).padStart(2,'0');
      const filename="St._Mary's_Cathedral_-_Sydney_-_Painting_-_"+num+".jpg";
      const hash=hashes[fileNo-1];
      const url='https://upload.wikimedia.org/wikipedia/commons/thumb/'+hash[0]+'/'+hash+'/'+filename+'/420px-'+filename;
      stationLoader.load(url,tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=1;image.material.map=tex;image.material.color.set(0xffffff);image.material.needsUpdate=true;},undefined,error=>{console.warn('Kairos Station '+(i+1)+' image unavailable; using biblical fresco fallback:',error);stationLoader.load('https://upload.wikimedia.org/wikipedia/commons/thumb/6/6750e740f89cc3d12982d1d6adff10ce/GaudenzioFerrari_StorieCristo_Varallo2.jpg/960px-GaudenzioFerrari_StorieCristo_Varallo2.jpg',tex=>{tex.colorSpace=THREE.SRGBColorSpace;image.material.map=tex;image.material.color.set(0xffffff);image.material.needsUpdate=true;});});
      const c=document.createElement('canvas');c.width=512;c.height=128;
      const ctx=c.getContext('2d');ctx.fillStyle='#3b2418';ctx.fillRect(0,0,512,128);
      ctx.strokeStyle='#d0ad68';ctx.lineWidth=7;ctx.strokeRect(8,8,496,112);
      ctx.fillStyle='#f3dfb6';ctx.textAlign='center';ctx.font='bold 29px Georgia';ctx.fillText(roman[i]+'  ·  '+stationNames[i],256,78,470);
      const plaqueTex=new THREE.CanvasTexture(c);plaqueTex.colorSpace=THREE.SRGBColorSpace;
      const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.42,.36),new THREE.MeshBasicMaterial({map:plaqueTex,side:THREE.DoubleSide}));
      plaque.position.set(faceX,2.43,z);plaque.rotation.y=rotation;world.add(plaque);
    }
  }
  // Additional biblical paintings fill the upper nave walls and the sanctuary corners.
  // Michelangelo's Creation of Adam and Leonardo's Last Supper are public-domain works.
  {
    const muralUrls=[
      'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f636713c4e83e5a69a84f8a0760f058c/Michelangelo%2C_The_Creation_of_Adam.jpg/960px-Michelangelo%2C_The_Creation_of_Adam.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b47c8a025a862dc428b0c47df8d72cd6/Last_Supper_by_Leonardo_da_Vinci.jpg/960px-Last_Supper_by_Leonardo_da_Vinci.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6750e740f89cc3d12982d1d6adff10ce/GaudenzioFerrari_StorieCristo_Varallo2.jpg/960px-GaudenzioFerrari_StorieCristo_Varallo2.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/6/60/HeiligHart.jpg'
    ];
    const muralLoader=new THREE.TextureLoader();muralLoader.setCrossOrigin('anonymous');
    const applyMural=(panel,tex)=>{tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=1;panel.material.map=tex;panel.material.color.set(0xffffff);panel.material.needsUpdate=true;};
    const loadMural=(url,panel)=>muralLoader.load(url,tex=>applyMural(panel,tex),undefined,err=>{
      console.warn('Kairos mural source failed; loading the fresco fallback:',url,err);
      muralLoader.load(muralUrls[2],tex=>applyMural(panel,tex),undefined,err2=>console.warn('Kairos mural fallback unavailable:',err2));
    });
    const upperZ=[9.5,2.5,-4.5,-11.5,-18.5,-25.5,-32.5];
    for(const side of [-1,1]){
      upperZ.forEach((z,i)=>{
        const x=side*7.17,y=6.76;
        box(.14,1.32,2.36,mats.wood,x,y,z);
        box(.1,.1,2.42,mats.gold,side*7.08,7.42,z);
        box(.1,.1,2.42,mats.gold,side*7.08,6.10,z);
        box(.1,1.56,.1,mats.gold,side*7.08,y,z-1.2);
        box(.1,1.56,.1,mats.gold,side*7.08,y,z+1.2);
        const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.16,1.08),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
        panel.position.set(side*7.075,y,z);panel.rotation.y=side<0?Math.PI/2:-Math.PI/2;world.add(panel);
        const artIndex=(i+(side>0?2:0))%4;
        loadMural(muralUrls[artIndex],panel);
      });
    }
    // Large devotional paintings on both sides of the sanctuary apse.
    for(const [x,url] of [[-4.65,muralUrls[0]],[4.65,muralUrls[1]]]){
      box(2.55,2.7,.18,mats.gold,x,5.0,-33.62);
      box(2.38,2.53,.08,mats.wood,x,5.0,-33.5);
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.22,2.37),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
      panel.position.set(x,5.0,-33.43);world.add(panel);
      loadMural(url,panel);
    }
    // A final pair of biblical scenes crowns the entrance doors.
    for(const [x,url] of [[-2.15,muralUrls[1]],[2.15,muralUrls[0]]]){
      box(1.9,1.42,.14,mats.gold,x,6.25,16.72);
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.68,1.2),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
      panel.position.set(x,6.25,16.62);world.add(panel);
      loadMural(url,panel);
    }
  }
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
  const dustGeo=new THREE.BufferGeometry(),dustCount=100,dustPos=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){dustPos[i*3]=(Math.random()-.5)*13;dustPos[i*3+1]=Math.random()*9;dustPos[i*3+2]=-30+Math.random()*47;}
  dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xf2d7a4,size:.035,transparent:true,opacity:.48}));world.add(dust);

  const start=game.querySelector('.cathedral-start');
  const interact=id=>{if(window.AevumSpiritualWalk)window.AevumSpiritualWalk.interact(id);};
  const startWalk=()=>{started=true;start.classList.add('is-hidden');canvas.focus();};
  game.querySelector('[data-cathedral-start]').addEventListener('click',()=>{startWalk();if(innerWidth>760)canvas.requestPointerLock?.();});
  const returnHome=()=>{started=false;keys.w=keys.a=keys.s=keys.d=false;if(document.pointerLockElement)document.exitPointerLock?.();if(window.AevumSpiritualWalk)window.AevumSpiritualWalk.exit();};
  game.querySelectorAll('[data-cathedral-home]').forEach(b=>b.addEventListener('click',returnHome));
  canvas.addEventListener('click',()=>{if(started&&innerWidth>760&&!locked)canvas.requestPointerLock?.();});
  document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;});
  document.addEventListener('mousemove',e=>{if(!locked||!started)return;yaw-=e.movementX*.0022;pitch=Math.max(-1.15,Math.min(1.15,pitch-e.movementY*.0018));});
  document.addEventListener('keydown',e=>{if(game.hidden)return;if(e.key==='Escape'&&started){started=false;start.classList.remove('is-hidden');return;}if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){keys[e.key.toLowerCase()]=true;if(e.key.startsWith('Arrow'))keys[e.key.toLowerCase()]=true;}if(e.key.toLowerCase()==='e'&&started){raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hit=raycaster.intersectObjects(clickable)[0];if(hit&&hit.distance<5.5)interact(hit.object.userData.zone);else{let nearest=null,dist=6;for(const p of points){const d=camera.position.distanceTo(new THREE.Vector3(p[2],p[3],p[4]));if(d<dist){dist=d;nearest=p[0];}}if(nearest)interact(nearest);}}});
  document.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
  let touchStart=null;
  canvas.addEventListener('touchstart',e=>{if(e.touches.length){touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};}},{passive:true});
  canvas.addEventListener('touchmove',e=>{if(!started||!touchStart||!e.touches.length)return;const t=e.touches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;yaw-=dx*.004;pitch=Math.max(-1.1,Math.min(1.1,pitch-dy*.003));touchStart={x:t.clientX,y:t.clientY};},{passive:true});
  canvas.addEventListener('touchend',()=>touchStart=null);
  game.querySelectorAll('[data-cathedral-zone]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.cathedralZone;const map={altar:[0,1.68,-25],rosary:[-3.8,1.68,-14],bible:[3.7,1.68,-14],journal:[3.6,1.68,-3],confession:[-3.6,1.68,-3],calendar:[0,1.68,5]};const pos=map[id];if(pos){camera.position.set(...pos);yaw=id==='altar'?0:id==='rosary'?Math.PI/2:id==='bible'?Math.PI/2:0;pitch=0;}interact(id);}));
  game.querySelectorAll('[data-cat-move]').forEach(b=>{const k={forward:'w',back:'s',left:'a',right:'d'}[b.dataset.catMove];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});

  function resize(){const w=sceneHost.clientWidth,h=sceneHost.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(sceneHost);
  const forward=new THREE.Vector3(),right=new THREE.Vector3(),move=new THREE.Vector3();
  let lastFrame=0;
  function animate(now=0){
    requestAnimationFrame(animate);
    if(now-lastFrame<33)return;
    lastFrame=now;
    if(game.hidden)return;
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
