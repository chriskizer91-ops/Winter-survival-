// Birch freight sled. Feet are on y=0. The bow and tow ring face local -Z.
// The frame, the load, and its lashings each fit into one draw call.
function makeFreight3(){
 const T=THREE, sled=new T.Group(),V=(...xyz)=>new T.Vector3(...xyz),X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
 const {cos,sin,PI,sqrt,abs,min,max}=Math,tau=PI*2,clr=(v,f=1)=>new T.Color(v).multiplyScalar(f);
 let seed=17152;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),range=(a,b)=>a+(b-a)*random();
 sled.name='Elk River freight sled';
 function timber(){
   const sheet=document.createElement('canvas'),s=256;
   sheet.width=sheet.height=2*s;
   const g=sheet.getContext('2d');
   for(let i=0;i<4;i++){
     g.save();g.translate(i%2*s,i<2?0:s);g.beginPath();g.rect(0,0,s,s);g.clip();
     g.fillStyle=['#f7e7d6','#c7b3a1','#f5d299','#f8f6f1'][i];g.fillRect(0,0,s,s);
     if(i<2){
       for(let k=0;k<950;k++){
         let x=range(-100,s),y=random()*s,l=range(4,174);
         g.strokeStyle=random()<.59?(i?'#2415096a':'#45170832'):'#fff9d950';
         g.lineWidth=range(.46,i?4.5:1.2);g.beginPath();g.moveTo(x,y);
         for(let a=0;a<=l;a+=6)g.lineTo(x+a,y+(i?1.7:.53)*sin(.055*(x+a)+.15*y)+range(-.6,.6)*(i?3:1));
         g.stroke()
       }
       for(let j=0;j<7;j++){
         let x=random()*s,y=random()*s;
         for(let k=1;k<7;k++){
           g.beginPath();g.ellipse(x+k,y,k*2.9,k,0,0,tau);g.strokeStyle=k%2?'#4619059a':'#fdeab69c';g.lineWidth=.85;g.stroke()
         }
       }
     }
     if(i===2){
       for(let r=3;r<186;r+=range(3,6)){
         g.lineWidth=range(.7,1.65);g.strokeStyle=random()>.25?'#8e441c86':'#fffce389';
         g.beginPath();
         for(let q=0;q<=100;q++){
           const a=tau*q/100,k=r*(1+.025*sin(a*4)+.013*cos(a*8))+.64*random();
           g.lineTo(135+cos(a)*k,128+sin(a)*k)
         }
         g.stroke()
       }
       for(let j=0;j<7;j++){
         let a=tau*random();g.strokeStyle='#5f3219a8';g.lineWidth=1.45;g.beginPath();
         for(let r=139;r>36+11*j;r-=6)g.lineTo(128+r*cos(a+range(-.02,.02)),128+r*sin(a));
         g.stroke()
       }
     }
     for(let j=0;j<5600;j++){g.fillStyle=j%3?'#3a262115':'#ffffff33';g.fillRect(random()*s,random()*s,1.2,1.5)}
     g.restore()
   }
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 const map=makeFreight3.timber||(makeFreight3.timber=timber());
 const material=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.85});
 // Batches use local coordinates. Smooth normals around bindings, hard arrises on boards.
 let pos=[],normal=[],rgb=[],uv=[],idx=[];
 function vertex(p,n,c,k,u,v){
   pos.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);rgb.push(c.r,c.g,c.b);
   uv.push(.5*(k%2+.02+.96*u),.5*((k<2?1:0)+.02+.96*v))
 }
 function flush(name){
   let geo=new T.BufferGeometry();
   for(let [key,items,size] of [['position',pos,3],['normal',normal,3],['color',rgb,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(items,size));
   geo.setIndex(idx);geo.computeBoundingSphere();
   const m=new T.Mesh(geo,material);m.name=name;m.castShadow=true;m.receiveShadow=true;sled.add(m);
   pos=[];normal=[];rgb=[];uv=[];idx=[];return geo
 }
 function frame(points,axis,steps){
   const path=points.map(p=>V(...p)),curve=steps?new T.CatmullRomCurve3(path):null,
         line=curve?curve.getPoints(steps):path;
   let a=axis,dist=0;
   const f=line.map((p,i)=>{
     let d=line[min(i+1,line.length-1)].clone().sub(line[max(0,i-1)]).normalize();
     if(i)dist+=p.distanceTo(line[i-1]);
     if(abs(a.dot(d))>.98)a=abs(d.x)<.9?X:Y;
     let b=d.clone().cross(a).normalize();a=b.clone().cross(d).normalize();
     return {p,d,a,b,dist}
   });
   for(let row of f)row.u=row.dist/dist;
   return f
 }
 const pt=(r,x,y)=>r.p.clone().addScaledVector(r.a,x).addScaledVector(r.b,y);
 function beam(points,w,h,color,axis=X,steps=0,tile=0){
   const f=frame(points,axis,steps);
   w*=.5;h*=.5;
   const b=min(w,h)*.23;
   const border=[[w,-h+b],[w,h-b],[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b],[-w+b,-h],[w-b,-h]];
   for(let i=0;i<8;i++){
     const [x,y]=border[i],[u,v]=border[(i+1)%8],px=v-y,py=x-u;
     let k=pos.length/3,c=clr(color,i%2?1.13:1);
     for(let r of f){
       const n=r.a.clone().multiplyScalar(px).addScaledVector(r.b,py).normalize();
       vertex(pt(r,x,y),n,c,tile,r.u,0);vertex(pt(r,u,v),n,c,tile,r.u,1);
       if(r.u>0)idx.push(k-2,k-1,k,k-1,k+1,k);
       k+=2
     }
   }
   for(let end of [0,1]){
     const r=f[end?f.length-1:0],base=pos.length/3,n=r.d.clone().multiplyScalar(end?1:-1);
     for(let [x,y] of border)vertex(pt(r,x,y),n,clr(color,.73),tile,(x/w+1)*.5,(y/h+1)*.5);
     for(let i=1;i<7;i++)idx.push(base,base+i+1-end,base+i+end)
   }
 }
 function cord(points,radius,color,steps=0,N=6,axis=X,tile=3,caps=true){
   const f=frame(points,axis,steps);
   for(let i=0;i<f.length;i++){
     let r=f[i];
     for(let j=0;j<=N;j++){
       const a=tau*j/N,dir=r.a.clone().multiplyScalar(cos(a)).addScaledVector(r.b,sin(a)),k=pos.length/3;
       vertex(r.p.clone().addScaledVector(dir,radius),dir,clr(color,1-.08*(j%2)),tile,r.u,j/N);
       if(i&&j)idx.push(k-N-2,k-N-1,k-1,k-N-1,k,k-1)
     }
   }
   if(!caps)return;
   for(let end of [0,1]){
     const r=f[end?f.length-1:0],base=pos.length/3,n=r.d.clone().multiplyScalar(end?1:-1);
     for(let i=0;i<N;i++){
       const a=tau*i/N;
       vertex(pt(r,cos(a)*radius,sin(a)*radius),n,clr(color,.9),tile,.5+.48*cos(a),.5+.48*sin(a))
     }
     for(let i=1;i<N-1;i++)idx.push(base,base+i+1-end,base+i+end)
   }
 }
 function hoop(center,a,b,r1,r2,thickness,color,N=14){
   let p=[];for(let i=0;i<=N;i++)p.push(V(...center).addScaledVector(a,r1*cos(tau*i/N)).addScaledVector(b,r2*sin(tau*i/N)).toArray());
   cord(p,thickness,color,0,5,a.clone().cross(b),3,false)
 }
 const maple=0xb97337,ash=0xcc8947,dark=0x71371b,frost=0xe5f2ff,brass=0xeeb657,iron=0x45433e,rawhide=0xe1bb7f,leather=0x542914;
 const base=[[-.92,.354],[-1.009,.323],[-1.006,.254],[-.902,.154],[-.762,.071],[-.594,.033],[-.34,.031],[.22,.031],[.64,.031],[.91,.038],[.996,.054]];
 for(let side of [-1,1]){
   const x=.346*side;
   // Steam-bent runners and a thin iron shoe beneath the bearing surface.
   beam(base.map(([z,y])=>[x,y,z]),.089,.053,ash,X,31);
   beam(base.slice(2).map(([z,y])=>[x,y-.026,z]),.082,.009,iron,X,23,3);
   beam([[x,.305,-1.018],[x,.348,-.963],[x,.363,-.916],[x,.358,-.828],[x,.328,-.63]],.051,.046,ash,X,12);
   beam([[x,.075,-.76],[x,.298,-.615]],.046,.049,dark);
   beam([[x,.066,.69],[x,.26,.63],[x,.54,.71],[x,.893,.887],[x,.99,.918]],.052,.044,maple,X,16);
   beam([[x,.083,.355],[x,.539,.722]],.038,.039,ash);
   for(let z of [-.47,0,.46]){
     beam([[x,.053,z],[x,.314,z]],.049,.047,maple);
     for(let y of [.08,.265,.286])hoop([x,y,z],X,Z,.039,.036,.0085,y>.28?leather:rawhide,8);
     cord([[x+.021*side,.175,z],[x+.029*side,.175,z]],.011,brass,0,7,Y)
   }
   for(let z of [-.49,.08,.512]){
     beam([[x,.29,z],[x+side*.035,.624,z+.03]],.033,.039,ash);
     for(let j=0;j<3;j++)hoop([x+side*.031,.559+j*.016,z+.026],X,Z,.028,.033,.0085,j===1?leather:rawhide,8);
   }
   // Bent side rails, with brass tacks and a narrow band of snow.
   beam([[x,.333,-.84],[x+.01*side,.43,-.664],[x+.03*side,.607,-.44],[x+.036*side,.619,.23],[x+.03*side,.611,.53],[x,.587,.741]],.041,.039,maple,X,19);
   beam([[x+side*.035,.635,-.25],[x+side*.035,.64,-.17],[x+side*.035,.64,.028]],.029,.009,frost,X,4,3);
   beam([[x,.292,-.686],[x,.292,.659]],.052,.047,dark);
   for(let z of [-.48,.08,.52]){
     cord([[x+.04*side,.609,z],[x+.058*side,.609,z]],.011,brass,0,7,Y);
     cord([[x+.021*side,.295,z],[x+.032*side,.295,z]],.013,brass,0,7,Y)
   }
   // Rawhide and leather lashing at the nose, rear handgrip, and deck joins.
   for(let j=0;j<4;j++){
     hoop([x,.356,-.936+.016*j],X,Y,.037,.052,.0087,rawhide,10);
     hoop([x,.535+.014*j,.71+.008*j],X,Z,.041,.047,.009,rawhide,10);
     hoop([x,.891+.016*j,.887+.006*j],X,Z,.036,.036,.009,j===3?brass:leather,9)
   }
   for(let z of [-.44,0,.43])cord([[x,.30,z-.035],[x+side*.036,.298,z],[x+side*.036,.24,z+.031],[x,.223,z+.04]],.009,rawhide,6);
   beam([[x,.071,.769],[x,.069,.853],[x,.078,.966]],.058,.016,frost,X,5,3)
 }
 for(let z of [-.47,0,.46])beam([[-.4,.226,z],[.4,.226,z]],.062,.046,maple,Z);
 for(let j=-3;j<=3;j++){
   let x=.087*j;
   beam([[x,.263,-.696],[x,.263,.643]],.079,.025,[maple,ash,0xb06933,0x8e4d2b][(j+4)%4]);
   for(let z of [-.47,.46])cord([[x,.274,z],[x,.279,z]],.0085,iron,0,6)
 }
 for(let [z,y,d] of [[-.979,.316,.056],[-.61,.303,.047],[.563,.300,.055],[.555,.551,.032],[.921,.982,.052]]){
   beam([[-.381,y,z],[.381,y,z]],d,d,maple,Y)
 }
 // Crossbar grip and tow hook.
 cord([[-.302,.983,.921],[.302,.983,.921]],.036,leather,0,12,Y);
 for(let a of [-1,1]){
   for(let j=0;j<4;j++)hoop([a*(.269+.016*j),.983,.921],Y,Z,.036,.036,.009,j===0?rawhide:dark,10);
   cord([[.31*a,.315,-.978],[.12*a,.31,-1.04],[0,.32,-1.045]],.012,rawhide,5,7,Y);
   for(let i=0;i<3;i++)hoop([a*(.276+.018*i),.318,-.98],Y,Z,.036,.04,.0085,leather,10);
   cord([[.345*a,.98,.902],[.345*a,.985,.957]],.012,brass,0,7)
 }
 hoop([0,.32,-1.052],X,Z,.042,.04,.0095,iron);
 // Waxed crimson blanket roll in the bow, with dark buckled straps.
 cord([[-.298,.374,-.578],[.298,.374,-.578]],.103,0x9a3124,0,16,Y,0);
 for(let side of [-1,1]){
   for(let j=0;j<3;j++)hoop([side*.3,.374,-.578],Y,Z,.032+.026*j,.032+.026*j,.007,0x6c2117,13);
   cord([[side*.171,.374,-.578],[side*.208,.374,-.578]],.111,leather,0,16,Y,3,false);
   beam([[side*.169,.489,-.593],[side*.211,.489,-.593]],.025,.01,brass,Z,0,3);
   for(let j=0;j<2;j++)hoop([side*(.239+.018*j),.374,-.578],Y,Z,.105,.105,.006,j?0x342339:rawhide,16)
 }
 beam([[-.124,.48,-.56],[.106,.48,-.56]],.038,.008,frost,Z,0,3);
 flush('Steam-bent birch and rawhide');
 // Four billets in the bottom row, three above, then two. Bark has raised ridges.
 let loads=[0],records=[];
 const bark=[0x73533b,0x947254,0x684735,0xa8896e];
 for(let j=0;j<3;j++){
   for(let col=0;col<4-j;col++){
     const z=-.34+j*.117+col*.234,y=.39+j*.203,r=range(.111,.118),w=range(.266,.314),cx=range(-.009,.009),N=16;
     const bc=bark[(records.length*3)%4],start=random()*tau,R=[];
     records.push({y,z});
     for(let i=0;i<=N;i++)R.push(r*(1+.05*cos(5*tau*i/N+start)+.03*cos(3*tau*i/N)));
     for(let end of [-1,1]){
       let x=cx+end*w,base=pos.length/3;
       vertex(V(x,y,z),V(end,0,0),clr(0xffffff),2,.5,.5);
       for(let i=0;i<=N;i++){
         let a=i*tau*end/N,cy=cos(a),cz=sin(a),rad=R[end<0?N-i:i];
         vertex(V(x,y+cy*rad,z+cz*rad),V(end,0,0),clr(0xfff5d8),2,.5+.475*cy,.5+.475*cz);
         if(i)idx.push(base,base+i,base+i+1)
       }
     }
     for(let i=0;i<N;i++){
       let base=pos.length/3,a=tau*i/N,b=tau*(i+1)/N,n=V(0,cos((a+b)/2),sin((a+b)/2)),c=clr(bc,range(.7,1.19));
       for(let end of [-1,1])for(let k of [i,i+1]){
         let u=tau*k/N;
         vertex(V(cx+w*end,y+cos(u)*R[k],z+sin(u)*R[k]),n,c,1,end>0?1:0,k/N)
       }
       idx.push(base,base+1,base+2,base+1,base+3,base+2)
     }
     if(j>0)beam([[cx-.136,y+r,z],[cx+range(.037,.135),y+r,z]],.048,.009,frost,Z,0,3);
     loads.push(idx.length)
   }
 }
 const cargo=flush('Bucked rounds');
 let ties=[[0,0]];
 for(let count=1;count<=records.length;count++){
   let offset=idx.length,top=records[count-1].y;
   let row=records.slice(0,count).filter(o=>o.y===top);
   for(let side of [-1,1]){
     const x=.186*side;
     const l=row[0].z,h=row[row.length-1].z;
     let route=[[x,.286,-.449],[x,top+.057,l-.115],[x,top+.117,l-.032],[x,top+.117,h+.032],[x,top+.057,h+.115]];
     for(let lower=top-.203;lower>.365;lower-=.203){
       let end=records.filter(o=>abs(o.y-lower)<.009).at(-1);
       if(end&&end.z>route[route.length-1][2]+.015)route.push([x,lower+.117,end.z+.054])
     }
     route.push([x,.28,.528]);
     beam(route,.039,.01,leather);
     beam([[x-.023,top+.129,l],[x+.023,top+.129,l]],.019,.008,brass,Z,0,3)
   }
   ties.push([offset,idx.length-offset])
 }
 const rig=flush('Hold-down straps');
 let prev=-1;
 sled.userData.update=load=>{
   let count=min(9,max(0,Math.floor(Number(load)||0)));
   if(prev===count)return;
   prev=count;cargo.setDrawRange(0,loads[count]);rig.setDrawRange(...ties[count]);
 };
 sled.userData.towEye=V(0,.32,-1.065);
 sled.userData.update(0);return sled
}


