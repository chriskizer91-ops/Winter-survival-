
/* A waltz in D, for the days when the pass is closed. */
globalThis.Sound = (() => {
  let ac, music, scene, mBus, sBus, air, trees, gustPitch, water, hearth, white, master;
  let ready = false, failed = false, musicOn = true, sfxOn = true;
  let inside = false, night = 0, storm = false, spring = false, walking = false, river = 0;
  let stepAt = 0, nextTick = 0, nextBird = 0, nextPop = 0, nextBubble = 0, lastUpdate = -1;
  let tick = 0, foot = 1, cycle = 0, beat = .44, gesture = false;
  const cache = new Map();
  const rnd = () => Math.random(), hz = n => 440 * 2 ** ((n-69)/12);
  const smooth = (p,v,d=.08) => p.setTargetAtTime(v, ac.currentTime, d);
  function gain(to, level=1) {
    const g=ac.createGain(); g.gain.value=level;
    if(to) g.connect(to);
    return g;
  }
  function filter(to, type, frequency, q=.65) {
    const f=ac.createBiquadFilter(); f.type=type;
    f.frequency.value=frequency; f.Q.value=q; f.connect(to); return f;
  }
  function pan(to,pos) {
    if (!pos || !ac.createStereoPanner) return to;
    const p=ac.createStereoPanner(); p.pan.value=pos; p.connect(to); return p;
  }
  function env(to, at, vol, rise, hold, fall) {
    const g=gain(to,0), a=g.gain;
    a.setValueAtTime(0, at);
    a.linearRampToValueAtTime(vol,at+rise);
    if(hold) a.setValueAtTime(vol,at+rise+hold);
    a.exponentialRampToValueAtTime(.00001,at+rise+hold+fall);
    return g;
  }
  function whoosh(at,vol,freq,dur,q=.55,pos=0,attack=.005) {
    const buf=ac.createBufferSource();
    buf.buffer=white;
    buf.connect(filter(env(pan(scene,pos),at,vol,attack,0,dur),'bandpass',freq,q));
    buf.start(at, rnd() * 3, dur+attack+.01);
  }
  function tone(at,freq,end,vol,dur,pos=0,rise=.004) {
    const o=ac.createOscillator();
    o.frequency.setValueAtTime(freq,at);
    o.frequency.exponentialRampToValueAtTime(end, at+dur*.58);
    o.connect(env(pan(scene,pos),at,vol,rise,0,dur)); o.start(at);o.stop(at+rise+dur+.01);
  }
  // A small bank of strings, generated as they are needed. Each partial has
  // its own decay time. The felt keys have two slightly mismatched strings.
  function sample(key,piano) {
    const id=2*key+(piano?1:0);
    if(cache.has(id)) return cache.get(id);
    const sr=22050, n=Math.floor(sr*(piano?4.4:3.4));
    const b=ac.createBuffer(1,n,sr), a=b.getChannelData(0), f=hz(key);
    function partial(freq,amplitude,phase,seconds) {
      if(freq>8700 || Math.abs(amplitude)<.0005) return;
      const w=2*Math.PI*freq/sr, d=Math.exp(-6.91/(seconds*sr));
      const c=2*d*Math.cos(w), dd=d*d;
      let x=amplitude*Math.sin(phase), y=amplitude*Math.sin(phase-w)/d;
      for(let i=0,lim=Math.min(n,Math.ceil(seconds*sr));i<lim;i++){
        const v=c*x-dd*y; a[i]+=v; y=x; x=v;
      }
    }
    for(let h=1;h<16;h++){
      const fq=f*h*Math.sqrt(1+(piano?.00012:.000036)*(h*h-1));
      const amp=piano?
        .53*Math.sin(.53*h)*Math.exp(-fq/2800)/h**1.22:
        .56*Math.sin(.77*h)*Math.exp(-fq/3300)/h**1.16;
      const life=(piano?4.3:3.4)/((.84+.16*h)*(.84+.00084*f));
      partial(fq, amp,1.7*h,life);
      if(piano) partial(fq*1.00185, amp*.69,1.7*h+.4,life*.94);
    }
    // Bridge, soundboard and the tiny rush of air at the start of a note.
    partial(piano?122:99,.048,0,.21);
    partial(piano?292:196,.047,0,.16);
    partial(437,.015,0,.13);
    let noise=0,bump=1;
    for(let i=0;i<3900;i++) {
      noise=noise*.60+.40*(2*rnd()-1); bump*=.9969;
      a[i]=(a[i]+(piano?.038:.066)*noise*bump)*Math.min(1,i/(piano?215:62));
    }
    for(let i=0;i<1600;i++) a[n-1-i]*=i/1600;
    cache.set(id,b);
    return b;
  }
  function note(at,n,vol,piano=false,pos=0,duration=3.6,bus=music) {
    const s=ac.createBufferSource(), key=Math.round(n/4)*4;
    s.buffer=sample(key,piano); s.playbackRate.value=2**((n-key+.035*(rnd()-.5))/12);
    const g=gain(pan(bus,pos),vol);
    g.gain.setValueAtTime(vol,at+duration*.67);
    g.gain.exponentialRampToValueAtTime(.0001,at+duration);
    s.connect(g); s.start(at);s.stop(at+duration+.03);
  }
  function breathe(at,n,length,pos,vol) {
    const g=gain(pan(music,pos),0);
    g.gain.setValueAtTime(0,at);
    g.gain.linearRampToValueAtTime(vol,at+length*.32);
    g.gain.linearRampToValueAtTime(vol*.72,at+length*.75);
    g.gain.linearRampToValueAtTime(0,at+length+.34);
    for(let i=0;i<3;i++){
      const osc=ac.createOscillator(), f=hz(n)*[.996,1.002,2.001][i];
      osc.frequency.setValueAtTime(f*.994,at);
      osc.frequency.linearRampToValueAtTime(f,at+.52);
      osc.frequency.linearRampToValueAtTime(f*1.003,at+length);
      osc.connect(i===2?gain(g,.16):g);osc.start(at);osc.stop(at+length+.38);
    }
    const noise=ac.createBufferSource();noise.buffer=white;noise.loop=true;
    noise.connect(filter(gain(g,.68),'bandpass',hz(n)*3,4));
    noise.start(at,rnd()); noise.stop(at+length+.38);
  }
  const voicings={
    d:[38,45,54,57,62], a:[45,52,57,61,64], c:[49,52,57,61,64],
    b:[47,54,57,62,66], g:[43,50,59,62,64], e:[40,47,55,59,62],
    f:[42,50,54,57,62], s:[45,52,57,62,64], h:[43,50,55,59,62]
  };
  // Each row is a bar. Positions in the upper voice are eighth notes.
  const score=[
    ['d',0,66,3,64,4,62],['c',0,61,2,57],['b',0,62,3,66,5,69],['g',0,64],
    ['e',1,67,3,71],['a',0,69,4,64],['d',0,66,3,64,4,62],['d'],
    ['g',0,71,3,69,5,67],['f',0,66,2,62],['e',0,64,4,62],['a',0,61,3,57],
    ['b',0,59,3,62,4,66],['f',0,69,4,66],['g',0,64],['s',0,62,4,61],
    ['b'],['h',3,62,5,64],['d',0,66,3,69],['a',0,64],
    ['e',0,67,4,71],['g',0,74,3,71],['e',0,67,2,64],['s',0,62,4,61],
    ['d',0,66,3,64,4,62],['c',0,61,2,57],['b',0,62,3,66,5,69],['g',0,64],
    ['e',1,67,3,71],['a',0,69,4,64],['d',0,66,3,64],['d',0,62]
  ];
  const rolls=[[0,2,1,3,null,2],[0,null,2,1,3,null],[0,1,3,2,4,3],[0,null,3,1,null,null]];
  function compose(at){
    const i=Math.floor(tick/6), j=tick%6, row=score[i];
    if(!row) return;
    const key=row[0], chord=voicings[key];
    const reprise=i>=24, sparse=i===7||i===15||i===23||i>=30;
    const which=(i+cycle+(reprise?2:0))%4;
    const finger=sparse ? [0,2,3][j] : rolls[which][j];
    const warm=1-.15*night-.10*storm;
    if(finger!=null) {
      const weight=(j===0?.30:j===3?.225:.19)*warm;
      note(at+rnd()*.018,chord[finger],weight*(.9+rnd()*.16),false,-.24+.075*finger,j===0?2.95:1.96);
    }
    if (j===0 && (i%4===0 || (i>=16 && i<24) || spring)) {
      breathe(at+.14,chord[0]+12,beat*6,-.25,.010);
      breathe(at+.19,chord[2],beat*6,.38,.007);
    }
    for(let k=1;k<row.length;k+=2){
      if(row[k]!==j) continue;
      const v=row[k+1], lead=k===1;
      const length=lead && row.length===3 ? 4.0 : lead?2.8:1.92;
      note(at+.024+rnd()*.034,v,(lead?.27:.197)*warm,true,.18,length);
      if((reprise || spring) && lead && i%2===0)
        note(at+.077,chord[2],.102,true,-.03,2.7);
      if(spring && lead && i%4===0)
        note(at+.115,v+12,.077,true,.37,3.7);
    }
  }
  function conduct(){
    if(!ready || !musicOn || ac.state!=='running' || document.hidden) return;
    const now=ac.currentTime;
    if(nextTick<now) nextTick=now+.045;
    while(nextTick<now+.36) {
      const i=Math.floor(tick/6);
      if(tick%6===0) beat=(spring?.391:inside?.456:.438)+night*.033+.009*Math.sin(i*1.33);
      compose(nextTick);
      nextTick+=beat*(tick%6===5 && i%4===3?1.23:tick%2? .976:1.024);
      if(++tick>=6*(spring?34:37)){tick=0;cycle++}
    }
  }
  function loop(freq,type,q,rate,pos,sway=false) {
    const g=gain(pan(scene,pos),0), f=filter(g,type,freq,q), s=ac.createBufferSource();
    if(sway) gustPitch=f.frequency;
    s.buffer=white; s.loop=true; s.playbackRate.value=rate; s.connect(f);s.start(0,rnd()*3); return g.gain;
  }
  function start(){
    const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
    ac=new Audio({latencyHint:'interactive'});
    master=gain(ac.destination,.86);
    const hp=filter(master,'highpass',42);
    mBus=gain(hp,musicOn?1:0);sBus=gain(hp,sfxOn?1:0);
    music=gain(mBus); scene=gain(sBus);
    const sr=22050;
    white=ac.createBuffer(1,sr*5,sr);
    const a=white.getChannelData(0);
    let seed=94163;
    for(let i=0;i<a.length;i++) {
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      a[i]=seed/2147483648;
    }
    // Short, dark stereo reflections around the instruments.
    if(ac.createConvolver) setTimeout(()=>{
      const ir=ac.createBuffer(2,Math.floor(ac.sampleRate*1.86),ac.sampleRate);
      for(let c=0;c<2;c++){
        const data=ir.getChannelData(c);
        let s=0;
        for(let i=Math.floor(.022*ac.sampleRate);i<data.length;i++){
          s=s*.78+a[(i+c*39317)%a.length]*.11;
          const v=1-i/data.length; data[i]=s*v*v*v*v;
        }
      }
      const wet=ac.createConvolver();wet.buffer=ir;
      music.connect(wet); wet.connect(gain(mBus,.29));
    },41);
    air=loop(240,'lowpass',.64,.94,-.19);
    trees=loop(520,'bandpass',1.8,.84,.23,true);
    water=loop(1390,'bandpass',.74,1.14,.35);
    hearth=loop(460,'lowpass',.79,.71,-.23);
    ready=true;
    // Spread the sample bank over idle frames. An immediate cue can always
    // request a missing note synchronously.
    const preload=[40,-68,56,44,-64,-56,-60,48,-72,-76,-80,52,60,64,68,-52,-48,-84,-88];
    let index=0;
    const prime=()=>{
      if(!ready || index>=preload.length) return;
      const n=preload[index++];
      sample(Math.abs(n),n<0);
      if(globalThis.requestIdleCallback) requestIdleCallback(prime,{timeout:500});
      else setTimeout(prime,170);
    };
    setTimeout(prime,80);
    nextBird=ac.currentTime+8;
    setInterval(conduct,119);
    document.addEventListener('visibilitychange',()=>{
      if(!ready) return;
      if(document.hidden) ac.suspend().catch(()=>{});
      else if(gesture) ac.resume().catch(()=>{});
    });
  }
  function unlock(){
    if(failed) return;
    try {
      if(!ready) start();
      gesture=true;
      if(ac.state!=='running') ac.resume().catch(()=>{});
    } catch { failed=true;ready=false; }
  }
  function set(m,s) {
    musicOn=!!m;sfxOn=!!s;
    if(!ready) return;
    smooth(mBus.gain,musicOn?1:0,.055);
    smooth(sBus.gain,sfxOn?1:0,.035);
  }
  function crack(t,vol) {
    whoosh(t,vol,1120+1800*rnd(),.05+rnd()*.05,.67,-.37,.001);
    whoosh(t,vol*.7,240+rnd()*260,.14,.53,-.22,.001);
  }
  function update(state) {
    inside=!!state.inside; storm=!!state.storm; night=state.night||0;
    spring=!!state.spring;walking=!!state.walking; river=state.river||0;
    if(!ready || !sfxOn || ac.state!=='running' || document.hidden) return;
    const t=ac.currentTime;
    if(walking && t>stepAt) {
      const p=(foot*=-1)*.108;
      stepAt=t+.283;
      tone(t,inside?134:105,61,inside?.056:.043,.17,p);
      const f=inside?320:spring?670:1220;
      whoosh(t,.082,f*(.8+rnd()*.4),.221,.72,p,.021);
      whoosh(t+.064,.042,inside?800:f*1.64,.148,1.5,p,.027);
    }
    if(t-lastUpdate<.12) return;
    lastUpdate=t;
    const gust=(.7+.18*Math.sin(.87*t)+.10*Math.sin(t*1.68+.9));
    const wind=(inside?.14:1)*(storm?1.88:spring?.46:1);
    smooth(air,wind*(.098+.149*gust),.38);
    smooth(trees,wind*.057*gust*gust,.29);
    smooth(gustPitch,292+gust*356+78*Math.cos(.39*t),.67);
    smooth(water,inside?0:river*(.058+.013*Math.cos(2.6*t)),.23);
    smooth(hearth,inside&&state.lit?.084*gust:0,.22);
    if(inside && state.lit && t>nextPop) {
      const vol=.035+.068*rnd()**3;
      crack(t,vol);
      if(rnd()<.45) crack(t+.036+rnd()*.072,vol*.54);
      nextPop=t+.08+rnd()**2*1.62;
    }
    if(!inside && river>.42 && t>nextBubble){
      const f=260+rnd()*300;
      tone(t,f,f*1.6,river*.022,.126,.38,.009);
      nextBubble=t+.28+rnd()*1.74;
    }
    if(!inside && !storm && t>nextBird) {
      const p=(rnd()-.5)*1.31;
      if(night>.64) {
        tone(t,386,312,.016,.79,p,.15);
        tone(t+.76,355,322,.011,.46,p,.062);
      } else {
        const f=1050+rnd()*330;
        tone(t,f*1.48,f*1.33,.009,.35,p,.046);
        tone(t+.28,f*1.18,f*1.14,.011,.46,p,.049);
        tone(t+.77,f*1.18,f*1.14,.008,.35,p,.062);
      }
      nextBird=t+(spring?6:15)+rnd()*23;
    }
  }
  function play(name) {
    if(!ready || !sfxOn || document.hidden) return;
    const t=ac.currentTime+.007;
    const chime=(notes,step=.13,v=.21) => notes.forEach((n,i)=>
      note(t+i*step,n,v*(1-i*.045),true,.036*i,2.8,scene));
    const thok=(d,v)=>{
      const f=184+rnd()*72;
      tone(t+d,f,99,v,.16); tone(t+d,f*1.71,f*1.6,v*.47,.125);
      whoosh(t+d,v*1.45,810,.102);
    };
    switch(name){
      case 'tap':tone(t,680,480,.052,.084);whoosh(t,.065,670,.062);break;
      case 'open': case 'close':
        whoosh(t,.132,520,.338,.72,0,.048);thok(name==='open'?0:.124,.085);break;
      case 'wood':thok(0,.14);thok(.128,.1);whoosh(t+.056,.104,1670,.34);break;
      case 'build':thok(0,.12);thok(.226,.14);thok(.437,.129);
        note(t+.51,69,.21,true,0,2.1,scene);break;
      case 'plant':whoosh(t,.144,567,.29,.8,0,.036);thok(.108,.054);break;
      case 'pick':whoosh(t,.12,1040,.235,.8,0,.043);chime([69,74],.087,.147);break;
      case 'egg':chime([74,78],.123,.16);break;
      case 'sizzle':whoosh(t,.84,3430,.78,.54,0,.16);whoosh(t+.45,.9,4200,.36,.52,0,.10);break;
      case 'fire':whoosh(t,.32,281,.91,.57,0,.155);
        for(let i=0;i<8;i++) crack(t+.68*rnd(),.09);break;
      case 'cook':whoosh(t,.114,2120,1.04,.41,0,.145);
        for(let i=0;i<5;i++){const f=320+rnd()*290;tone(t+i*.115,f,1.61*f,.05,.16,.15,.01)}break;
      case 'thump':tone(t,96,47,.181,.17,0,.013);tone(t,164,91,.036,.111,0,.014);tone(t+.146,82,50,.11,.141,0,.011);break;case 'thanks':chime([50,57,64],.44,.12);break;case 'echo':whoosh(t,.275,280,.92,.6,0,.25);thok(0,.11);break;case 'track':whoosh(t,.145,1030,.279,.8,0,.037);chime([62,69],.117,.175);break;
      case 'elk':chime([47,54,62,66,69],.18,.24);break;
      case 'sleep':chime([69,66,62,57],.244,.195);break;
      case 'dawn':chime([54,57,62,69],.147,.208);break;
      case 'win':chime([50,57,62,66,69,76,74,81],.211,.26);break;
      case 'lose':chime([59,54,50,47],.421,.21);break;
      case 'warn':chime([59,54],.176,.18);break;
    }
  }
  return {unlock,set,update,play};
})();


