/* Sprites use a common ground origin. Each animal has its own gait and idle rhythm. */
const Pets=(()=>{
 const {sin,cos,round:R,floor:F,abs,max,min,PI}=Math;
 const common={k:'#262135',e:'#151928',p:'#ff9381',v:'#983e49',g:'#ffc758',n:'#ffe4a8',h:'#ffffee',w:'#f5e8cd',s:'#c5c2c7',u:'#8a8296',y:'#817169'};
 const birch={...common,d:'#39354a',a:'#525368',b:'#797e91',c:'#b6bdca',l:'#dedce1',i:'#81cadd',m:'#8e2b39',r:'#cc3f37',f:'#ff7851'};
 const honey={...common,d:'#763b30',a:'#ac5429',b:'#d97a30',c:'#f7a448',l:'#ffd487',s:'#d9af90',u:'#a57664',i:'#714135',m:'#11404e',r:'#137279',f:'#4bb6a1'};
 const snow={...common,d:'#4b475b',a:'#786c7e',b:'#a2959d',c:'#b9acb5',s:'#d1ced6',u:'#918ca5',w:'#f3eee2',h:'#fffced',i:'#5c3933'};
 const hen={...common,d:'#49303a',a:'#674741',b:'#945e46',c:'#b88454',l:'#e9ab69',s:'#c1afa0',u:'#978681',w:'#f1dab4',h:'#fff1cb'};
 const timber={...common,d:'#4b2931',a:'#723a2d',b:'#a95934',c:'#ce7839',l:'#f4ac54',s:'#efc484',u:'#ba805c',w:'#ffe3a6',m:'#8e2832',r:'#c63f31',f:'#fe7550',q:'#445562',z:'#a6b9bf'};
 // Compile horizontal runs only once. A period leaves the pixel below untouched.
 function art(rows){
  const spans=[];
  rows.forEach((row,y)=>{for(let i=0,j;i<row.length;i=j){
   j=i+1;while(row[j]===row[i])j++;
   if(row[i]!=='.')spans.push([i,y,j-i,row[i]])
  }});
  return (g,p,x,y,blink=false)=>{for(let s of spans){let key=s[3];g.fillStyle=p[blink&&(key==='i'||key==='o')?'s':key];g.fillRect(x+s[0],y+s[1],s[2],1)}}
 }
 function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(R(x),R(y),w,h)}
 function line(g,x1,y1,x2,y2,c,w=1,h=w){
  const steps=max(1,abs(x2-x1),abs(y2-y1));
  g.fillStyle=c;
  for(let i=0;i<=steps;i++)g.fillRect(R(x1+(x2-x1)*i/steps),R(y1+(y2-y1)*i/steps),w,h)
 }
 function shade(g,w,h=1){
  rect(g,-w,-h,2*w,2*h,'#27203536');
  rect(g,2-w,-h-1,2*w-4,1,'#27203526');
  rect(g,2-w,h,2*w-4,1,'#27203526');
 }
 const flank=art([
  '.............kkkkk',
  '....kkkkkkkkkabbcck',
  '..kkcbbaabbbcccccck',
  '.kbbbaaabbaablcccbck',
  '.kbaaaaddaaaabbbbcwk',
  'kaaaadddddddaabbswhk',
  'kdaaadadaadadasswhhk',
  'kdaaadssssdsaswwwhwk',
  '.kbaaassssssswwhwwk',
  '.kbabswwwwwwswwswk',
  '.kbasukkkkkkuswsk',
  '..kdsk.......kuk'
 ]);
 const skull=art([
  '......kk',
  '.kk...kbk',
  '.kckkkkak',
  '.klpbcbbbk',
  '.kbvaaccbbk',
  'kbbadabchck',
  'kbaaaashiek',
  'kaabswwweewekk',
  '.kaswhhhwhheek',
  '.kshwwwwwwwek',
  '..kswwwseekk',
  '...kuusskk'
 ]);
 const portrait=art([
  '.kk.......kk',
  '.kbk.....kbk',
  '.kcakkkkkack',
  '.klpcbbbcplk',
  '.kbvabcbavbk',
  'kbaaabcbaaabk',
  'kaacbawabcaak',
  'kaseiwhwiesak',
  'kbssewhwessbk',
  '.kswwhhwwwsk',
  '.kswheeehwsk',
  '..kwhwewhwk',
  '...kswswsk',
  '....kukuk'
 ]);
 const nape=art([
  '.kk.......kk',
  '.kbk.....kbk',
  '.kcbkkkkkbck',
  '.kccabbbabck',
  '.kbabbccbabk',
  'kbabbccccbbbk',
  'kbbacaabbabbk',
  'kbaaaabaabbak',
  'kaaadaaadadak',
  '.kadaaddadak',
  '.kadadddaask',
  '..ksasdsask',
  '...ksswssk'
 ]);
 const chest=art([
   '..kkkkkkkk',
   '.kabcbbcbbk',
   '.kbbcccccbk',
   'kbcswwwwsbck',
   'kbshhwwhhsbk',
   'kcshwhhwssck',
   'kbswhhhwssbk',
   '.kswhhwwwsk',
   '.kswwhwwssk',
   '..kswwwssk',
   '...ksussk',
   '....kukk'
 ]);
 const rump=art([
   '..kkkkkkk',
   '.kbcccccbk',
   'kbbcccccbbk',
   'kbaabbbabbk',
   'kaaababaaak',
   'kaadaddaadk',
   'kadaswsadak',
   'kbaswhwsabk',
   'kbaswhwsabk',
   '.ksuwswusk',
   '.ksukkksuk',
   '..kk...kk'
 ]);
 function leg(g,p,x,y,phase,moving,back,far,frontView=false){
  const ext=moving?R(cos(phase)*3.8):0,lift=moving?max(0,R(sin(phase)*3)):0;
  const joint=x+(frontView?0:R(ext*.42)+(back?-2:0)),ankle=x+(frontView?0:ext)+(back&&!frontView?-1:0);
  const foot=(far?-2:0)-lift+(frontView&&moving?R(ext*.45):0),j=min(foot-2,y+4);
  line(g,x-2,y,joint-2,j,p.k,5,3);line(g,joint-2,j,ankle-2,foot-2,p.k,4,3);
  rect(g,ankle-2,foot-2,5,3,p.k);
  line(g,x-1,y,joint-1,j,far?p.d:back?p.a:p.s,3,2);
  line(g,joint-1,j+1,ankle-1,foot-1,far?p.u:p.s,2,1);
  rect(g,ankle-1,foot-2,2,1,far?p.u:p.w);rect(g,ankle-1,foot-1,3,1,far?p.s:p.h);
 }
 function tail(g,p,ox,oy,t,go,up){
  let phase=t*(go?10:6),wag=sin(phase),swish=cos(phase);
  let pts=up?[[ox,oy],[ox+R(wag*3),oy-2],[ox+R(wag*4),oy-5],[ox+R(wag*6+swish),oy-7],[ox+R(wag*7+swish*2),oy-6]]:
  [[ox,oy],[ox-3,oy-2],[ox-5,oy-4+R(wag*1.4)],[ox-5,oy-7+R(wag*2)],[ox-2,oy-8+R(wag*2)],[ox,oy-6+R(wag*1.6)]];
  for(let pass=0;pass<3;pass++)for(let i=1;i<pts.length;i++){
   let [x,y]=pts[i-1],[u,v]=pts[i],tip=i===pts.length-1,w=tip?1:2;
   if(pass===0)line(g,x-w,y-w,u-w,v-w,p.k,2*w+1);
   if(pass===1)line(g,x-w+1,y-w+1,u-w+1,v-w+1,tip?p.w:i>2?p.s:p.b,2*w-1);
   if(pass===2)line(g,x,y-w+1,u,v-w+1,tip?p.h:i>2?p.w:p.c);
  }
 }
 function dog(g,t,dir,moving,kind){
  const amber=kind==='honey',p=amber?honey:birch;
  if(amber)t+=1.76;
  const side=dir==='left'||dir==='right',back=dir==='up',walk=t*(amber?10.8:12.2),idle=sin(t*2.6);
  const bounce=moving?-R(abs(sin(walk))*1.4):idle>.84?-1:0;
  const tilt=moving?R(cos(walk*2)*.64):sin(t*1.67)>.78?1:0;
  const blink=(t%4.8)<.12;
  let head=bounce+tilt;
  shade(g,side?10:7,2);
  if(side){
   tail(g,p,-7,-10+bounce,t,moving,false);
   leg(g,p,6,-8+bounce,walk+PI,moving,false,true);
   leg(g,p,-5,-8+bounce,walk,moving,true,true);
   flank(g,p,-10,-16+bounce);
   leg(g,p,-6,-8+bounce,walk+PI,moving,true,false);
   leg(g,p,5,-8+bounce,walk,moving,false,false);
   rect(g,-8,-9+bounce,5,3,p.a);rect(g,-7,-8+bounce,2,1,p.b);
   rect(g,3,-9+bounce,5,3,p.s);rect(g,5,-10+bounce,2,4,p.w);
   rect(g,6,-9+bounce,1,2,p.h);
   if(amber){
    rect(g,-5,-13+bounce,3,1,p.c);rect(g,-1,-14+bounce,2,1,p.l);
    rect(g,-6,-11+bounce,2,1,p.b);rect(g,0,-10+bounce,2,1,p.b);
   }
   const sy=-15+head;
   line(g,2,sy,8,sy+4,p.k,2,3);line(g,2,sy+1,8,sy+5,p.m,2,2);
   line(g,2,sy,8,sy+4,p.r,2,2);line(g,4,sy+1,7,sy+3,p.f,2,1);
   rect(g,8,sy+5,2,2,p.m);rect(g,9,sy+5,1,1,p.g);
   rect(g,2,sy+1,3,2,p.r);rect(g,1,sy+2,2,2,p.m);rect(g,1,sy+2,1,1,p.f);
   skull(g,p,3,-23+head,blink);
   if(amber){
    rect(g,4,-21+head,2,1,p.d);rect(g,3,-19+head,4,6,p.d);
    rect(g,2,-18+head,2,4,p.k);rect(g,3,-19+head,3,5,p.a);
    rect(g,3,-18+head,1,3,p.b);rect(g,4,-20+head,2,2,p.b);
    rect(g,4,-20+head,1,1,p.c)
   }
   if(blink)rect(g,10,-17+head,2,1,p.k);
   if(!moving&&sin(t*1.1)>.24){rect(g,14,-13+head,2,2,p.v);rect(g,14,-13+head,1,2,p.p)}
  }else{
   const base=-15+bounce;
   for(let s of [-1,1])leg(g,p,s*3,base+6,walk+s*PI*.5,moving,!back,true,true);
   for(let s of [-1,1])leg(g,p,s*3,base+8,walk-s*PI*.5,moving,back,false,true);
   if(!back)chest(g,p,-6,base);
   rect(g,-5,-13+head,10,4,p.m);rect(g,-4,-12+head,9,2,p.r);
   rect(g,-4,-12+head,5,1,p.f);
   if(back){
    nape(g,p,-6,-23+head);
    rump(g,p,-5,base+2);
    tail(g,p,0,-7+bounce,t,moving,true)
   }else{
    rect(g,0,-10+head,2,2,p.k);rect(g,0,-10+head,1,2,p.g);
    portrait(g,p,-6,-23+head,blink);
    if(amber)for(let s of [-1,1]){rect(g,s<0?-6:4,-19+head,3,4,p.a);rect(g,s<0?-5:5,-17+head,1,3,p.d)}
    if(!moving&&sin(t*1.1)>.24){rect(g,-1,-11+head,2,2,p.v);rect(g,-1,-11+head,1,2,p.p)}
   }
  }
 }
 const hareProfile=art([
   '..........ddd',
   '...ddddd.dhwwd',
   '..dhhhhhdwhhed',
   '.dhhhhhhwhwewhd',
   '.dhhwwwswwwwvd',
   'dhhwhwwswhsdd',
   'dwwshwwsswd',
   '.dsssssddd',
   '..ddddd'
 ]);
 const hareFace=art([
   '..ddddd',
   '.dhhhhhd',
   'dsehwwesd',
   'dsewhwesd',
   'dswwpwwsd',
   '.dswdwsd',
   '..dsssd',
   '...ddd'
 ]);
 function rabbit(g,t,dir,moving){
  const p=snow,side=dir==='left'||dir==='right',back=dir==='up',a=t*10.7,air=moving?max(0,sin(a)):0;
  shade(g,side?7:5);
  g.translate(0,-R(air*4));
  const crouch=(!moving&&sin(t*2.7)>.56)?1:0;
  let push=R(air*2),kick=moving?R(cos(a)*1.8):0;
  if(side){
   rect(g,-9,-6,4,4,p.d);rect(g,-8,-6,3,3,p.h);
   for(let x of [-5+kick,2-kick]){rect(g,x,-2,5,3,p.d);rect(g,x+1,-1,3,1,p.w)}
   hareProfile(g,p,-7,-9+crouch);
   rect(g,1,-4,3,3,p.s);line(g,2,-4,3-kick,-1,p.s,2,1);rect(g,3-kick,-1,3,1,p.w);rect(g,-5,-3,3,2,p.s);rect(g,-4,-3,2,1,p.h);rect(g,2,-4,2,3,p.w);
  }else{
   for(let x of [-4,1]){rect(g,x,-2,4,3,p.d);rect(g,x+1,-1,2,1,p.h)}
   rect(g,-4,-8,8,8,p.d);rect(g,-5,-6,10,4,p.d);
   rect(g,-4,-7,8,5,p.s);rect(g,-3,-8,6,5,p.w);rect(g,-3,-3,6,2,p.s);
   if(back){rect(g,-2,-4,4,3,p.b);rect(g,-2,-4,3,2,p.h)}
   else hareFace(g,p,-4,-9+crouch);
  }
  for(let i of [-1,1]){
   let x=side?3+i:i*2,y=-8+crouch,top=y-4+(i>0&&sin(t*4)>.7?1:0),u=x+(side?-1-push+(i<0?-1:0):i);
   line(g,x-1,y,u-1,top,p.d,3,1);line(g,x,y,u,top,p.w);
   rect(g,u-1,top-1,2,2,p.k);
   if(!back)rect(g,x,y-1,1,2,p.b);
  }
 }
 const birdSide=art([
  '........kkk',
  '.......kclbk',
  '.......kbhekgg',
  '.kkkkkkacbwk',
  'kbcbbblsddwk',
  'kbalacbkclsdk',
  '.kdabcbcwssd',
  '..kadlasllsd',
  '...kduwwsdk',
  '....kkkkkk'
 ]);
 const birdFace=art([
  '...kkk',
  '..kcbbk',
  '..kedel',
  '.kbwgwbk',
  'kbawdwabk',
  'kbcswscbk',
  'kaulwluak',
  '.kdswsdk',
  '..kdddk'
 ]);
 function grouse(g,t,dir,moving){
  const p=hen,side=dir==='left'||dir==='right',back=dir==='up';
  let hop=moving?R(sin(t*17)):0;
  shade(g,6);
  for(let x of [-1,2]){
   let move=x===2?hop:-hop;
   rect(g,x,-3,1,3,p.d);rect(g,x+move,-1,2,1,p.a)
  }
  g.translate(0,-abs(hop)-(sin(t*2)>.8?1:0));
  if(side){
   for(let i=0;i<3;i++){line(g,-4,-6,-9+i,-10+i*2,p.d,2,2);rect(g,-8+i,-9+i*2,2,1,p.l)}
   birdSide(g,p,-6,-11);rect(g,3,-10,1,1,'#f16130');
  }else if(back){
   rect(g,-3,-11,6,7,p.k);rect(g,-2,-10,4,3,p.b);
   rect(g,-5,-8,10,5,p.k);rect(g,-4,-7,8,3,p.b);
   for(let x of [-3,0,3]){line(g,x,-6,x,-2,p.d,2,2);rect(g,x,-3,2,1,p.s);rect(g,x,-6,1,1,p.l)}
  }else birdFace(g,p,-4,-11);
  if(moving&&cos(t*17)>.1){
   for(let d of side?[-1]:[-1,1]){
    const lon=R(4+cos(t*15)*2);
    line(g,0,-5,d*7,-6-lon,p.k,3,3);
    line(g,0,-5,d*7,-6-lon,p.c,2,2);
    line(g,0,-5,d*6,-4-lon,p.d,2,2);rect(g,d*3,-7,2,1,p.w)
   }
  }
 }
 function cargo(g,x,y){
  const p=timber;
  rect(g,x-2,y-1,5,3,p.d);rect(g,x-1,y-2,3,5,p.d);
  rect(g,x-1,y-1,3,3,p.c);rect(g,x-1,y-1,3,1,p.w);rect(g,x-1,y,1,2,p.s);rect(g,x,y,1,1,p.a)
 }
 function sled(g,t,dir,moving,load){
  const p=timber,side=dir==='left'||dir==='right',back=dir==='up',logs=min(9,max(0,F(load||0)));
  shade(g,side?18:10,2);
  if(moving)g.translate(0,R(sin(t*12)*.55));
  if(side){
   for(let v of [0,1]){
    let x=v?-18:-16,y=v?-2:-6;
    rect(g,x,y,34,3,p.d);rect(g,x,y+1,34,1,p.l);rect(g,x,y+2,34,1,p.q);
    line(g,x+33,y,x+39,y-5,p.d,2,3);
    line(g,x+33,y+1,x+39,y-4,p.l,1,1);
    rect(g,x+38,y-6,3,2,p.q);rect(g,x+39,y-6,2,1,p.z);
    for(let i=0;i<3;i++){
     let a=x+4+i*12;rect(g,a,y-6,3,7,p.d);rect(g,a+1,y-6,1,7,p.c);
     rect(g,a,y-1,2,2,p.m);
    }
    line(g,x+4,y-1,x-1,y-18,p.d,3,2);line(g,x+5,y-1,x,y-18,p.l);
    rect(g,x-3,y-19,5,3,p.a);rect(g,x-3,y-19,4,1,p.c);
   }
   line(g,-18,-25,-21,-21,p.d,3,2);
   rect(g,-16,-12,32,6,p.d);
   for(let i=0;i<10;i++)rect(g,-14+i*3,-11,2,4,i%2?p.b:p.c);
   for(let i=0;i<logs;i++){
    let row=F(i/4),x=-11+(i%4)*6+3*row,y=-10-row*4;
    line(g,x,y,x+3,y-4,p.d,5,2);line(g,x+1,y,x+4,y-4,p.b,2,1);cargo(g,x+2,y)
   }
   rect(g,-16,-8,31,3,p.a);rect(g,-16,-8,31,1,p.l);
   for(let i of [-13,-1,11]){rect(g,i,-9,2,4,p.m);rect(g,i,-9,1,2,p.f)}
   if(logs){line(g,-13,-10,4,-7,p.s);line(g,4,-7,11,-11,p.s)}
  }else{
   for(let x of [-8,7]){
    rect(g,x,-23,3,24,p.d);rect(g,x+1,-22,1,22,p.l);rect(g,x,-2,3,2,p.q);
    rect(g,x,-23,3,2,p.q);rect(g,x+1,-23,1,2,p.z)
   }
   rect(g,-8,-19,18,15,p.d);
   for(let y=-18;y<-4;y+=3)rect(g,-7,y,16,2,p.b);
   for(let x of [-8,8]){rect(g,x,-19,2,16,p.a);rect(g,x,-18,1,15,p.l)}
   for(let i=0;i<logs;i++){
    let x=(i%3)*5-4,y=-17+F(i/3)*5;cargo(g,x,y)
   }
   if(logs){line(g,-7,-18,7,-6,p.s);line(g,7,-18,-7,-6,p.s)}
   let y=back?-4:-17;
   for(let x of [-7,7]){rect(g,x,y-12,3,13,p.d);rect(g,x+1,y-12,1,12,p.c);rect(g,x,y-2,3,2,p.m)}
   rect(g,-8,y-14,19,3,p.d);rect(g,-7,y-13,17,1,p.l);
   for(let x of [-6,5])rect(g,x,y-14,3,3,p.m);
  }
 }
 function draw(g,kind,t,dir='right',moving=false,load=0){
  g.save();
  if(dir==='left')g.scale(-1,1);
  if(kind==='hare')rabbit(g,t,dir,moving);
  else if(kind==='grouse')grouse(g,t,dir,moving);
  else if(kind==='sled')sled(g,t,dir,moving,load);
  else dog(g,t,dir,moving,kind);
  g.restore()
 }
 return {draw}
})();

