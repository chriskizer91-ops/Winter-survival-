

/* The Elk River herd. Adapted from the supplied White Stag's White Hart rings,
   branch paths and four articulated three-link legs. Units outside the rig
   are metres, +X forward. Geometry and coat textures are shared by the herd. */
var makeStag3=(()=>{
 const T=THREE;
 const templates={};let hairField;

 const {PI,sin,cos,abs,min,max,sqrt,pow,acos,atan2,hypot}=Math,TAU=2*PI;
 const A=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z],mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),V=p=>new T.Vector3(...p),O=[0,0,0],X=[1,0,0],Y=[0,1,0],Z=[0,0,1],both=[-1,1];

 const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x)),scale=.687;
 function winterHair(){
   const c=document.createElement('canvas'); c.width=c.height=512;
   const a=c.getContext('2d'); let k=1278;
   const rnd=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296);
   a.fillStyle='#ededed';a.fillRect(0,0,512,512);
   // Layer groups of guard hairs over the fleecy undercoat.
   for(let j=0;j<1800;j++){
     const x=rnd()*512,y=rnd()*512,d=(rnd()-.5)*.35;
     a.strokeStyle=rnd()<.56?'rgba(255,255,255,.3)':'rgba(44,33,22,.15)';
     for(let k=0;k<5;k++){
       const start=x+rnd()*13,h=y+rnd()*8,w=9+rnd()*24;
       a.beginPath(); a.lineWidth=.4+1.9*rnd();
       a.moveTo(start,h);a.quadraticCurveTo(start+w*.6,h+w*d*.5+2,start+w,h+w*d);
       if(start+w>512){a.moveTo(start-512,h);a.lineTo(start+w-512,h+w*d)}
       a.stroke();
     }
   }
   for(let j=0;j<19500;j++){
     let x=rnd()*512,y=rnd()*512,w=3+rnd()*21,h=w*(rnd()-.5)*.43;
     a.strokeStyle=rnd()<.72?'rgba(255,255,255,.58)':'rgba(30,25,18,.39)';
     a.lineWidth=.65+rnd()*.86;
     a.beginPath();a.moveTo(x,y);a.lineTo(x+w,y+h);
     if(x+w>512){a.moveTo(x-512,y);a.lineTo(x+w-512,y+h)}
     if(y+h>512||y+h<0){let sy=y+h<0?512:-512;a.moveTo(x,y+sy);a.lineTo(x+w,y+h+sy)}
     a.stroke();
   }
   const m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=2;
   return m;
 }
 function build(role){
 const young=role==='calf',bull=role==='bull',hair=hairField??=winterHair();
 const sugar=0x946345,pearl=0x765038,cream=0xd8b787,ivory=0x916947,lilac=0x654634,silver=0x50392c,moon=0x453027,wisp=0xb38763,rose=0x926746,umber=0x543526,ink=0x241d19,lash=0x281e1b,hoofBlack=0x291e19;

 const root=new T.Group(),rig=(parent,p,name)=>{let g=new T.Group();parent.add(g);g.position.set(...p);g.name=name;return g};

 root.name=bull?'Bull elk':young?'Elk calf':'Elk cow';
 const body=rig(root,[0,1.65,0],'Body'),neck=rig(body,[0,.15,.599],'Neck'),head=rig(neck,[0,.756,.479],'Brow'),face=rig(head,[0,.005,.037],'Face'),tail=rig(body,[0,.219,-1.146],'Brush');
 face.rotation.x=.48; face.scale.set(.93,.93,young?.83:bull?1.035:.985);
 if(!bull){
  // The calf has a round forehead, big dark eyes and a much shorter muzzle.
  head.scale.setScalar(young?1.095:.991);
  neck.scale.x=young?.90:.949;
 }
 tail.scale.set(.89,.94,.94);
 const mats=[
   new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,map:hair,bumpMap:hair,bumpScale:.009,specular:0x090705,shininess:7}),
   new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x151310,shininess:18}),
   new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x41362c,shininess:43})];
 
 // Use the existing coat textures in two scales. A narrow fringe of light
 // glows through the guard hairs when the low sun is behind the animal.
 mats[0].onBeforeCompile=shader=>{
   shader.vertexShader='attribute float rack; varying float vRack;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vRack=rack;');
   shader.fragmentShader='varying float vRack;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
     float timber = step(.5,vRack);
     float baseHair = texture2D(map,vMapUv).r;
     float fineHair = texture2D(map,vec2(vMapUv.x*1.74-.075*vMapUv.y,vMapUv.y*2.36)+.17).r;
     float nap = clamp(1.0 + 1.42*(baseHair-.866)+.82*(fineHair-.866), .52,1.37);
     float rib = sin(vMapUv.y*87.9646+2.3*baseHair+.93*sin(vMapUv.y*18.8496+vMapUv.x*4.));
     float band = clamp(.998+.39*(baseHair-.866)+.055*rib,.61,1.15);
     diffuseColor.rgb *= mix(nap,band,timber);
    `)
    .replace('#include <opaque_fragment>',`
      vec3 lookAtEye = normalize(vViewPosition);
      float fuzz = 1.-abs(dot(lookAtEye,normal));
      float edge = fuzz*fuzz*(.24+.76*fuzz)*clamp(1.+vRack,.09,1.);
      vec3 cold = vec3(.084,.114,.146);
      float underSky = smoothstep(-.65,.44,normal.y);
      float tuft=clamp(.71+1.64*(fineHair-.835),.32,1.16);
      float energy = 1.;
      #if NUM_HEMI_LIGHTS > 0
        energy = clamp(hemisphereLights[0].skyColor.g,.025,1.);
      #endif
      // Soft snow bounce and a softly lit upper contour. The rim follows
      // the sky and sun intensities as the light changes through the day.
      outgoingLight += energy*(.078*diffuseColor.rgb+(.60*edge+.11*fuzz)*cold*underSky*tuft);
      #if NUM_DIR_LIGHTS > 0
        vec3 sunray=directionalLights[0].direction;
        float wrap=smoothstep(-.44,.6,dot(normal,sunray));
        float back=clamp(-dot(lookAtEye,sunray),.0,1.);
        vec3 rimTint=mix(vec3(.99,.69,.43),vec3(.86,.75,.61),timber);
        vec3 milk = vec3(.027,.021,.018)+.078*diffuseColor.rgb;
        outgoingLight += directionalLights[0].color * wrap*rimTint*
          (.26*milk+edge*(.042+.175*back)*tuft*mix(1.,.45,timber));
      #endif
      #include <opaque_fragment>
    `);
 };
 mats[2].onBeforeCompile=shader=>{
   shader.vertexShader='varying float eyeSurface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n eyeSurface=1.-step(.26,position.z);');
   shader.fragmentShader='varying float eyeSurface;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     // The curved surface of each eye carries a reflection of the snowy
     // horizon. The dark pupil is still visible behind the glint.
     vec3 gaze=reflect(-normalize(vViewPosition),normal);
     float shore=smoothstep(.07,.32,gaze.y);
     float shine=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
     float energy=1.;
     #if NUM_HEMI_LIGHTS > 0
       energy=clamp(hemisphereLights[0].skyColor.g,.035,1.);
     #endif
     float gleam=pow(max(0.,dot(gaze,normalize(vec3(.04,.62,.64)))),13.);
     outgoingLight+=vec3(.138,.19,.233)*energy*(.47*shore+.26*shine)*(.15+.85*eyeSurface);
     outgoingLight+=vec3(.48,.57,.63)*energy*gleam*(.016+.98*eyeSurface);
     if(vColor.g>.42)outgoingLight*=.245;
     #include <opaque_fragment>
    `);
 };
 let rackWork=false;
 const parts=new Map(),inks=new Map(),rgb=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),clamp(t)).getHex();

 let g=body;
 // Areas that share a ring are softly normal-blended. Details retain hard edges.
 const tmp=new T.Vector3(),tmp2=new T.Vector3();
 function tri(a,b,c,col,m=0,k=1){
  let part=parts.get(g);if(!part)parts.set(g,part=[]);let buf=part[m]??={p:[],n:[],c:[],grain:[],lookup:new Map()};
  
  tmp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(tmp2.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])).normalize();
  for(let p of [a,b,c]){
   let cc=p.tint??col,color=inks.get(cc);if(!color){color=new T.Color(cc);inks.set(cc,color)}
   let norm=buf.lookup.get(p);if(!norm)buf.lookup.set(p,norm=new T.Vector3());
   norm.add(tmp);buf.n.push(norm);buf.grain.push(p.bone);buf.p.push(...p);buf.c.push(color.r*k,color.g*k,color.b*k)
  }
 }
 function surf(ps,c,m=0,k=1){for(let i=1;i+1<ps.length;i++)tri(ps[0],ps[i],ps[i+1],c,m,k)}
 function stem(ps,r,c,n=7,m=0,ref=X,level=false){
  let prev=null,side=V(ref),q=ps.length;
  for(let i=0;i<q;i++){
   const axis=V(ps[min(q-1,i+1)]).sub(V(ps[max(0,i-1)])).normalize();
   if(level)axis.set(0,-1,0);if(abs(axis.dot(side))>.994)side=V(abs(axis.y)>.9?Z:Y);
   const B=axis.clone().cross(side).normalize();side=B.clone().cross(axis).normalize();
   const h=Array.isArray(r)?r[i]:r,u=Array.isArray(h)?h:[h,h],ring=[];
   for(let j=0;j<n;j++){let a=TAU*j/n;ring.push(V(ps[i]).addScaledVector(side,cos(a)*u[0]).addScaledVector(B,sin(a)*u[1]).toArray())}
   if(rackWork){
     let u=i/(q-1),tip=ease((u-.56)*2.25);
     for(let j=0;j<ring.length;j++){
       ring[j].bone=[u*.85,j/n];
       let tint=rgb(c[i],0x56361e,.21*(1-tip)+.075*sin(j*4+u));
       ring[j].tint=rgb(tint,0xffe6b8,.47*tip);
     }
   }else if(Array.isArray(c))for(const v of ring)v.tint=c[min(i,c.length-1)];
   if(prev)for(let j=0;j<n;j++){
    let l=(j+1)%n,t=Array.isArray(c)?c[min(i-1,c.length-1)]:c;
    surf([prev[j],prev[l],ring[l],ring[j]],t,m,1+.012*sin(2.71*j+1.61*i))
   }
   if(i===0)surf(ring.slice().reverse(),Array.isArray(c)?c[0]:c,m);
   if(i===q-1)surf(ring,Array.isArray(c)?c[c.length-1]:c,m);
   prev=ring
  }
 }
 function oval(p,x,y,z,c,n=9,m=0,rz=0,ry=0){
  const cy=cos(ry),sy=sin(ry),sn=sin(rz),cs=cos(rz),f=j=>A(p,-j*y*sn*cy,j*y*cs,j*y*sn*sy);
  let prev=null,q=max(4,Math.ceil(n*.61));
  for(let i=0;i<=q;i++){
   let v=PI*i/q,ring=[];
   for(let j=0;j<n;j++){
    let a=j*TAU/n,dx=x*sin(v)*cos(a),dz=z*sin(v)*sin(a);
    ring.push(A(f(cos(v)),cs*dx*cy+dz*sy,sn*dx,-cs*dx*sy+dz*cy))
   }
   if(i)for(let j=0;j<n;j++){let l=(j+1)%n;if(i>1)tri(prev[j],prev[l],ring[l],c,m);if(i<q)tri(prev[j],ring[l],ring[j],c,m)}
   prev=ring
  }
 }
 function curve(ps,r,c,n=7,m=0,d=3){
  const path=new T.CatmullRomCurve3(ps.map(V)),q=(ps.length-1)*d;
  let rs=[];for(let i=0;i<=q;i++){let j=Math.min(ps.length-2,Math.floor(i/d)),a=i/d-j;rs.push(Array.isArray(r)?(1-a)*r[j]+a*r[j+1]:r)}
  stem(path.getPoints(q).map(x=>x.toArray()),rs,c,n,m)
 }
 function section(list,key){
  const t=max(0,min(list.length-1,key)),i=min(list.length-2,Math.floor(t)),u=t-i;
  return list[i].map((p,j)=>{
   let a=list[max(0,i-1)][j],b=p,d=list[i+1][j],e=list[min(list.length-1,i+2)][j];
   return b+.5*u*(d-a+u*(2*a-5*b+4*d-e+u*(3*(b-d)+e-a)))
  })
 }
 function fleece(contour,n=22,d=2){
  function coat(t,a,h=0){
   let [z,y,w,tall,f=.01]=section(contour,t),c=cos(a),s=sin(a);
   return [s*((w+h)*(1-f*c)),y+(tall+h)*c,z]
  }
  let p,rows=(contour.length-1)*d;
  for(let j=0;j<=rows;j++){

   let r=[];for(let k=0;k<n;k++){
     const angle=k*TAU/n,v=coat(j/d,angle),[x,y,z]=v,a=cos(angle);
     if(g===body){
       let base=rgb(0xae784b,0xc49664,ease(.52-z));
       base=rgb(base,0x795132,ease((a-.56)*2.5));
       base=rgb(base,0x6b432b,ease((a-.94)*12));
       base=rgb(base,0xac8157,ease((-a-.12)*1.6));
       base=rgb(base,0xd8b381,ease((-a-.59)*2.58));
       const rump=ease((-z-.94+.24*a+.18*a*a)*5);
       base=rgb(base,0xf2d6a1,rump);
       v.tint=rgb(base,0x472d22,ease((z-.08-.11*a)*1.42));
     }else{
       let b=rgb(0x5e3c29,0x946441,ease((a+.34)*1.6));
       b=rgb(b,0xb48861,ease((z-.38)*4.2));
       b=rgb(b,0x55372a,ease((a-.56)*2.8)*ease((.61-z)*5));
       b=rgb(b,0xd6bb95,ease((z-.382)*5.5)*ease((-a+.21)*3.2));
       v.tint=b;
     }
     r.push(v);
   }

   if(p)for(let k=0;k<n;k++){
    let l=(k+1)%n,a=cos((k+.5)*TAU/n);
    surf([p[k],r[k],r[l],p[l]],a>.25?sugar:a>-.35?pearl:a>-.73?lilac:silver,0,.941+.06*a)
   }
   if(j===0)surf(r.slice().reverse(),pearl);if(j===rows)surf(r,sugar);
   p=r
  }
  return coat
 }
 function plume(p,q,u,w,c,flip=false){
  const tangent=V(q).sub(V(p)).normalize(),l=tangent.clone().cross(V(u)).normalize(),up=l.clone().cross(tangent);
  const P=(v,j,y)=>V(mix(p,q,v)).addScaledVector(l,w*j).addScaledVector(up,y*w).toArray();
  let prev;
  for(let i=0;i<=5;i++){
   let t=i/5,d=sin(PI*t)**.82+.007;
   let row=[P(t,-d,.6*d),P(t,.06*sin(5*t),1.04*d),P(t,d,.6*d)];
   if(prev)for(let j=0;j<2;j++)surf([prev[j],prev[j+1],row[j+1],row[j]],c,0,1-.073*j);
   prev=row
  }

 }

 // A deep brisket, pronounced shoulder blade and a gently arched back.
 // Broad ribcage with a low brisket, sloping croup, high withers and tucked flank.
 const back=fleece([
 [-1.304,-.04,.021,.062],[-1.228,-.004,.244,.318],[-1.064,.012,.362,.445],
 [-.796,.047,.403,.458],[-.49,.038,.377,.43],[-.232,.017,.378,.46],
 [.035,.011,.403,.50],[.302,.044,.428,.555],[.537,.054,.418,.579],
 [.752,.019,.39,.553],[.966,-.041,.306,.426],[1.085,-.083,.17,.273],[1.122,-.081,.02,.082]],32,3);

  // The short, cream rump patch surrounds a dark-tipped brush.
 if(young){
  // Pale winter dapples set into the fleece, running along the sides of the back.
  for(const side of both){
   for(let row=0;row<4;row++){
    let count=[10,10,8,5][row];
    for(let i=0;i<count;i++){
     if((i*7+row*13)%9===1)continue;
     const q=7.33*i/(count-1)+1.37+.16*sin(i*1.86+row),angle=side*(.696+row*.335+.077*cos(i*2.1+row));
     const p=back(q,angle,.004),r=.028+.011*sin(i*1.13+row*8),d=side*(1.56-abs(angle));
     if(p[2]>.25&&row>0)continue;
     oval(p,r*.41,r*.94,1.65*r,i%2===1?0xf0d5a6:0xf8d7a3,7,0,d);
    }
   }
  }
 }
 g=tail;

 // The elk carries the short brush flush with the cream rump.
 stem([[0,.039,.043],[0,-.044,-.084],[0,-.151,-.116],[0,-.291,-.126],[0,-.37,-.091],[0,-.42,-.052]],
 [[.06,.036],[.122,.073],[.126,.073],[.11,.07],[.052,.034],[.009,.011]],[0xbe935d,0xe7c48c,0xf3dca9,0xe7c084,0xbf8348,0x8d5b33],15);
 g=neck;
 // One continuous lyre-shaped ruff from the withers to the jaw.
 const bib=bull?1:young?.43:.66;
 const collar=[
 [.129,-.49,.24,-.42,.143],[.354,-.386,.365,-.564,.302],
 [.455,-.302,.398,-.561,.404],[.547,-.211,.395,-.512,.546],
 [.641,-.098,.358,-.3,.581],[.708,.029,.322,-.047,.631],
 [.782,.164,.282,.198,.669],[.829,.282,.25,.405,.668],
 [.84,.402,.216,.552,.661],[.801,.494,.182,.653,.609],[.757,.52,.105,.7,.551]];
 function ruff(t,a,bump=0){
  const [y1,z1,rad,y2,z2]=section(collar,t);
  let s=sin(a),ca=cos(a),u=.5-.5*ca,k=sin(t*.295);
  return [(rad*(bull?1:young?.76:.89)+bump)*s*(1-.085*ca-.067*ca*ca),
   y1*(1-u)+(y2+.155*k*(1-bib))*u+bump*ca*.69-.055*k*pow(u,4)*bib,
   z1*(1-u)+(z2-.099*(1-bib)*k)*u-bump*ca*.68-.056*pow(abs(s),3)*k];
 }
 let last;
 const ringLen=36,loops=24;
 for(let j=0;j<=loops;j++){
  let ring=[],v=j/loops;
  for(let i=0;i<ringLen;i++){
    const a=i*TAU/ringLen,p=ruff(v*10,a);
    const rim=pow(.5+.5*cos(a),2);
    p.tint=rgb(bull?0x35221c:0x6d432b,bull?0x795034:0xab7e51,.6*rim+.17*sin(v*6)+.15);
    ring.push(p)
  }
  if(last)for(let i=0;i<ringLen;i++){
   let k=(i+1)%ringLen;
   surf([last[i],ring[i],ring[k],last[k]],0x442a20)
  }
  last=ring
 }
 // Under-chin waves and long tufts. Their roots follow the shape of the neck.
 for(let s of both)for(let j=0;j<218;j++){
   let t=1.93+((j*.61803+.14)%1)*6.87;
   let v=(.32+.68*((j*.43723)%1)),a=s*v*PI;
   let sweep=sin(t*2.61+v*11)*.009,dr=.76+.23*cos(j*3.76);
   let p=ruff(t,a,-.004),len=(.054+v*v*.115)*dr*bib;
   let q=A(p,s*(.012*dr+sweep)*sin(v*PI),-len, (.082*cos(2*t+j*.123)-.1)*len);
   const hue=rgb(bull?0x35231b:0x5e4028,bull?0x6f492c:0xa97953,(1-v)*.73+.18*cos(j*3.9));
   const p1=A(p,.006*s,0,.018),p2=A(p,-.008*s,.012,-.016);
   tri(p1,p2,q,hue)
 }

  g=head;
 {
  // The poll, cheek, bridge, jaw and chin use sections of the same surface.
  // A broad grazing muzzle falls away abruptly from the end of the bridge.
  const staglet=young?1:0, hindTint=bull?0x513323:young?0xa2582c:0x794d37;
  const skin=rig(face,O,'Winter mask');
  g=skin;
  const skull=[
   [-.309,.019,-.021,.009],[-.268,.11,-.144,.143],
   [-.192,.182,-.212,.188],[-.118,.216,-.232,.214],
   [-.02,.249,-.248,.234],[.089,.241,-.257,.239],
   [.185,.208,-.236,.235],[.255,.172,-.208,.217],
   [.328,.139,-.182,.183],[.403,.119,-.175,.152],
   [.479,.101,-.184,.14],[.548,.079,-.195,.136],
   [.611,.062,-.193,.139],[.656,.045,-.174,.127],
   [.69,.017,-.144,.097],[.711,-.008,-.104,.052],
   [.716,-.032,-.072,.007]
  ];
  const soft=(x,u,s)=>Math.exp(-(((x-u)/s)**2));
  const keyAt=z=>{
   for(let j=0;j<skull.length-1;j++)if(z<=skull[j+1][0])return j+clamp((z-skull[j][0])/(skull[j+1][0]-skull[j][0]));
   return skull.length-1
  };
  const pupilZ=.234,pupilY=.046;
  const muse=(sectionData,y,side)=>{
   const [z,up,down,w]=sectionData,mid=(up+down)*.5,alt=(up-down)*.5;
   const d=(y-mid)/alt,k=clamp(1-d*d);
   const ear=soft(z,.1,.13),tip=ease((z-.376)*5.5);
   const cheek=soft(y,-.089,.1)*soft(z,.135,.13),tissue=soft(y,.055,.075)*soft(z,.229,.096);
   let x=w*k**(.48-tip*.126)*(1-.09*d*(1-tip));
   x*=1+.065*cheek-.056*tissue+.068*soft(y,.112,.058)*soft(z,.22,.12);
   x*=1-.042*soft(y,-.093,.014)*ease((z-.455)*8);
   x*=1+.04*staglet*ear;
   return [side*x,y,z]
  };
  function nearSide(z,y,s,raise=.0){
    let v=muse(section(skull,keyAt(z)),y,s);v[0]+=s*raise;return v
  }
  function facialTint(p){
    let x=abs(p[0]),y=p[1],z=p[2];
    const zyg=soft(z,.17,.21),m=soft(z,.5,.17);
    let col=rgb(hindTint,bull?0x926344:young?0xb66a3b:0xa2724d,ease((z+.133)*3.41));
    col=rgb(col,0x35251d,soft(x,0,.11)*ease((y-.035)*6.5)*ease((z+.186)*6)*.76);
    col=rgb(col,0x4f3628,soft(x,0,.093)*m*ease((y+.041)*10)*.71);
    col=rgb(col,0x663d29,soft(y,-.097,.111)*zyg*.59);
    const orbital=hypot((z-pupilZ)/.125,(y-pupilY+.21*(z-pupilZ))/.096);
    col=rgb(col,0xdcb585,soft(orbital,1.09,.47)*ease((x-.082)*11)*.81);
    col=rgb(col,0x271d18,ease((1.22-orbital)*2.2)*ease((x-.102)*13)*.93);
    col=rgb(col,0x33201b,soft(y,.002-.28*(z-.302),.023)*soft(z,.302,.063)*.78);
    col=rgb(col,0x5d3b29,soft(y,-.103,.047)*soft(z,.315,.093)*.64);
    col=rgb(col,0xe2bf8f,soft(y,-.137-.019*sin(z*6),.044)*soft(z,.38,.22)*.73);
    col=rgb(col,0xdbc097,ease((z-.365)*5.5)*ease((.068-y)*11.4)*.93);
    col=rgb(col,0xf9deae,ease((z-.271)*4.4)*ease((-y-.09)*13.3)*.81);
    col=rgb(col,0x5a392a,ease((z-.50)*12)*ease((y+.047)*15)*.79);
    col=rgb(col,0x47352a,ease((z-.525)*9)*soft(y,-.103,.019));
    col=rgb(col,0x2f241e,ease((z-.615)*15)*ease((y+.127)*33));
    return col
  }
  const N=36;
  let prev;
  for(let i=0;i<=(skull.length-1)*3;i++){
   const sec=section(skull,i/3),ring=[];
   for(let j=0;j<N;j++){
    const a=j/N*TAU,y=sec[2]+(.5+.5*cos(a))*(sec[1]-sec[2]);
    let p=muse(sec,y,sin(a)<0?-1:1);
    p.tint=facialTint(p);ring.push(p)
   }
   if(prev)for(let j=0;j<N;j++){
    const n=(j+1)%N; surf([prev[j],ring[j],ring[n],prev[n]],lilac)
   }
   prev=ring
  }
  // Wet dark nose, with a flat bridge, broad flattened pad, a cleft and
  // recessed oval nostrils. Fresnel reflections are confined to the pad.
  const leather=[
   [.563,.070,.041,.021],[.598,.071,-.009,.102],
   [.635,.059,-.061,.128],[.666,.045,-.077,.133],
   [.696,.028,-.082,.118],[.714,.005,-.081,.103],
   [.723,-.027,-.074,.08],[.727,-.05,-.066,.025],
   [.728,-.057,-.061,.001]
  ];
  prev=null;
  for(let i=0;i<=(leather.length-1)*2;i++){
   const [z,t,b,w]=section(leather,i/2),ring=[];
   for(let j=0;j<28;j++){
    const a=j*TAU/28,u=sin(a),v=cos(a),x=w*Math.sign(u)*abs(u)**.86;
    const y=b+(t-b)*(.5+.5*Math.sign(v)*abs(v)**.83);
    let p=[x,y,z-.008*soft(x,0,.02)*ease((z-.67)*18)];
    p.tint=rgb(0x161315,0x393035,clamp(.4+.38*v-.4*soft(x,0,.046)));
    ring.push(p)
   }
   if(prev)for(let j=0;j<28;j++){
    const k=(j+1)%28;surf([prev[j],ring[j],ring[k],prev[k]],ink,2)
   }
   prev=ring
  }
  for(let s of both){
   const p=(x,y,z)=>[s*x,y,z];
   const ori=p(.112,-.012,.699),ang=.71;
   const skinPt=(a,b,c)=>A(ori,s*(cos(ang)*a+sin(ang)*c),b,-sin(ang)*a+cos(ang)*c);
   let row;
   for(let [r,d,v] of [[1.45,-.017,0x211e1b],[1.12,.0001,0x312a28],[.98,.0015,0x463b34],[.84,.002,0x141016],[.61,.0002,0x090708],[.01,.0002,0x080708]]){
    const pts=[];
    for(let i=0;i<18;i++){
      let a=TAU*i/18,x=cos(a)*r;
      const pt=skinPt(x*.05,r*sin(a)*.025*(1+.19*x)+.009*x-.009*x*x,d-.016*x*x);
      pt.tint=v;pts.push(pt)
    }
    if(row)for(let i=0;i<18;i++){let k=(i+1)%18;surf([row[i],row[k],pts[k],pts[i]],v,2)}
    row=pts
   }
   // Lips and chin follow the same profile as the face, even in a calf.
   const lip=[[.429,-.089],[.48,-.093],[.547,-.101],[.604,-.108],[.652,-.115],[.676,-.114],[.695,-.111],[.705,-.109],[.711,-.103]];
   curve([...lip.map(([z,y])=>nearSide(z,y,s,.001)),[0,-.102,.712]],[.0001,.0025,.004,.005,.006,.006,.006,.005,.005,.004],0x382521,5,1,2);
   for(let j=0;j<17;j++){
     const y=-.053-.029*sin(j*4.23),z=.531+.073*cos(3.31*j),o=nearSide(z,y,s,.001);
     oval(o,.002,.002+(j%3)*.0006,.003,0x64412a,5,1);
     if(j%3===0)stem([o,A(o,.023*s,-.003,.009),A(o,.032*s,-.024-.012*sin(j),.018)],[.001,.0007,.0001],0xe6ccab,3)
   }
   // Gently folded eyelids sit over an almond-shaped limbus. The entire
   // cornea lives on the original blink hinge.
   const e=rig(face,nearSide(pupilZ,pupilY,s,-.0015),'Fallow eye');
   g=e;e.scale.set(.721,.69,.681).multiplyScalar(young?1.23:1);
   e.rotation.y=s*1.185;e.rotateX(.121);e.rotateZ(-s*.555);
   let last;
   for(const [r,z,col] of [[1.54,-.061,0x7b573a],[1.29,-.023,0x462e21],[1.1,.008,0x201811],[1,.016,0x170f0d],[.918,.017,0x29201b],[.84,.021,0x563419],[.68,.026,0x6a3d15],[.55,.03,0x361f0e],[.51,.031,0x14100e],[.17,.037,0x0c0908],[.004,.037,0x100d08]]){
     let rim=[];
     for(let j=0;j<24;j++){
       const a=TAU*j/24,d=cos(a),u=sin(a),h=.021*d;
       const x=.085*r*d*(1-.08*d),y=r*((u>0?.059:.051)*u*(1-.19*d*d)+h);
       const v=p(x,y,z-.014*d*d*r*r);
       v.tint=(r<.9&&r>.55&&u<0)?rgb(col,0xa76f32,-.24*u):col;
       rim.push(v)
     }
     if(last)for(let j=0;j<24;j++){
       const k=(j+1)%24;
       surf([last[j],last[k],rim[k],rim[j]],col,r>.98?0:2)
     }
     last=rim
   }
   oval(p(-.021,.014,.035),.014,.009,.006,0xfdf6e5,8,1);
   oval(p(.011,.021,.034),.005,.005,.004,0x98c0d9,6,1);
   const lid=[p(-.093,-.022,.008),p(-.068,.022,.017),p(-.02,.05,.021),p(.039,.052,.018),p(.081,.024,.009),p(.101,.023,.005)];
   curve(lid,[.002,.009,.012,.012,.006,.0001],0x201411,6);
   for(let j=0;j<13;j++){
     const u=-.7+j*.117;
     const v=p(.075*u,.046*sqrt(1-u*u)+u*.019,.021-.011*u*u);
     stem([v,A(v,s*.005,.002,.009),A(v,s*.018,.005+.003*cos(j*1.31),.021+.005*sin(j*4.9))],[.002,.0014,.0001],0x291e14,3)
   }
   // Long cupped ears: a chocolate edge and a softly lit inner fan. Fine
   // tufts over the base break up the silhouette between ear and cheek.
   const ear=rig(head,p(.129,.055,-.152),'Ear');
   g=rig(ear,O,"Pinna");ear.scale.setScalar(young?.96:bull?.85:.9);
   const rim=(u,v,n)=>{
    const width=.026*(1-u)+.108*max(0,sin(PI*u))**.82+.003;
    const depth=.063*sin(PI*u);
    return p(.444*u-.71*v*width,.337*u+.731*v*width+.035*sin(PI*u),-.033*u+depth*v*v+(.009+.016*u)*v+n)
   };
   let prior;
   for(let j=0;j<=18;j++){
    const u=j/18,row=[];
    for(let k=0;k<16;k++){
      const v=sin(k*TAU/16),n=cos(k*TAU/16),h=(.016+.026*sin(PI*u))*n;
      const vtx=rim(u,v,h);
      let col=n<.08?0x4d2e21:abs(v)>.83?0x714628:abs(v)>.42?0xe9cca2:0xbe8d62;
      vtx.tint=rgb(col,0x301e17,ease((u-.78)*5)*.81+.4*ease((.28-u)*4));
      row.push(vtx)
    }
    if(prior)for(let k=0;k<16;k++){
     const i=(k+1)%16;
     surf([prior[k],row[k],row[i],prior[i]],0x815330)
    }
    prior=row
   }
   for(let j=0;j<64;j++){
    const u=.078+.646*(j*.61803%1),v=(j*.41321%1-.5)*1.69,w=.014+.026*sin(u*PI);
    let a=rim(u,v,w),b=rim(u+.24*(1-u)+.042*cos(j),v*.63,w+.014);
    tri(a,A(a,s*.01,-.008,0),b,j%3===0?0xbd915f:0xe6c697);
   }
   g=skin;
  }
  // Loose points of fur in the beard, the cheek tufts and the forelock.
  for(let j=0;j<128;j++){
   const s=j%2===0?-1:1,z=-.178+.606*(j*.61803%1);
   const sectionData=section(skull,keyAt(z)),y=sectionData[2]+(j*.7548%1)*.127;
   const v=muse(sectionData,y,s);
   const l=(.012+.029*(j*.3979%1))*ease((.45-z)*3.7);
   let b=A(v,.014*s,-l,-l*.7);
   tri(v,A(v,s*.0025,-.001,.011),b,facialTint(v))
  }
 }
 // Mature six-point wapiti rack. Broad tapered beams sweep back and apart.
 // The two sides are grown from matching stations with slight differences.
 g=head;
 if(bull)for(const s of both){
  const J=(a,b,c)=>[s*a*(1+s*.024),(b-.074*ease((b-.3)*.95))*(1+s*.021)+s*.015*sin(c*9),c+s*.032*sin(b*3.21)];
  const beam=[
   J(.147,.158,-.045),J(.226,.318,-.114),J(.302,.479,-.233),
   J(.45,.613,-.478),J(.596,.724,-.802),J(.715,.813,-1.037),
   J(.753,.958,-1.255),J(.715,1.143,-1.459),J(.652,1.234,-1.526)];
  const tines=[
   [beam[1],J(.282,.368,.014),J(.328,.475,.214),J(.334,.689,.312),J(.316,.802,.315)],
   [beam[2],J(.35,.547,-.115),J(.395,.705,-.031),J(.386,.938,-.007),J(.35,1.031,-.061)],
   [beam[3],J(.526,.743,-.408),J(.557,.961,-.332),J(.524,1.173,-.365)],
   [beam[4],J(.657,.883,-.782),J(.679,1.152,-.717),J(.633,1.357,-.613),J(.576,1.49,-.575)],
   [beam[6],J(.774,1.07,-1.19),J(.778,1.256,-1.083),J(.71,1.41,-1.021)]];
  for(const [j,path] of [beam,...tines].entries()){
    let r=j===0?[.095,.093,.081,.073,.064,.052,.045,.022,.002]:
     j===4?[.062,.05,.036,.022,.0018]:
     path.length===4?[j===5?.042:.056,.038,.023,.0018]:
        [j===1?.065:.061,.048,.034,.018,.0019];
    const div=4,n=(path.length-1)*div+1,tint=[];
    for(let k=0;k<n;k++){
      const f=k/(n-1),bleached=ease((f-(j?.46:.7))*(j?1.9:3.3));
      let c=rgb(j===0?0x4e3120:0x785339,0xaa7945,ease(f*2.35));
      tint.push(rgb(c,0xedd6a1,bleached));
    }
    rackWork=true;curve(path,r,tint,j?8:12,0,div);rackWork=false
  }
  for(let j=0;j<15;j++){
    const a=TAU*j/15;
    const stud=A(mix(beam[0],beam[1],.51),.086*cos(a),-.031*s*cos(a)+.021*sin(a),.077*sin(a));
    oval(stud,.026,.027,.028,j%2?0x805234:0x503523,5);
  }
 }

  for(let front of [1,0])for(let s of both){
  const h=front?.108:.147,z=front?.694:-.785,x=s*(front?.266:.253),l=front?.555:.658,b=front?.467:.588,d=front?.558:.498,
    thigh=rig(body,[x,h,z],front?'Shoulder':'Haunch'),shank=rig(thigh,[0,-l,0],'Knee'),shin=rig(shank,[0,-b,0],'Hock'),hoof=rig(shin,[0,-d,0],'Cloven hoof');
  g=thigh;
  // Forelegs carry the chest on a straight column. The stifle on the rear
  // leg sits forward, under the warm coat of the haunch.
  const legColor=front?[0x5f3a2c,0x593725,0x583727,0x69432e,0x74462c,0x68422b,0x5e3c29,0x543425]:[0xce9c6c,0xc49260,0xbd8b5c,0xa36d42,0x905e3a,0x784a2b,0x67402b,0x603a25];
  if(front){
   stem([[-s*.122,.28,-.09],[-s*.068,.155,-.07],[-s*.018,-.035,.008],[.01*s,-.21,.027],[0,-.34,.003],[-.011*s,-.448,-.035],[0,-l+.042,-.026],[0,-l,0],[0,-l-.074,-.009]],
    [[.096,.19],[.145,.26],[.182,.306],[.169,.267],[.145,.226],[.123,.177],[.11,.129],[.101,.119],[.065,.053]],legColor,16,0,X,true);
  }else{
   stem([[-s*.096,.237,-.024],[-s*.044,.16,-.052],[-s*.014,.026,-.035],[0,-.126,-.048],[.008*s,-.273,-.068],[0,-.416,-.08],[0,-.527,-.051],[0,-l+.047,-.013],[0,-l,.022],[0,-l-.073,.027]],
   [[.103,.213],[.147,.299],[.187,.36],[.209,.399],[.195,.386],[.175,.32],[.147,.229],[.125,.154],[.105,.122],[.069,.078]],legColor,18,0,X,true);
  }
  g=shank;
  stem([[0,.087,.008],[0,.021,0],[0,-b*.125,.001],[0,-b*.316,-.014],[0,-b*.563,-.009],[0,-b*.792,-.011],[0,-b*.92,-.012],[0,-b,.003],[0,-b-.078,.018]],
    front?[[.049,.081],[.097,.124],[.103,.121],[.09,.103],[.073,.081],[.068,.071],[.074,.078],[.078,.086],[.062,.064]]:
    [[.062,.094],[.102,.137],[.117,.145],[.109,.139],[.093,.105],[.073,.082],[.079,.102],[.082,.101],[.059,.047]],
    [0x573727,0x623c29,0x72472e,0x754a30,0x69432e,0x5e3a28,0x593726,0x523526,0x513729],14,0,X,true);
  if(!front)oval([0,-b+.02,-.054],.066,.095,.061,0x593927,9);
  g=shin;
  stem([[0,.034,0],O,[0,-d*.103,.004],[0,-d*.238,0],[0,-d*.54,-.003],[0,-d*.77,-.006],[0,-d*.898,-.009],[0,-d*.976,-.01],[0,-d-.032,0],[0,-d-.068,.019]],
    [[.066,.073],[.079,.093],[.071,.082],[.058,.073],[.049,.061],[.051,.058],[.058,.068],[.065,.071],[.066,.065],[.056,.052]],
    [0x513225,0x533426,0x543827,0x65402b,0x63422c,0x533525,0x483020,0x41271d,0x453020,0x4a3021],12,0,X,true);
  g=hoof;
  stem([O,[0,-.061,.014],[0,-.094,.023],[0,-.129,.053]],
    [[.062,.058],[.067,.072],[.071,.074],[.065,.038]],[0x473022,0x553727,0x684431,0x36261e],12,0,X,true);
  for(let a of both){
    stem([[.031*a,-.071,.014],[.034*a,-.096,.024],[.039*a,-.148,.058],[.043*a,-.175,.069],[.042*a,-.18,.068]],
    [[.022,.042],[.036,.063],[.041,.087],[.04,.099],[.036,.096]],[0x715b48,0x403327,hoofBlack,0x211812,0x231d15],11,0,X,true);
    oval([a*.027,-.061,-.053],.016,.033,.017,0x392819,7,0,-.18*a)
  }
 }
  let furSeed=948;
 const random=()=>((furSeed=Math.imul(furSeed,1664525)+1013904223>>>0)*2.3283064365386963e-10);
 // Short tapered guard hairs along the outline break up the transition
 // between pelt and mane. They are baked into the existing coat meshes.
 function fringe(p,n,c,joint){
   const mane=joint===neck,side=joint===body;
   const count=p.length;
   const a=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),l=new T.Vector3();
   for(let i=0;i<count;i+=9){
     a.fromArray(p,i);u.fromArray(p,i+3).sub(a);v.fromArray(p,i+6).sub(a);
     let area=w.crossVectors(u,v).length()*.5;
     if(area<.0004)continue;
     let samples=Math.floor(area*(mane?435:side?182:155)+random());
     for(let j=0;j<samples;j++){
       let f=random(),g=random();if(f+g>1){f=1-f;g=1-g}
       b.copy(a).addScaledVector(u,f).addScaledVector(v,g);
       if(!mane&&!side&&b.y<-.43)continue;
       const k=i/3;
       w.copy(n[k]).multiplyScalar(1-f-g).addScaledVector(n[k+1],f).addScaledVector(n[k+2],g).normalize();
       const rn=random(),length=(mane?.038:side?.029:.024)+rn*(mane?.062:.033);
       d.set((random()-.5)*.24,side?-.48:-1,side?-1:random()*.44-.46);
       d.addScaledVector(w,-d.dot(w)).normalize();
       l.crossVectors(d,w).normalize().multiplyScalar(.002+random()*.005);
       d.multiplyScalar(length).addScaledVector(w,.007+rn*(mane?.023:.014));
       b.addScaledVector(w,-.002);
       p.push(b.x-l.x,b.y-l.y,b.z-l.z,b.x+l.x,b.y+l.y,b.z+l.z,b.x+d.x,b.y+d.y,b.z+d.z);
       const col=.71+random()*.61;
       const norm=w.clone();
       n.push(norm,norm,norm);
       for(const bright of [.91,.98,1.23])for(let h=0;h<3;h++)c.push((c[i+h]*(1-f-g)+c[i+h+3]*f+c[i+h+6]*g)*col*bright);
     }
   }
 }
 for(const [joint,layers] of parts)layers.forEach(({p,c,n,grain},m)=>{
  // Blend all connected coat surfaces in a shared rest frame. The field
  // crosses the rigid joints so hair, pigment and highlights flow over them.
  const fore=joint.name==='Shoulder',hind=joint.name==='Haunch',thigh=fore||hind;
  if(m===0&&(thigh||joint===body||joint===neck||joint.name==='Knee'||joint.name==='Hock')){
    const color=new T.Color(),tc=new T.Color(),tmpCol=new T.Color(),vec=new T.Vector3();
    const tilt=fore?.09:hind?-.374:joint===neck?.13:0,cs=cos(tilt),sn=sin(tilt);
    const bent=thigh||joint===neck;
    for(let k=0;k<p.length;k+=3){
      let x=p[k],y=p[k+1],z=p[k+2],v=n[k/3].clone().normalize();
      const X=x+(bent?joint.position.x:0),Y=y*cs-z*sn+(bent?joint.position.y:0),Z=z*cs+y*sn+(bent?joint.position.z:0);
      const ax=abs(X);
      color.fromArray(c,k);
      if(joint===body||bent){
        const neckLine=ease((Z+.004-.22*Y+.024*cos(16*Y))*1.84+.32*ease((Y-.15)*2.85));
        const rump=ease((-Z-.932+.4*Y+.42*Y*Y)*4.92);
        const weight=thigh?ease((y+.49)*3.51):joint===neck?ease((.52-Y)*4.5):1;
        tc.setHex((young?0xd28448:bull?0xc69260:0xc5a16f)).lerp(tmpCol.setHex(young?0xb76a36:bull?0xad7d53:0xb5926d),ease(Z+.92));
        tc.lerp(tmpCol.setHex(young?0x974923:bull?0x865636:0x886847),ease((Y-.2)*4.6));
        tc.lerp(tmpCol.setHex(0xe2b984),ease((-Y-.13)*3.7));
        tc.lerp(tmpCol.setHex(0xf1d49d),rump);
        tc.lerp(tmpCol.setHex(young?0x98572e:bull?0x4c3023:0x774d35),neckLine);
        // Preserve the little patches, which share the body draw call.
        if(young&&joint===body&&color.r>.84&&color.g>.635)tc.copy(color);
        tc.multiplyScalar((.95+.09*ease((Y+.3)*2))*(1+.029*sin(87*Y+7*cos(17*Z))+ .042*sin(29*Y-8*Z)));
        color.lerp(tc,weight);
        if(!bull&&joint===neck)color.lerp(tmpCol.setHex(young?0x9d6135:0x7c543d),.38*ease((Y-.34)*5));
        if(thigh||joint===neck){
          const lift=Y*1.63,frontness=Z<-.79?(Z+.79)*2.7:Z>.67?(Z-.67)*2.24:0;
          vec.set(X*2.45,cs*lift+sn*frontness,cs*frontness-sn*lift).normalize();
          v.lerp(vec,weight*(joint===neck?.75:.934)*ease((ax-.09)*5.68)).normalize();
        }
        // Shade across the shoulder as a single rounded surface. A smooth
        // fade over the shoulder blade keeps the lighter coats continuous.
        if(!bull&&(joint===neck||joint===body||fore)){
          const lift=ease((Y+.17)*3.4);
          const fade=ease((Z-.08)*3.7)*ease((1.175-Z)*3.38)*lift*ease((.91-Y)*3.5);
          const edge=.65*Y+.045*sin(Z*16)+.012*cos(Y*31);
          const tint=tc.setHex(young?0x984d29:0x765039).lerp(tmpCol.setHex(young?0xa25f32:0x846046),ease(1.25-Z-edge));
          color.lerp(tint,fade*.91);
          const ny=1.56*Y-.03,nz=(Z-.458)*.91;
          vec.set(X*2.62,cs*ny+sn*nz,cs*nz-sn*ny).normalize();
          v.lerp(vec,.88*fade).normalize()
        }
        const internal=ease((.245-ax)*6.4)*ease((-Y-.17)*5);
        color.multiplyScalar(1-internal*.38);
      }else{
        const light=.8+.2*ease(Math.abs(y)*10)+.09*(x*7);
        color.multiplyScalar(light);
        if(y>-.125){
          v.y*=1-.77*ease((y+.125)*9.5);v.normalize();
        }
      }
      n[k/3]=v;
      color.toArray(c,k);
    }
  }
  if(m===0&&(joint===body||joint===neck||thigh))fringe(p,n,c,joint);
  
  // Pigment lies in each joint's native space. Keep the mask on the
  // muzzle, the buff eye surround and the bars inside the ears in place
  // even while the rig is sniffing the snow.
  if(m===0){
    const coat=new T.Color(),wash=new T.Color();
    const dye=(pigment,weight)=>coat.lerp(wash.setHex(pigment),clamp(weight));
    for(let i=0;i<p.length;i+=3){
      const y=p[i+1],z=p[i+2],x=abs(p[i]);coat.fromArray(c,i);
      if(joint.name==='Fallow eye'&&coat.r>.09)dye(0x4b3024,.78);
      if(joint===face&&coat.r>.046){
        const orbital=(y-.058)/.113,depth=(z-.253)/.14,r=sqrt(orbital*orbital+depth*depth);
        const side=ease((x-.10)*7);
        const cheek=ease((.11-y)*5.3)*ease((z+.04)*7)*ease((.54-z)*5);
        
        dye(0x68422d,.42*cheek);
        dye(0xa16f46,.53*ease((y+.07)*5)*ease((z-.04)*4));
        dye(0x452c21,.58*ease((.118-x)*9)*ease((y+.04)*9));
        dye(0xecc187,.65*side*ease((1.46-r)*1.49));
        dye(0x2c1f19,.91*side*ease((1.05-r)*2.7));
        const blaze=ease((z-.36)*5)*ease((.074-y)*8);
        dye(0xf8deab,blaze*.8);
        dye(0xe6c396,ease((z-.11)*4)*ease((-.094-y)*9)*.72);
        dye(0x4a3427,.62*ease((z-.48)*8)*ease((y+.045)*13));
        dye(0x6b4735,.87*ease((.122-z)*5.9));
        // The darker rim over the wet portion of the muzzle.
        dye(0x3f3025,.69*ease((z-.49)*8)*ease((y+.07)*14));
      }else if(joint===head&&!grain[i/3]&&y<.21){
        dye(0x69432e,.88);dye(0x35221b,.34*ease((y-.07)*9));
      }else if(joint.name==='Ear'){
        if(coat.r>.257)dye(0xf2d8b0,.64);
        else dye(0x37211b,.78*ease((x-.21)*5));
      }else if(joint===body||joint===neck||thigh){
        const Z=z+(joint===body?0:joint.position.z);
        const Y=y+(joint===body?0:joint.position.y);
        const a=abs(p[i]+(joint===body?0:joint.position.x));
        let top=ease((Y-.19)*4.3),upper=ease((Y+.12)*3.3),inner=ease((.294-a)*5.8);
        let rump=-Z-.998+.29*Y+.35*Y*Y;
        const hi=ease((.72-Z)*3.7)*(young?.46:1);
        if(joint===body||hind){
          if(!young||coat.r<.74){
            let waist=ease((Z+.81)*3.5)*ease((.44-Z)*3.);
            dye(0x886446,hi*(.22+.055*waist)*(1-top));
            dye(0x7c4f34,ease((Y-.245)*5.8)*.64);
            dye(0x452b23,ease((.145-a)*7.1)*ease((Y-.18)*6.1)*.59);
            dye(0x55321c,(1-ease(abs(rump-.014)*12.5))*.89*hi);
            dye(0xffdf9c,ease((rump-.013)*8)*.93);
          }
        }
        const ridge=(1-ease(abs(Y-.265-.07*sin(Z*6))*8))*.14;
        coat.multiplyScalar((.87+.24*upper+.074*top+ridge)*(1-.31*inner*ease((-Y-.21)*5)));
        if(joint===neck){
          dye(bull?0x64402d:young?0xa5673d:0x81573e,.23*ease((Y+.09)*2));
          coat.multiplyScalar(.96+.12*ease((Y+.27)*2)+.103*sin(y*5+z*11)*ease((z+.43)*2));
          dye(bull?0x613b28:young?0xb26e46:0x865638,.43*ease((z+.21)*2.3)*ease((.30-x)*6.1));
        }
        if(!bull){
          const lift=ease((Y+.10)*3.38),b=joint===neck?.95:1;
          let f=ease((Z-.15)*3.72)*ease((1.247-Z)*3.02)*lift*ease((.95-Y)*3.41);
          if(young&&joint===body&&coat.r>.52)f=0;
          dye(young?0x9c542b:0x744d37,.67*f);
          coat.multiplyScalar(b===1?1:1-.084*f);
        }
      }else if(joint.name==='Hock'||joint.name==='Knee'||joint.name==='Cloven hoof'){
        coat.multiplyScalar(.76+.18*ease((p[i]*Math.sign(joint.parent.position.x)+.06)*5));
        if(joint.name==='Hock')dye(0x38271f,.68*ease((-y-.26)*4));
      }
      if(m===0&&joint===head&&!grain[i/3]&&z>-.26&&y<.23&&abs(p[i])>.1){
        let high=ease((z+.24)*3.7);
        const nv=n[i/3].clone().normalize();
        // Soften the light across the overlapping cheeks, blending to the
        // same broad normal at the edge of the brow and face groups.
        const v=new T.Vector3(p[i],.88*y,.004).normalize();
        n[i/3]=nv.lerp(v,.73*high).normalize();
      }
      if(joint===face&&z<.085&&x>.112&&coat.r>.08){
        const nv=n[i/3].clone().normalize(),w=ease((.085-z)*11);
        n[i/3]=nv.lerp(new T.Vector3(p[i],.79*y,.008).normalize(),.86*w).normalize();
      }
      coat.toArray(c,i);
    }
  }
  let ns=new Float32Array(p.length);for(let j=0;j<n.length;j++)n[j].normalize().toArray(ns,j*3);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setAttribute('normal',new T.BufferAttribute(ns,3));geo.computeBoundingSphere();

   // Planar projections chosen per joint follow the lie of the coat.
   if(m===0){
     const uv=new Float32Array(p.length/3*2);
     const rack=new Float32Array(p.length/3);
     geo.setAttribute('rack',new T.BufferAttribute(rack,1));
     let vertical=['Knee','Hock','Brush','Shoulder','Haunch','Neck'].includes(joint.name);
     for(let j=0,k=0;j<p.length;j+=3,k+=2){
       let x=p[j],y=p[j+1],z=p[j+2];
       if(thigh)rack[j/3]=-.88*ease((y+.46)*4.2);
       if(joint===neck)rack[j/3]=-.84*ease((.25-y)*2.4);
       if(joint===face)rack[j/3]=-.90*ease((.22-z)*5.6);
       if(joint===head)rack[j/3]=-.73*ease((.18-y)*6.9);
       if(joint.name==='Hock'||joint.name==='Knee')rack[j/3]=-.76*ease((y+.15)*6)-.65*ease((-y-.42)*7.7);
       if(grain[j/3]){
         rack[j/3]=1;uv[k]=grain[j/3][0];uv[k+1]=grain[j/3][1];continue;
       }
       if(thigh||joint===body||joint===neck){
         const tilt=fore?.09:hind?-.374:joint===neck?.13:0,cs=cos(tilt),sn=sin(tilt);
         const X=x+(joint===body?0:joint.position.x),Y=y*cs-z*sn+(joint===body?0:joint.position.y),Z=z*cs+y*sn+(joint===body?0:joint.position.z);
         let turn=joint===neck?ease((Y-.28)*4):thigh?ease((-Y-.08)*3.4):0;
         // Groom the hindquarters in a curve and let locks hang down the throat.
         
         const flow=ease((-Z-.43)*1.78)*(.055+.026*cos(Y*7));
         if(joint===neck){
           uv[k]=(y+.14*z+x*.32)*1.08;
           uv[k+1]=(z+.51*x-.19*y+.045*cos(y*8+z*.7))*1.47;continue;
         }
         uv[k]=(Z+Y*.31+X*.27+turn*Y*.61+flow)*1.09;
         uv[k+1]=(Y-Z*.279+X*.4+.047*cos(Z*5+Y*2)-turn*Z*.34+flow*1.85+.008*sin(21*Z+3*Y))*1.06;
         continue;
       }
       const faceSize=joint===face||joint===head||joint.name==='Ear'?2.18:1.48;
       uv[k]=(vertical?y+z*.23+x*.64:z+y*.41+x*.28)*faceSize;
       uv[k+1]=(vertical?z+x*.68-y*.13:y-z*.24+x*.69+.019*sin(13*z+2*y))*faceSize;
     }
     geo.setAttribute('uv',new T.BufferAttribute(uv,2));
   }
   if(joint===neck&&m===0){
     // Two corrective shapes anchor the mane at the withers as the neck bows.
     // The fringe follows the same deformations as the fur beneath it.
     const half=new Float32Array(p),low=new Float32Array(p);
     const lift=[[-.32,.10],[-.29,-.086],[-.2,-.047],[-.109,.004],[-.055,.035],[-.018,.025],[-.009,.012],[0,0],[0,0]];
     const fold=[[-.52,.31],[-.576,-.018],[-.455,-.091],[-.33,-.129],[-.222,-.156],[-.125,-.138],[-.048,-.087],[0,0],[0,0]];
     for(let j=0;j<p.length;j+=3){
       const y=p[j+1],z=p[j+2],u=clamp((.4+y*.5+z)*.89)*7.27;
       if(u>=7)continue;
       const a=section(lift,u),b=section(fold,u),w=ease((y+.19-z*.34)*2.42);
       half[j+1]+=a[0]*w;half[j+2]+=a[1]*w;
       low[j+1]+=b[0]*w;low[j+2]+=b[1]*w;
     }
     geo.morphAttributes.position=[new T.BufferAttribute(half,3),new T.BufferAttribute(low,3)];
   }
   const mesh=new T.Mesh(geo,mats[m]);mesh.castShadow=mesh.receiveShadow=true;
   mesh.name=joint.name+' • '+['Coat','Bone','Gloss'][m];joint.add(mesh)
 });
 root.rotation.y=PI*.5;root.scale.set(scale,scale,scale);
 if(young)root.scale.multiply(new T.Vector3(.55,.621,.551));
 else if(!bull)root.scale.multiply(new T.Vector3(.849,.891,.889));
 return root;
 }
 return function makeStag3(role='bull'){
   if(role!=='calf'&&role!=='cow')role='bull';
   const template=templates[role]??=build(role);
   const outer=new T.Group(),root=template.clone(true);
   outer.add(root);outer.name='Valley '+role;
   const body=root.getObjectByName('Body'),neck=body.getObjectByName('Neck'),head=neck.getObjectByName('Brow'),tail=body.getObjectByName('Brush');
   const coatFold=neck.children.find(o=>o.morphTargetInfluences).morphTargetInfluences;
   const ears=[],eyes=[],legs=[];
   root.traverse(g=>{
     if(g.name==='Ear')ears.push([g,Math.sign(g.position.x)]);
     if(g.name==='Fallow eye')eyes.push(g);
     if(g.name==='Shoulder'||g.name==='Haunch'){
       const thigh=g,shank=g.getObjectByName('Knee'),shin=shank.getObjectByName('Hock'),hoof=shin.getObjectByName('Cloven hoof');
       legs.push({front:g.name==='Shoulder',s:Math.sign(g.position.x),h:g.position.y,z:g.position.z,l:-shank.position.y,b:-shin.position.y,d:-hoof.position.y,thigh,shank,shin,hoof});
     }
   });
   let clock=-1,walking=0,grazing=0,watch=0,stride=0;
   // head is the continuous lift of the muzzle. The same simulation drives all views.
   outer.userData.pose=(t,head,alarm,run,rest)=>animate(t,run,false,false,clamp(head),clamp(alarm),ease(rest||0));

   outer.userData.update=(t,walk=false,alert=false,forcedGraze=false)=>animate(t,walk,alert,forcedGraze);
   function animate(t,walk,alert,forcedGraze,lifted,alarm=0,rest=0){
     const direct=lifted!==undefined,stand=1-rest;
     const dt=clock<0?.5:max(0,min(.2,t-clock));
     clock=t;
     walking+=(Number(!!walk)-walking)*(1-Math.exp(-dt*11));
     watch=direct?alarm:watch+(Number(!!alert)-watch)*(1-Math.exp(-dt*7));
     stride+=dt*(walk==='passing'?(role==='calf'?.83:.61):direct?(role==='calf'?2.82:2.04):.9);
     const f=walking*stand,step=TAU*stride,breath=sin(t*1.92)*stand,p=(t%15.7)/15.7;
     grazing+=(((walk||alert)?0:forcedGraze?1:ease((p-.36)/.12)-ease((p-.71)/.12))-grazing)*(1-Math.exp(-dt*4.4));
     const dip0=direct?(1-lifted)*(1-f):grazing;
     const dip=dip0*stand;
     const y=1.65-1.258*rest+.009*breath*(1-f)-.067*dip+f*(direct?.086:.026)*cos(2*step+.85),z=-.03*dip;
     const pitch=.112*dip;
     body.position.set(.021*sin(step)*f,y+.237*sin(rest*PI),z);
     neck.position.set(.031*rest,.15-.082*dip-.10*rest,.599+.235*dip+.16*rest);
     neck.scale.y=1+.157*dip;
     const bow=clamp(dip*(direct?1:.927));
     coatFold[0]=4*bow*(1-bow);coatFold[1]=bow*(2*bow-1);
     body.rotation.set(pitch,0,-1.441*rest);
     neck.rotation.x=.212+(direct?(role==='calf'?1.675:1.563):1.439)*dip-.021*breath-.212*watch*stand+.081*f+.054*f*sin(step*2);
     neck.rotation.x+=(.97-neck.rotation.x)*rest;
     neck.rotation.y=.163*rest;
     head.rotation.set(-.148-.305*dip-.013*breath+.051*watch-.071*f*sin(step*2-.389),(.182*sin(.92*t)+.061*cos(t*1.76))*(1-.71*f)*(1-.68*dip),-.026*breath+.051*dip);
     head.rotation.x+=(-.37-head.rotation.x)*rest;
     head.rotation.y+=(-.35-head.rotation.y)*rest;
     head.rotation.z+=((role==="bull"?.694:.06)-head.rotation.z)*rest;
     tail.rotation.set(.059*breath+.271*f+.08*f*sin(step*2),.11*sin(t*2.71)+.121*f*sin(step)+.32*max(0,sin(t*1.27))**16,.051*breath);
     for(let [o,k] of ears)o.rotation.set(-.131*dip,k*(.074*breath+.33-.27*watch),k*(.033*breath+.314*max(0,sin(t*2.46+k))**17-.18*f-.23+.12*watch));
     for(let [o,k] of ears){
       o.rotation.z+=k*(.165*watch-.46*rest);
       o.rotation.x+=.11*watch-.28*rest;
       if(k>0){o.rotation.z+=(role==='bull'?.50:.912)*rest;o.rotation.y+=.62*rest}
     }
     for(let o of eyes)o.scale.y=(role==='calf'?.8763:.69)*(1-.82*pow(max(0,cos(t*1.763+2)),321))*(1-.98*rest);
     tail.rotation.y*=stand;
     for(let leg of legs){
       const {front,h,l,b,d,s,thigh,shank,shin,hoof}=leg;
       const u=(stride+(front?0:.21)+(s<0?.5:0)+.5)%1-.5,v=abs(u),plant=.298,a=clamp((v-plant)/(.5-plant)),lift=f*ease(a),length=1.1/(scale*.9);
       const travel=f*(u<0?1:-1)*length*(v<=plant?v:plant*(1-ease(a))+(.5-plant)*a*(1-a));
       // Fold the forelegs back at the wrists, tuck the hind feet forward under the belly.
       thigh.position.z=leg.z+(front?.142:-.071)*rest;
       thigh.position.x=s*((front?.266:.253)+(front?.017:.101)*rest);
       const footZ=((front?.057-.032*dip:-.109)+s*(front?.133+.067*dip:-.152)*(1-f)+travel-z-h*sin(pitch)+leg.z*(1-cos(pitch)))*stand+rest*(front?-.459:.522),
       footY=.18+(front?.193:.184)*lift;
       const baseY=y+h*cos(pitch)-leg.z*sin(pitch);
       let ankle=(front?.007:-.136)+.4*lift-.372*travel-s*(front?.09+.054*dip:-.092)*(1-f);
       ankle+=((front?1.72:-1.68)-ankle)*rest;

   const reach=hypot(baseY-footY,footZ),straight=atan2(-footZ,baseY-footY),dc=1-(reach*reach+d*d-(l+b-.009)**2)/(2*reach*d),cone=acos(max(-1,1-.5*(dc+hypot(.022,dc))));
   ankle=straight+cone*Math.tanh((ankle-straight)/max(.045,cone));let dy=baseY-footY-d*cos(ankle),dz=footZ+d*sin(ankle),r=hypot(dy,dz);
   const dir=atan2(-dz,dy),sign=front?1:-1;
   const cap=l+b-.014,dr=r-cap,rad=r-(dr+hypot(.015,dr))*.5,bend=dir+sign*acos(max(-1,min(1,(l*l+rad*rad-b*b)/(2*l*rad)))),knee=dir-sign*acos(max(-1,min(1,(b*b+rad*rad-l*l)/(2*b*rad))));
   thigh.rotation.x=bend-pitch;shank.rotation.x=knee-bend;shin.rotation.x=ankle-knee;hoof.rotation.x=-ankle+.42*lift+(front?.97:-1.08)*rest;
   const stretch=1+(r/rad-1)*stand;
   shank.position.y=-l*stretch;shin.position.y=-b*stretch;
   thigh.rotation.z=0;shank.rotation.z=0;shin.rotation.z=0;
   if(rest){
     const upper=s<0, elbow=front?(upper?.22:-.021):(upper?-.65:-.34);
     const forearm=front?(upper?-.47:-.54):(upper?.53:.65);
     const wrist=front?(upper?.17:-.21):(upper?-.55:-.21);
     thigh.position.set(s*((front?.266:.253)-(upper?.012:.019)*rest),h,leg.z);
     thigh.rotation.x=thigh.rotation.x*stand+elbow*rest;
     shank.rotation.x=shank.rotation.x*stand+(forearm-elbow)*rest;
     shin.rotation.x=shin.rotation.x*stand+(wrist-forearm)*rest;
     hoof.rotation.x=hoof.rotation.x*stand+(front?-.44:.25)*rest;
     thigh.rotation.z=(upper?.056:-.066)*rest;
     shank.rotation.z=(upper?(front?.241:.314):.016)*rest;
     shin.rotation.z=(upper?-.059:-.055)*rest;
   }
  }
 }

   outer.userData.update(0);
   return outer;
 };
})();


