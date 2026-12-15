// Winter keeper and valley wildlife. Sprites are assembled on an integer grid,
// then cached by pose. All positions are relative to the feet.
var drawKeeper, drawElk, drawHen;
(function(){
  const pal={
    k:'#22263f', n:'#333451', d:'#424869', b:'#647395', a:'#96a7c2',
    H:'#483042', h:'#66393c', L:'#844835', l:'#a46342', e:'#c48353', z:'#deb179',
    P:'#ffe1a3', W:'#fff5dc', w:'#f3dfb8', j:'#d3bb93',
    D:'#8f4626', o:'#ba6025', O:'#e58822', y:'#ffb62f', Y:'#ffdb5d', J:'#ffed95',
    X:'#6c2736', R:'#a12932', r:'#d83a30', t:'#ff6737', T:'#ff9960',
    F:'#be6248', f:'#ec9063', S:'#ffb47b', s:'#ffd49f', c:'#f27c66',
    q:'#3f726b', Q:'#60ac95', u:'#a3ddd1', V:'#8da3be', v:'#bed0db', x:'#f8fbef',
    i:'#503b3e', I:'#60433d', g:'#7d5240', G:'#986348', m:'#af764d', M:'#ce9261',
    N:'#9b7864', p:'#bd9a78', A:'#fbcea5'
  };
  const store=new Map(), side=d=>d==='left'||d==='right';
  function sprite(ctx,x,y,mirror,key,build){
    let img=store.get(key);
    if(!img){
      img=document.createElement('canvas');
      img.width=88;img.height=54;
      const c=img.getContext('2d'), f=new Array(88*54);
      function dot(x,y,ch){
        if(ch==='.'||ch===' '||!ch)return;
        f[(49+Math.round(y))*88+44+Math.round(x)]=ch;
      }
      function stamp(x,y,rows,flip=false){
        for(let row=0;row<rows.length;row++)
          for(let j=0;j<rows[row].length;j++) dot(x+(flip?-j:j),y+row,rows[row][j]);
      }
      function line(x1,y1,x2,y2,col){
        const dx=x2-x1,dy=y2-y1,steps=Math.max(1,Math.abs(dx),Math.abs(dy));
        for(let i=0;i<=steps;i++)dot(x1+i*dx/steps,y1+i*dy/steps,col);
      }
      build(dot,stamp,line);
      for(let i=0;i<f.length;i++){
        if(!f[i]&&!(f[i-1]||f[i+1]||f[i-88]||f[i+88]))continue;
        c.fillStyle=pal[f[i]||'k']||pal.k;
        c.fillRect(i%88,Math.floor(i/88),1,1);
      }
      if(store.size>=300)store.delete(store.keys().next().value);
      store.set(key,img);
    }
    if(mirror){
      ctx.save();ctx.translate(x+1,y);ctx.scale(-1,1);ctx.drawImage(img,-44,-49);ctx.restore();
    }else ctx.drawImage(img,x-44,y-49);
  }
  function shadow(ctx,x,y,w,h){
    ctx.fillStyle='rgba(50,77,125,.23)';
    for(let j=-h;j<=h;j++){
      const m=Math.round(w*Math.sqrt(1-j*j/((h+.35)*(h+.35))));
      ctx.fillRect(x+2-m,y+j,2*m+1,1);
    }
    ctx.fillStyle='rgba(39,46,84,.23)';
    ctx.fillRect(x-Math.floor(w*.63),y-1,Math.ceil(w*1.35),2);
  }
  function breath(ctx,x,y,t,sgn){
    const u=(t%3.6)/1.45;
    if(u>=1)return;
    ctx.fillStyle='rgba(255,253,236,'+(.56*Math.sin(u*3.14))+')';
    const a=x+sgn*Math.round(2+u*6),b=y-Math.round(u*u*6);
    ctx.fillRect(a,b,1+Math.round(u*3),1);
    ctx.fillRect(a+sgn,b-1,2,1);
    if(u>.43)ctx.fillRect(a+sgn*4,b-3,2,1);
  }
  const front=[
    '.HhhHHHHHHHH.',
    'hHLHFSsssfHHH',
    'HHFSSsssSSfHH',
    'hHFSksssksSFH',
    'FHFSksssksSFH',
    '.HFcSSfSScFH.',
    '..HFSSSsSfH..',
    '...XffSffX...'
  ],profile=[
    '.HHHHHHHHHH..',
    'HHhhHhhhHHFH.',
    'HhHHHhHfSsSS.',
    'HHLHFFHSskSs.',
    'hHhFfsFSskSsf',
    'HHhHFfScSSSf.',
    '.HHHHSfSSSf..',
    '..HHHHFfff...'
  ],back=[
    '.HHHHHHHHHHH.',
    'HHhhHhhlhhHHH',
    'HhHHhhHhhHhHH',
    'hHHHhHHHhHHHh',
    'FHHHhHhHHHHHF',
    '.HHhHHHHhHHH.',
    '..HHHHHHHHH..'
  ],hat=[
    '....WPj......',
    '...WWPz......',
    '....jz.......',
    '...RtrrrRX...',
    '..tttrrrrRR..',
    '.TtrtrrrRrRR.',
    '.trrrrRrRrRX.',
    '.RXXRRRXXXXX.',
    'TttttrtrrrrRR',
    'trtrrrrrRrRRR',
    'RRRRRRRRRXXXP'
  ],scarf=[
    '.TRRRXXXXX.',
    'TttrtrrrrRR',
    '.rrRrrRrRRX',
    '..XRXXXXXX.'
  ],coat=[
    '..HOYYYYOH..',
    '.YlHooooHLy.',
    '.YzLJYHYHlo.',
    '.YzLYYzYHlo.',
    '.OoOYyHyyOo.',
    '.yOyyyzOyyD.',
    'YYyOyyHOOyOD',
    'yYyyOOzOOOoD',
    '.ooDDDDDDD..'
  ],torso=[
    '.OooOLHLYo.',
    'OYOoHlzHOyo',
    'OoOHLOODHyy',
    'OoHDyyoyYOo',
    'ODyyOoyyOyo',
    'OyOOOyyOyyD',
    'oyyyOOyyOyD',
    'DoOOyyOOooD',
    '.DDDDDDDDD.'
  ],bag=[
    '.HhhHHHH.',
    'HlzlzllLH',
    'HllzlLLLH',
    'HhhiPihhH',
    'HlLhzhLlH',
    'HLlLLLlLH',
    'HhhhlhhhH',
    '.HHHHHHH.'
  ],smallbag=[
    '.HHHH.',
    'HzllLH',
    'HlzllH',
    'HLhlLH',
    'HzLlLH',
    'HhHlLH',
    'HLLLhH',
    '.HHHH.'
  ],sleeve=[
    '.JYy.',
    'YYyO.',
    'YyyO.',
    'yyOO.',
    'ooDD.',
    'Wwjj.',
    'nddn.',
    'nbdn.',
    '.knn.'
  ],leg=[
    'dbdn',
    'ddnn',
    'nnnk',
    'zllH',
    'hLLH',
    'lLHH',
    'Hkkk'
  ],foot=[
    'ddnn..',
    'ddnn..',
    'nknn..',
    'zllL..',
    'hLLH..',
    'hLLLlH',
    'Hkkkkk'
  ],logs=[
    '..HeMMmmmGgIH.',
    '.HePzLLezLLLH.',
    '.HzeLhIggiHHH.',
    '.HLLIHHHMMMMgH',
    'HePzLmlGmGGGgH',
    'HzeLGlGgGgIIH.',
    '.HggIIIHHHHH..'
  ];
  drawKeeper=function(ctx,x,y,t=0,dir='down',walk=false,act=false){
    x=Math.round(x);y=Math.round(y);t=Math.max(0,t);
    const s=side(dir),mirror=dir==='left',up=dir==='up',work=act==='work',carry=act==='carry';
    const wood=s&&(act==='axe'||act==='hatchet'), swing=wood?Math.floor(t*25)%15:0, hunting=act==='hunt';
    const frame=work?Math.floor(t*9)%6:wood?swing:walk?Math.floor(t*11)%8:0;
    const bend=work?[0,2,4,5,4,2][frame]:0;
    const step=walk&&!work&&!wood?[0,2,3,2,0,-2,-3,-2][frame]:0;
    const lift=walk&&!work&&!wood?[0,1,1,0,0,0,0,0][frame]:0;
    const lift2=walk&&!work&&!wood?[0,0,0,0,0,1,1,0][frame]:0;
    const bob=work?Math.round(bend*.7):wood?[0,0,-1,-1,-1,-1,-1,-1,0,1,2,2,1,1,0][swing]:walk?(-((frame&2)?1:0)):0;
    const blink=!wood&&t%4.3<.13,flutter=s?Math.floor(t*(walk?6:3))%4:0;
    const idle=!walk&&!work&&!wood&&t%3.5>2.1?1:0;
    ctx.save(); shadow(ctx,x,y,10,2);
    sprite(ctx,x,y,mirror,['K',s?1:up?2:0,frame,walk?1:0,act||'',+blink,flutter,idle].join('_'),(dot,stamp,line)=>{
      const o=-14+bob,rd=wood?Math.sign(bob):s?Math.floor(bend*.65):0;
      if(hunting&&!up){
        line(-11,-27+bob,-7,o,'d');line(-10,-19+bob,-7,o,'L');
        line(-7,o,-5,o+9,'L');line(-8,o+4,-6,o+10,'h');
        stamp(-7,o+7,['hLH','hLH','hLH','kkk']);
      }
      if(s){
        stamp(-3-(wood?2:step),-7-lift2,foot);
        stamp(-2+(wood?2:step),-7-lift,foot);
      }else{
        stamp(-4,-7-2*lift+(step<0?1:0),leg);
        stamp(4,-7-2*lift2+(step>0?1:0),leg,true);
      }
      if(carry&&up)stamp(-7,o+3,logs);
      if(s){
        stamp(1+rd+Math.round(step*.7),o+1,sleeve);
        stamp(-4+rd,o,torso);stamp(-8+rd,o,smallbag);
      }else{
        stamp(-5,o,coat);
        stamp(-7,o+1+(step>0?1:0),sleeve);
        stamp(7,o+1+(step<0?1:0),sleeve,true);
        if(up)stamp(-4,o,bag);
      }
      const hx=(s?1+rd:0),hy=-23+idle+(work?bend:bob);
      stamp(hx-6,hy,s?profile:up?back:front);
      if(blink&&!up){
        dot(hx+3-(s?0:1),hy+3,'s');
        if(!s)dot(hx-2,hy+3,'S');
      }
      const sway=[0,1,0,-1][flutter];
      if(s){
        line(hx-4,hy+7,hx-10,hy+8+sway,'X');
        line(hx-4,hy+6,hx-10,hy+7+sway,'r');
        line(hx-4,hy+7,hx-10,hy+8+sway,'R');
        stamp(hx-13,hy+6+sway,['TrRR','rtrR','r.R.']);
      }
      stamp(hx-6,hy-9,hat);
      stamp(hx-5,hy+7,scarf);
      if(!s&&!up)stamp(-5,hy+9,['RtrR','RtrR','RrRX','Pjj.','r.R.']);
      if(up&&hunting){
        line(10,o-13,-6,o+9,'d');line(4,o-4,-6,o+10,'H');
        line(3,o-5,-5,o+6,'l');line(-5,o+5,-8,o+9,'L');
        line(-4,o+5,-7,o+9,'h');line(-3,o+5,-6,o+9,'H');
      }
      if(s){
        if(wood){
          const a=[-.26,-.68,-1.22,-1.65,-1.83,-1.87,-1.84,-1.53,-.81,.05,.13,.13,.08,-.02,-.16][swing];
          const tool=act==='axe'?12:8, u=Math.cos(a),v=Math.sin(a);
          const gx=rd+1+Math.round(u*4),gy=o+3+Math.round(v*4),bx=Math.round(gx+tool*u),by=Math.round(gy+tool*v);
          if(swing===8||swing===9){
            for(let z=0;z<10;z++)dot(2+Math.cos(a-z*.075)*(tool+5),-12+Math.sin(a-z*.075)*(tool+5),'x');
          }
          line(gx-u*3,gy-v*3,bx,by,'l');line(gx-u*3-v,gy-v*3+u,bx-v,by+u,'H');
          for(let j=-1;j<=3;j++){
            const w=(j>=2&&tool>8)?2:1;
            line(bx-v*j-u*w,by+u*j-v*w,bx-v*j+u*w,by+u*j+v*w,['n','d','b','a','x'][j+1]);
          }
          for(let j=-1;j<=1;j++)line(rd-2,o+3+j,gx,gy+j,['Y','y','o'][j+1]);
          stamp(gx-1,gy-1,['wbd','wnd','jnk']);
          if(tool===12)stamp(Math.round(gx+3*u)-1,Math.round(gy+3*v)-1,['dbn','nnk']);
        }else if(carry||work){
          if(carry)stamp(-1+rd,o+1,logs);
          stamp(-3+rd,o+1+(work?Math.floor(bend*.45):0),[
            '.YyO....','YYyOO...','YyYOowjn','yOOYowjd','oOOoHwjn','.DDH....'
          ]);
        }else stamp(-2+rd-Math.round(step*.72),o+1,sleeve);
      }else if(!up&&(carry||work)){
        const level=o+(work?Math.floor(bend*.5)+4:2);
        if(carry)stamp(-7,level,logs);
        stamp(-7,level+2,['yYownd','yOojbd','oHDjnn']);
        stamp(7,level+2,['yYownd','yOojbd','oHDjnn'],true);
      }
    });
    if(!up&&!work&&!wood)breath(ctx,x+(s?7:1)*(mirror?-1:1),y-17+bob,t,mirror?-1:1);
    ctx.restore();
  };
  const elkSide=[
    '...................mMmmGG...',
    '....MMMMMm.......MMMGGggiI..',
    '..zzzzMMMMMMMMMMMMmGGGGgiI..',
    '.PwPzzMMMMMMMMMmmmGGGgggiI..',
    '.wwPwzMMmmMmMmmmmGmGGgggiiI.',
    'jwwzMMmGmmmmmmmmmmmGGgIGiIH.',
    'jwjMMmGGMmmmmmGmmmGGgGgIIIH.',
    'jjzMmmGGGmmmmGmGGGgggGGgiIH.',
    '.zMmmGGggGmGGgGGGgggiGGgiH..',
    '.MmmGGgigGGGGGGGggiigGGgIH..',
    '..mGGggiiggggggggiHiGGggI...',
    '...gGGgiIipMppppiHHigggi....',
    '....iggI..iHHHHH...iggI.....'
  ],elkFront=[
    '....MMMmmm....',
    '..zMMMMmmmmG..',
    '.zMMmMmGGGGGg.',
    '.zMmmGGGGGggg.',
    'zMMmmGGGGggggi',
    'MMmmGGGGggggiI',
    'MmmGGggggggiII',
    'mmGGgggggiiIHI',
    'mGGGgiiiiIIiHH',
    'mGGgiIiIIiIiiH',
    'GGggiHHHHigiiH',
    '.GgiIHkkHigii.',
    '.ggiH....iiiH.',
    '.giI......iH..'
  ],elkRump=[
    '...zMmmmGGg...',
    '..zMMMMmmGGg..',
    '.zMMMMmGmGGgg.',
    '.zMMzzmmmzzGg.',
    'zMMzwwzmPwjzgi',
    'MMzwwPjgjwwjgi',
    'MmzwwjIHjwwjgi',
    'MmmzwjHjjwjgGI',
    'mmGmzjjwjzgGgI',
    'mGGgmzzzjGGggH',
    'GGgggGIHgGGggI',
    '.GggIHHHHggii.',
    '.ggiH....iiiH.',
    '.giI......iH..'
  ],elkDownHead=[
    '..mMmggg..',
    '.pMMmGggI.',
    'pMmmmGGgiI',
    'zkmGGGggki',
    '.gkmGGgkI.',
    '..mMGGgi..',
    '...mGgi...',
    '...zGpH...',
    '...HkkH...',
    '...kknk...',
    '....jw....'
  ],elkUpHead=[
    '..MmGGGg..',
    '.MmGGgggI.',
    'MMmGGgggiI',
    'MmmGGgggiI',
    '.mGGgggiI.',
    '..Gggggi..',
    '...gggi...'
  ],elkProfile=[
    '..mMGGGg....',
    '.GGMmMmmg...',
    'iGGmMkzMGG..',
    'igGMGkmmmpg.',
    'igGGGgGmppgk',
    '.igggigGpHkk',
    '..IIiIHHIpwH',
    '...iI.......'
  ],elkGraze=[
    '..iigi..',
    '.iGgmMg.',
    'iigGmMMg',
    'igGgkmMG',
    '.iggkmmp',
    '..igGGmp',
    '...jgGpp',
    '....jmHg',
    '....Hkkk',
    '....Hkk.'
  ];
  function elkLeg(stamp,line,x,y,dx,lift,back,distant,profile){
    const a=x+Math.round(dx*.4)+(profile?(back?2:0):0),b=y+5;
    const u=x+Math.round(dx*.7)+(profile?(back?-1:0):0),v=-5-Math.round(lift*.4);
    const p=x+dx+(profile&&back?-1:0),q=-2-lift;
    const base=distant?'i':'G';
    for(let i=-1;i<=2;i++)line(x+i,y,a+Math.round(i*.6),b,i===-1?base:i===2?'H':distant?'H':'g');
    line(a,b,u,v,distant?'H':'g');
    line(a+1,b,u+1,v,'i');
    line(u,v,p,q,distant?'H':'N');line(u+1,v,p+1,q,'i');
    stamp(p,q,['IH','kk'+(profile?'k':'')]);
  }
  function elkNeck(line,dot,x,y,a,b,back,profile){
    const dx=a-x,dy=b-y,dist=Math.hypot(dx,dy),nx=-dy/dist,ny=dx/dist;
    for(let i=0;i<=dist;i+=.5){
      let k=i/dist,w=6-k*3;
      for(let j=-Math.round(w);j<=Math.round(w);j++){
        let col=j<-.78*w?'G':j<-.6*w?'g':j<-w*.32?'I':j<w*.35?'i':'H';
        if(back)col=j<-.45*w?'G':j<.55*w?'g':'i';
        if(i%4===0&&j===-2)col='g';
        const px=x+dx*k+nx*j,py=y+dy*k+ny*j;
        dot(px,py,col);dot(px+.5,py,col);
        if(profile&&ny>0&&i%3===1&&j===Math.round(w))dot(px+nx,py+ny,col);
      }
    }
  }
  function elkHead(dot,stamp,line,x,y,profile,back,bull,lowered,flick,alert){
    const grazing=lowered>1;
    function tine(x0,y0,x1,y1,col){
      line(x+x0,y+y0,x+x1,y+y1,col);
    }
    if(profile){
      if(bull){
        if(grazing){
          tine(0,-2,2,-10,'N');tine(2,-10,6,-16,'z');
          tine(1,-6,-3,-13,'z');tine(5,-14,5,-19,'w');
          tine(1,-6,7,-8,'p');tine(3,-11,10,-13,'z');
          tine(0,-1,5,-4,'p');tine(5,-4,10,-5,'w');
          tine(4,-3,8,-1,'w');
        }else{
          tine(-1,-2,-3,-6,'N');tine(-3,-6,-11,-8,'N');
          tine(-3,-6,-5,-12,'p');tine(-11,-8,-14,-13,'p');
          tine(-2,-5,2,-11,'p');
          tine(1,-2,0,-5,'p');tine(0,-5,-6,-7,'p');
          tine(-6,-7,-13,-7,'z');tine(-13,-7,-18,-10,'z');
          tine(-13,-7,-18,-5,'w');tine(-10,-7,-11,-12,'z');
          tine(-6,-7,-7,-13,'z');tine(-2,-6,-2,-12,'z');
          tine(0,-5,4,-10,'w');tine(2,-6,6,-6,'w');
        }
      }
      if(grazing){
        stamp(x-6,y-6,['.pG..','pzmG.','.gGMg','..iiH']);
        stamp(x-2,y-2,elkGraze);
      }else{
        stamp(x+1,y-5,['...M.','..zg.','.pgg.','igg..']);
        stamp(x-3,y-3,elkProfile);
        if(alert||!flick)stamp(x-8,y-5,['pmG....','.zppGG.','..jppgG','....iiH']);
        else stamp(x-9,y-3,['.pzzGGg','mpppigH','..iiH..']);
      }
    }else{
      if(bull){
        for(let sg of [-1,1]){
          const col=sg<0?'z':'p',tip=sg<0?'P':'j';
          if(grazing){
            tine(2*sg,-3,7*sg,-6,col);tine(7*sg,-6,10*sg,-13,col);
            tine(6*sg,-6,5*sg,-11,tip);tine(9*sg,-10,14*sg,-14,tip);
            tine(8*sg,-7,13*sg,-9,tip);tine(10*sg,-12,9*sg,-16,tip);
            tine(4*sg,-4,3*sg,-9,tip);
          }else{
            tine(2*sg,-2,5*sg,-6,col);tine(5*sg,-6,10*sg,-7,col);
            tine(10*sg,-7,13*sg,-11,col);tine(10*sg,-7,15*sg,-8,tip);
            tine(9*sg,-7,9*sg,-12,tip);tine(6*sg,-6,5*sg,-11,tip);
            tine(4*sg,-5,2*sg,-8,tip);
          }
        }
      }
      if(flick&&!alert)stamp(x-10,y-2,['.pmMMG.','mppigG.','..iiH..']);
      else stamp(x-9,y-5,['mM....','zpMG..','.zpiG.','..ggi.']);
      stamp(x+9,y-5,['mM....','zpMG..','.zpiG.','..ggi.'],true);
      stamp(x-5,y-3,back?elkUpHead:elkDownHead);
    }
  }
  drawElk=function(ctx,x,y,t=0,dir='right',walk=false,alert=false,bull=true){
    x=Math.round(x);y=Math.round(y);t=Math.max(0,t);
    const s=side(dir),up=dir==='up',run=walk&&alert;
    const frame=walk?Math.floor(t*(run?14:8))%8:0;
    const bob=run?[0,-1,-3,-4,-2,0,1,0][frame]:walk?[0,0,-1,0,0,0,-1,0][frame]:0;
    const cycle=t%7.2, lower=walk||alert?0:
      cycle<2.7||cycle>5.7?0:cycle<3.36?Math.floor((cycle-2.7)/.22):cycle>5.04?Math.floor((5.7-cycle)/.22):3;
    const graze=lower>=2, flick=!walk&&!alert&&t%2.7<.24;
    const nibble=!alert&&!walk&&Math.floor(t*(graze?3:.85))%2;
    const hx=s?14+[0,4,7,8][lower]-(alert&&!walk?2:0):0;
    const hy=-30+bob+[0,7,14,21][lower]+(run?3:0)+nibble;
    ctx.save();shadow(ctx,x,y,s?20:11,3);
    sprite(ctx,x,y,dir==='left',['E',s?1:up?2:0,frame,+walk,+alert,+bull,lower,+flick,nibble].join('_'),(dot,stamp,line)=>{
      const step=run?[0,4,6,5,1,-4,-5,-4]:[0,2,3,2,0,-2,-3,-2];
      const lift=run?[1,3,5,4,1,0,0,1]:[1,2,2,1,0,0,0,0];
      function legAt(x0,k,rear,far){
        const i=(frame+k)%8;
        const dx=s?(walk?step[i]:far?(rear?4:-3):rear?-1:1):0;
        const dy=(walk?lift[i]:0)+(run?Math.floor(-bob*.6):0)+(far?2:0);
        elkLeg(stamp,line,x0,-16+bob,dx,dy,rear,far,s);
      }
      if(s){
        legAt(-11,4,true,true);legAt(4,0,false,true);
        legAt(-13,0,true,false);legAt(6,run?5:4,false,false);
        stamp(-16,-25+bob,elkSide);
        if(flick)stamp(-18,-21+bob,['wzM','jwm','..m']);
        else stamp(-17,-21+bob,['.zM','jwm','jjM','jw.','j..']);
        elkNeck(line,dot,7,-20+bob,hx-1,hy+1,false,true);
        elkHead(dot,stamp,line,hx,hy,true,false,bull,lower,flick,alert);
      }else{
        legAt(-3,4,!up,true);legAt(2,0,!up,true);
        legAt(-6,0,up,false);legAt(4,4,up,false);
        if(up)elkHead(dot,stamp,line,hx,Math.min(hy,-19),false,true,bull,lower,flick,alert);
        stamp(-7,-26+bob,up?elkRump:elkFront);
        if(!up){
          if(hy<-19)elkNeck(line,dot,0,-18+bob,0,hy-2,false,false);
          elkHead(dot,stamp,line,hx,hy,false,false,bull,lower,flick,alert);
        }
      }
    });
    if(!up&&!graze)breath(ctx,x+(s?hx+8:0)*(dir==='left'?-1:1),y+hy+(s?2:7),t*.95,dir==='left'?-1:1);
    ctx.restore();
  };
  drawHen=function(ctx,x,y,t=0,dir='right',walk=false){
    x=Math.round(x);y=Math.round(y);t=Math.max(0,t);
    const s=side(dir),up=dir==='up',peck=!walk&&t%3.2>2.3&&Math.floor(t*9)%3!==0;
    const frame=walk?Math.floor(t*11)%4:0,hop=frame%2;
    ctx.save();shadow(ctx,x,y,6,1);
    sprite(ctx,x,y,dir==='left',['H',s?1:up?2:0,frame,+peck].join('_'),(dot,stamp,line)=>{
      stamp(-2,-3-(frame===1?1:0),['o.','O.','oo']);
      stamp(1,-3-(frame===3?1:0),['o.','O.','oo']);
      const h=-9-hop;
      if(s){
        stamp(-6,h,['Ww.....P..','WPwwwwwPw.','.WPWWWwwPP','..wWwPjwwz','..jwPjzjz.','...jzzzz..','....jjj...']);
        if(peck)stamp(2,h+3,['.RrT','WWWw','wWkP','jrPO','..o.']);
        else stamp(1,h-4,['.RrT.','rtrR.','.WPP.','WWkPO','WWPr.','wPrr.','wwj..']);
      }else{
        if(up)stamp(-2,h-3,['.rTr.','rtrR.','WwwPP','WWWwP']);
        stamp(-4,h,['...Www...','.WWwwPPw.','WWWWwwwwP','WwWwwPWwP','jPWwwPjwj','.jPPPPjj.','..jjjjj..']);
        if(up)stamp(-2,h+1,['WWPwP','wPPjw','.jzj.']);
        else stamp(-2,h+(peck?1:-4),['.rTr.','rtrR.','WWwwP','kWWPk','.YOo.','.rrR.','..r..']);
      }
    });
    ctx.restore();
  };
})();

