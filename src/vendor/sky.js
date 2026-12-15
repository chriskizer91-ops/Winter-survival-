
/* Snowline. Rasterise the ranges once in cylindrical projection. Ridges
   use real local slopes and sunlight, with a new tree line on each moraine. */
function makeSky3(low=false) {
  const group=new THREE.Group(), TAU=2*Math.PI;
  const W=low?2048:4096, H=W/8, K=W/TAU, scale=W/4096;
  const P=new Uint8Array(4*W*H), base=Math.round(K*.15), clamp=x=>Math.min(1,Math.max(0,x));
  let state=781739;
  function rand(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;}
  const seeds=new Float32Array(65536);
  for(let i=0;i<65536;i++) seeds[i]=rand()*2-1;
  function n(x,y,mask=255,ymask=255){
    const ix=Math.floor(x), iy=Math.floor(y);
    let a=x-ix,b=y-iy;
    a*=a*(3-2*a);b*=b*(3-2*b);
    const l=ix&mask,r=(ix+1)&mask,u=(iy&ymask)<<8,v=(iy+1&ymask)<<8;
    return (seeds[u+l]*(1-a)+seeds[u+r]*a)*(1-b)+(seeds[v+l]*(1-a)+seeds[v+r]*a)*b;
  }
  const east=new Float32Array(W), south=new Float32Array(W);
  for(let x=0;x<W;x++){
    const angle=(x/W-.5)*TAU;
    east[x]=-.64*Math.cos(angle)+.61*Math.sin(angle);
    south[x]=-.64*Math.sin(angle)-.61*Math.cos(angle);
  }
  function range(layer) {
    const high=layer===0, offset=high?11:92;
    const crest=new Float32Array(4096), edge=new Int16Array(W), prev=new Float32Array(W), row=new Float32Array(W);
    const points=high?
      [197,231,151,215,182,221,137,226,163,173,246,143,202,172,249,195,151,178,235,211,169,219,146,169,237,190,199,143,163,242,179,194]:
      [113,146,96,136,88,130,148,105,137,110,93,175,126,93,138,119,96,172,126,92,157,113,109,144,95,153,105,166,129,94,133,155];
    for(let x=0;x<4096;x++){
      const k=x>>7, t=(x&127)/128;
      crest[x]=points[k]*(1-t)+points[(k+1)&31]*t;
    }
    // Orthographic strips advancing out from the valley. A slight twist
    // in the rock strata breaks up the radial ribs.
    const steep=high?.89:.76, spread=high?1:.73;
    const first=Math.round((high?-268:-202)*scale), last=Math.round(52*scale);
    const heightMap=new Float32Array((last-first+1)*W);
    for(let j=first;j<=last;j++){
      const depth=j/scale;
      for(let i=0;i<W;i++){
        const x=i/scale, y=depth+offset*64;
        const w=n(x/128,y/124,31), warp=n(x/64,y/61,63);
        const u=x+52*w+15*warp+6*n(x/16,y/39)+.12*depth;
        const z=depth-24*n(x/256,y/112+12,15)-16*warp;
        const iz=Math.floor(u), f=u-iz;
        let h=crest[iz&4095]*(1-f)+crest[(iz+1)&4095]*f;
        const a=y+13*w;
        h+=(29-49*Math.abs(n(u/64,a/96,63))-22*Math.abs(n(u/32,a/51,127))-
          10*Math.abs(n(u/16,a/28))-5*Math.abs(n(u/8,a/11))-
          2.8*Math.abs(n(u/4,a/6.4))-1.24*Math.abs(n(u/2,a/3.1)))*spread;
        heightMap[W*(j-first)+i]=h-Math.abs(z)*steep;
      }
    }
    for(let j=first;j<=last;j++){
      const local=W*(j-first);
      row.set(heightMap.subarray(local,local+W));
      for(let i=0;i<W;i++){
        const height=row[i], top=Math.floor(height*scale);
        if(top<=edge[i]) continue;
        const hr=(height-prev[i])*scale+height/652;
        const hx=(row[(i+1)&(W-1)]-row[(i+W-1)&(W-1)])*(.5*scale);
        const up=1/Math.sqrt(1+hx*hx+hr*hr);
        const sun=(.48-hx*east[i]-hr*south[i])*up;
        const shade=clamp((sun-.09)*1.93), direct=clamp(sun-.016);
        let eclipse=0;
        if(sun>.025) for(let t=5;t<133;t*=2.22){
          const x=Math.round(i+t*scale*east[i])&(W-1), z=Math.round(j+t*scale*south[i])-first;
          if(z<0 || z>last-first)break;
          const other=heightMap[z*W+x];
          eclipse=Math.max(eclipse,(other-height)/t+south[i]*height/652-.43);
        }
        const s=(shade*.75+direct*.25)*(1-clamp(2.1*eclipse));
        const bowl=(row[(i+10)&(W-1)]+row[(i+W-10)&(W-1)])*.5-height;
        const pocket=clamp((height-61)/179);
        const powder=clamp((up-.56+pocket*.19+rand()*.077)*8);
        const patina=rand()*14-7;
        const stone=17*up+patina-clamp(bowl*.10)*13;
        const r1=48+stone+68*s, g1=67+stone+52*s, b1=92+stone+38*s;
        const frost=up*28-clamp(bowl*.10)*10;
        let r=r1+(113+frost+s*149-r1)*powder, g=g1+(145+frost+s*106-g1)*powder, b=b1+(177+frost+s*56-b1)*powder;
        const fog=(high?.28:.055)+clamp(1-height/(high?188:142))*(high?.46:.71);
        r+=fog*(194-r);g+=fog*(215-g);b+=fog*(234-b);
        for(let j=edge[i];j<top;j++) {
          let p=((j+base)*W+i)*4;
          const d=rand()*4-2;
          P[p]=Math.min(255,r+d);P[p+1]=Math.min(255,g+d);P[p+2]=Math.min(255,b+d);P[p+3]=255;
        }
        edge[i]=top;
      }
      prev.set(row);
    }
  }
  range(0);range(1);
  function forest(layer) {
    const hill=new Float32Array(W), average=[71,50,22,-9][layer];
    const c=[[157,176,193],[123,148,168],[94,123,143],[76,102,119]][layer];
    for(let i=0;i<W;i++){
      const x=i/scale;
      const h=Math.round(scale*(average+(layer===0?32:19)*n(x/256,37+layer*5,15)+14*n(x/128,layer*10,31)+6*n(x/32,4*layer,127)+3*n(x/16,3*layer)));
      hill[i]=h;
      for(let j=-base;j<=h;j++) {
        const p=((j+base)*W+i)*4;
        let v=rand()*10+4;
        P[p]=c[0]+v;P[p+1]=c[1]+v;P[p+2]=c[2]+v;P[p+3]=255;
      }
    }
    for(let pass=0;pass<3;pass++)for(let x=0;x<W;){
      const X=Math.floor(x), foot=Math.floor(hill[X]-pass*10*scale);
      const trunk=(.56+rand()*.71)*[9,15,24,39][layer]*scale;
      const slope=.115+rand()*.097, bright=rand()*14;
      for(let j=0;j<trunk;j++){
        const r=(trunk-j)*slope*(.48+rand()*.72), left=-(r+.4*rand())|0,right=(r+.6*rand())|0;
        const frost=rand()<.27?11+layer*4:0;
        const fade=pass*5-(1-j/trunk)*3;
        for(let k=left;k<=right;k++){
          const p=((foot+j+base)*W+((X+k)&(W-1)))*4;
          const light=bright+frost*(1+east[X]*k/(r+.25))+fade+rand()*7-8;
          P[p]=c[0]+light;P[p+1]=c[1]+light;P[p+2]=c[2]+light;P[p+3]=255;
        }
      }
      x+=.65+rand()*(1.8+layer*1.55)*scale;
    }
  }
  for(let i=0;i<4;i++)forest(i);
  function tex(data,w,h,wrap){
    let t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);
    t.wrapS=THREE.RepeatWrapping;if(wrap)t.wrapT=THREE.RepeatWrapping;
    t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
  }
  const size=low?256:512, skyNoise=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,j=(y*size+x)*4;
    let value=0;
    for(let m=4,mul=.53;m<=256;m*=2,mul*=.59)value+=mul*n(u*m,v*m,m-1,m-1);
    skyNoise[j]=Math.round(255*clamp(.5+.68*value));
    skyNoise[j+1]=Math.floor(255*rand());
    skyNoise[j+2]=Math.floor(255*rand());
    skyNoise[j+3]=255;
  }
  const uniforms={
    hours:{value:new THREE.Vector4()},arc:{value:new THREE.Vector3()},peaks:{value:tex(P,W,H,false)}, windMap:{value:tex(skyNoise,size,size,true)},
    night:{value:0},storm:{value:0},spring:{value:0},clock:{value:0}
  };
  const mat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:false,fog:false,
    uniforms,
    vertexShader:`
      varying vec3 look;
      void main(){look=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
    varying vec3 look;
    uniform sampler2D peaks,windMap;uniform vec4 hours;uniform vec3 arc;
    uniform float clock,night,storm,spring;
    void main(){
      vec3 d=normalize(look);
      float h=max(d.y,0.);
      vec3 sun=arc;
      float sm=distance(d,sun);
      float late=sin(night*3.14159);
      float luma=1.-smoothstep(0.,1.,night);
      float sunset=late*(1.-storm);
      vec3 zenith=mix(vec3(.061,.102,.211),vec3(.25,.468,.676)+spring*vec3(.02,.09,.06),luma);
      vec3 horizon=mix(vec3(.32,.38,.51),vec3(1.,.90,.79),luma);
      horizon+=sunset*vec3(.25,-.03,-.065);
      vec3 sky=mix(horizon,zenith,1.-exp(-h*2.1));
      sky+=vec3(.02,.08,.123)*sin(h*3.)*luma;
      sky=mix(sky,mix(vec3(.104,.143,.203),vec3(.57,.656,.747),luma),storm*.76);
      vec2 uv=d.xz/(.15+h);
      vec2 walk=vec2(clock*.00078,clock*.00021);
      vec2 st=uv*.128+walk;
      float wind=texture2D(windMap,st).r;
      float lumps=texture2D(windMap,st*2.47-walk*1.31).r;
      float veils=texture2D(windMap,uv*vec2(.131,.35)+walk*.41).r;
      float grey=.57*wind+.21*lumps+.22*veils+.24*storm;
      float cloud=smoothstep(.44,.655,grey)*.93;
      float rim=smoothstep(.01,.28,h);
      float stars=texture2D(windMap,d.xz/(h+1.)*1.19).g;
      float moon=distance(d,normalize(vec3(.35,.49,-.71)));
      float speckle=smoothstep(.902,1.,stars)*night*night*rim*step(.022,moon);
      sky+=speckle*vec3(.82,.83,.86);
      vec3 top=mix(vec3(.20,.255,.34),vec3(1.,.963,.91),luma);
      vec3 flank=mix(vec3(.115,.158,.252),vec3(.67,.733,.802),luma);
      vec3 vapour=mix(top,flank,smoothstep(.538,.81,grey));
      vapour+=vec3(.064,-.016,-.067)*(luma+sunset*1.4)*(1.-h);
      sky=mix(sky,vapour,cloud*(.58+.42*rim));
      sky+=vec3(.081,.024,-.008)*luma*(1.-storm)*exp(-5.8*abs(h-.20));
      float light=luma*(1.-storm)*(.85-.41*cloud);
      sky+=vec3(1.,.385,.13)*exp(-sm*3.8)*.63*light;
      sky+=vec3(1.,.64,.24)*exp(-sm*15.)*.58*light;
      sky+=vec3(1.,.88,.65)*(1.-smoothstep(.019,.0205,sm))*light;
            // Amber near the disk, cooler violet on the lee side, peach clouds.
      float rise=hours.x, setLight=hours.y;
      float glow=(rise+setLight)*(1.-storm);
      float cap=smoothstep(.03,.58,h);
      float facing=exp(-sm*1.65);
      vec3 blush=mix(vec3(.99,.699,.516),vec3(.98,.527,.495),setLight);
      vec3 blue=mix(vec3(.568,.632,.815),vec3(.490,.455,.680),setLight);
      vec3 corona=mix(blush,blue,smoothstep(.235,.675,h));
      corona=mix(corona,vec3(.125,.288,.506),smoothstep(.54,1.,h));
      corona+=vec3(.068,.071,.091)*(1.-smoothstep(.1,.56,abs(h-.25)))*facing;
      float stripes=texture2D(windMap,vec2(d.x*.318,d.y*1.92+d.z*.09)+walk*1.49).r;
      float broken=smoothstep(.38,.86,grey*.51+.49*stripes);
      float glowCloud=mix(.47*cloud,.78*broken+.27*cloud,smoothstep(.045,.21,h));
      vec3 litCloud=mix(vec3(1.,.82,.611),vec3(1.,.638,.58),setLight)+facing*vec3(.11,.11,.066);
      vec3 bank=mix(litCloud,blue*.74,smoothstep(.426,.82,h+.197*broken));
      corona=mix(corona,bank,glowCloud);
      corona+=vec3(.195,.16,.033)*exp(-sm*4.2);
      corona+=vec3(.05,.021,.009)*(stripes-.52);
      sky=mix(sky,corona,glow*.97);
      float beam=(1.-storm)*hours.z*mix(.98,.67,cloud);
      sky+=beam*(vec3(.342,.229,.098)*exp(-sm*6.)+vec3(.415,.367,.29)*exp(-sm*22.));
      sky+=vec3(1.,.94,.79)*(1.-smoothstep(.020,.0227,sm))*beam;


      float moonLight=.21*exp(-moon*9.);
      if(moon<.026){
        float maria=texture2D(windMap,d.xy*9.32).r;
        moonLight+=(1.-smoothstep(.021,.0225,moon))*(1.02-.31*smoothstep(.31,.81,maria));
      }
      sky+=vec3(.97,.978,1.)*night*night*(1.-storm)*moonLight*(1.-.48*cloud);
      vec2 polar=vec2(.5+atan(d.x,-d.z)*.15915494,(d.y/max(length(d.xz),.001)+.15)*1.27323954);
      vec4 m=texture2D(peaks,polar,-14.*step(.487,abs(polar.x-.5)));
      vec3 land=m.rgb/max(m.a,.002);
      float haze=1.-smoothstep(.045,.218,d.y);
      float far=smoothstep(.058,.25,d.y);
      land+=vec3(.034,.005,-.023)*luma*far*land*land;
      land+=spring*vec3(-.047,.026,-.056)*haze;
      land+=vec3(.26,.16,.07)*light*exp(-sm*2.7);
      vec3 dark=land*vec3(.25,.30,.37)+vec3(.018,.037,.071);
      land=mix(dark,land,luma);
      land+=vec3(.098,.012,.009)*sunset*far;
      vec3 mist=mix(vec3(.181,.258,.351),vec3(.805,.861,.924),luma);
      float sea=1.-smoothstep(0.,.118,abs(d.y-.155));
      float wisp=texture2D(windMap,vec2(.162*d.x-.26*d.z+clock*.00095,d.y*1.9)).r;
      land=mix(land,mist,haze*.085+storm*(.28+.52*far)+sea*.32*smoothstep(.45,.78,wisp));
      sky=mix(sky,mist,storm*(.28+.54*(1.-h)));
            // Last light catches the snow caps while the bowls are already in shade.
      float granite=dot(land,vec3(.38,.39,.23));
      float high=smoothstep(.08,.328,d.y);
      float band=smoothstep(.42,.958,granite);
      vec3 cold=vec3(.165,.271,.436)*.73+granite*vec3(.475,.463,.494);
      cold+=vec3(.058,.013,.079)*setLight;
      vec3 after=mix(vec3(.873,.554,.43),vec3(1.,.695,.52),granite);
      after-=setLight*vec3(.0,.171,.057);
      vec3 violet=mix(cold,after,band*mix(.17,1.,high));
      violet=mix(violet,vec3(.971,.77,.55),facing*.639);
      land=mix(land,violet,glow*.942);
      mist=mix(mist,mix(vec3(.755,.719,.773),vec3(.819,.606,.66),setLight),glow*.955);
      float veil=exp(-abs(d.y-.132)*22.);
      land=mix(land,mist,glow*veil*(.36+wisp*.33));
      land+=vec3(.28,.135,.049)*beam*exp(-sm*5.);
      vec3 col=mix(sky,land,m.a);


      col=mix(col,mist,1.-smoothstep(-.07,.013,d.y));
      gl_FragColor=vec4(col,1.);
    }`
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1290,48,24),mat);
  dome.frustumCulled=false; dome.renderOrder=999; group.add(dome);
  group.userData.update=(camera,t,night,storm,spring)=>{
    group.position.copy(camera.position);
    uniforms.clock.value=t;
    uniforms.night.value=night||0;
    const cycle=ValleyLight.read(night,storm,spring);
    uniforms.storm.value=cycle.cloud;
    uniforms.arc.value.copy(cycle.arc);
    uniforms.hours.value.set(cycle.dawn,cycle.dusk,cycle.light,cycle.moon);
    uniforms.spring.value=spring?1:0;
  };
  return group;
}


