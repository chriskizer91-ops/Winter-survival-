/* The lodge is painted at 1:1 into a handful of cached sprites. */
var drawCabin, drawCabinLights;
(()=>{
 const cache=new Map(), Q=Math.round, sin=Math.sin, TAU=Math.PI*2;
 const outline='#25304a', deep='#302535', shade='#472d35', bark='#64383a', timber='#87433b', red='#a35438', cedar='#b9663e', amber='#d4824b', honey='#efac61', butter='#ffe0a0',
 frost='#d6e9ee', ice='#a3c4dc', blue='#7696bd', indigo='#405577', sun='#fff5dc';
 function paint(lit,spring){
  const cvs=document.createElement('canvas'); cvs.width=226; cvs.height=174;
  const c=cvs.getContext('2d'); c.translate(101,145);
  let seed=385;
  function n(k){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*k)}
  function f(x,y,w,h,s){c.fillStyle=s;c.fillRect(Q(x),Q(y),Q(w),Q(h))}
  function dot(x,y,s){f(x,y,1,1,s)}
  function oval(x,y,rx,ry,s){
   for(let i=-ry;i<=ry;i++){let a=Q(Math.sqrt(1-(i/(ry+.29))**2)*rx);f(x-a,y+i,a*2+1,1,s)}
  }
  function line(x,y,X,Y,s,w=1,h=1){
   let len=Math.max(Math.abs(X-x),Math.abs(Y-y));
   for(let i=0;i<=len;i++)f(x+(X-x)*i/(len||1),y+(Y-y)*i/(len||1),w,h,s)
  }
  function gleam(x,y,w,h,s){
   for(let i=0;i<w*h*.06;i++)f(x+n(w),y+n(h),1+n(4),1,s)
  }
  function stone(x,y,w,h){
   const colors=['#756576','#666172','#554d62','#54465a','#605364','#786774'];
   f(x,y,w,h,shade);f(x,y,w-1,h-1,colors[n(6)]);f(x,y,w-2,1,'#978088');f(x,y,1,h-2,'#927c7f');f(x+w-2,y+1,1,h-2,'#453d54');dot(x,y,'#62576b');dot(x+1,y+1,'#b39889')
  }
  function fir(x,y,k=1){
    for(let h=0;h<16;h++){
     let w=Q((h*.36-Math.floor(h/5)*.5)*k);
     f(x-w,y+h,2*w+1,2,'#213a40');
     f(x-w,y+h,1+w,1,'#2f6056');
     if(h%5<3)f(x-w,y+h,w+1,1,'#56835f');
     if(h%5===3)for(let i=-w;i<=w;i+=3)f(x+i,y+h,1,2,'#21464a');
     if(!spring&&(h%5===4||h===0)){f(x-w,y+h-1,1+w+n(w+1),1,ice);f(x-w,y+h-2,1+w,1,frost)}
    }
    for(let i=0;i<5;i++)dot(x-2+n(5),y+4+n(11),i%2?'#ee683e':'#d39239')
  }
  function bank(x,y,l){
   const a=spring?['#5b6947','#99ae54','#c9d865']:['#61799d','#9bb9d9',frost];
   oval(x,y,l,2,a[0]);oval(x-1,y-1,l-1,2,a[1]);oval(x-2,y-2,l-2,1,a[2]);
   if(spring)for(let i=0;i<8;i++){let q=x-l+n(2*l);f(q,y-n(3)-4,1,4,'#778e52');f(q,y-n(3)-4,1,1,i%2?'#f6ab72':sun)}
  }
  // Snow shadow with a broken lower edge.
  c.globalAlpha=.24;oval(11,-22,88,23,spring?'#53644d':'#426598');
  for(let i=0;i<46;i++){let x=-55+n(140);f(x,-3+n(5),3+n(8),1,spring?'#51654e':'#7790b6')}
  c.globalAlpha=.45;oval(3,-18,77,16,spring?'#374743':'#40567c');c.globalAlpha=1;
  // Stone foundation, deck and two deep steps.
  f(-64,-26,129,19,outline);
  for(let x=-63;x<60;x+=9)stone(x,-12,9,5);
  f(-61,-17,123,7,deep);
  for(let y=-17;y<-11;y+=2){f(-61,y,123,1,y===-13?amber:cedar);gleam(-60,y,119,1,bark)}
  f(-62,-11,125,3,bark);f(-62,-11,125,1,cedar);f(-62,-8,125,1,deep);
  f(-17,-12,35,9,shade);f(-20,-7,41,7,outline);
  for(let j=0;j<3;j++){
   let x=-15-2*j,y=-12+4*j,w=-x*2+1;
   f(x,y,w,4,shade);f(x,y,w,2,j===2?amber:cedar);f(x,y+2,w,1,red);
   f(x,y,2,2,honey);f(x+w-2,y,2,3,bark);gleam(x,y,w-3,2,timber);
   if(!spring){f(x-1,y,4,1,frost);f(x+w-4,y+1,4,1,ice);f(x+w-3,y,4,1,frost)}
  }
  // Hand-hewn courses, crossed ends and pitch-dark seams.
  f(-66,-65,133,50,deep);
  for(let j=0;j<9;j++){
   let y=-18-j*5,w=65+(j%2)*2;
   f(-w,y,2*w+1,3,j%2?red:cedar);
   f(-w,y,2*w+1,1,j%2?amber:'#c97948');f(-w,y+3,2*w+1,1,bark);
   gleam(-w,y+1,128,2,timber);gleam(-w+2,y,123,1,honey);
   for(let s of [-1,1]){
    let x=62*s;
    f(x-3,y-1,7,6,shade);f(x-2,y,5,4,s<0?amber:timber);
    f(x-1,y,3,1,s<0?honey:cedar);f(x-1,y+1,3,2,bark);dot(x,y+1,red);
    f(x+((j%2===0)?1:0)-6*s,y,1,4,bark);
   }
  }
  f(-66,-57,133,11,'#342432bb');f(-66,-46,133,6,'#3a233349');
  // Two warm, divided-light windows and painted shutters.
  for(const x of [-38,38]){
   f(x-12,-43,25,24,shade);f(x-11,-42,23,21,deep);f(x-10,-41,21,18,timber);
   f(x-9,-40,19,16,deep);
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    let a=x-8+9*i,b=-39+7*j;
    f(a,b,8,6,lit?'#ffb33e':'#65879d');f(a,b,8,2,lit?'#f87e2c':'#465d79');f(a,b+3,8,3,lit?'#ffdb65':'#8ab3be');
    f(a+1,b+1,1,4,lit?'#ffe780':'#afc3c8');
    f(a+4,b+4,3,2,lit?'#fff1a6':'#b9d3d0');
   }
   f(x-11,-23,23,1,amber);f(x-13,-22,27,3,bark);f(x-13,-22,27,1,honey);f(x-12,-19,25,1,deep);
   f(x-11,-42,23,1,cedar);
   for(let s of [-1,1]){
    let a=x+s*15-3;
    f(a,-41,7,19,deep);f(a+1,-40,5,17,'#2c5051');f(a+1,-40,1,16,'#537869');f(a+3,-40,1,16,'#1e4043');f(a+4,-40,1,16,'#426357');
    for(let y of [-38,-27]){f(a+1,y,5,2,'#162e37');f(a+1,y,5,1,'#577761');dot(a+3,y,honey)}
   }
   if(!spring){f(x-12,-23,25,2,ice);f(x-12,-23,23,1,frost);f(x-10,-24,5,1,sun);f(x+4,-24,5,1,frost)}
   else{for(let i=0;i<22;i++){let a=x-10+n(20),b=-22-n(4);f(a,b,1,-21-b,'#477153');f(a,b,2,1,n(2)?'#f49c71':sun)}}
  }
  // Door and ironwork.
  f(-16,-53,33,38,deep);f(-14,-51,29,35,bark);f(-12,-50,25,35,deep);
  for(let i=0;i<5;i++){
   let x=-10+i*4;
   f(x,-45,4,29,bark);f(x,-45,3,28,i%2?'#974635':'#a04d37');f(x,-45,1,27,cedar);
   f(x+2,-43+n(12),1,3+n(9),timber);
  }
  f(-11,-44,22,1,amber);f(-11,-18,22,1,cedar);
  for(let y of [-42,-21]){f(-11,y,6,2,deep);dot(-10,y,'#aa8d73');dot(-6,y,'#a08465')}
  f(6,-29,3,5,deep);f(6,-28,2,2,amber);dot(6,-28,butter);
  // A wreath of pine tipped with snow, rowan berries and red ribbon.
  for(let i=0;i<42;i++){
   const x=Q(6*Math.cos(i*TAU/42)),y=-35+Q(5*sin(i*TAU/42));
   f(x-1,y,3,3,'#23423e');f(x-1,y-1,2,2,n(2)?'#2d5c45':'#598353');dot(x-1,y-1,'#81a25c');
   if(i%4===0)dot(x,y,i%8===0?'#f37545':sun)
  }
  for(let i=0;i<19;i++){
   let a=TAU*i/19,x=Q(6*Math.cos(a)),y=-35+Q(5*sin(a));
   f(x-1,y-1,2,2,i%2?'#57854a':'#327053');dot(x-1,y-1,i%2?'#b6ca75':'#83af68');
   if(i%4===0)dot(x,y,i%8?'#ff7643':sun)
  }
  if(!spring){f(-4,-41,4,1,sun);f(-1,-42,4,1,frost);dot(4,-40,sun)}
  f(-3,-31,7,2,'#832b2f');f(-3,-32,2,3,'#e54229');f(2,-32,2,3,'#c83226');f(-2,-32,1,1,'#ffad69');f(2,-32,1,1,'#ff8064');dot(0,-31,honey);
  line(-1,-29,-2,-27,'#c83226',2);line(1,-29,2,-27,'#b02729',2);
  // Porch beams, railing joints, projecting roof plate.
  for(let x of [-56,-20,20,56]){
   f(x-3,-52,7,42,deep);f(x-2,-51,5,38,bark);f(x-2,-50,3,36,cedar);f(x-2,-45,1,29,amber);
   f(x-1,-43,1,12,timber);f(x-1,-29,1,4,red);
   f(x-4,-16,9,5,deep);f(x-3,-16,7,4,timber);f(x-3,-16,7,1,honey);f(x-3,-15,2,3,amber);
   f(x-4,-12,9,1,bark);dot(x,-14,deep)
  }
  f(-70,-57,141,9,deep);f(-69,-54,139,4,bark);f(-69,-51,139,1,cedar);
  for(let x=-66;x<=66;x+=11){f(x-2,-53,5,7,deep);f(x-1,-51,3,4,timber);f(x-1,-51,2,2,amber)}
  // Big roof of cedar shake with winter snow blanket.
  for(let y=-97;y<=-53;y++){
   let w=69+Q((y+97)*.13);
   f(-w,y,w*2+1,1,outline);f(-w+2,y,w*2-3,1,shade);
   f(-w+2,y,2,1,cedar);f(w-3,y,2,1,bark);
   if(!spring)f(-w+3,y,w*2-5,1,y<-91?sun:y<-59?frost:ice);
   else{
    let h=(y+97)%6;
    f(-w+3,y,2*w-5,1,[bark,timber,red,'#b35e3e','#bc6940','#c17547'][h]);
    for(let a=-w+6+(Q((y+97-h)/6)%2)*4;a<w-2;a+=9){
     dot(a,y,h===5?shade:bark);if(h>0)dot(a+1,y,cedar);if(n(6)===0)dot(a+4,y,amber)
    }
   }
  }
  if(!spring){
   for(let y=-101;y<-84;y++){
    let w=[58,65,67,68,69,70][Math.min(5,y+101)];
    f(-w,y,2*w+1,1,sun);
    if(y>=-98){f(-w,y,1,1,blue);f(w-2,y,3,1,ice)}
   }
   for(let x=-66;x<65;x+=6)oval(x,-97+n(3),4+n(5),2+n(3),sun);
   for(let x=-67;x<=67;x++){
    let y=-101+Q(sin(x*.12)+.5*sin(x*.32)+.35*sin(x*.53));
    f(x,y,1,-95-y,sun);dot(x,y,x<0?'#7994b1':'#657d9d');
   }
   line(-67,-101,-69,-98,blue);
   line(67,-100,69,-98,indigo);
   for(let y=-99;y<-88;y++){
    let w=Q(69+(y+99)*.18);
    dot(-w,y,blue);dot(w,y,indigo);
   }
   for(let x=-62;x<62;x+=10){let y=-90+n(8);oval(x,y,7+n(12),2+n(4),frost)}
   for(let i=0;i<64;i++){
    let x=-65+n(125),y=-85+n(24);f(x,y,2+n(6),1,n(4)?sun:'#bed7e4');
    if(n(3)===0)f(x+2,y-1,2,1,sun)
   }
   for(let y=-95;y<-53;y++){
    let w=69+Q((y+97)*.13);
    f(-w+1,y,2,1,sun);f(w-3,y,3,1,ice);
    if(y>-90)f(w-4-Q((y+90)*.21),y,2+Q((y+90)*.21),1,'#c0d7e3');
   }
   // Vertical pocket of blue shadow below the chimney.
   for(let i=0;i<10;i++)f(39+i,-80+i,18-i,1,i<4?blue:ice);
   for(let i=0;i<20;i++)f(1+i,-92+i,8+Q(i*.5),1,'#bdd5e2');
   for(let x=-72;x<71;){
    let w=3+n(8),y=-52+n(4);w=Math.min(w,73-x);
    f(x,-60,w,61+y,blue);f(x,-61,w,61+y,ice);f(x,-63,w,60+y,frost);
    f(x,-60-n(2),w-1,2,sun);
    if(n(3)===1){
      let l=3+n(6);f(x+1,y,1,l,'#7898bc');f(x+1,y,1,l-2,frost);f(x,y,1,2,ice);
      if(n(2)===0)f(x+3,y,1,3+n(3),ice)
    }
    x+=w;
   }
   // Icy drops below the pitched roof and the bright sides of drifts.
   for(let i of [-67,-61,-55,-44,-42,41,44,54,57,66]){
     let l=Q(3+1.8*sin(i*1.6)+2*(i%2===0));
     f(i,-51,1,l+1,blue);f(i,-51,1,l,frost);f(i-1,-51,1,2,ice);
     f(i-1,-52,3,1,ice);dot(i,-50,sun);
   }
   for(let i of [-61,-43,23,58]){
    let y=-79+Q(sin(i)*10);
    for(let q=0;q<3;q++){f(i+q*2,y+q,5+q,1,'#c4dbe7');f(i+q*2,y+q-2,4+q,1,sun)}
   }
  }else{
   f(-69,-99,139,4,deep);f(-69,-98,139,2,amber);f(-70,-53,141,1,honey);
   for(let i=0;i<10;i++)f(38+i,-80+i,17-i,1,bark)
  }
  // Chimney of uneven stone.
  f(34,-113,19,36,outline);
  for(let j=0;j<7;j++){
   let y=-112+j*5, widths=j%2?[4,8,5]:[8,9],x=35;
   for(let w of widths){stone(x,y,w,5);x+=w}
   f(49,y,3,5,'#30233766');f(35,y,2,4,'#ceaa8e66')
  }
  f(32,-114,23,6,outline);f(33,-113,21,3,'#736677');f(34,-113,17,1,'#b99a87');
  f(36,-115,15,3,deep);f(38,-115,10,2,'#1b1f2e');
  if(!spring){
   f(33,-113,21,3,ice);f(33,-113,21,2,frost);f(34,-114,4,1,sun);f(50,-114,4,1,frost);f(34,-112,14,1,sun);
   f(35,-111,3,2,ice);f(35,-110,1,4,frost);f(30,-78,26,2,ice);f(30,-79,21,2,sun);oval(35,-80,4,2,frost);oval(44,-79,6,1,frost)
  }
  // Gabled porch, cedar infill and round attic window.
  for(let y=-83;y<=-47;y++){
   let w=Q((y+83)*.82);
   f(-w,y,w*2+1,1,[shade,bark,red,timber][(y+83)%4]);
   if(w>5){f(-w+4,y,2,1,shade);if(n(2))f(-w+8,y,2,1,cedar)}
  }
  for(let s of [-1,1]){
   line(s*2,-51,s*19,-63,shade,3,4);line(s*2,-51,s*19,-63,cedar,2,2);
   line(s*20,-40,s*27,-48,deep,2,2);line(s*20,-42,s*26,-48,timber,2,2);
  }
  f(-2,-80,5,31,shade);f(-1,-80,2,30,amber);
  oval(0,-63,11,11,deep);oval(0,-63,10,10,amber);oval(0,-63,9,9,timber);oval(0,-63,8,8,deep);
  oval(0,-63,7,7,lit?'#ff902c':'#4f657e');oval(0,-62,6,6,lit?'#ffca50':'#7ba0b1');
  oval(-1,-61,5,4,lit?'#ffea8c':'#9bbaca');f(-7,-64,15,2,shade);f(-1,-70,2,15,shade);dot(-3,-67,sun);dot(3,-60,sun);
  f(-28,-51,57,5,deep);f(-26,-50,53,3,timber);f(-26,-50,53,1,amber);f(-25,-48,50,1,bark);
  for(let s of [-1,1]){
   for(let i=0;i<34;i++){
    let x=s*i,y=-85+Q(i*1.16);
    f(x,y-5,1,11,deep);f(x,y-4,1,8,bark);
    f(x,y-2,1,5,s<0?cedar:timber);f(x,y+1,1,1,s<0?honey:amber);
    if(!spring){let a=Q(1+n(2)+sin(i*.7));f(x,y-7,1,6+a,s<0?frost:ice);f(x,y-7,1,3+a,s<0?sun:frost);dot(x,y+a-2,blue)}
   }
   f(s*30-3,-49,7,6,deep);f(s*30-2,-48,5,4,red);f(s*30-2,-48,4,1,amber);dot(s*30,-46,shade);
   if(!spring){
    f(s*33-1,-54,3,6,ice);f(s*33,-52,1,8,frost);f(s*30,-54,1,8,ice);
    f(s*28,-57,1,6,frost)
   }
  }
  if(!spring){oval(0,-89,4,3,frost);oval(-1,-90,3,2,sun)}
  // Suspended lantern and light spilling around the stoop.
  f(15,-46,1,7,outline);f(13,-40,5,2,deep);f(12,-38,7,9,outline);
  f(13,-37,5,7,'#df6426');f(14,-36,3,5,'#ffc341');f(14,-34,3,3,'#fff9bc');f(13,-30,5,1,amber);f(13,-29,5,1,outline);
  // Split logs by the left wall.
  f(-70,-21,30,15,deep);
  for(let j=0;j<3;j++){
   for(let i=0;i<5-j%2;i++){
    let x=-68+i*6+j%2*3,y=-9-j*5;
    oval(x,y,3,3,deep);oval(x,y,2,2,cedar);f(x-1,y-1,3,3,i%2?honey:amber);dot(x,y,bark);dot(x-1,y-1,butter)
   }
  }
  f(-73,-25,34,5,outline);f(-72,-24,32,3,timber);f(-72,-22,31,1,cedar);
  if(!spring){f(-73,-26,34,3,ice);f(-72,-27,31,3,frost);oval(-64,-27,7,1,sun);f(-71,-25,1,5,frost)}
  // Fir in a coopered tub and a small pail.
  fir(53,-33,1.75);
  for(let j=0;j<2;j++){
   let x=j?65:53,y=j?-13:-18,w=j?5:7,h=j?7:10;
   f(x-w,y,w*2+1,h,deep);f(x-w+1,y+1,w*2-1,h-2,red);
   for(let i=-w+1;i<w;i+=3){f(x+i,y+1,1,h-2,bark);f(x+i+1,y+1,1,h-2,i<0?amber:cedar)}
   for(let k of [1,h-3]){f(x-w,y+k,w*2+1,1,outline);f(x-w,y+k,w-1,1,indigo);dot(x-w+1,y+k,ice)}
   if(!spring&&j){f(x-w,y,w*2+1,1,ice);f(x-w+1,y-1,w*2-1,1,frost)}
  }
  for(let s of [-1,1]){
   bank(s*68,-6,11);bank(s*48,-5,8);bank(s*30,-6,9);bank(s*19,-1,5);
  }
  return cvs
 }
 function halo(c,x,y,r,alpha,rgb='255,142,47'){
  let g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(.48,'rgba('+rgb+','+(alpha*.4)+')');g.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 function glow(c,t,amount,lit){
  let a=amount*(1+sin(t*3.4)*.024+sin(t*5.3)*.019+sin(t*8)*.012);
  c.globalCompositeOperation='lighter';
  halo(c,15,-34,14,.47*a);halo(c,15,-34,5,.34*a,'255,190,63');
  if(lit){
   for(let x of [-38,38]){halo(c,x,-33,25,.24*a);halo(c,x,-31,12,.2*a)}
   halo(c,0,-63,16,.2*a);
  }
  c.save();c.scale(1,.47);halo(c,12,-23,28,.18*a);
  if(lit)for(let x of [-38,38])halo(c,x,-24,28,.12*a);
  c.restore()
 }
 function smoke(c,t,night,overlay=1){
  c.save();
  for(let i=0;i<27;i++){
   let p=((i/27+t*.168)%1),q=t-p*5.95238;
   let x=Q(43+p*p*27+sin(q*1.9)*p*5+sin(t*1.3-p*9)*p*4),y=Q(-114-p*45-2*sin(q*1.4)*p);
   let w=Q(2+p*5+Math.cos(q*3)),h=Q(2+2*p);
   c.fillStyle=night>.7?'#dde2e4':'#f8f3e9';
   c.globalAlpha=(1-p)*(.29+.10*sin(q*3.1))*overlay;
   let top=y-h; c.fillRect(x-w,top,2*w+1,Math.min(2*h,-113-top))
  }
  c.restore()
 }
 drawCabin=function(ctx,x,y,t=0,night=0,lit=true,spring=false){
  let k=(lit?1:0)+(spring?2:0);
  if(!cache.has(k))cache.set(k,paint(lit,spring));
  ctx.save();ctx.translate(Q(x),Q(y));if(lit)smoke(ctx,t,night);
  ctx.drawImage(cache.get(k),-101,-145);
  if(!spring&&night<.62){
   for(let i=0;i<8;i++){
    let g=Math.max(0,sin(t*1.74+i*2.1)-.937)*15;
    if(g>0){
     let p=[[-61,-68],[-44,-49],[41,-49],[54,-64],[24,-72],[-14,-87],[-37,-78],[30,-49]][i];
     ctx.save();ctx.globalAlpha*=g*(1-night);ctx.fillStyle='#fff';
     ctx.fillRect(p[0]-1,p[1],3,1);ctx.fillRect(p[0],p[1]-1,1,3);ctx.restore()
    }
   }
  }
  glow(ctx,t,.75,lit);ctx.restore()
 };
 drawCabinLights=function(ctx,x,y,t=0,night=0,lit=true,spring=false){
  if(night<=0)return;
  ctx.save();ctx.translate(Q(x),Q(y));ctx.globalAlpha*=night;
  const sprite=cache.get((lit?1:0)+(spring?2:0));
  if(sprite){
   function slice(x,y,w,h){ctx.drawImage(sprite,x+101,y+145,w,h,x,y,w,h)}
   if(lit){
    slice(-47,-40,19,13);slice(-40,-27,12,3);
    slice(29,-40,19,15);
    for(let j=-7;j<=7;j++){let w=Q(Math.sqrt(1-(j/7.29)**2)*7);slice(-w,-63+j,2*w+1,1)}
   }
   slice(13,-37,5,7)
  }
  if(lit)smoke(ctx,t,night,ctx.globalAlpha*.42);
  glow(ctx,t,1.5,lit);
  ctx.save();ctx.scale(1,.61);halo(ctx,10,-20,40,.29);if(lit){halo(ctx,-35,-17,33,.25);halo(ctx,38,-17,33,.25)}ctx.restore();
  ctx.restore()
 };
})();

