// Birch and Honey. Lofted collars, winter coats and articulated legs.
// +Y up, looking along -Z. Model units are metres.
function makeHound3(kind){
 const T=THREE, {sin,cos,PI,sqrt,pow,abs,min,max}=Math, TAU=2*PI, husky=kind!=='honey', V=(...q)=>new T.Vector3(...q);
 const root=new T.Group();root.name=husky?'Birch':'Honey';
 const joint=(parent,x=0,y=0,z=0)=>{const j=new T.Group();parent.add(j);j.position.set(x,y,z);return j};
 const body=joint(root),head=joint(body,0,.699,-.382),tail=joint(body,0,.553,.331),eyes=joint(head,0,.039,-.108),jaw=joint(head,0,-.043,-.096);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide});
 const cache=new Map(), palette=c=>{if(c.isColor)return c;if(!cache.has(c))cache.set(c,new T.Color(c));return cache.get(c)};
 const lerp=(a,b,q)=>a+(b-a)*q,clamp=v=>max(0,min(1,v)),ease=t=>clamp(t)**2*(3-2*clamp(t)),mix=(a,b,t)=>palette(a).clone().lerp(palette(b),ease(t));
 let seed=husky?4152:7893;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 /* HERDFALL: kind 'wolf' is a husky with wild colours and no red collar */
 const wolf=kind==='wolf';
 const cream=wolf?0xd9d2c4:husky?0xf5eee1:0xffdd9b,white=wolf?0xe6e0d4:husky?0xfff8ed:0xffeac2,light=wolf?0x9a9488:husky?0xa1a5af:0xe69b4e,mid=wolf?0x5e584e:husky?0x535669:0xb85e22,deep=wolf?0x2e2a26:husky?0x202338:0x793712,black=0x17151a,
   collar=wolf?0x7a7468:husky?0xad1c1b:0x006566,edge=wolf?0x8c867a:husky?0xf34427:0x079590,fold=wolf?0x5e584e:husky?0x690c14:0x00444c;
 const model=new Map();
 function batch(p){if(!model.has(p))model.set(p,{P:[],C:[],N:[],I:[]});return model.get(p)}
 // Each section of the form has centre and two radii. Curves use cubic interpolation.
 function loft(part,rows,shade,wool=0,n=20,l=3,mod=null){
  let b=batch(part),{P,C,N,I}=b,base=P.length/3,h=rows.length-1,s=h*l;
  function curve(t,k){
   t=max(0,min(h-.0001,t));let j=t|0,z=t-j,b=rows[j][k],c=rows[j+1][k],e=.5*(c-rows[max(0,j-1)][k]),f=.5*(rows[min(h,j+2)][k]-b);
   return b+z*(e+z*(3*(c-b)-2*e-f+z*(2*(b-c)+e+f)))
  }
  function point(t,a){
   let dy=curve(t+.01,1)-curve(t-.01,1),dz=curve(t+.01,2)-curve(t-.01,2),q=1/(Math.hypot(dy,dz)||1),x=cos(a),y=sin(a);
   let w=max(.00012,curve(t,3)),v=max(.00012,curve(t,4));
   let p=V(curve(t,0)+w*x,curve(t,1)+v*y*dz*q,curve(t,2)-v*y*dy*q);
   if(mod)mod(p,t/h,x,y);
   return p
  }
  for(let i=0;i<=s;i++)for(let j=0;j<n;j++){
   let a=j/n*TAU,t=i/l,u=i/s,x=cos(a),y=sin(a),p=point(t,a);
   let side=point(t,a+.001).sub(point(t,a-.001)).normalize(),axis=point(t+.005,a).sub(point(t-.005,a)).normalize();
   let normal=side.clone().cross(axis).normalize();
   if(wool&&i&&i<s)p.addScaledVector(normal,(rnd()-.5)*wool*.17);
   let col=palette(typeof shade==='function'?shade(u,x,y,p):shade).clone().multiplyScalar((wool?.916+.165*rnd():1)*(.92+.08*normal.y));
   P.push(p.x,p.y,p.z);C.push(col.r,col.g,col.b);N.push(normal.x,normal.y,normal.z);
   if(i<s){let q=base+i*n+j,r=base+i*n+(j+1)%n;I.push(q,r,q+n,r,r+n,q+n)}
  }
  // Short tapered tufts, sharing the lighting of the undercoat.
  if(wool)for(let i=1;i<s-1;i++)for(let j=0;j<n;j++){
   const idx=base+i*n+j,at=k=>V().fromArray(P,3*k),a=at(idx),d=at(base+i*n+(j+1)%n).sub(a),f=at(idx+n).sub(a),nrm=V().fromArray(N,3*idx);
   let spread=d.length()*f.length(),count=Math.min(7,Math.floor(spread*10300+rnd()));
   for(let k=0;k<count;k++){
    let w=wool*(.59+.69*rnd()),c=a.clone().addScaledVector(d,rnd()).addScaledVector(f,rnd()).addScaledVector(nrm,-.0007),
     blade=d.clone().normalize(),tip=c.clone().addScaledVector(nrm,w*(.21+rnd()*.28)).addScaledVector(f.clone().normalize(),w*.79).addScaledVector(blade,(rnd()-.5)*w*.55);
    // Comb hair behind the ears, toward the tail and down the chest.
    if(part===head&&c.z<-.089&&c.y<.095)continue;
    if(part===head&&c.y<.070&&c.z>-.135){
      tip.x+=nrm.x*w*.37;tip.y-=w*.42
    }else if(part===body&&c.z<-.16){
      tip.y=c.y-w*(.52+.52*rnd());tip.z=c.z+w*(.56+nrm.z*.83);tip.x+=nrm.x*w*.27;
    }else if(part===body)tip.y-=w*.42;
    else if(part===tail&&!husky)tip.y-=w*.58;
    blade.multiplyScalar(w*(.064+.108*rnd()));nrm.y-=.012;
    let q=P.length/3,col=V().fromArray(C,3*idx).multiplyScalar(.85+.31*rnd()),dir=nrm.clone().normalize();
    P.push(c.x-blade.x,c.y-blade.y,c.z-blade.z,c.x+blade.x,c.y+blade.y,c.z+blade.z,tip.x,tip.y,tip.z);
    for(let m of [1,1,1.12]){C.push(m*col.x,m*col.y,m*col.z);N.push(dir.x,dir.y,dir.z)}
    I.push(q,q+1,q+2)
   }
  }
 }
 function oval(parent,x,y,z,w,h,d,paint,roll=0,n=11){
  let rows=[],l=7;
  for(let i=0;i<=l;i++){let t=i*PI/l;rows.push([x,y,z-d*cos(t),sin(t)*w,sin(t)*h])}
  loft(parent,rows,paint,0,n,1,roll?((p)=>{let dx=p.x-x,dy=p.y-y;p.x=x+dx*cos(roll)-dy*sin(roll);p.y=y+dy*cos(roll)+dx*sin(roll)}):null)
 }

 // Wrapped slate mantle on Birch, warm copper saddle on Honey.
 function back(u,x,y,p){
   const rim=.053*sin(28*p.z)+.045*sin(31*p.z+14*x)+.034*sin(65*p.z+9*y);
   let a=y+rim+.08*p.z, front=ease((-.155-p.z)*7.6);
   if(!husky) return mix(mix(cream,0xf3ad53,(a+.96)*2),mid,.07+.59*ease((a-.09)*1.08));
   const grey=mix(0xc3c5cc,mid,.3+a+.27*sin(23*p.z)*.3);
   return mix(white,mix(grey,deep,(a-.13)*1.22+.18*front),(a+.74-.29*front)*4)
 }
 loft(body,[[0,.49,-.39,.002,.002],[0,.484,-.333,.116,.139],[0,.469,-.247,.163,.191],[0,.458,-.115,.169,.186],[0,.46,.034,.147,.16],[0,.49,.158,.124,.133],[0,.494,.268,.139,.144],[0,.483,.364,.126,.125],[0,.474,.419,.019,.025],[0,.47,.421,.001,.001]],back,husky?.035:.046,28,3);
 function mane(u,x,y,p){
    const band=(y+.54-.125*cos(12*x)-.055*sin(19*u)+.04*sin(24*x+u*9))*1.57;
    return husky?mix(mix(mid,deep,(u+.35)*.77),mix(0xcfd0d7,white,band),band+.35):
      mix(mix(mid,light,(u+.4)*.65),cream,(band-.3)*1.25)
 }
 loft(body,[[0,.296,-.225,.009,.005],[0,.331,-.241,.09,.081],[0,.399,-.258,.141,.132],[0,.483,-.257,.169,.165],[0,.57,-.287,.156,.158],[0,.655,-.325,.136,.142],[0,.739,-.367,.123,.109],[0,.775,-.389,.061,.055],[0,.78,-.397,.003,.003]],mane,husky?.033:.042,30,3);

 // Bias-cut trail kerchief. Two raised seams, a brass tag and a double knot.
 function dye(u,x,y){
  let folded=.52+.24*sin(14*x-u*7)+.17*cos(u*14+x*6)+.11*sin(24*x+u*4);
  let rim=ease(1-abs(u-.218)*34)+ease(1-abs(u-.785)*34);
  return mix(mix(fold,collar,folded+.13),edge,rim*.69+.056)
 }
 const hem=(p,u,x,y)=>{
   const a=max(0,y)**2*max(0,1-abs(x)*.943);
   const radius=.19+(.5-u)*.026-.057*(1-ease(u*7))-.066*ease((u-.83)*7)+.002*cos(x*17+u*5);
   p.x=radius*x;
   p.y=.572+.089*(u-.5)-.37*radius*y-.108*a*(1-u)+.012*x+.004*sin(9*x+u*4);
   p.z=-.296-.043*(u-.5)-.95*radius*y-.048*a*(1-u);
 };
 loft(body,[[0,.522,-.279,.128,.136],[0,.526,-.282,.184,.198],[0,.533,-.284,.184,.196],[0,.578,-.305,.175,.184],[0,.592,-.315,.167,.183],[0,.607,-.326,.17,.177],[0,.613,-.329,.14,.13]],dye,0,50,3,hem);
 oval(body,-.174,.577,-.287,.037,.03,.04,collar,.32);
 loft(body,[[-.178,.582,-.28,.01,.015],[-.19,.55,-.263,.015,.032],[-.194,.481,-.221,.009,.03],[-.185,.449,-.185,.003,.001]],dye,0,14,2);
 loft(body,[[-.176,.568,-.275,.008,.004],[-.184,.562,-.214,.014,.03],[-.173,.522,-.167,.015,.03],[-.168,.519,-.13,.001,.001]],collar,0,12,2);
 oval(body,-.006,.428,-.509,.005,.015,.005,0xe2b065);
 oval(body,-.006,.408,-.513,.021,.022,.006,(u,x,y)=>mix(0x9a5926,0xffdf8b,.61+y*.75+.2*x),0,22);
 oval(body,-.006,.408,-.519,.009,.009,.0015,0xd39439,0,10);
 // Rounded skull, cheek ruff and contrasting blaze.
 const flews=husky?0xeadfd2:0xf0bc76;
 function mask(u,x,y,p){
   const z=p.z,r=abs(p.x),eyeY=.039+(r-.06)*.085,orbital=Math.hypot((r-.063)/.04,(p.y-eyeY)/.031);
   const face=ease((-z+.012)*9.8),mottle=.002*sin(r*207-z*102);
   let skin;
   if(husky){
    const hood=ease((p.y+.041-(.093-.04*ease((r-.074)*24))*face+.013*sin(41*r)+mottle)*68);
    const cheeks=ease((p.y+.058)*11);
    skin=mix(mix(cream,white,cheeks),mix(mid,deep,.25+face*.5+p.y*3),hood);
    const blaze=ease((.012+.018*ease((.09-p.y)*23)-r+mottle)*97)*ease((.122-p.y)*29);
    skin.lerp(palette(white),blaze*face);
    skin.lerp(palette(0x272436),.89*ease(2.7-orbital*1.92)*face);
    const dots=Math.hypot((r-.068)/.031,(p.y-.078+.005*(r-.068)*25+.004*((r-.068)/.04)**2)/.0125);
    skin.lerp(palette(0xf5eee0),ease(1.9-dots*1.3)*face)
   }else{
    skin=mix(mix(0xf4bd77,light,(p.y+.035)*10),mid,(r-.08)*7+.47*ease((p.y-.037)*9));
    skin.lerp(palette(cream),ease((.06-r)*25)*face*.83);
    skin.lerp(palette(0x75351c),.89*ease(2.5-orbital*1.95)*face);
    skin.lerp(palette(0xffd091),ease(1.6-Math.hypot((r-.068)/.032,(p.y-.075)/.014))*face*.9);
   }
   return skin
 }
 loft(head,[[0,.013,-.156,.002,.002],[0,.013,-.142,.057,.062],[0,.013,-.125,.084,.086],[0,.013,-.093,.113,.111],[0,.013,-.042,.134,.13],[0,.009,.005,.134,.127],[0,.011,.068,.107,.097],[0,.015,.109,.056,.05],[0,.014,.124,.001,.001]],mask,husky?.017:.018,48,5,(p,u,x,y)=>{
    const r=abs(p.x);
    let u1=ease((.054-p.y)*10)*ease((p.z+.145)*12);
    p.x*=1+u1*(husky?.135:.09);
    p.z+=.005*ease(1.2-Math.hypot((r-.063)/.033,(p.y-.04)/.026))
 });
 // Muzzle, nose leather and lip. A small smile sweeps up into the cheek.
 const snout=husky?.244:.249;
 loft(head,[[0,-.022,-snout,.00015,.00015],[0,-.022,-snout+.014,.045,.034],[0,-.021,-.211,.055,.043],[0,-.015,-.172,.061,.046],[0,-.007,-.145,.065,.047],[0,-.007,-.105,.073,.047],[0,.004,-.076,.037,.017]],(u,x,y,p)=>{
   let surf=mix(white,husky?0xeaeaf0:0xf5b765,(y-.17)*1.34);
   return mix(flews,surf,.69+y*.62)
 },.006,32,3,(p,u,x,y)=>{p.y+=.012*ease((u-.48)*2.6)*ease(-y*2)-.003*cos(x*8)*ease(-y)});
 loft(head,[[0,.001,-snout-.013,.00015,.00015],[0,.002,-snout-.008,.029,.016],[0,.002,-snout+.004,.039,.025],[0,.002,-snout+.018,.037,.022],[0,.002,-snout+.031,.018,.01]],(u,x,y)=>mix(0x13131b,0x45414a,.08+.72*y+.18*x),0,25,3,(p,u,x,y)=>p.x*=.89+.22*y);
 oval(head,0,.021,-snout-.003,.014,.002,.0025,0x70696b);
 for(let s of [-1,1]){
   oval(head,s*.019,.002,-snout-.011,.010,.0056,.003,0x07080d,-s*.48);
   for(let i=0;i<5;i++){
    const yy=i%2*.013-.033,xx=.055+.0014*i+.002*(i%2);
    oval(head,s*xx,yy,-.204+i*.007,.0028,.0018,.002,0x806258,0,7);
   }
 }
 loft(head,[[0,-.05,-.229,.001,.001],[0,-.058,-.215,.04,.009],[0,-.055,-.182,.059,.016],[0,-.045,-.153,.068,.015],[0,-.036,-.132,.07,.011],[0,-.022,-.115,.075,.006],[0,-.017,-.104,.068,.001]],0x38202a,0,22,2);
 loft(jaw,[[0,-.025,-.13,.001,.001],[0,-.021,-.119,.042,.013],[0,-.021,-.088,.051,.022],[0,-.019,-.038,.061,.029],[0,-.009,.019,.065,.044]],(u,x,y)=>mix(flews,cream,.2+.8*u),.005,20,2);
 oval(jaw,0,-.003,-.071,.057,.014,.067,0x2e1b28);
 loft(jaw,[[0,-.019,-.154,.003,.001],[0,-.011,-.146,.026,.005],[0,.002,-.128,.029,.007],[0,.006,-.09,.033,.012],[0,.001,-.043,.037,.009]],(u,x,y)=>mix(0xb13356,0xfa969a,.56+.34*cos(x*4)+.31*y-.68*u),0,20,3);
 const ears=[];
 for(let s of [-1,1]){
  let socket=joint(eyes,s*.064,0,-.011);socket.rotation.y=-s*.47;
  oval(socket,0,-.001,.003,.033,.024,.014,husky?0x312932:0x583027,s*.02,19);
  oval(socket,0,0,-.006,.025,.020,.014,0x17121a,-s*.05,24);
  oval(socket,0,.001,-.014,.019,.018,.0085,(u,x,y)=>mix(husky?0x203249:0x482015,husky?0x7fbfe5:0xc87624,.5-.69*y),0,20);
  oval(socket,-s*.002,0,-.018,.012,.014,.0058,0x0c0b12,0,19);
  oval(socket,-s*.006,.006,-.024,.0046,.0047,.0027,0xfffeff,0,10);
  oval(socket,s*.007,-.006,-.023,.002,.002,.0019,0xabbccd,0,8);
  let ear=joint(head,s*(husky?.078:.097),.089,.008);
  ears.push({s,ear});
  if(husky){
   loft(ear,[[0,-.03,.002,.059,.042],[s*.006,.004,0,.059,.036],[s*.017,.044,.001,.053,.029],[s*.026,.084,.008,.036,.024],[s*.032,.119,.012,.017,.013],[s*.032,.127,.014,.002,.002]],(u,x,y)=>{
     let inside=ease((y-.538)*6)*ease((.88-u)*11);
     let col=mix(0xa9635d,cream,.046+.57*ease((abs(x)-.09)*2)+.63*ease((.57-u)*3));
     return mix(mix(mid,deep,.42+u*.68),col,inside)
   },.011,24,4,(p,u,x,y)=>{p.z+=.024*ease(y)*sin(u*PI)**2});
  }else{
   loft(ear,[[-s*.021,.031,.017,.009,.026],[-s*.001,.019,.008,.031,.06],[s*.025,-.021,.004,.036,.079],[s*.043,-.077,.009,.031,.086],[s*.043,-.144,.005,.029,.077],[s*.036,-.185,.002,.017,.048],[s*.031,-.199,0,.004,.008]],(u,x,y)=>mix(deep,mid,.36+.34*sin(14*y+u*4)+.21*u),.032,23,3,(p,u,x,y)=>{p.x+=s*.007*sin(p.z*98+u*5)})
  }
 }
 const gait=[];
 // Scapula, elbow, pastern and paw. Opposing bends, with hocks carried high.
 for(let rear of [false,true])for(let s of [-1,1]){
  const x=s*(rear?.088:.085),y=rear?.474:.493,z=rear?.272:-.208;
  let thigh=joint(body,x,y,z),a=rear?.203:.208,b=rear?.196:.242;
  let shin=joint(thigh,0,-a,0),ankle=joint(shin,0,-b,0),foot=joint(ankle);
  let coat=(u,c,d)=>husky?mix(mix(light,mid,.29+.47*ease(.75-d)),cream,u*2.18-.59+.19*sin(c*4)):mix(0xcb7833,0xf1bb79,u*1.05+.24*sin(d*4));
  loft(thigh,rear?
   [[0,.109,.016,.008,.018],[0,.063,.02,.055,.077],[0,-.01,.012,.069,.097],[0,-.081,0,.066,.092],[0,-.153,-.003,.058,.066],[0,-.208,0,.043,.052],[0,-.25,0,.006,.004]]:
   [[0,.112,.011,.009,.016],[0,.071,.015,.05,.067],[0,-.019,.008,.057,.085],[0,-.09,0,.055,.072],[0,-.151,-.004,.047,.063],[0,-.202,.001,.038,.05],[0,-.235,.003,.012,.01]],coat,husky?.023:.033,16,3,(p,u,x,y)=>{p.x*=1.14;p.z*=1.14});
  loft(shin,[[0,.055,0,.008,.01],[0,.012,0,.044,.049],[0,-b*.3,-.006,.04,.045],[0,-b*.64,0,.027,.031],[0,-b,.003,.026,.031],[0,-b-.027,.003,.014,.015]],
   (u,c,d)=>mix(husky?light:0xd17f3b,cream,u*2+.34-d*.32),husky?.015:.023,14,2,(p,u,x,y)=>{p.x*=1.14;p.z*=1.13});
  let heel=rear?.110:.04;
  loft(ankle,[[0,.022,0,.014,.017],[0,.004,.005,.025,.028],[0,-heel*.63,-.014,.023,.024],[0,-heel,-.022,.031,.035],[0,-heel-.02,-.025,.016,.017]],cream,.006,11,2);
  foot.position.set(0,-heel-.009,-.033);
  oval(foot,0,0,0,.047,.033,.056,cream);
  for(let j=-1;j<=1;j++){
    oval(foot,.025*j,-.007,-.042+.008*abs(j),.019,.022,.033,mix(cream,light,.25));
    oval(foot,.025*j,-.015,-.072+.009*abs(j),.005,.004,.006,0x4a3833,0,7)
  }
  gait.push({s,x,y,z,thigh,shin,ankle,foot,a,b,rear,heel})
 }
 loft(tail,husky?[[0,0,-.04,.018,.016],[0,.015,.02,.043,.047],[0,.036,.097,.052,.065],[0,.083,.168,.052,.064],[0,.153,.195,.058,.068],[0,.231,.172,.059,.066],[0,.255,.098,.056,.056],[0,.237,.031,.039,.043],[0,.203,-.02,.004,.005]]:
 [[0,0,-.041,.016,.02],[0,.004,.052,.032,.053],[0,.047,.138,.044,.068],[0,.101,.241,.046,.084],[0,.159,.319,.044,.077],[0,.178,.406,.03,.05],[0,.183,.455,.001,.007]],
 (u,x,y)=>husky?mix(mix(light,deep,.7+.55*y),cream,max(u*5-2.3,.11-y)):mix(mid,cream,max(.4-.69*y,u*1.12)),husky?.062:.084,20,3);
 for(let [node,s] of model){
   let g=new T.BufferGeometry();
   for(let [attr,field] of [['position',s.P],['normal',s.N],['color',s.C]])g.setAttribute(attr,new T.Float32BufferAttribute(field,3));
   g.setIndex(s.I);
   let m=new T.Mesh(g,mat);m.receiveShadow=true;m.castShadow=false;node.add(m)
 }
 model.clear();
 // Feathered ground contact travels with the hound, even when the scenery's shadows are static.
 const maskCanvas=document.createElement('canvas');maskCanvas.width=96;maskCanvas.height=96;
 const g=maskCanvas.getContext('2d'),spot=g.createRadialGradient(48,48,0,48,48,48);
 spot.addColorStop(0,'rgba(23,22,36,.56)');spot.addColorStop(.5,'rgba(17,15,30,.34)');spot.addColorStop(1,'rgba(17,15,30,0)');
 g.fillStyle=spot;g.fillRect(0,0,96,96);
 let shade=new T.Mesh(new T.PlaneGeometry(.58,1.19),new T.MeshBasicMaterial({map:new T.CanvasTexture(maskCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 shade.rotation.x=-PI*.5;shade.position.set(0,.012,.019);root.add(shade);
 let stride=0,run=0;
 root.userData.update=(t,dt,moving,indoors=false)=>{
   dt=min(.18,max(0,dt||0));run=lerp(run,moving?1:0,1-Math.exp(-14*dt));stride+=dt*TAU*2.48;
   let tm=t+(husky?.89:2.1884),breath=sin(tm*2.67);
   // Birch sits on watch and Honey stretches out by the fire.
   const rest=indoors&&!moving,sit=rest&&husky,lie=rest&&!husky,lean=sit?.55:0;
   body.rotation.x=lean;body.position.z=sit?-.245:0;
   body.position.y=(sit?-.064:lie?-.249:0)+.003*breath+.016*run*cos(2*stride);
   body.rotation.y=.019*run*sin(stride);
   let pivot=sin(tm*1.4)+.46*sin(tm*.61);
   head.rotation.set(-lean+(rest?.061:0)+.035*sin(tm*1.9)+.005*breath+run*.05*sin(stride*2)-.41*max(0,-cos(tm*.73))**10*(1-run),
        (1-run*.86)*.265*pivot,.13*(1-run)*pow(max(0,sin(tm*.87)),6)*sin(tm*2.2));
   for(let {s,ear} of ears){
    let flick=sin(tm*15.1)*ease((sin(tm*1.38+s*1.1)-.867)*9);
    ear.rotation.z=husky?s*(-.064+.09*sin(tm*2.1+s)+.16*flick):s*(.047+.06*sin(tm*1.8+s)+.26*run*cos(stride*2+.42*s));
    ear.rotation.x=husky?.052+.12*flick:run*.195*sin(stride*2+.53*s)
   }
   eyes.scale.y=.055+.845*ease(abs(sin(tm*.77))/.062);
   jaw.rotation.x=-.101-.055*sin(tm*4.8)-.135*run;
   tail.rotation.set(-lean+(sit?.62:lie?.77:-.11)+.16*cos(tm*4)+.09*run*sin(stride),sin(tm*(husky?5.8:5.1))*(husky?.48:.61),.23*cos(tm*3.66));
   for(let leg of gait){
    let {s,y,a,b,heel,rear,thigh,shin,ankle,foot}=leg,cycle=stride+(s===1?PI:0)+(rear?PI+.22:0);
    let lift=max(0,sin(cycle))*run,dz=(rear?.048:-.029)+run*.151*cos(cycle)+s*.023*(1-run);
    if(rest)dz=rear?.011:lie?-.362:-.05;
    thigh.position.x=leg.x+(rest&&rear?s*.026:0);
    let dy=y*cos(lean)-leg.z*sin(lean)+body.position.y-(rest&&rear?.059:.041+heel)-.103*lift;
    let dist=Math.hypot(dy,dz),ang=Math.atan2(-dz,dy),k=rear?1:-1;
    if(dist>a+b-.001){let diff=dist-a-b+.001;thigh.position.y=y-diff;dy-=diff;dist=Math.hypot(dy,dz)}else thigh.position.y=y;
    let A=Math.acos(min(1,(dist**2+a*a-b*b)/(2*dist*a))),B=Math.acos(min(1,(dist**2+b*b-a*a)/(2*dist*b)));
    thigh.rotation.x=ang+k*A-lean;shin.rotation.x=-k*(A+B);ankle.rotation.x=-(ang-k*B)+.34*lift;
    const fold=rest&&rear?1.13:0;
    ankle.rotation.x+=fold;
    foot.rotation.x=-.5*lift+.2*lift*cos(cycle)-fold
   }
 };
 root.userData.update(0,0,false);
 return root
}

