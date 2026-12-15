// Tiny foothill homestead. Sprites are painted once on the game's pixel grid.
;(() => {
  const cache = new Map(), ink='#25304a', cool='#405577', deep='#422837',
    grain='#714142', oak='#9d5941', toast='#c17a4d', amber='#e8a65d', cream='#fff5dc',
    ice='#a3c4dc', snow='#d6e9ee', shade='#7292b3', mint='#397665',leaf='#7fb65b';
  function paint(c,x,y,key,w,h,art,mirror=false){
    let pic=cache.get(key);
    if(!pic){
      pic=document.createElement('canvas');pic.width=w;pic.height=h+2;
      const p=pic.getContext('2d');
      const r=(col,X,Y,W=1,H=1)=>{ p.fillStyle=col; p.fillRect(X,Y,W,H) };
      function l(col,a,b,e,f,width=1,height=1){
        const n=Math.max(Math.abs(e-a),Math.abs(f-b),1);
        for(let i=0;i<=n;i++)r(col,Math.round(a+(e-a)*i/n),Math.round(b+(f-b)*i/n),width,height);
      }
      const shadow=(left,top,width)=>{
        r('#31527d30',left+3,top-2,width-6,5);
        r('#30538135',left,top-1,width,3);
        r('#293d6330',left+4,top,width-8,1);
      };
      art(r,l,shadow);
      cache.set(key,pic);
    }
    x=Math.round(x);y=Math.round(y);
    if(mirror){ c.save(); c.translate(2*x,0); c.scale(-1,1) }
    c.drawImage(pic,x-(w>>1),y-h);
    if(mirror)c.restore();
  }
  function star(c,x,y,t){
    const q=t%3.4;
    if(q>1.1)return;
    const k=Math.round(2*Math.sin(q*2.856));
    c.save();
    c.fillStyle='#fffde6'; c.fillRect(x-k,y,k*2+1,1); c.fillRect(x,y-k,1,k*2+1);
    c.restore();
  }
  function coop(r,l,shadow,eggs,spring){
    shadow(2,52,58);
    r('#3c476536',7,44,44,6);
    // Raised timber posts with stone footings.
    for(const [x,y] of [[7,49],[39,49],[51,43]]){
      r(ink,x-1,y-1,7,3); r(cool,x,y-1,5,2);r(shade,x,y-1,2);
      r(ink,x,y-10,5,10);r(grain,x+1,y-7,3,6);r(oak,x+1,y-6,1,5);
    }
    // Side barn planks in cool shade.
    for(let i=0;i<14;i++){
      const offset=i>>1;
      r(ink,42+i,20-offset,1,24);
      if(i<13)r(['#542c3b','#733442','#7e3840','#6b3140'][i%4],42+i,21-offset,1,20);
      r(grain,42+i,41-offset,1,2);
    }
    // Weathered vermilion boards on the gable end.
    for(let i=0;i<39;i++){
      const x=5+i, y=7+Math.floor(Math.abs(i-19)*.8);
      r(deep,x,y,1,44-y);
      if(i>0&&i<38)r(['#b44a39','#c45338','#ba4337','#a53f39','#843036'][i%5],x,y+1,1,39-y);
    }
    for(let i=0;i<32;i++)r(i%3?'#d86843':'#862e39',7+(i*17)%34,19+(i*7)%19,1,1+i%3);
    for(const x of [5,40]){
      r(deep,x,22,4,22);r(toast,x+1,24,2,18);r(amber,x+1,25,1,15);r(grain,x+1,40,2,2)
    }
    r(toast,6,40,37,2);r(amber,6,40,35);r(grain,6,42,37);
    // Warm little mullioned window and sill.
    r(deep,9,25,11,12);r(amber,9,25,10,10);r(grain,10,26,9,9);
    for(const x of [11,15])for(const y of [27,31]){
      r('#ff9741',x,y,3,3);r('#ffd563',x,y+1,3,2);r(cream,x,y+1,1,2)
    }
    r(grain,8,35,12,2);r(spring?amber:cream,8,34,11);r(spring?toast:snow,9,35,6);
    // Arched entrance, straw and low threshold.
    r(deep,22,24,16,17);r(deep,24,22,12,2);r(deep,26,21,8);
    r(amber,23,25,14,16);r(amber,25,23,10,3);r(amber,27,22,6);r(toast,35,26,2,14);
    r(deep,25,26,10,14);r(deep,26,25,8);r(deep,28,24,4);
    r('#241d2b',26,27,9,10);r('#241d2b',27,26,7);
    r(grain,26,37,9,3);
    for(let j=0;j<6;j++) l(j%2?toast:amber,25+j*2,37+j%3,26+j*2,38+j%2);
    r(ink,24,40,12,2);r(toast,24,40,12);
    // Small round loft vent.
    r(deep,20,16,8,3);r(deep,21,15,6,5);r(amber,21,16,6,3);r(amber,22,15,4,5);
    r(ink,22,16,4,3);r(oak,22,17,4);
    // Nest box, slate cap and basket.
    r(ink,44,27,15,11);r(deep,45,28,13,8);r(grain,46,29,11,5);
    r('#251f30',47,28,10,5);
    r(toast,45,33,13,2);r(oak,46,35,11);r(amber,45,33,10);
    for(let x=47;x<58;x+=4)r(grain,x,34,1,2);
    if(eggs){
      for(const [x,y] of [[47,30],[52,29]]){
        r('#e7ac79',x,y,4,3);r(cream,x+1,y-1,2,4);r('#ffe5a7',x,y,1,2)
      }
    }else l(amber,47,32,49,31);
    r(deep,43,26,17,2);r(ink,45,24,13,2);
    r(spring?toast:snow,44,25,15,2);r(spring?amber:cream,46,24,10);
    // Roof silhouette and dimensional eaves.
    for(let i=0;i<15;i++){
      let dy=Math.floor(i/2);
      l(ink,23+i,7-dy,45+i,23-dy,2,5);
    }
    for(let i=0;i<15;i++){
      let dy=Math.floor(i/2);
      l(spring?['#74403e','#9c5442','#894541'][i%3]:[ice,ice,'#b4d4e3','#b4d4e3'][i%4],23+i,7-dy,45+i,23-dy,1,2);
      if(i>2&&i<14)l(spring?grain:shade,45+i,24-dy,45+i,25-dy);
    }
    l(ink,1,24,23,8,2,5);l(ink,23,8,45,24,2,5);
    l(grain,2,24,23,8,2,4);l(grain,23,8,44,24,2,4);
    l(toast,1,24,23,8,2,2);l(toast,23,8,45,24,2,2);
    l(amber,1,24,23,8);l(amber,23,8,45,24);
    if(!spring){
      // Lay wind-swept drifts across the shaded roof plane.
      for(let i=0;i<23;i++){
        let x=23+i,y=6+Math.round(i*.72);
        for(let j=0;j<15;j++){
          let v=y-Math.floor(j/2);
          r(i<4||j===0?cream:i<10||j>7?snow:'#b9d9e5',x+j,v,1,3);
          if(i===22)r(ice,x+j,v+1,1,2);
        }
      }
      l('#c9e0e9',35,2,52,14,1,2);
      l('#b9d6e4',40,8,51,16);
      for(let i=0;i<22;i++){
        let y=6+Math.round(i*.72);
        r(snow,23-i,y,2,4);r(cream,23-i,y,2,3);
        r(ice,23+i,y+2,2,2);r(snow,23+i,y,2,3);
      }
      r(cream,1,21,5,2);r(snow,1,23,4,2);r(snow,0,22,2,2);
      r(snow,44,21,4,3);r(ice,44,24,3);
      l(ice,47,23,59,17,1,2);l(snow,46,22,59,16,1,2);
      for(let [x,y,h] of [[3,24,5],[6,21,3],[38,19,4],[45,24,6],[47,23,3],[56,19,5]]){
        r(ice,x,y,1,h);r(cream,x,y,1,h-2)
      }
      l(shade,0,21,23,5);l(shade,23,5,34,0);l(ice,1,21,10,15);
      l(cool,39,0,60,16);l(shade,39,0,51,9);
      r(ice,36,12,3);r(ice,39,14,2);r(ice,44,13,2);r(ice,48,15,4);r(ice,42,11,2);r(ice,46,10);
      r(shade,59,17,1,2);r(shade,57,18,2);r(ice,57,17,2);
    }else{
      l(toast,23,7,37,0,2,2);l(amber,23,7,37,0);
      l(grain,45,24,59,17,1,2)
    }
    // Slatted ramp.
    for(let j=0;j<14;j++){
      const x=23-(j>>1),y=41+j;
      r(ink,x,y,15+(j>>2),1);
      if(j<13){
        r([grain,toast,oak,oak][j%4],x+1,y,13+(j>>2));
        r([grain,amber,toast,toast][j%4],x+2,y,2);
        r(grain,x+11+(j>>2),y,1);
      }
    }
    if(!spring){
      r(ice,4,50,11,2);r(snow,5,49,9,2);r(cream,7,48,5);
      r(ice,38,50,8,2);r(snow,39,49,6,2);r(cream,40,49,3)
    }
    for(const [x,y] of [[1,49],[47,50],[53,45],[56,46]]){
      l(spring?mint:oak,x,y,x-1,y-3);
      l(spring?leaf:toast,x,y,x+2,y-4);r(spring?cream:amber,x+1,y-4)
    }
  }
  window.drawCoop=(c,x,y,t,ready,spring)=>{
    paint(c,x,y,'coop'+(+!!ready)+(+!!spring),61,55,(r,l,s)=>coop(r,l,s,ready,spring));
    if(ready)star(c,Math.round(x)+23,Math.round(y)-26,t);
  };
  function bed(r,l,shadow,stage,spring){
    shadow(1,28,61);
    // Raised hinged panes with copper frame.
    for(let j=0;j<10;j++){
      const a=4-Math.floor(j/4);
      r(ink,a,j,62-2*a);
      if(j>0&&j<9)r(j===1?amber:grain,a+1,j,60-2*a);
    }
    for(const x of [6,23,40]){
      r('#54829a',x,2,16,7);
      r('#86b8ca',x+1,3,15,6);
      r('#bcdee1',x+1,3,14,3);
      l(cream,x+2,8,x+7,3,2);
      l(snow,x+6,8,x+11,3);
      r(toast,x-1,2,1,8);r(amber,x-1,2,1,4)
    }
    for(let j=0;j<13;j++){
      const a=3-Math.floor(j/4);
      r(ink,a,9+j,62-2*a);
      r(toast,a+1,9+j,60-2*a);
      r(amber,a+2,9+j,1);
      r(grain,59-a,9+j);
      if(j>0)r(deep,4+a,9+j,54-2*a)
    }
    r(oak,4,9,53);r(amber,7,9,47);
    for(let j=0;j<2;j++){
      r('#593637',6-j,12+j*5,50+2*j,3);
      r('#74443b',7-j,12+j*5,47+2*j,1);
      for(let i=0;i<16;i++){
        let X=6+(i*17+j*4)%49, Y=12+j*5+(i*8+j)%3;
        r(i%3===0?deep:oak,X,Y,1+i%2)
      }
    }
    if(stage){
      for(const [x,y] of [[10,14],[24,14],[38,14],[52,14],[17,20],[31,20],[45,20]]){
        r('#382635',x-3,y,6);
        let b=y-1;
        if(stage===3){
          r('#a96279',x-3,y-3,7,3);r('#edd8b7',x-2,y-2,5,3);r(cream,x-2,y-2,3,2);r(amber,x-1,y+1,2);
          r('#8f4a66',x-2,y-4,5,1);r('#de8794',x-2,y-4,3,2);r('#ffd2bb',x-2,y-3,2);
          b-=4;
        }
        if(stage>1){
          l('#1e5047',x,b,x-4,b-3,2,2);
          l('#1e5047',x,b,x+3,b-3,2,2);
          r('#1e5047',x-1,b-4,3,4);
          r(mint,x-4,b-4,3,3);r(leaf,x-5,b-4,3,2);r('#ccdc74',x-4,b-4,2);
          r(mint,x+1,b-3,4,3);r(leaf,x+2,b-4,3,2);r('#c3db72',x+2,b-3,1);
          r(leaf,x-1,b-5,2,4);r('#dce688',x-1,b-5,1,3);r(mint,x,b-2);
        }else{
          r(leaf,x,b-1,1,3);r(mint,x+1,b-2,3,2);r(leaf,x+2,b-2,2);
          r(leaf,x-3,b-2,3,2);r('#d0e87f',x-3,b-2,2)
        }
      }
    }else{
      for(const x of [11,25,39,53])r('#332536',x,13,3);
      for(const x of [18,32,46])r('#332536',x,18,3);
    }
    // Broad weathered plank front.
    r(ink,0,21,62,8);r(oak,1,22,60,6);
    r(grain,1,25,60);r(deep,1,28,60);r(toast,1,26,60);
    r(amber,1,21,60);r(toast,1,22,60);
    for(let i=0;i<9;i++)r(i%3?grain:toast,4+(i*17)%50,23+(i%2)*4,1+(i%4));
    for(const x of [1,29,57]){
      r(deep,x,21,4,9);r(toast,x,21,3,8);r(amber,x,21,1,7);r(ink,x+1,23);r(ink,x+1,27);
    }
    if(!spring){
      for(const [x,y,w] of [[3,1,19],[35,1,7],[50,1,10],[0,21,14],[19,21,6],[47,21,15]]){
        r(ice,x,y,w,2);r(snow,x+1,y-1,w-2,3);r(cream,x+2,y-1,w-4);
        r(snow,x+2,y+2,2);
      }
      r(cream,1,18,3,3);r(ice,58,14,2,6);r(snow,57,15,2,6)
    }
  }
  window.drawBed=(c,x,y,t,stage,spring)=>{
    paint(c,x,y,'bed'+stage+(+!!spring),62,30,(r,l,s)=>bed(r,l,s,stage,spring));
    if(stage===3)star(c,Math.round(x)+10,Math.round(y)-22,t+1.8)
  };
  function wood(r,l,s,seed,spring){
    s(1,14,32);
    const branch=(x,y,w,dy,snowy)=>{
      for(let i=0;i<w;i++){
        let Y=y+Math.round(dy*i/w);
        r(ink,x+i,Y,1,7);
        if(i>0){
          r(grain,x+i,Y+1,1,5);
          r(i%6===2?oak:toast,x+i,Y+1,1,2);
          r(i%5===1?grain:oak,x+i,Y+3,1,2);
          if(i%7===3)r(deep,x+i,Y+4,1,2);
        }
        if(snowy&&!spring&&i>=2&&i<w-3){
          r(ice,x+i,Y,1,1);r(snow,x+i,Y-1);if(i%8<6)r(cream,x+i,Y-1)
        }
      }
      const a=x+w-2,b=y+dy;
      r(deep,a,b,4,7);r(ink,a-1,b+1,6,5);
      r(amber,a,b+2,4,3);r(amber,a+1,b+1,2,5);r(cream,a+1,b+1,2);
      r(toast,a+1,b+2,2,3);r(oak,a+1,b+3);
      r(toast,a,b+4,1);
    };
    const off=seed%3;
    l(ink,5,10,1,5,2);l(ink,2,7,0,6);l(oak,4,9,1,5);
    l(ink,26,6,32,1,2);l(grain,27,5,32,1);l(ink,28,3,28,1);r(amber,32,1,2);
    if(off===0){branch(1,7,22,2,false);branch(8,5,22,2,false);branch(5,2,19,1,true)}
    if(off===1){branch(2,9,27,-4,false);branch(6,3,17,3,true)}
    if(off===2){branch(1,6,25,2,false);branch(10,1,17,3,true);branch(9,10,14,-2,false)}
    l(grain,0,13,4,12);l(oak,2,15,8,13);r(toast,5,14,3);r(grain,30,14,3);r(amber,31,14);
  }
  window.drawWood=(c,x,y,seed,spring)=>{
    seed=Math.abs(seed|0);
    paint(c,x,y,'wood'+(seed%3)+(+!!spring),34,16,(r,l,s)=>wood(r,l,s,seed,spring),seed%2===1);
  };
  function berries(r,l,s,seed,ripe,spring){
    s(0,21,29);
    l(ink,14,22,12,7,2);l(grain,14,21,13,8);
    l(ink,13,19,2,9,2);l(oak,12,18,3,9);
    l(ink,14,21,24,10,2);l(oak,15,20,24,10);
    l(ink,14,21,24,18,2);l(grain,14,21,24,18);
    l(grain,13,20,5,17);l(grain,17,18,17,7);
    const shift=(seed%3)-1;
    const crown=[[5,10+shift],[12+shift,5],[21,8-shift],[24,15],[8,16-shift],[16-shift,13]];
    for(const [x,y] of crown){
      l(ink,14,16,x,y,2,2);l(grain,14,16,x,y);
      l(ink,14,19,x-1,y+1);l(mint,x,y,x-3,y+3,2,2);
    }
    for(const [x,y] of crown){
      r(ink,x-4,y-1,9,4);r(ink,x-2,y-3,5,8);
      r('#214658',x-3,y-2,7,6);r(mint,x-4,y-1,5,3);
      r('#519074',x-3,y-2,4,2);r(mint,x,y-2,3,2);
      if(!spring){
        r(ice,x-3,y-4,6);r(ice,x-4,y-2,8,2);r(snow,x-3,y-3,6,2);r(cream,x-2,y-4,4,2);r(snow,x-4,y-1,2);r(ice,x+3,y-2,2,2);
      }else{
        r(leaf,x-3,y-2,3,2);r('#aacb66',x-2,y-3,3);r(leaf,x+1,y-2,2,2);
        r(leaf,x+2,y+2,2)
      }
    }
    if(ripe){
      for(const [x,y] of crown){
        for(const [a,b] of [[x-3,y+1],[x,y-1],[x+1,y+3]]){
          r('#752c43',a,b,3,3);r('#c63239',a,b,3,2);r('#fa533f',a,b,2,2);r('#ffb072',a,b)
        }
      }
    }else{
      for(const [x,y] of crown){l(grain,x-2,y+2,x-4,y+3);r(toast,x-4,y+3)}
    }
    if(!spring){r(ice,7,22,8);r(snow,8,21,6);r(cream,10,20,3)}
  }
  window.drawBerry=(c,x,y,seed,ripe,spring)=>{
    seed=Math.abs(seed|0);
    paint(c,x,y,'berry'+(seed%3)+(+!!ripe)+(+!!spring),29,23,(r,l,s)=>berries(r,l,s,seed,ripe,spring),seed%2===1);
  };
  function block(r,l,s,loaded,spring){
    s(0,14,24);
    for(let i=0;i<18;i++){
      let edge=Math.abs(i-8.5),u=edge>=7?2:edge>=5?1:0;
      const x=i+3;
      r(ink,x,1+u,1,14-u*2);r([oak,grain,toast,oak,grain,grain,deep][i%7],x,5+u,1,9-u*2);
      if(i%5===2)r(deep,x,8+u,1,5-u);
      if(i>12)r('#2b213b60',x,5+u,1,8-u*2);
      if(i!==0&&i!==17){
        r(oak,x,1+u,1,6-u*2);r(amber,x,1+u,1,5-u*2)
      }
    }
    r(toast,7,2,10,3);r(amber,8,3,8);r(oak,11,3,2);l(grain,16,5,14,4);
    r(ink,2,11,2,3);r(ink,20,10,2,3);r(grain,3,11,2,2);r(grain,19,11,2,2);
    if(!spring){
      r(snow,3,2,4,3);r(cream,5,1,4,2);r(ice,4,5,2);r(cream,15,1,4,1);r(snow,18,2,3,2)
    }
    if(loaded){
      r(ink,7,-5,10,9);r(ink,8,-6,8,11);
      r(oak,8,-4,8,8);r(toast,8,-4,2,7);r(grain,10,-3,1,6);r(grain,13,-4,2,8);r(deep,15,-5,1,8);
      r(amber,8,-6,8,3);r(amber,9,-7,6,5);r(cream,9,-6,4);r(toast,10,-5,4,2);r(oak,12,-5)
    }
    for(const [x,y] of [[0,10],[2,14],[20,14],[22,8],[7,13],[0,13]]){
      r(oak,x,y,2);r(amber,x,y-1,1)
    }
  }
  window.drawBlock=(c,x,y,t,loaded,spring)=>{
    paint(c,x,y,'block'+(+!!loaded)+(+!!spring),24,23,(r,l,s)=>block((col,X,Y,W,H)=>r(col,X,Y+8,W,H),(col,X,Y,U,V)=>l(col,X,Y+8,U,V+8),(X,Y,W)=>s(X,Y+8,W),loaded,spring));
  };
  function post(r,l,s,spring){
    s(2,37,22);
    r(ink,8,1,6,37);r(grain,9,2,4,35);r(toast,9,3,2,33);r(oak,10,30,1,5);
    r(ink,7,2,18,5);r(grain,8,3,16,3);r(toast,8,3,16);r(amber,9,4,2);
    r(deep,21,7,1,4);r(ink,20,9,3,3);r(amber,21,10);
    // Direction boards with square-cut nails.
    for(let i=0;i<17;i++){
      const k=Math.max(0,3-i);
      r(ink,i,10+k,1,8-2*k);
      if(i>0&&i<16)r(oak,i,11+k,1,6-2*k);
      if(i>=3&&i<16)r(amber,i,11);
    }
    r(toast,3,12,13,2);r(grain,4,15,7);r(grain,11,13);r(cream,10,12);r(ink,10,13);
    for(let i=4;i<21;i++){
      const k=Math.max(0,i-17);
      r(ink,i,21+k,1,8-2*k);
      if(i>4&&i<20)r(grain,i,22+k,1,6-2*k);
      if(i>4&&i<18)r(toast,i,22);
    }
    r(oak,5,23,13,3);r(amber,8,23,7);r(ink,10,25);r(cream,10,24);
    if(!spring){
      r(shade,7,1,18);r(ice,7,2,18,2);r(snow,8,1,16,2);r(cream,9,0,12,2);r(ice,23,3,1,3);
      r(shade,2,10,14);r(snow,3,10,13,2);r(cream,5,9,8,2);r(ice,14,11,1,3);
      r(snow,6,21,7);r(cream,7,20,4);
      r(ice,5,37,11);r(snow,6,36,9);r(cream,8,35,4);
    }
    // Little six-pane lantern.
    r(ink,18,12,7,9);r(ink,17,13,9,2);r(ink,19,11,5,2);
    r(grain,20,12,3);r(toast,19,13,5);r(amber,19,14,5,5);r('#ffd366',20,14,3,5);r(cream,20,15,2,3);
    r(oak,19,19,5);r(amber,20,19);r(ink,21,20);
    for(const k of [3,16]){
      l(spring?mint:grain,k,37,k-1,34);l(spring?leaf:toast,k,37,k+2,32);r(spring?cream:amber,k+1,33)
    }
  }
  let glow;
  window.drawPost=(c,x,y,t,night,spring)=>{
    paint(c,x,y,'post'+(+!!spring),26,39,(r,l,s)=>post(r,l,s,spring));
    c.save();
    const posX=Math.round(x)+8,posY=Math.round(y)-23;
    c.globalAlpha*=.40+.39*night+.09*Math.sin(t*5)+.04*Math.sin(t*13);
    if(!glow){
      glow=document.createElement('canvas');glow.width=glow.height=29;
      const p=glow.getContext('2d'),grad=p.createRadialGradient(14.5,14.5,0,14.5,14.5,14);
      grad.addColorStop(0,'#ffe38bb0');grad.addColorStop(.36,'#ffab4155');grad.addColorStop(1,'#ff922300');
      p.fillStyle=grad;p.fillRect(0,0,29,29);
    }
    c.drawImage(glow,posX-14,posY-14);
    c.fillStyle='#fff6ae'; c.fillRect(posX-1,posY-1,3,3);
    c.restore()
  };
})();

