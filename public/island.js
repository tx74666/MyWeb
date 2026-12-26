// The river is a fixed landmark. All other tiles use the same projection for drawing and picking.
window.createIsland = function createIsland(canvas, onChange = () => {}) {
  const front = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const tiles = [], history = [];
  let g, scale, ox, oy, radius, seed, selection, tool = 'tree';
  let time = 0, last = 0, frame = 0, visible = false, keyboard = false;
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const pick = palette => palette[Math.floor(rand() * palette.length)];
  const inside = (x, y) => Math.abs(x) <= 4 && Math.abs(y) <= 4 && Math.abs(x) + Math.abs(y) < 8;
  const tileAt = (x, y) => tiles.find(t => t.x === x && t.y === y && y !== 0);
  const initial = [
    ' .T.t.th ', '.t.h..T.T', 'T.h...w..', '..T...t.H', '~~~~~~~~~',
    '.t.....T.', 'T.w...h..', '..h..t.t.', ' ..T..t. '
  ];
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    if (!inside(x, y)) continue;
    const ch = initial[y+4][x+4];
    const kind = ({ T:'tree', t:'tree', w:'tower', h:'house', H:'house' })[ch];
    const variant = ch === 'T' ? 0 : ch === 'H' ? 2 : 1 + (x+y+8) % 2;
    const item = kind ? {kind, variant} : null;
    tiles.push({x, y, u:(x-y)*36, v:(x+y)*18, item, original:item});
  }
  tiles.sort((a,b) => a.v-b.v);

  function path(points) {
    g.beginPath();
    for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i+1]);
  }
  function poly(color, ...points) {
    path(points); g.closePath(); g.fillStyle = color; g.fill();
  }
  function line(color, width, ...points) {
    path(points); g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function oval(color, x, y, w, h) {
    g.beginPath(); g.ellipse(x, y, w, h, 0, 0, Math.PI*2); g.fillStyle = color; g.fill();
  }
  function gradient(y, end, ...colors) {
    const fill = g.createLinearGradient(0,y,0,end);
    colors.forEach((color,i) => fill.addColorStop(i/(colors.length-1), color));
    return fill;
  }
  function at(x, y, draw, k = 1) {
    g.save(); g.translate(x,y); g.scale(k,k); draw(); g.restore();
  }
  function cloud(x, y, k) {
    at(x,y,() => {
      for (const [a,b,r] of [[-58,-4,19],[-30,-12,25],[3,-22,34],[31,-10,23],[58,-4,15]]) {
        oval('#fff9e8',a,b,r,r);
        oval('#fff1ec',a+6,b+11,r,r*.76);
      }
      oval('#ffecef',0,10,84,12);
      oval('#ffffffcc',-41,4,58,4);
    },k);
  }
  function landscape() {
    const top = -oy / scale, bottom = (canvas.height-oy) / scale;
    g.fillStyle = gradient(top,bottom,'#729fe7','#a3deff','#ffedd3','#adbcf0','#e0dcff');
    g.fillRect(-radius,top,radius*2,bottom-top);
    const sunX = radius*.72;
    const sun = g.createRadialGradient(sunX,-141,0,sunX,-141,161);
    sun.addColorStop(0,'#fffcdaee'); sun.addColorStop(1,'#ffecc600');
    oval(sun,sunX,-141,161,161); oval('#fff9db',sunX,-141,32,32);
    for (let i = 0; i < 18; i++) {
      g.globalAlpha = .22 + rand()*.65;
      cloud((rand()*2-1)*radius,top*.83+rand()*(-top*.84),.22+rand()*.72);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 3; i++) {
      for (let x = -radius-80; x < radius+110; x += 57) {
        const y = i*53 - rand()*66;
        poly(['#b3c9ea','#a8b3e0','#9b9fd2'][i],x-153,y+136,x,y,x+137,y+136);
        poly('#ffffff36',x-153,y+136,x,y,x-24,y+59,x-8,y+46,x-55,y+136);
      }
      g.fillStyle = gradient(i*53-54,i*53+65,'#ffece900','#fff1f4');
      g.fillRect(-radius,i*53-54,radius*2,158);
    }
    for (const side of [-1,1]) {
      at(side*radius*.83,side === -1 ? -80 : -28,() => {
        poly('#777cb0',-69,0,0,14,69,0,36,38,23,36,5,85,-25,46,-41,50);
        poly('#50639e',0,14,69,0,36,38,23,36,5,85);
        poly('#a4cc94',-69,0,0,-16,69,0,0,15);
        at(-31,0,() => tree(2),.7); at(23,-2,() => tree(0),.63);
        at(0,5,() => house(1),.74);
        poly('#bafff3ba',-25,10,-14,11,-18,96,-22,88);
      },.68);
    }
    for (let i=0; i<20; i++) cloud((rand()*2-1)*radius,106+rand()*(bottom-90),.55+rand()*1.35);
    for(const [x,y,k] of [[-.67,-151,1],[-.60,-165,.74],[-.58,-137,.4]]) {
      at(radius*x,y,()=>poly('#ffffff',-12,-4,-6,-4,0,0,6,-5,13,-7,5,-2,0,3,-6,-2),k);
    }
    g.fillStyle = gradient(80,bottom,'#dbdfff00','#c7c5f5ae');
    g.fillRect(-radius,80,radius*2,bottom-79);
  }
  function cliff(u,v,s) {
    const x=u+36*s, y=v-18;
    const rock = s<0 ? ['#ad776f','#9d666b','#a67273'] : ['#735676','#695174','#86627a'];
    const mid = a => 177 - Math.abs(a)*.28 + Math.sin(a*12)*7;
    const tip = a => 226 - Math.abs(a)*.36 + Math.sin(a*47)*20;
    poly(pick(rock),u,v-2,x,y-2,x*.78,mid(x),u*.78,mid(u));
    poly('#674e73',u*.78,mid(u)-1,x*.78,mid(x)-1,x*.43,tip(x),u*.43,tip(u));
    poly('#443f6790',x,y+7,x*.78,mid(x),x*.43,tip(x),(x+u)*.39,mid(u));
    poly('#ffbd9042',u,v,u*.78,mid(u),u*.43,tip(u),u*.85,v+36);
    poly(s<0?'#9e9857':'#64835c',u,v-2,x,y-2,x,y+9,u+s*14,v+7,u,v+11);
    for (let i=0; i<4; i++) {
      const dx=rand()*35, a=u+dx*s, b=v-dx*.5, h=5+rand()*35;
      line('#527e63',1.6,a,b,a-1,b+h);
      for (let n=0;n<h;n+=4) oval(pick(['#6da55c','#548960','#a4c868']),a+(n%8?1:-2),b+n,2.6,3.8);
    }
  }
  function ground({x,y,u,v}) {
    at(u,v,() => {
      if (!y) {
        poly('#47bcd5',-37,0,0,-18.6,37,0,0,18.6);
        poly('#6de2db',-36,0,-29,-4,7,14,0,18);
        line('#c7ffff',1.7,0,-17,36,1);
        for(let i=0;i<6;i++){
          const a=rand()*28-16,b=rand()*20-11;
          line('#b4f8fa',1.4,a-b,(a+b)/2,a-b+6,(a+b)/2+3);
        }
        return;
      }
      const grass=pick(['#a5cc69','#afd36f','#acd271','#a7ce65']);
      poly(grass,-36.6,0,0,-18.4,36.6,0,0,18.4);
      line('#ecffb64a',1,-36,0,0,18,36,0);
      if(!x) for(let i=-1;i<=1;i++) {
        const a=i*12+rand()*4;
        poly('#e6d6a2',a-9,-a*.5,a-1,-a*.5-5,a+9,-a*.5,a,-a*.5+5);
      }
      for(let i=0;i<13;i++) {
        const a=rand()*29-14,b=rand()*29-14,p=a-b,q=(a+b)*.5;
        if(!x && Math.abs(a)<10) continue;
        line('#76a54892',1,p-2,q-3,p,q,p+1,q-4);
        if(i%3===0) oval(pick(['#fff2d6','#ff9779','#ffe26d','#ffffff']),p,q-3,1.6,1.4);
      }
    });
  }
  function bridge() {
    for(let side=0;side<2;side++) {
      const z=side?8:-8, h=z/2-5;
      line('#865059',2,z-32,h+8,z,h-14,z+32,h-24);
      for (const [a,b] of [[-32,8],[0,-14],[32,-24]]) {
        line('#633e46',3,z+a,h+b,z+a,h+b+11);
        oval('#ffcc89',z+a,h+b,2.3,1.8);
      }
      if(!side) for(let i=-4;i<=4;i++) {
        const a=i*8,b= -a/2-10+Math.abs(i)*1.6;
        poly('#7a4543',a-14,b-3,a+6,b-7,a+14,b+4,a-6,b+9);
        poly(i%2?'#f7c284':'#d99563',a-14,b-3,a-6,b-7,a+14,b+3,a+6,b+7);
      }
    }
  }
  function tree(v) {
    line('#7c5254',4,0,2,0,-30);
    if(v===2) {
      for(let i=0;i<3;i++) {
        const y=-7-i*13,w=19-3*i;
        poly('#286b66',-w,y-4,0,y-34,w,y-4,0,y+1);
        poly(i===2?'#92c970':'#5dad6e',-w,y-4,0,y-34,2,y-8,-6,y-1);
        poly('#c5df82',-w,y-4,0,y-34,-6,y-11);
      }
      return;
    }
    const colors = v ? ['#3b8965','#6db95d','#a9d855','#e0ee88'] : ['#bd5783','#eb7e98','#ffadb1','#ffdfca'];
    for(const [x,y,w] of [[-11,-21,12],[11,-24,12],[-6,-33,14],[7,-37,13],[1,-27,13]]) {
      poly(colors[0],x-w,y,x+1,y-w,x+w,y,x+6,y+9,x-5,y+9);
      poly(colors[1],x-w,y,x-w*.6,y-10,x+4,y-13,x+w,y-3,x+7,y+5,x-6,y+5);
      poly(colors[2],x-w,y,x-w*.6,y-10,x+4,y-13,x+w,y-5,x+1,y,x-3,y-4);
      poly(colors[3],x-w,y,x-w*.6,y-10,x+4,y-13,x-5,y-5);
    }
  }
  function house(v) {
    const roof=['#bf4562','#c45744','#35578c'][v], lit=['#f58c90','#ff9970','#599bba'][v];
    poly('#88626a',-23,-10,0,-22,23,-10,23,2,0,14,-23,2);
    poly('#fff1cf',-21,-23,0,-13,0,11,-21,1);
    poly('#e2ba97',0,-13,10,-37,21,-23,21,1,0,11);
    poly('#744455',-26,-23,-13,-48,26,-23,26,-19,1,-6,-26,-19);
    poly(lit,-26,-23,-12,-47,12,-35,0,-10);
    poly(roof,12,-35,27,-23,24,-21,12,-30,1,-9,0,-10);
    for(let i=1;i<=3;i++) line(roof,1,-26+i*3.4,-23-i*6,-1+i*3.4,-10-i*6);
    poly('#975448',-15,-39,-15,-52,-10,-49,-10,-37);
    line('#ffe9cd',3,-17,-52,-9,-49);
    for(const x of [-17,-9]) {
      const y = x/2-3;
      g.fillStyle='#724857';g.fillRect(x,y-4,6,9);
      g.fillStyle='#ffda79';g.fillRect(x+1,y-3,4,6);
    }
    oval('#92514c',10,-7,5,6);
    poly('#92514c',5,-7,15,-7,15,4,5,9);
    oval('#fff2a3',12,-2,1,1); oval('#89555e',11,-21,3,4); oval('#ffdb82',11,-21,2,3);
  }
  function tower(v) {
    poly('#906557',-16,-3,1,-12,16,-3,16,4,0,11,-16,4);
    poly('#fff4d7',-16,1,-10,-47,10,-47,16,1,0,8);
    poly('#dfbb9c',0,8,0,-43,10,-47,16,1);
    poly(['#ad4e68','#b15246','#44578b'][v],-19,-43,0,-66,19,-43,0,-36);
    poly(['#ef9091','#ff9970','#7ca6d5'][v],-19,-43,0,-66,0,-36);
    for(const y of [-15,-30]) line('#774c4d',3,-6,y,-6,y+5);
    line('#926050',6,7,-7,7,4);
    at(1,-40,() => {
      g.rotate(time*.76+.64);
      for(let n=0;n<4;n++) {
        line('#824d4b',2,0,0,0,-36);
        poly('#fffcdf',1,-8,8,-15,8,-37,1,-35);
        line('#de8554',2,1,-29,8,-31);g.rotate(Math.PI/2);
      }
      oval('#ad6547',0,0,4,4);oval('#ffe189',-1,-1,2,2);
    });
  }
  function paintBackdrop() {
    seed = 4719;
    landscape();
    for(const t of tiles) {
      if(!inside(t.x+1,t.y)) cliff(t.u,t.v+18,1);
      if(!inside(t.x,t.y+1)) cliff(t.u,t.v+18,-1);
    }
    tiles.forEach(ground);
    const fall = gradient(67,216,'#80ffef','#5ecae9','#c8faff00');
    poly(fall,126,81,162,63,173,205,120,216);
    for(let i=0;i<14;i++) {
      const x=rand()*35;
      line('#ffffff63',1+rand()*2,x+126,81-x/2,x+126,109+rand()*64);
    }
    for(const t of tiles) if(t.item) oval('#345c5855',t.u-6,t.v+2,21,8);
  }
  function paint() {
    if(!scale) return;
    g=front; g.setTransform(1,0,0,1,0,0); g.drawImage(backdrop,0,0);
    g.setTransform(scale,0,0,scale,ox,oy);
    for(let i=0;i<10;i++) {
      const f=(i*.68+time*.65)%1,x=128+i*3.5,y=82-i*1.75+f*126;
      g.globalAlpha=1-f;line('#e1ffff',2,x,y,x,y+13);
    }
    g.globalAlpha=1;
    for(const t of tiles) at(t.u,t.v,() => {
      if(!t.x && !t.y) bridge();
      if(t===selection) {
        poly(tool==='erase'?'#ff476672':'#fff4b590',-35,0,0,-17,35,0,0,17);
        line('#fffdec',2.5,-35,0,0,-17,35,0,0,17,-35,0);
      }
      const preview=t===selection && !t.item && tool!=='erase';
      if(!preview && !t.item) return;
      if(preview) g.globalAlpha=.62;
      const obj=preview ? {kind:tool,variant:0} : t.item;
      const lift=still.matches ? 0 : Math.max(0,1-(time-(obj.start??-1))*4);
      g.translate(0,-lift*lift*24);
      ({tree,house,tower})[obj.kind](obj.variant);
      if(t===selection) line('#fffdec',2,-6,8,0,12,6,8);
    });
    for(let i=0;i<24;i++) {
      const x=radius*(Math.sin(time*.08+i*37)),y=155*Math.cos(i*26+time*.13)+25;
      oval('#fff8c6cf',x,y,1.8,1.8);
    }
  }
  function rebuild() {
    if(!scale) return;
    g=backdrop.getContext('2d');
    g.setTransform(scale,0,0,scale,ox,oy);
    paintBackdrop(); paint();
  }
  function resize() {
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
    if(!w || !h) return;
    canvas.width=backdrop.width=w; canvas.height=backdrop.height=h;
    scale=Math.min(w/646,h/480); ox=w/2; oy=h*.48; radius=ox/scale;
    rebuild();
  }
  function tick(now) {
    if(now-last>=40) {
      time+=Math.min(.08,(now-last)/1000);last=now;paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    if(visible && !document.hidden && !still.matches) frame=requestAnimationFrame(tick);
    else if(scale) paint();
  }
  function hit(e) {
    const rect=canvas.getBoundingClientRect();
    const u=((e.clientX-rect.left)*canvas.width/rect.width-ox)/scale/72;
    const v=((e.clientY-rect.top)*canvas.height/rect.height-oy)/scale/36;
    return tileAt(Math.round(u+v),Math.round(v-u));
  }
  function changed() {
    rebuild();
    onChange({canUndo:!!history.length,placed:tiles.filter(t=>t.item).length});
  }
  function put(t) {
    if(!t || (tool==='erase' && !t.item)) return;
    history.push([t,t.item]);
    if(history.length>100) history.shift();
    const variant=t.item?.kind===tool ? (t.item.variant+1)%3 : 0;
    t.item=tool==='erase' ? null : {kind:tool,variant,start:time};
    changed();
  }
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') return;
    keyboard=false;selection=hit(e);paint();
  });
  canvas.addEventListener('pointerleave',()=>{if(!keyboard){selection=null;paint();}});
  canvas.addEventListener('click',e=>{keyboard=false;selection=hit(e);put(selection);});
  canvas.addEventListener('blur',()=>{selection=null;paint();});
  canvas.addEventListener('keydown',e=>{
    const keys={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const delta=keys[e.key];
    if(!delta && e.key!=='Enter' && e.key!==' ') return;
    e.preventDefault();keyboard=true;
    selection ||= tileAt(0,1);
    if(delta) {
      const x=selection.x+delta[0],y=selection.y+delta[1];
      selection=tileAt(x,y||delta[1]) || selection;
    } else if(!e.repeat) put(selection);
    paint();
  });
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(canvas);
  still.addEventListener('change',schedule);
  document.addEventListener('visibilitychange',schedule);
  onChange({canUndo:false,placed:tiles.filter(t=>t.item).length});
  return {
    select(name) { if(['tree','house','tower','erase'].includes(name)){tool=name;paint();} },
    undo() { if(history.length){const [t,item]=history.pop();t.item=item;changed();} },
    reset() { history.length=0;selection=null;tiles.forEach(t=>t.item=t.original);changed(); }
  };
};
