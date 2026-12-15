// The high valley, drawn at native pixel resolution.
var { drawFir, drawBirch, drawVista } = (() => {
  const rnd = seed => () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed/4294967296;
  };
  const {floor,round,abs,sin,cos,max,min,pow} = Math;
  const clamp = a => max(0,min(1,a));
  const ease = a => (a=clamp(a),a*a*(3-2*a));
  const rgb = s => [parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];
  const mix = (a,b,f) => a.map((c,i) => round(c+(b[i]-c)*f));
  const css = c => 'rgb('+c.join(',')+')';
  function surface(w,h){
    let canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    return canvas.getContext('2d');
  }
  // Populate the small sprites in memory to avoid thousands of GPU commands on a new trail.
  const shades = Object.create(null);
  function raster(w,h) {
    const g=surface(w,h),im=g.createImageData(w,h),data=new Uint32Array(im.data.buffer);
    return {
      fillStyle:'', canvas:g.canvas,
      fillRect(x,y,a,b){
        let key=this.fillStyle, col=shades[key];
        if(col===undefined){
          const [red,green,blue]=rgb(key);
          col=shades[key]=(0xff000000|(blue<<16)|(green<<8)|red)>>>0;
        }
        let x1=min(w,x+a),y1=min(h,y+b);
        for(let j=max(y,0);j<y1;j++){
          let base=j*w;
          for(let i=max(x,0);i<x1;i++)data[base+i]=col;
        }
      },
      flush(){g.putImageData(im,0,0)}
    };
  }
  function box(c,x,y,w,h,k){
    c.fillStyle=k; c.fillRect(round(x),round(y),max(1,round(w)),max(1,round(h)));
  }
  function line(c,x1,y1,x2,y2,k,width=1) {
    let n=max(1,max(abs(round(x2)-round(x1)),abs(round(y2)-round(y1))));
    c.fillStyle=k;
    for(let i=0;i<=n;i++) c.fillRect(round(x1+(x2-x1)*i/n),round(y1+(y2-y1)*i/n),width,width);
  }
  function poly(c,p,k){
    let low=Infinity,high=-Infinity;
    for(let i=1;i<p.length;i+=2){low=min(low,p[i]);high=max(high,p[i]);}
    c.fillStyle=k;
    for(let y=round(low);y<round(high);y++){
      let xs=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)===(p[j+1]>y)) continue;
        xs.push(round(p[i]+(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i+1<xs.length;i+=2)c.fillRect(xs[i],y,max(xs[i+1]-xs[i],1),1);
    }
  }
  function disk(c,x,y,r,k){
    x=round(x); y=round(y); r=round(r); c.fillStyle=k;
    for(let i=-r;i<=r;i++){
      let dx=round(Math.sqrt(r*r-i*i)); c.fillRect(x-dx,y+i,dx*2+1,1);
    }
  }

  // A seamless mountain range with soft foothills and fractured ridgelines.
  const P=640, H=154;
  function periodic(x){return ((x%P)+P)%P}
  function relief(seed){
    let R=rnd(seed),table=Array.from({length:P},()=>R()*2-1);
    return (x,scale=1) => {
      x=periodic(x)/scale;
      let a=floor(x),b=(a+1)%(P/scale);
      return table[a]+(table[b]-table[a])*(x-a);
    };
  }
  function terrain(h,spring){
    let w=round(h*P/H), s=h/H, c=surface(w,h);
    let image=c.createImageData(w,h), pixels=image.data;
    const fill=(x,y,k)=>{
      let i=(y*w+x)*4;
      pixels[i]=k[0]; pixels[i+1]=k[1]; pixels[i+2]=k[2]; pixels[i+3]=255;
    };
    function mountains(profile,seed,shades,low,end){
      let wave=relief(seed),f=relief(seed+1127),pal=shades.map(rgb),mist=rgb(end);
      let sample=x=>{
        x=periodic(x);
        let j=2;while(x>profile[j])j+=2;
        return profile[j-1]+(profile[j+1]-profile[j-1])*(x-profile[j-2])/(profile[j]-profile[j-2])
             +wave(x,8)*3.5+f(x,4)*2.1+wave(x,2)*1.25+f(x)*.6;
      };
      let crags=Float32Array.from({length:P*4},(_,i)=>sample(i/4));
      let ridge=x=>crags[round(periodic(x)*4)%(P*4)];
      for(let ix=0;ix<w;ix++){
        let x=ix/s, top=ridge(x);
        for(let iy=round(top*s);iy<=round(low*s)&&iy<h;iy++){
          let y=iy/s,d=y-top;
          let z=x+d*(.18+.36*wave(x,64)) + f(x+y*.8,16)*d*.14+wave(x-y*.7,4)*min(1,d*.18);
          let erosion = wave(z+y*.22,4)*1.2 + f(z-y*.17,2)*.6 + wave(z+y*.7)*.45;
          let slope=(ridge(z+5)-ridge(z-5))*.12+(ridge(z+14)-ridge(z-14))*.024;
          let light=-slope-.3*erosion+f(x+y*.4,8)*.35;
          let stripe=f(z+y*.62,4)*.65+wave(z-y*.15,2)*.4+f(z+.5*y,1)*.2;
          let snow=(1.1-(y-32)*.028 - abs(slope)*.38 + stripe*.8+wave(z+y,8)*.34);
          let i=light>.25?(snow>.04?0:snow>-.38?2:4)
              :light>-.35?(snow>.16?1:snow>-.21?3:4)
              :(snow>.16?2:snow>-.28?4:5);
          if(d<1.5 && light>-.48)i=0;
          let fog=ease((y-36)/(low-36));
          fill(ix,iy,mix(pal[i],mist,fog*.98));
        }
      }
    }
    mountains([0,63,22,57,35,49,46,52,77,36,104,54,142,42,164,53,186,46,192,51,214,44,240,60,253,54,265,58,285,47,298,53,311,48,328,59,362,42,375,43,395,34,411,49,424,44,455,63,493,40,521,49,541,42,564,60,600,40,620,56,640,63],5201,['#ffefd2','#ffdcbb','#e7c7bd','#e2b9b3','#cab1ba','#ad9ebb'],88,'#f1caba');
    mountains([0,50,23,40,43,55,54,49,77,60,118,33,132,37,151,19,164,33,171,32,190,53,203,49,222,62,242,59,267,73,288,63,297,66,333,48,348,53,363,47,374,50,398,34,410,43,434,16,453,38,463,35,476,46,488,45,511,63,542,48,558,52,593,21,606,28,640,50], 553,['#fff1d5','#efced0','#c6bfd2','#a2a4c1','#838eaf','#686f99'],100,'#e9cfc7');
    mountains([0,72,35,56,52,65,100,46,138,69,176,76,211,90,255,80,285,92,310,91,353,72,368,73,390,66,408,70,451,54,471,55,503,40,531,64,548,58,563,63,596,52,630,74,640,72],927,['#eed9cf','#d9c8ca','#a5b0c6','#8a9fc0','#6b85a6','#56698e'],105,'#c7cbd1');

    c.putImageData(image,0,0);
    let r=rnd(572),ground=spring?'#94b870':'#d6e9ee';
    function hills(seed,base,amp,col,mist,fadeStart,fadeEnd,size,leaf){
      let v=relief(seed),q=relief(seed+33);
      let height=x=>base+amp*(cos((x-282)*Math.PI*4/P)*.54+.33*v(x,64)+.18*q(x,16)+.09*v(x,4));
      for(let ix=0;ix<w;ix++){
        let y=height(ix/s);
        box(c,ix,y*s,1,h,col);
      }
      for(let x=0;x<P;x+=.5+size*(.04+r()*.16)){
        let y=height(x),a=(.35+.85*r())*size*s,xx=x*s,b=y*s;
        let alt=r()<.32?leaf:col;
        box(c,xx,b-a,1,a+size*s,alt);
        for(let j=0;j<4;j++){
          let radius=a*(.05+.042*j),yy=b-a*(.86-.2*j);
          box(c,xx-radius,yy+a*.13,2*radius+1,.26*a,alt);
          if(j>1) box(c,xx-radius-1,yy+a*.25,2*radius+3,.09*a,alt);
        }
      }
      let grad=c.createLinearGradient(0,fadeStart*s,0,fadeEnd*s);
      grad.addColorStop(0,mist+'00');grad.addColorStop(1,mist);
      c.fillStyle=grad; c.fillRect(0,floor(fadeStart*s),w,h);
    }
    hills(512,89,22,'#8496af','#e6d6d0',80,109,4,'#8c9eb7');
    hills(789,100,20,spring?'#638c8b':'#57799a',spring?'#dfdebd':'#d5deea',92,123,9,spring?'#779991':'#6b89a3');
    hills(810,117,15,spring?'#355f60':'#345778',spring?'#bac895':'#bbd1e2',100,136,17,spring?'#427466':'#466c8a');
    hills(923,134,9,spring?'#274a43':'#2f5065',ground,113,145,22,spring?'#3c6452':'#4b7180');
    box(c,0,round(145*s),w,h,ground);
    return c.canvas;
  }
  function sky(h,spring,night){
    let c=surface(17,h),s=h/H;
    let colors=(night?['#212841','#36436a','#686184','#ac818a']:spring?['#75b9d5','#a5dce0','#ffe5c3','#fff1c7']:['#748fbf','#b4cbe2','#ffd2b4','#fff1c9']).map(rgb);
    for(let y=0;y<round(95*s);y++){
      let u=3*clamp((y/s+.01)/62),ix=min(2,floor(u));
      let k=css(mix(colors[ix],colors[ix+1],round((u-ix)*8)/8));
      box(c,0,y,17,1,k);
    }
    return c.canvas;
  }
  function vapor(h,night){
    let s=h/H,c=surface(round(h*P/H),h),r=rnd(2153);
    for(let a=0;a<24;a++){
      let x=r()*P,y=6+r()*43,w=11+r()*56;
      let k=night?'#737293':'#fce2cd',k2=night?'#555777':'#e0c6c8';
      c.globalAlpha=(.32+.4*r())*(y<22?.68:1);
      for(let j=0;j<14;j++){
        let dx=r()*w,dy=r()*3+2*(1-dx/w);
        box(c,(x+dx)*s,(y-dy)*s,(2+r()*w*.55)*s,(1+r()*2)*s,k2);
        box(c,(x+dx-4)*s,(y-dy+1.5)*s,(4+r()*w*.57)*s,1*s,k);
      }
      box(c,(x-6)*s,(y+1)*s,w*.78*s,1,k);
    }
    return c.canvas;
  }
  let last,mt,mtNight,daySky,nightSky,cloudA,cloudB;
  function drawVista(ctx,w,h,offset,t,night,spring){
    if(h<1||w<=0)return;
    h=round(h);
    let key=h+':'+!!spring;
    if(last!==key){
      mt=terrain(h,spring); daySky=sky(h,spring,false); nightSky=sky(h,spring,true);
      cloudA=vapor(h,false); cloudB=vapor(h,true);
      let shade=surface(mt.width,mt.height);
      shade.drawImage(mt,0,0);
      shade.globalCompositeOperation='source-in';
      shade.fillStyle='#142047'; shade.fillRect(0,0,mt.width,mt.height);
      mtNight=shade.canvas;last=key;
    }
    let s=h/H, n=clamp(night), r=rnd(817);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(daySky,0,0,w,h);
    if(n>0){ctx.globalAlpha=n;ctx.drawImage(nightSky,0,0,w,h);}
    for(let i=0;n>.1&&i<round(w*.23);i++){
      let x=((r()*w-offset*.01)%w+w)%w,y=r()*h*.42;
      ctx.globalAlpha=n*(.55+.3*sin(i+t*2));box(ctx,x,y,1,1,'#fff6d8');
    }
    let sunX=round(w*.388),sunY=round(h*.181),size=round(s*10);
    ctx.globalAlpha=1;
    let halo=ctx.createRadialGradient(sunX,sunY,0,sunX,sunY,87*s);
    halo.addColorStop(0,n>.7?'#ecdeeb55':'#ffdb9299');halo.addColorStop(1,'#ffe38400');
    ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);
    disk(ctx,sunX,sunY,size,n>.7?'#fdf6de':'#fffce4');
    function repeat(img,dx,alpha){
      ctx.globalAlpha=alpha;dx=round(dx)%img.width;
      if(dx>0)dx-=img.width;
      for(;dx<w;dx+=img.width)ctx.drawImage(img,dx,0);
    }
    repeat(cloudA,-offset*.06+t*.4,1-n);
    if(n)repeat(cloudB,-offset*.06+t*.4,n);
    repeat(mt,w*.5-mt.width*.43-offset*.16,1);
    if(n>0)repeat(mtNight,w*.5-mt.width*.43-offset*.16,n*.64);
    ctx.restore();
  }
  function makeFir(c,x,h,r,spring){
    let width=(.29+.073*r())*h,n=round(h/18+1.2+r()*1.8),step=h*.755/n;
    let sway=(r()-.5)*h*.096,top=1,base=h*(.79+r()*.052);
    let slant=y=>x+sway*pow(clamp(1-y/h),2);
    let pine=(spring?['#203c3a','#225149','#336c54','#448258','#69995b','#94b957','#cad667']:
                     ['#202d46','#223e52','#285566','#337073','#5f9488','#92baab','#cddbc9']);
    let snow=['#56739a','#729ab9','#a2c4d8','#d3e6ee','#fff6dc'];
    let trunk=max(2,round(h*.037));
    poly(c,[x-trunk*.64,h*.3,x+trunk*.65,h*.3,x+trunk,h-4,x+trunk*1.9,h,x-trunk*1.59,h,x-trunk,h-4],'#25273d');
    poly(c,[x-trunk*.6,h*.66,x+trunk*.3,h*.66,x+trunk*.7,h-3,x+trunk*1.3,h-1,x-trunk*1.2,h-1,x-trunk*.7,h-5],'#6a4947');
    box(c,x-trunk*.7,h*.87,1,h*.1,'#b77b53');
    for(let i=0;i<4;i++)box(c,x-trunk*.6+r()*trunk,h*.75+r()*.2*h,1,2+r()*3,'#402e3d');
    poly(c,[x-width*.6,base-step*.46,slant(top),top,x+width*.6,base-step*.42,x,base+step*.55],pine[0]);
    let snowLoad=r()*.21+.62;
    function limb(x0,y0,dx,dy,span,shade,snowy){
      let s=dx<0?-1:1;
      let xx=x0+dx,yy=y0+dy;
      let curve=(r()-.58)*.3;
      const X=t=>x0+dx*t+s*span*curve*sin(t*Math.PI);
      const Y=t=>y0+dy*t+span*(.13+.28*curve)*sin(t*Math.PI);
      // Dark underside makes the tips hang clear of the next bough.
      poly(c,[x0-span*.26,y0,x0+span*.27,y0,X(.78)+span*.45,Y(.78),xx+span*.5,yy+span*.22,xx+span*.26,yy+span*.14,xx,yy+span*.49,xx-span*.19,yy+span*.24,xx-span*.48,yy+span*.4,X(.65)-span*.54,Y(.65)],pine[0]);
      for(let j=0;j<5;j++){
        let q=.23+.16*j,ax=X(q),ay=Y(q),a=span*(.32+.3*r());
        for(let side of [-1,1]){
          let bx=ax+side*a,by=ay+a*(.55+r()*.59);
          poly(c,[ax,ay-span*.3,bx,by-a*.33,bx+side,by,bx-side*a*.33,by-a*.22,bx-side*a*.2,by+1,ax,ay+a*.62],pine[0]);
          poly(c,[ax,ay-span*.3,bx,by-a*.33,bx,by-a*.08,ax,ay+a*.42],pine[1+shade]);
          if(r()>.3)box(c,bx,by,1,2,pine[1]);
        }
      }
      poly(c,[x0-span*.25,y0,x0+span*.25,y0,xx+span*.37,yy,xx-span*.21,yy+span*.18],pine[2+shade]);
      for(let j=0;j<6;j++){
        let q=.25+r()*.7,off=(r()-.5)*.75,ax=X(q)+off*span,ay=Y(q);
        line(c,ax,ay,ax+off*span*.83,ay+span*(.16+r()*.31),pine[2+shade+floor(r()*2)]);
      }
      if(!snowy||spring){
        for(let j=0;j<6;j++){
          let q=.21+r()*.69,off=(r()-.55)*.75,ax=X(q)+off*span,ay=Y(q);
          line(c,ax,ay,ax+off*span*.66,ay+span*.2,pine[2+shade+floor(r()*3)]);
        }
        return;
      }
      let snowEnd=.69+r()*.33,puffs=[];
      for(let j=0;j<5;j++){
        let q=snowEnd*(.19+.197*j),cx=X(q)+(r()-.56)*span*.28,cy=Y(q)-span*.19;
        let a=max(1,span*(.28+.27*r())*(1-.25*q));
        puffs.push([cx,cy,a]);
      }
      for(let i=0;i<4;i++){
        let col=snow[min(4,i+(shade&&i>0?1:0))];
        for(let [cx,cy,a] of puffs){
          let sw=a*(1.14-i*.14),sh=a*(.85-i*.13);
          if(i===3&&shade===0)sw*=.79;
          if(i===3&&r()>.7&&shade===0)continue;
          let px=cx-i*a*.11,py=cy-i*a*.13;
          box(c,px-sw,py-sh*.54,sw*2,sh*1.16,col);
          box(c,px-sw*.61,py-sh*.82,sw*1.35,sh*1.7,col);
        }
      }
    }
    for(let i=n-1;i>=0;i--){
      let u=(i+1)/n,root=top+i*step,span=width*pow(u,.73);
      let center=slant(root);
      for(let s of [1,-1]){
        let len=span*(.83+r()*.22),z=step*(1.06+r()*.42);
        limb(center,root+step*.1,s*len,z,step*(.5+.24*u),s<0?1:0,r()<snowLoad+.15);
      }
      let count=round(u*4)+2,dx=(r()-.5)*.45;
      for(let j=0;j<count;j++){
        let f=(j%2===0?1:-1)*(1-floor(j/2)*2/count)*.72+dx*.51;
        let len=span*f*(.77+r()*.31),z=step*(1.66-.35*abs(f)+r()*.39);
        limb(center+len*.18,root,len*.86,z,step*(.49+.34*u),f<-.18&&r()>.12?1:0,r()<snowLoad+.065);
      }
    }
    // Soft tuft at the top of the leader.
    let px=slant(top);
    poly(c,[px,top,px+step*.42,step*1.12,px+1,step*.99,px,step*1.21,px-step*.41,step*1.12],pine[2]);
    if(!spring){
      poly(c,[px,top,px+step*.31,step*.9,px,step*.75,px-step*.33,step*.92],snow[2]);
      line(c,px,top,px-step*.22,step*.68,snow[4]);
      box(c,px-1,top,2,3,snow[4]);
    }
  }
  function makeBirch(c,x,h,r,spring){
    let sign=r()<.5?-1:1, bend=(.025+r()*.055)*h*sign;
    let dark='#35405a',half='#66758b',bark='#d6d4c8',light='#fff3d8',shade='#9eafbd',budR=r();
    let sunSnow='#fff8e4',snow='#dcecf1';
    let stem=v=>x+bend*v*v+sin(5*v+sign)*h*.019*v;
    let tufts=[];
    function twig(cx,cy,dx,dy,radius,level){
      let xx=cx+dx,yy=cy-dy;
      let s=Math.sign(dx),mx=cx+dx*(.36+.36*r()),my=cy-dy*(.3+r()*.2);
      let k=level===0?'#556073':dark;
      line(c,cx,cy,mx,my,k,radius);line(c,mx,my,xx,yy,k,radius);
      if(radius>=2){
        line(c,cx,cy,mx,my,half,radius-1);line(c,mx,my,xx,yy,half,radius-1);
        if(!spring&&r()<.83) line(c,cx+dx*.13,cy-(cy-my)*.35,mx,my-1,snow);
      }
      if(level>0&&dy>3){
        twig(xx,yy,dx*(.33+.36*r()),dy*(.34+.53*r()),max(1,radius-1),level-1);
        twig(mx,my,dx*(.17+r()*.52),dy*(.53+r()*.67),1,level-1);
        if(r()>.25)twig(xx,yy,-dx*(.05+r()*.4),dy*(.53+.4*r()),1,level-1);
      } else tufts.push([xx,yy,s]);
      if(!spring&&abs(dx)>3&&r()<.47) {
        let a=max(2,abs(mx-xx)*.76);
        box(c,min(mx,xx),min(my,yy)+1,a,1,'#96b2ca');
        box(c,min(mx,xx),min(my,yy),a,1,snow);
      }
    }
    let w=max(3,round(h*.084)),count=7+round(r()*3);
    for(let i=0;i<count;i++){
      let v=.27+i/count*.62,sy=h*(1-v),s=i%2?sign:-sign;
      let dx=s*h*(1.16-v)*(.14+r()*.17),dy=h*(1-v)*(.18+r()*.21);
      twig(stem(v),sy,dx,dy,max(1,round(w*.38*(1.2-v))),v<.79?2:1);
    }
    let v=.83;
    twig(stem(v),h*(1-v),bend*.29,h*.077,1,2);
    for(let y=h-1;y>h*.125;y--){
      let v=1-y/h,ww=max(1,round(w*(1-v*.88)+max(0,4-(h-y))*.98)),tx=round(stem(v)-ww*.5);
      box(c,tx,y,ww,1,dark);
      if(ww>=3){
        box(c,tx+1,y,ww-2,1,shade);
        box(c,tx+1,y,max(1,ww*.54),1,bark);
        box(c,tx+1,y,1,1,light);
      }
      if(ww>=3 && r()<.135){
        let right=r()<.58;
        box(c,right?tx+ww-2:tx,y,2,1,dark);
        box(c,right?tx+ww-3:tx,y+1,3,1,half);
      }
    }
    for(let i=0;i<count;i++){
      let v=.27+i/count*.62,sy=h*(1-v),s=i%2?sign:-sign,xx=stem(v);
      box(c,xx+(s<0?-2:0),sy,2,1,dark);
    }
    let p=spring?['#42694d','#68934f','#9eb852','#ccce6c','#ede992']:
                  ['#844443','#bd6042','#d98446','#f5a353','#ffc579'];
    for(let [xx,yy,s] of tufts){
      if(spring){
        let a=h*(.023+r()*.034);
        for(let i=0;i<9;i++){
          let ax=xx+(r()-.5)*a*2,ay=yy+(r()-.5)*a*1.2;
          box(c,ax-a*.6,ay,a*1.42,a*.91,p[0]);
          box(c,ax-a*.84,ay-a*.26,a*1.32,a*.8,p[1]);
          box(c,ax-a*.94,ay-a*.55,a*1.25,a*.71,p[2]);
          if(r()>.36)box(c,ax-a,ay-a*.72,a*.83,a*.38,p[3]);
          if(r()>.7)box(c,ax-a,ay-a*.82,1,1,p[4]);
        }
      }else if(r()<.085+.27*budR){
        for(let i=0;i<3+r()*3;i++){
          let ax=xx+r()*4-2,ay=yy+r()*3;
          box(c,ax,ay,1+r()*1.4,2,p[floor(r()*2)]);
          box(c,ax,ay,2,1,p[2+floor(r()*3)]);
        }
      }else if(r()<.3){
        let a=2+r()*.038*h;
        box(c,xx-a*.6,yy,a,2,'#99b8d4');
        box(c,xx-a*.6,yy-.5,a,1,snow); box(c,xx-a*.44,yy-1,a*.67,1,sunSnow);
      }
    }
    box(c,x-w*.64,h-1,w*1.2,1,'#41425a');
  }

  let cache=new Map();
  function tree(c,x,y,h,seed,spring,birch){
    h=max(8,round(h));
    let key=[birch,h,seed,!!spring].join(':');
    let im=cache.get(key);
    if(!im){
      let g=raster(h+4,h+2);
      (birch?makeBirch:makeFir)(g,floor((h+4)/2),h,rnd(Math.imul(seed|0,813017)+193),spring);
      g.flush(); im=g.canvas;
      if(cache.size>=680)cache.delete(cache.keys().next().value);
      cache.set(key,im);
    }
    c.drawImage(im,round(x)-floor((h+4)/2),round(y)-h);
  }
  function drawFir(c,x,y,h,seed,spring){tree(c,x,y,h,seed,spring,false);}
  function drawBirch(c,x,y,h,seed,spring){tree(c,x,y,h,seed,spring,true);}

  return {drawFir,drawBirch,drawVista};
})();

