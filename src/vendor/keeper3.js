// The winterkeeper. Local coordinates are metres. Each rigid joint batches its
// own sewn panels, binding, fittings and trim into a single indexed mesh.
function makeKeeper3(plaid){ /* HERDFALL: optional plaid=[r,g,b] recolours the coat check */
 const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),M=Math,{sin,cos,abs,PI,sqrt,pow,max,min}=M,TAU=2*PI;
 let seed=1927;const rand=()=>((seed=M.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sat=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>(x=sat(x),x*x*(3-2*x)),powS=(x,p)=>M.sign(x)*pow(abs(x),p);
 function atlas(){
   let c=document.createElement('canvas'),n=512;c.width=n;c.height=n*4;
   let g=c.getContext('2d'),data=g.createImageData(n,n*4),pix=data.data;
   const bar=x=>(x%64<27?.62:x%64<30?.42:x%64<35?.83:x%64<37?.53:1);
   for(let t=0;t<4;t++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    let k=(i+n*(j+n*t))*4,a=.9+(rand()-.5)*.17+.06*sin((i-j*1.7)*1.12);
    if(t===1){
      let u=i+2.1*sin(j*.031)+3,v=j+1.2*sin(i*.077)+3;
      let f=bar(u)*bar(v),b=sat((f-.24)/.76);
      const C=plaid||[249,61,49];pix[k]=(C[0]*.23+C[0]*.77*b)*a;pix[k+1]=(C[1]*.3+C[1]*.7*b)*a;pix[k+2]=(C[2]*.4+C[2]*.6*b)*a;
      if(u%128<1.4||v%128<1.4){pix[k]=182*a;pix[k+1]=84*a;pix[k+2]=55*a}
    }else{
      let o=t===2?(.84+.06*cos(j*.2+3*sin(i*.036))+.04*sin(j*.111+i*.181)+.16*(rand()-.5)+.035*cos(i*.14+j*.02)):a;
      pix[k]=pix[k+1]=pix[k+2]=o*255
    }
    pix[k+3]=255
   }
   g.putImageData(data,0,0);
   for(let i=0;i<30000;i++){
    let x=rand()*512,y=3*512+rand()*510;
    let c=rand()>.5?'rgba(78,47,24,.27)':'rgba(255,255,250,.41)';
    g.lineWidth=rand()*1.5+.48;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(x+3*sin(.05*x)+4*(rand()-.5),y+rand()*23);g.stroke()
   }
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex
 }
 const mat=new T.MeshStandardMaterial({map:atlas(),vertexColors:true,roughness:.89,metalness:0,side:T.DoubleSide});
 const root=new T.Group(),pivots=[];root.name='Keeper';
 function joint(parent,x,y,z,tag){
   let j=new T.Group();j.name=tag;j.position.set(x,y,z);parent.add(j);
   let a={j,p:[],c:[],u:[],idx:[],seam:[]};pivots.push(a);return a
 }
 let batch,col;
 function use(a){batch=a}
 function put(x,y,z,a,b,t,fac){
   batch.p.push(x,y,z);batch.u.push(.012+.976*a,1-(t+.015+.97*b)*.25);
   batch.c.push(col.r*fac,col.g*fac,col.b*fac)
 }
 function strip(start,m,n,closed=true){
   for(let r=0;r<m;r++){
    let k=start+r*(n+1);
    if(closed)batch.seam.push(k,k+n);
    if(r===0)continue;
    for(let j=0;j<n;j++,k++)batch.idx.push(k-n-1,k,k-n,k-n,k,k+1)
   }
 }
 function lathe(x,z,rows,c,t=0,power=1,noise=0,n=20,edit=null){
   col=new T.Color(c);
   let start=batch.p.length/3,lo=rows[0][0],span=max(.0001,rows[rows.length-1][0]-lo);
   for(let r=0;r<rows.length;r++){
    let [y,w,d=w,dz=0,dx=0,f=1]=rows[r],v=(y-lo)/span;
    for(let i=0;i<=n;i++){
      let a=TAU*(i/n-.5),q=1+noise*(.51*cos(5*a+y*10)+.36*sin(a*7-y*26)+.33*cos(9*a+y*43));
      let point=V(x+dx+powS(sin(a),power)*w*q,y+noise*.23*sin(4*a-v*2),z+dz-powS(cos(a),power)*d*q);
      if(edit)edit(point,a,v);
      put(point.x,point.y,point.z,i/n,v,t,f*(.966+.034*cos(a*2)))
    }
   }
   strip(start,rows.length,n)
 }
 function egg(x,y,z,w,h,d,c,t=0,n=12,rings=8,edit=null){
   let rows=[];for(let i=0;i<=rings;i++){let a=PI*(i/rings-.5);rows.push([y+h*sin(a),w*cos(a),d*cos(a),0,0,.87+.13*sin(a)])}
   lathe(x,z,rows,c,t,1,0,n,edit)
 }
 function pouch(x,y,z,w,h,d,c,t=2,p=.32,n=16,edit=null){
   let rows=[[-.5,.03,.57],[-.48,.81,.72],[-.42,.96,.96],[-.21,1,1],[.29,1,1],[.46,.95,.98],[.49,.71,1],[.5,.02,1]].map(([k,f,b])=>[y+h*k,w*f*.5,d*f*.5,0,0,b]);
   lathe(x,z,rows,c,t,p,0,n,edit)
 }
 function tube(pts,r,colr,t=0,n=7,ratio=1,align=V(1,0,0)){
   col=new T.Color(colr);let start=batch.p.length/3,E=align.clone();
   let arr=pts.map(a=>V(...a));
   for(let j=0;j<arr.length;j++){
    let P=arr[j],D=arr[min(arr.length-1,j+1)].clone().sub(arr[max(0,j-1)]).normalize();
    if(abs(D.dot(E))>.99)E=abs(D.y)<.8?V(0,1,0):V(0,0,1);
    let F=D.clone().cross(E).normalize();E=F.clone().cross(D).normalize();
    let cr=pts[j][3]??r;for(let i=0;i<=n;i++){
     let a=TAU*i/n,u=cr*cos(a),v=-cr*ratio*sin(a);
     put(P.x+u*E.x+v*F.x,P.y+u*E.y+v*F.y,P.z+u*E.z+v*F.z,i/n,j/(arr.length-1),t,.94+.06*cos(a))
    }
   }
   strip(start,arr.length,n)
 }
 function compile(){
   for(let b of pivots){
    if(!b.idx.length)continue;
    let g=new T.BufferGeometry();
    for(let [key,src,d] of [['position',b.p,3],['uv',b.u,2],['color',b.c,3]])g.setAttribute(key,new T.Float32BufferAttribute(src,d));
    g.setIndex(b.idx);g.computeVertexNormals();let normal=g.attributes.normal;
    for(let i=0;i<b.seam.length;i+=2){
     let a=b.seam[i],c=b.seam[i+1],v=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,c)).normalize();
     for(let j of [a,c])normal.setXYZ(j,v.x,v.y,v.z)
    }
    let m=new T.Mesh(g,mat);m.receiveShadow=true;b.j.add(m)
   }
   pivots.length=0;batch=col=null
 }
 const leather=0x865033,edge=0x482820,sun=0xc88e59,brass=0xdeb572,coat=0xf1d9ca,navy=0x2c3942,dyed=0x53232a,fur=0xc0a181;
 const hips=joint(root,0,.89,0,'Pelvis'),trunk=joint(hips.j,0,0,0,'Mackinaw'),head=joint(trunk.j,0,.657,-.031,'Hat and beard'),pack=joint(trunk.j,0,.366,.167,'Portage pack');
 const sides=[-1,1],arms=[],legs=[];
 use(hips);egg(0,.011,0,.196,.129,.144,navy);
 use(trunk);
 lathe(0,0,[[-.106,0,0],[-.105,.225,.173,0,0,.63],[-.084,.228,.174],[-.062,.22,.164],[.03,.226,.165],[.081,.204,.142,0,0,.85],[.097,.197,.147],[.112,.206,.156],[.152,.193,.14],[.19,.212,.146],[.23,.209,.15,0,0,.9],[.26,.217,.156],[.36,.235,.17,-.004],[.432,.244,.17,-.006],[.483,.247,.163],[.545,.253,.143],[.57,.229,.131],[.591,.181,.116,0,0,.65],[.61,.113,.105],[.62,0,0]],coat,1,.84,.026,40);
 lathe(0,0,[[-.105,.224,.175],[-.098,.226,.176]],dyed,2,.84,.028,36);
 tube([[0,-.093,-.177],[0,.044,-.175],[0,.083,-.152],[0,.16,-.155],[0,.247,-.167],[0,.434,-.184],[0,.516,-.17],[0,.582,-.124]],.025,0x8d2629,2,10,.22);
 for(let i=0;i<7;i++){let y=-.057+.098*i;egg(0,y,-(.174+.009*sin((y-.274)*17)),.011,.011,.006,0x36241d,2,8,5)}
 lathe(0,0,[[.076,.204,.15,0,0,.6],[.08,.211,.155],[.129,.212,.159],[.134,.207,.151]],edge,2,.84,.012,32);
 pouch(0,.104,-.163,.073,.052,.014,brass,0,.24,12);pouch(0,.104,-.172,.06,.036,.003,edge);
 for(let s of sides){
  let x=s*.104;
  pouch(x,.395,-.159,.119,.128,.029,0xb94635,2);
  pouch(x,.445,-.174,.127,.047,.014,0x9b2926);
  egg(x,.43,-.183,.008,.009,.004,brass,0,7,4);
  tube([[s*.186,.073,-.096],[s*.192,.248,-.103],[s*.178,.419,-.138],[s*.168,.508,-.135],[s*.166,.556,-.104],[s*.158,.59,-.063],[s*.153,.605,.012],[s*.15,.584,.11],[s*.14,.513,.185]],.029,leather,2,12,.24);
  pouch(s*.18,.38,-.139,.052,.026,.019,sun);
 }
 lathe(0,-.006,[[.513,.129,.133],[.542,.172,.163],[.567,.167,.16],[.584,.182,.154],[.603,.164,.152],[.631,.142,.125],[.647,.117,.122],[.656,.089,.092]],0x425763,0,.93,.02,36);
 for(let i=0;i<3;i++){
  let a=.546+i*.018;
  lathe(0,-.01,[[a,.187,.169-i*.002],[a+.005,.187,.17-i*.002]],0xcfae7a,0,.93,.007,36,(v,q)=>{v.y+=sin(q)*.015})
 }
 // Tasselled tail tucked into the coat.
 tube([[-.03,.598,-.151],[-.043,.557,-.176],[-.063,.518,-.183],[-.086,.488,-.18],[-.086,.454,-.177]],.034,0x425763,0,14,.29);
 for(let i=0;i<11;i++){
  let x=-.114+i*.0056;
  tube([[x,.457,-.179],[x,.449,-.189],[x+.002,.435-rand()*.011,-.191]],.0027,i%3?0x425763:0xd4bc7e)
 }
 // Fleece lining and two layers of waxed wool at the back of the neck.
 for(let i=0;i<32;i++){
  let a=i/31*3.55-1.775,k=.031+.014*rand();
  egg(.179*sin(a),.58+.025*cos(a),.139*cos(a)+.015,k,k*.83,k*.92,fur,3,8,5)
 }
 // Leather sides, gussets, external pockets and lid.
 use(pack);
 pouch(0,-.005,.066,.396,.473,.206,0x563020);
 pouch(0,.004,.085,.385,.456,.221,0x995d39);
 pouch(0,-.036,.172,.331,.353,.088,leather);
 pouch(0,.143,.141,.404,.158,.204,0x714127);
 pouch(0,.117,.208,.384,.157,.106,0xa3663c);
 tube([[-.177,.053,.243],[-.14,.043,.258],[0,.039,.265],[.14,.043,.258],[.177,.053,.243]],.004,sun);
 function buckle(x,y,z,w){
  let h=w*.7;tube([[x-w,y+h,z],[x+w,y+h,z],[x+w,y-h,z],[x-w,y-h,z],[x-w,y+h,z]],.004,brass,0,6);
  tube([[x,y-h,z],[x,y+h,z+.003]],.0025,brass)
 }
 for(let s of sides){
   let x=.102*s;
   pouch(x,-.086,.227,.148,.203,.082,0x8f5431);
   pouch(x,-.027,.248,.154,.075,.053,0xb57044);
   pouch(x,-.087,.27,.035,.173,.015,edge);
   buckle(x,-.094,.281,.022);
   for(let j=0;j<3;j++)egg(x,-.122-.015*j,.28,.003,.003,.002,brass,0,7,4);
   pouch(x,.094,.267,.033,.17,.018,edge);
   buckle(x,.084,.281,.025);
   for(let j=0;j<4;j++)egg(x,.025+.014*j,.278,.0028,.003,.002,brass,0,7,4);
   pouch(s*.2,-.046,.093,.064,.221,.154,0x835130);
   pouch(s*.206,.035,.095,.077,.076,.16,0xa16137);
   tube([[s*.233,-.011,.167],[s*.233,.048,.145],[s*.22,.077,.069],[s*.193,.088,.029]],.014,edge,2,8,.42);
   egg(s*.23,-.004,.172,.008,.008,.006,brass);
 }
 pouch(0,.151,.273,.069,.047,.009,0xeecc94);
 tube([[-.021,.142,.28],[0,.165,.28],[.021,.142,.28]],.004,edge);
 // Waxed saddle stitching down the lid, and reinforced pocket edges.
 for(let side of sides) {
   let u=side*.102;
   tube([[u-.064,-.05,.265],[u-.035,-.059,.272],[u+.034,-.059,.272],[u+.064,-.05,.265]],.0032,0xc68a4c,2,5);
   for(let y of [-.157,-.145,-.133,-.121,-.109,-.097,-.085]){
    for(let x of [u-.054,u+.054])tube([[x,y,.267],[x,y+.006,.267]],.0016,0xd7a270,0,4);
   }
   for(let x of [u-.064,u-.052,u-.04,u-.028,u+.028,u+.04,u+.052,u+.064]){
    tube([[x,.058,.264],[x+.005,.058,.264]],.0015,0xedba84,0,4);
   }
 }
 // Wool roll packed across top, with concentric folded edges.
 tube([[-.27,.24,.131,.002],[-.268,.24,.131,.064],[-.26,.24,.131,.092],[-.228,.24,.131,.096],[-.16,.24,.131,.084],[-.092,.24,.131,.095],[.08,.24,.131,.095],[.16,.24,.131,.084],[.233,.24,.131,.097],[.266,.24,.131,.09],[.27,.24,.131,.061],[.271,.24,.131,.002]],.09,0x788579,0,28);
 for(let s of sides){
   let x=s*.16;
   for(let [off,r,c] of [[0,.092,edge],[.016,.093,sun],[-.016,.093,sun],[.073,.099,0xd2c199]]){
    let w=off===0?.017:.0026;
    tube([[x+off-w,.24,.131],[x+off+w,.24,.131]],r,c,2,24);
   }
   tube([[x,.127,.258],[x,.19,.237],[x,.245,.222]],.017,edge,2,8,.32);
   let pts=[];
   for(let a=0;a<14.2;a+=.41){let r=.007+.005*a;pts.push([s*.272,.24+r*sin(a),.131+r*cos(a)])}
   tube(pts,.0043,0x394940,0,5)
 }

 // Wind-reddened cheeks under the turned-up sheepskin brim.
 use(head);
 let skin=0xe2a076,hair=0x58321d;
 lathe(0,0,[[-.059,.04,.057],[-.016,.058,.062],[.011,.072,.086,-.016],[.04,.081,.103,-.013],[.078,.088,.111,-.006],[.087,.088,.11,-.006],[.098,.086,.105,-.005],[.11,.086,.106,-.005],[.129,.092,.112,-.002],[.154,.091,.105],[.193,.091,.106],[.226,.067,.081],[.254,.02,.03]],skin,0,.83,.002,32,(v,a)=>{
   let b=M.exp(-(((abs(a)-.58)/.41)**2)-(((v.y-.084)/.028)**2));
   v.z-=.0085*b;v.x+=M.sign(a)*.004*b;
   if(b>.00001){col.set(skin);col.lerp(new T.Color(0xd97156),.86*b)}else col.set(skin)
 });
 for(let s of sides){
  let x=s*.039;

  egg(s*.087,.073,.002,.021,.037,.024,skin);
  egg(x,.108,-.108,.018,.0067,.006,0xd4d7ce);
  egg(x,.108,-.113,.0062,.0066,.0028,0x43291b);
  egg(x+.001,.109,-.116,.0016,.0015,.0007,0xfffaf3,0,6,4);
  tube([[s*.014,.107,-.112,.001],[x,.114,-.114],[s*.06,.109,-.104,.001]],.0027,0x553831);
  tube([[s*.012,.127,-.119,.005],[s*.028,.13,-.118,.008],[s*.046,.131,-.113,.006],[s*.064,.125,-.106,.001]],.008,hair);
 }
 lathe(0,-.112,[[.065,.009,.01,-.011],[.071,.019,.02,-.013],[.08,.019,.021,-.014],[.096,.011,.017,-.006],[.121,.01,.012],[.136,.009,.005]],0xe19878,0,1,0,16);
 for(let s of sides)egg(s*.014,.072,-.133,.005,.003,.003,0x7f4736,0,8,4);
 // Hairline runs below the turned-up back of the cap.
 lathe(0,.018,[[.004,.048,.055],[.016,.073,.07],[.04,.08,.082],[.08,.091,.095],[.123,.092,.09]],0x4b2a1d,3,1,.011,22);
 // Beard is shaped vertically at the jaw and irregular around the cheekbones.
 lathe(0,-.015,[[-.049,.016,.04,-.05],[-.026,.059,.072,-.037],[.007,.081,.101,-.024],[.042,.09,.118,-.002],[.061,.089,.108,.004],[.084,.084,.09,.007]],hair,3,.87,.014,32,
    (v,a,k)=>{v.y+=k*k*(.043*abs(sin(a))-.035*cos(a))});
 for(let i=0;i<30;i++){
   let a=-1.85+3.7*i/29,k=abs(sin(a)),x=.084*sin(a),y=.014+.037*k+.009*rand(),z=-.05-.081*cos(a);
   tube([[x,y+.023,z+.01,.009],[x,y+.01,z,.011],[x*.93,y-.022,z-.004,.012],[x*.74,y-.049-rand()*.012,z+.003,.002]],.012,i%7===2?0x98674a:i%5===1?0x764129:hair,3,6)
 }
 egg(0,.038,-.135,.026,.004,.003,0x351d17,0,8,5);
 for(let s of sides)tube([[s*.001,.056,-.129,.008],[s*.02,.053,-.131,.012],[s*.032,.044,-.128,.009],[s*.045,.03,-.121,.003]],.009,0x73472b,3);
 // Brushed hair under the removable wool cap.
 lathe(0,.004,[[.124,.088,.105],[.145,.094,.112],[.171,.097,.116],[.197,.095,.113],[.222,.086,.1],[.248,.061,.076],[.26,.033,.046],[.262,0,0]],hair,3,.92,.008,28,
   (p,a,u)=>{p.y+=M.max(0,-cos(a))*(u-1)*.076+.015*sin(a*2)*(1-u)});
 for(let i=0;i<22;i++){
  let a=TAU*i/22,x=sin(a),z=-cos(a),w=.003*(1+rand());
  tube([[x*.093,.13-max(z,0)*.068,z*.108,w*.44],[x*.096,.164,z*.115,w],[x*.094,.20,z*.114,w],[x*.071,.235,z*.087,w*.8],[x*.021,.259,z*.033,w*.33]],w,i%6?0x653f2c:0x855641,3,5)
 }
 const cap=joint(trunk.j,0,0,0,'Shearling cap');use(cap);
 // The crown is made from burgundy waxed cloth.
 lathe(0,0,[[.126,.096,.118],[.146,.106,.13],[.19,.119,.133],[.228,.112,.129],[.254,.101,.11],[.271,.061,.078],[.274,0,0]],0x7b2d25,2,.91,.009,28);
 for(let s of sides){
  tube([[s*.05,.177,.122],[s*.048,.227,.12],[s*.045,.256,.1],[s*.041,.271,.052],[s*.04,.274,0],[s*.048,.268,-.072],[s*.05,.24,-.11]],.003,0x55261b);
  egg(s*.101,.097,.003,.032,.085,.073,0x643725,2,16,12);
  egg(s*.113,.089,-.005,.027,.072,.063,0xa2805f,3,16,12);
  tube([[s*.125,.185,.058],[s*.134,.148,.032],[s*.14,.112,.025],[s*.141,.068,.023],[s*.133,.036,.021]],.011,0x663822,2,8,.44);
  egg(s*.105,.032,.039,.029,.025,.033,fur,3,10,7)
 }
 lathe(0,.002,[[.122,.108,.127],[.14,.121,.139],[.162,.129,.146],[.198,.124,.139],[.209,.114,.133],[.216,.109,.13]],0xad8d6c,3,.86,.012,38,(v,a,k)=>{v.y-=.061*max(0,-cos(a))*(1-k*.34)});
 for(let i=0;i<57;i++){
  let a=i/57*TAU,k=.009+rand()*.008;
  egg(.118*sin(a),.153-max(0,-cos(a))*.064+rand()*.023,-.137*cos(a),k,k*1.6,k,i%3?0xad8b6a:fur,3,7,5)
 }
 // Lining and saddle stitching.
 lathe(0,0,[[.12,.107,.126],[.132,.09,.111],[.164,.084,.102],[.193,.064,.084],[.213,.004,.003]],0x402b20,2,.9,.003,30);
 for(let side of sides){
   tube([[.1*side,.202,.073],[.088*side,.223,.088],[.075*side,.245,.083],[.068*side,.26,.057],[.065*side,.265,.01]],.0028,0x4e1e1b,0,6);
   for(let i=0;i<7;i++){
    let a=i*.13;
    tube([[.036*side,.185+a*.075,.129-a*a*.048],[.036*side,.189+a*.075,.128-(a+.053)*(a+.053)*.048]],.0014,0xdfbf7c,0,5)
   }
 }
 pouch(0,.192,.133,.052,.038,.008,0xb07845,2,.41);
 tube([[-.018,.185,.138],[-.01,.196,.138],[-.005,.19,.138],[.004,.201,.138],[.018,.185,.138]],.0019,0x42291e,0,6);
 // Coat sleeves, folded seams, forearm cuffs and lined gloves.
 for(let s of sides){
  let upper=joint(trunk.j,.252*s,.537,0,'Sleeve'),fore=joint(upper.j,0,-.307,0,'Forearm'),palm=joint(fore.j,0,-.277,0,'Mitten');
  use(upper);
  lathe(0,0,[[-.343,.027,.03],[-.321,.082,.078],[-.302,.085,.087],[-.285,.089,.096],[-.26,.078,.085],[-.221,.09,.094],[-.19,.087,.091],[-.16,.094,.091],[-.107,.095,.1],[-.054,.103,.104],[.012,.088,.093,0,-s*.011],[.045,.069,.075,0,-s*.027],[.065,.039,.054,0,-s*.044],[.068,.008,.01,0,-s*.053]],coat,1,.975,.023,22);
  tube([[s*.025,.049,.032],[s*.086,-.038,.06],[s*.079,-.135,.057],[s*.073,-.193,.057],[s*.058,-.261,.053]],.003,dyed);
  if(s===-1){
   egg(-.096,-.092,-.015,.01,.041,.041,0x462721);
   egg(-.1,-.092,-.015,.007,.035,.034,0xd6b371);
   tube([[-.11,-.105,.008],[-.11,-.067,-.017],[-.11,-.105,-.036]],.005,0x582e1d)
  }
  use(fore);
  lathe(0,0,[[-.282,.056,.054],[-.248,.07,.076],[-.223,.075,.074],[-.2,.07,.068],[-.152,.08,.085],[-.121,.076,.08],[-.093,.084,.091],[-.07,.077,.082],[-.042,.086,.09],[.012,.086,.087],[.051,.057,.057],[.075,.021,.018]],coat,1,.94,.025,21);
  egg(0,-.015,.074,.059,.086,.019,0x613620,2);
  lathe(0,0,[[-.299,.052,.063],[-.286,.06,.069],[-.263,.057,.068],[-.23,.078,.081],[-.223,.08,.082],[-.22,.069,.073]],leather,2,.93,.012,18);
  lathe(0,0,[[-.276,.062,.07],[-.26,.064,.074]],edge,2,.95,0,16);
  use(palm);
  lathe(0,0,[[-.141,.01,.015],[-.13,.031,.043],[-.11,.041,.054],[-.061,.042,.056],[-.029,.037,.048],[.005,.047,.051],[.043,.034,.036]],0x936036,2,.83,.004,16);
  tube([[0,-.025,-.03,.021],[-s*.021,-.052,-.053,.023],[-s*.042,-.084,-.055,.019],[-s*.043,-.098,-.048,.006]],.025,0x885128,2,10);
  tube([[s*.031,-.031,0],[s*.044,-.066,0],[s*.043,-.111,0],[s*.032,-.13,0]],.003,0xbf8856);
  arms.push({s,up:upper.j,low:fore.j,hand:palm.j})
 }
 // Laced pac boots, tongue, layered sole, felt cuff and wool trousers.
 for(let s of sides){
  let thigh=joint(hips.j,s*.098,0,0,'Trouser'),shin=joint(thigh.j,0,-.404,0,'Shin'),foot=joint(shin.j,0,-.389,0,'Boot');
  use(thigh);
  lathe(0,0,[[-.455,.035,.052],[-.429,.083,.082],[-.406,.088,.096,-.01],[-.379,.1,.107,-.014],[-.353,.084,.104,-.013],[-.331,.09,.097,-.01],[-.28,.096,.104],[-.243,.093,.12],[-.162,.103,.122],[-.121,.109,.123],[.002,.103,.119],[.05,.059,.09]],0x3a4246,0,.9,.019,20);
  tube([[s*.099,-.041,.018],[s*.105,-.117,.02],[s*.096,-.212,.017],[s*.095,-.283,.014],[s*.086,-.38,-.004]],.003,0x596065);
  use(shin);
  lathe(0,0,[[-.271,.043,.061],[-.225,.067,.081],[-.188,.081,.091,.016],[-.174,.066,.067,.01],[-.163,.064,.071,.005],[-.146,.093,.083,.005],[-.114,.08,.086,.012],[-.091,.097,.094],[-.074,.084,.088],[-.048,.088,.088],[.001,.089,.09,-.009],[.038,.052,.057]],0x39434a,0,.96,.024,20);
  lathe(0,0,[[-.419,.053,.064],[-.379,.065,.07],[-.352,.057,.078],[-.328,.068,.081],[-.294,.063,.07],[-.24,.072,.087,.007],[-.199,.084,.081,.009],[-.179,.082,.09,.005]],0x5d351e,2,.93,.009,19);
  lathe(0,0,[[-.205,.085,.091,.005],[-.193,.09,.094,.005],[-.176,.091,.099,.005],[-.159,.09,.099,.005],[-.153,.074,.082,.005]],0xb0a182,3,.99,.013,19);
  tube([[0,-.195,.092],[0,-.31,.078],[0,-.392,.071]],.014,0x885436,2,8,.36);
  for(let i=0;i<6;i++)for(let j of sides){
   let y=-.34+i*.023;
   tube([[j*.035,y,-.062],[0,y+.008,-.08],[-j*.035,y+.017,-.067]],.003,0xd5ad70,0,5)
  }
  use(foot);
  lathe(0,0,[[-.097,.067,.155,-.067],[-.09,.076,.161,-.067],[-.068,.077,.164,-.068],[-.061,.07,.162,-.068],[-.06,.015,.06,-.068]],0x211c1c,2,.7,0,22);
  lathe(0,0,[[-.067,.075,.162,-.068],[-.048,.074,.156,-.068],[-.019,.069,.151,-.067],[.004,.065,.134,-.061],[.018,.059,.092,-.03],[.052,.061,.073,-.009],[.076,.055,.058]],0x70432a,2,.76,0,21);
  lathe(0,0,[[-.068,.079,.167,-.068],[-.062,.078,.166,-.068]],0xb68150,2,.76,0,21);
  pouch(0,-.014,.074,.111,.089,.029,0x492c21,2,.62);
  tube([[0,-.044,.092],[0,.018,.092],[0,.055,.078]],.012,0x936843,2,8,.3);
  legs.push({s,th:thigh.j,sh:shin.j,ft:foot.j})
 }
 const tool=joint(trunk.j,0,0,0,'Woodlot chore');use(tool);
 lathe(0,0,[[-.147,0,0],[-.143,.024,.026],[-.093,.019,.019],[.18,.016,.019],[.61,.023,.024],[.616,.003,.003]],0xb3763e,2,1,0,12);
 pouch(0,.563,-.057,.06,.111,.203,0x53606b,0,.36,12);
 pouch(0,.577,-.167,.031,.158,.046,0x959e9b,0,.48,12);
 tool.j.visible=false;
 compile();
 cap.j.children[0].geometry.translate(0,-.155,0);
 function worn(){
   cap.j.position.set(0,.155,0).applyQuaternion(head.j.quaternion).add(head.j.position);
   cap.j.quaternion.copy(head.j.quaternion)
 }
 let shade=document.createElement('canvas');shade.width=shade.height=64;
 let sg=shade.getContext('2d'),grad=sg.createRadialGradient(32,32,1,32,32,32);
 grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.49,'rgba(255,255,255,.48)');grad.addColorStop(1,'rgba(255,255,255,0)');
 sg.fillStyle=grad;sg.fillRect(0,0,64,64);
 let smat=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),color:0x19293b,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3});
 const sm=new T.Mesh(new T.PlaneGeometry(1.09,.88),smat);sm.rotation.x=-PI/2;sm.position.y=.012;smat.opacity=.47;root.add(sm);

 const down=V(0,-1,0),up=V(0,1,0);
 function reach(a,goal){
   let {up:b,low:l,s,hand}=a;
   let axis=goal.clone().sub(b.position),d=min(.651,max(.10,axis.length()));
   axis.normalize();let hint=V(s*.52,-1,.43);
   hint.addScaledVector(axis,-hint.dot(axis)).normalize();
   let proj=(.307**2-.345**2+d*d)/(2*d),height=sqrt(max(0,.307**2-proj*proj));
   let el=axis.clone().multiplyScalar(proj).addScaledVector(hint,height);
   b.quaternion.setFromUnitVectors(down,el.clone().normalize());
   l.quaternion.setFromUnitVectors(down,axis.multiplyScalar(d).sub(el).normalize());
   l.quaternion.premultiply(b.quaternion.clone().invert());
   hand.rotation.set(0,0,0)
 }
 let phi=0,walk=0;
 root.userData.update=function(t,dt,moving,action,phase,load){
  dt=max(0,min(dt||0,.18));let cutting=action==='axe'||action==='hatchet',work=action==='work',loaded=!!load&&!cutting;
  walk=mix(walk,+!!moving,1-M.exp(-17*dt));phi=(phi+dt*(loaded?9.8:11.9)*walk)%TAU;
  let stride=cos(phi)*walk,side=sin(phi)*walk,sway=sin(2.7*t),breath=cos(2.7*t);
  let u=phase==null||phase<0?0:phase,raise=ease(u/.24),hit=ease((u-.212)/.148),reset=ease((u-.402)/.198),wind=raise-hit,downstroke=hit-reset;
  if(!cutting)wind=downstroke=0;
  let bend=action==='axe'?.27:.42;
  hips.j.position.set(side*.027,.89-.058*stride*stride-.036*downstroke+.006*breath,0);
  hips.j.rotation.set(0,stride*.083,side*.021);
  trunk.j.rotation.set(-.024-.071*walk-(loaded?.061:0)+.007*sway+.124*wind-bend*downstroke,-stride*.19-.015*breath-.16*wind+.04*downstroke,-side*.074-.085*wind);
  head.j.rotation.set(.014+.048*walk-.006*breath+(cutting?-.157:work?-.29:0)-wind*.18+downstroke*.094, stride*.106+sin(t*.89)*.12*(1-walk)+wind*.08,-.018*sway);
  pack.j.position.y=.372+.003*sway+.011*sin(2*phi)*walk+.035*downstroke;
  pack.j.rotation.x=.03+.025*stride*stride+.08*wind;
  for(let {s,th,sh,ft} of legs){
   let lift=max(0,-side*s),kick=.06+lift*.812+(side*s>0?side*s*.157:0)+downstroke*.49;
   let a=.042+.45*stride*s+.54*kick+(cutting?.14*s:0)-.029;
   th.rotation.set(a,-s*.048,s*(.026+lift*.064+(cutting?.085:0)),'XYZ');
   sh.rotation.x=-kick;
   ft.rotation.set(-a+kick-.196*lift+.152*max(0,s*side),-s*.10,0);
  }
  worn();sm.scale.y=1;
  tool.j.visible=cutting;
  if(cutting){
    let tilt=-.39+wind*.75-downstroke*1.07,roll=-.18*wind+.062*downstroke;
    let dir=up.clone().applyEuler(new T.Euler(tilt,0,roll));
    let origin=V(.005+wind*.155,.230+.411*wind+.052*downstroke,-.39+.085*wind-.071*downstroke);
    tool.j.position.copy(origin);tool.j.rotation.set(tilt,0,roll);tool.j.scale.set(1,action==='axe'?1:.83,1);
    for(let a of arms)reach(a,origin.clone().addScaledVector(dir,a.s===1?.146:-.04).add(V(a.s*.045,0,0)));
  }else for(let {s,up:b,low:l,hand:h} of arms){
   let carry=work?1:0;
   b.rotation.set(-s*stride*.42-.112+.03*sway+.49*carry,s*.074,s*(.097+.023*breath+.042*walk));
   l.rotation.set(.285+.19*walk+.32*carry+.19*s*stride,s*.04,-s*(.156+carry*.31));
   h.rotation.set(.007,-s*.24,s*.057)
  }
 };
 // A short, unhurried bow. Both hands meet the cap before lifting it.
 // All coordinates below are local to the pelvis or to the coat.
 root.userData.kneel=function(t,phase){
   const p=sat(phase),e=(a,b)=>ease((p-a)/(b-a)),knees=e(0,.29),step=e(0,.242),heel=e(.045,.294),
    hands=e(.12,.30),lift=e(.30,.402),out=e(.36,.498),lower=e(.428,.61),bow=e(.56,.746),
    pause=sin(t*2.05),breath=cos(t*2.05),zHip=-.083*knees,yHip=.89-.396*knees;
   walk=0;tool.j.visible=false;sm.scale.y=1+knees*.78;
   hips.j.position.set(0,yHip,zHip);hips.j.rotation.set(0,0,0);
   trunk.j.rotation.set(-.024-.194*knees-.127*bow+.007*pause,-.045*knees,-.014*knees);
   head.j.rotation.set(.014+.064*hands-.08*lift-.424*bow+.009*breath,.04*pause,.013*pause);
   pack.j.position.y=.369+.004*breath;pack.j.rotation.x=.032;
   for(let {s,th,sh,ft} of legs){
     const lead=s===1,footAngle=lead?0:heel*.945;
     const dz=(lead?-.479*step:.227*heel)-zHip;
     const dy=yHip-(lead?.097+.082*sin(PI*step):.098*cos(footAngle)+.226*sin(footAngle));
     const d=min(.79298,sqrt(dz*dz+dy*dy)),A=.404,B=.389,acos=v=>M.acos(min(1,max(-1,v)));
     const top=M.atan2(-dz,dy)+acos((d*d+A*A-B*B)/(2*d*A)),bend=acos((d*d-A*A-B*B)/(2*A*B));
     th.rotation.set(top,-s*.089,0,'YXZ');sh.rotation.set(-bend,0,0);
     ft.rotation.set(bend-top-footAngle,-s*.046,0);
   }
   worn();
   let y0=cap.j.position.y,z0=cap.j.position.z;
   cap.j.position.set(cap.j.position.x*(1-out),
     mix(y0+lift*.147,.411+pause*.005,lower),
     mix(z0,-.403,out)+.069*lower);
   cap.j.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(.26*lower,.021*pause,.026*pause)),out);
   for(let a of arms){
     let {s,up:b,low:l,hand:h}=a;
     let wrist=V(s*.167,-.046,.075).applyQuaternion(cap.j.quaternion).add(cap.j.position);
     let start=V(s*.297,-.016,-.039),target=start.lerp(wrist,hands);
     target.x+=s*.056*sin(hands*PI);target.z-=.328*sin(hands*PI);
     let axis=target.clone().sub(b.position),dist=min(.58398,axis.length());axis.normalize();
     let hint=V(s*.62,-.8,.36);hint.addScaledVector(axis,-hint.dot(axis)).normalize();
     let proj=(.307**2-.277**2+dist*dist)/(2*dist),side=sqrt(max(0,.307**2-proj*proj));
     let elbow=axis.clone().multiplyScalar(proj).addScaledVector(hint,side);
     b.quaternion.setFromUnitVectors(down,elbow.clone().normalize());
     l.quaternion.setFromUnitVectors(down,axis.multiplyScalar(dist).sub(elbow).normalize());
     let handQ=new T.Quaternion().setFromEuler(new T.Euler(2.139,.11*s,.015*s,'YXZ')).premultiply(cap.j.quaternion);
     h.quaternion.copy(l.quaternion).invert().multiply(handQ).slerp(new T.Quaternion(),1-hands);
     l.quaternion.premultiply(b.quaternion.clone().invert())
   }
 };
 // Reuse the cap, gauntlets and wool sleeves from the full figure.
 makeKeeper3._offering=()=>{
   const group=new T.Group();group.name='In gratitude';
   const hat=cap.j.clone();hat.position.set(0,0,0);hat.rotation.set(.19,0,-.05);group.add(hat);
   for(let {s,low,hand} of arms){
     let sleeve=new T.Group();sleeve.add(low.children.find(o=>o.isMesh).clone());
     let wrist=V(s*.168,-.048,.077);
     sleeve.quaternion.setFromUnitVectors(up,V(s*.165,-.218,.301).normalize());
     sleeve.position.copy(wrist).add(V(0,.277,0).applyQuaternion(sleeve.quaternion));
     let glove=hand.clone();glove.position.copy(wrist);glove.rotation.set(2.236,.129*s,.032*s,'YXZ');
     group.add(sleeve,glove)
   }
   group.userData.pose=function(t,phase,fov=60,aspect=1.6){
     let p=sat(phase),show=ease((p-.33)/.261),factor=min(1,aspect*1.22),f=M.tan(fov*PI/360);
     group.visible=show>0;
     group.position.set(.005*sin(t*1.686),f*(-.97+.616*show+.009*sin(t*2.04)), -.548-.03*(1-show));
     group.scale.setScalar(.98*factor*f/.577);
     group.rotation.set(.122+(1-show)*.45,.024*cos(t*1.6),-.022+.014*sin(t*1.2))
   };
   group.userData.pose(0,1);
   group.traverse(m=>{if(m.isMesh){m.frustumCulled=false;m.renderOrder=300}});
   return group
 };

 root.userData.update(0,0,false,null,-1,0);
 return root
}


function makeTributeHat3(){
 if(!makeKeeper3._offering)makeKeeper3();
 return makeKeeper3._offering()
}
