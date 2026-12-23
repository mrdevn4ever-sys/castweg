/* Castaway | The chart
 * Original Canvas 2D artwork. All geometry uses the simulation's tile space.
 * Expensive ground and cut-paper sprites are painted once. Only weather,
 * signals, orders, wakes and character movement depend on the frame clock.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const ink = '#142024', brass = '#efc075', bone = '#eadbbe';
  const paints = [
    {main:'#15998e', light:'#91f7db', dark:'#0e5154', trim:'#46e1cc'},
    {main:'#ca5236', light:'#ffb581', dark:'#763129', trim:'#ff845c'},
    {main:'#9b784f', light:'#f1dfab', dark:'#51423b', trim:'#e9c27e'}
  ];
  let c, seed = 1, viewer=0;
  const team=s=>s===0||s===1?paints[s===viewer?0:1]:paints[2];
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function r(a,b){return a+rand()*(b-a);}
  function pick(a){return a[Math.floor(rand()*a.length)];}
  function here(x,y,scale=1,angle=0){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);if(scale!==1)c.scale(scale,scale);
  }
  function end(){c.restore();}
  function line(color,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function poly(color,pts,edge,w=.045){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();if(color){c.fillStyle=color;c.fill();}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke();}
  }
  function oval(color,x,y,a,b,rot=0){
    c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);c.fillStyle=color;c.fill();
  }
  function strokeOval(color,w,x,y,a,b,part=1){
    if(part<=0)return;
    const start=part>=1?0:-TAU/4;
    c.beginPath();c.ellipse(x,y,a,b,0,start,start+TAU*Math.min(1,part));c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function lamp(x,y,size,color){
    const g=c.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
    rect(g,x-size,y-size,size*2,size*2);
  }
  function cache(w,h,res,paint){
    const img=globalThis.document?.createElement?document.createElement('canvas'):new c.canvas.constructor(w*res,h*res);
    img.width=w*res;img.height=h*res;
    const old=c;c=img.getContext('2d');c.scale(res,res);c.lineJoin='round';c.lineCap='round';
    try{paint();}finally{c=old;}return img;
  }
  function stone(x,y,size,wet=false){
    here(x,y,size);
    oval('#10191e62',.16,.12,.72,.26);
    const h=r(.25,.78), u=r(-.15,.15), tip=r(.29,.45);
    poly(wet?'#25373d':'#3a423f',[-.57,-.12,-.4,-h,u,-h-.08,tip,-.74*h,.53,.12,.11,.24,-.49,.16], '#202c2b',.032);
    poly(wet?'#65787a':'#8c9181',[-.57,-.12,-.4,-h,u,-h-.08,tip,-.74*h,.12,-.4*h,-.2,-.33*h]);
    poly(wet?'#4c6163':'#686f62',[-.57,-.12,-.2,-.33*h,.12,-.4*h,.1,.2,-.45,.14]);
    line(wet?'#9ab3b2':'#c1bda2',.045,-.48,-.7*h,-.39,-h,u,-h-.08);
    end();
  }
  function spruce(x,y,s){
    here(x,y,s);
    oval('#09131e42',.43,.04,.82,.22,.17);oval('#0d181ad9',0,0,.26,.09);
    line('#282520',.11,0,0,0,-1.15);
    const lit=pick(['#58705b','#576a57','#657454','#577363']);
    for(let i=0;i<4;i++){
      const a=.54-.083*i,b=-.15-.34*i;
      poly('#172f2c',[-a,b,-a*.7,b-.26,0,b-.97,.72*a,b-.26,a,b,.34*a,b-.06,0,b+.12,-.47*a,b-.02]);
      poly('#2a4a3f',[-a,b,0,b-.97,a*.64,b-.22,a*.1,b-.32,-a*.09,b-.11,-a*.26,b-.23]);
      poly(lit,[-a,b-.03,-a*.27,b-.75,0,b-.94,-a*.16,b-.42,-a*.57,b-.21,-a*.54,b-.34]);
    }
    end();
  }
  function wreck(x,y,s,angle){
    here(x,y,s,angle);
    oval('#171a1a66',.3,.2,2.48,.72);
    poly('#2b2824',[-2.42,-.69,-1.48,-.3,2,-.48,1.41,.39,.66,.6,-1.48,.53],ink,.09);
    for(let j=0;j<7;j++){
      const a=-1.75+j*.55;
      line('#5f4940',.13,a-.13,-.78,a,-.2,a+.32,.49);
      line('#b79b71',.055,a-.15,-.78,a,-.16);
    }
    for(let i=0;i<3;i++){
      const q=i*.18;
      line(['#845f40','#ab8762','#64493a'][i],.16,-2.34+q,-.48+q,-1.3,.17+q,.68,.18+q,1.85-.5*q,-.19+q);
    }
    line('#28231f',.16,-.6,.25,.09,-1.7);line('#9f825f',.055,-.65,.15,.04,-1.7);
    line('#c5b698',.027,-2.3,-.67,.02,-1.52,1.52,-.35);
    poly('#a79573',[.09,-1.54,.98,-1.26,.56,-1.18,.78,-1.05,.01,-1.13]);
    for(let j=0;j<22;j++){
      const a=r(-3,3),b=r(-.7,1.38);
      line(pick(['#886f57','#b59975','#453431']),r(.045,.12),a,b,a+r(.18,.85),b+r(-.3,.3));
    }
    end();
  }
  function edge(x){return .12*sin(x*1.74)+.07*sin(x*4.21)+.22*sin(.7*x)+.044*cos(x*8.75)*sin(x*2.13);}
  function shore(y){
    c.beginPath();c.moveTo(0,0);for(let x=0;x<=80;x+=.125)c.lineTo(x,y+edge(x));c.lineTo(80,0);c.closePath();c.clip();
  }
  function waveLine(y,offset,color,width){
    c.beginPath();for(let i=0;i<=480;i++){
      const x=i/6,b=y+edge(x)+offset;
      if(!i)c.moveTo(x,b);else c.lineTo(x,b);
    }
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function trail(a,b,wide){
    const path=new Path2D();path.moveTo(a.x,a.y);
    const k=r(-2,2);
    path.bezierCurveTo((a.x*2+b.x)/3,a.y+k,(a.x+2*b.x)/3,b.y-k,b.x,b.y);
    for(const [color,w] of [['#96846428',1.62],['#c4ae8226',1.2],['#71664a33',.75]]){
      c.strokeStyle=color;c.lineWidth=wide*w;c.stroke(path);
    }
    for(const side of [-1,1]){
      here(0,side*.25*wide);c.setLineDash([.34,.14,.74,.05]);
      c.lineWidth=.06;c.strokeStyle='#43382240';c.stroke(path);end();
    }
  }
  // Continuous low-frequency mineral and sea colour with finer grit on top.
  function mottling(res){
    const w=80*res,h=48*res,im=c.getImageData(0,0,w,h),pix=im.data;
    const field=Float32Array.from({length:65536},()=>rand()-.5);
    function noise(x,y){
      const l=x|0,t=y|0,f=x-l,g=y-t,i=(l&255)+(t&255)*256;
      return (field[i]*(1-f)+field[(i+1)&65535]*f)*(1-g)+(field[(i+256)&65535]*(1-f)+field[(i+257)&65535]*f)*g;
    }
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const a=x/res,d=y/res, q=d>=30?d*3:d;
      const n=32*noise(a*.28,q*.42)+25*noise(a*.92,q*1.44)+19*noise(a*2.7,q*4.6)+20*noise(a*8,q*10)+r(-8,8);
      const k=n*(d>=30?.61:1);
      pix[i]+=k;pix[i+1]+=k;pix[i+2]+=.84*k;
    }
    c.putImageData(im,0,0);
  }
  function terrain(b,res){
    seed=42735+913*b.map;
    const col=[['#515e49','#697055'],['#545c57','#78725c'],['#465749','#617261'],['#535750','#74715b']][b.map%4];
    const base=c.createLinearGradient(0,0,0,48);
    for(const [v,color] of [[0,'#32433a'],[.2,col[0]],[.47,col[1]],[.54,'#7b745c'],[.62,'#908575'],[.63,'#598482'],[.7,'#305d66'],[.94,'#183a4a'],[1,'#183440']])base.addColorStop(v,color);
    rect(base,0,0,80,48);
    for(let j=0;j<500;j++){
      const x=r(0,80),y=r(0,48);
      oval(y<26?pick(['#a38d5c1e','#c5b58516','#1e3b341c','#101d2615']):'#bbe2ca0a',x,y,r(.18,3),r(.1,1.27),r(-.32,.32));
    }
    c.save();shore(30);rect('#857e68',0,28.65,80,2.2);waveLine(30,-.11,'#c0b18d',.54);waveLine(30,-.14,'#ad9a7a',.27);c.restore();
    waveLine(30,.36,'#7ca89a',.56);waveLine(30,.07,'#e0e3cc',.16);
    waveLine(26,0,'#655e4b',.25);waveLine(26,.18,'#b5a884',.14);
    for(let i=0;i<1700;i++){
      const x=r(0,80),y=r(30.1,48);
      line(pick(['#b7ebe430','#a2dcda36','#9fd9da23','#0e2b395e']),r(.018,.094),x,y,x+r(.1,1.25),y+r(-.08,.08));
    }
    for(let i=0;i<260;i++){
      const x=r(0,80),y=r(26,29.9);
      oval(pick(['#7d95887f','#665f5367','#cec39d61','#93a69d7f']),x,y,r(.06,.87),r(.05,.17),r(-.22,.22));
    }
    const fires=b.fires;
    if(fires.length){
      for(const s of [0,1]){
        const h={x:s?73:7,y:15};
        for(const f of fires)trail(h,f,1);
        const pads=Sim.pads(s);
        for(const pad of pads)if(pad.dock||pad.y===4||pad.y===24)trail(h,pad,.48);
      }
      for(let j=1;j<fires.length;j++)trail(fires[j-1],fires[j],.7);
    }
    for(let i=0;i<5100;i++){
      const x=r(0,80),y=r(0,29.7),k=r(.03,.16);
      if(i%4===0&&y<25.6){
        line('#303f33a3',.036,x-k,y-k,x,y,x+.45*k,y-k*1.42);
        line('#aca6719c',.029,x+.035,y,x+.85*k,y-k*.96);
      }else oval(pick(['#bcad8990','#dac3985a','#21322e74','#30342e56']),x,y,k,k*.54,r(-.52,.52));
    }
    c.save();c.resetTransform();mottling(res);c.restore();
    for(let i=0;i<49;i++){
      const x=r(0,80),y=r(25.6,29.86),a=r(-.9,.9),dx=r(.25,.81)*cos(a),dy=r(.15,.4)*sin(a);
      line('#443630',.1,x,y,x+dx,y+dy);line('#bfa379',.04,x,y-.05,x+dx,y+dy-.04);
      stone(x-.14,y,r(.15,.49));
    }
    // Broken shelves of basalt and wind-bent pines frame the playable surface.
    for(let j=0;j<117;j++)stone(j*.71,.6+.46*sin(.34*j),r(.9,2.26));
    const trees=[];
    for(let i=0;i<216;i++){
      const x=r(0,80),y=r(.1,2.16)+.77*sin(x*.52);
      trees.push([x,y,r(.48,1.14)]);
    }
    for(const s of [0,1]){
      for(let i=0;i<54;i++)trees.push([Math.abs(s*80-r(0,2.6)),r(0,24.7),r(.57,1.3)]);
      for(let i=0;i<18;i++)stone(Math.abs(s*80-r(0,1.7)),r(22,28),r(.65,1.53));
      wreck(s?75.3:4.5,26.8,.89,s?-.27:.19);
    }
    for(const rock of Sim.rocks(b.map)){
      const {x,y,r:q}=rock,wet=y>=30;
      if(wet){
        oval('#152d3bc2',x+.22,y+.27,q*1.46,q*.87);
        strokeOval('#c5eee19e',.105,x,y,q*1.19,q*.77);
      }else oval('#24342e7d',x+.23,y+.12,q*1.29,q*.77);
      for(let j=0;j<11;j++){
        const a=TAU*j/11;stone(x+q*.77*cos(a),y+q*.62*sin(a),q*r(.28,.82),wet);
      }
      stone(x,y,q*1.58,wet);
      if(!wet)for(let j=0;j<5;j++)trees.push([x+r(-.85,.85)*q,y+r(-.6,.45)*q,r(.51,.96)]);
    }
    for(let i=0;i<56;i++){
      const x=r(3,77),y=r(1.5,25.7);
      if(fires.some(f=>Math.hypot(f.x-x,f.y-y)<3))continue;
      for(let u=0;u<20;u++){
        const a=x+r(-1.35,1.35),b=y+r(-.55,.55),l=r(.13,.34);
        oval('#19262442',a,b,.17,.065);
        line('#293d32b5',.048,a-l*.38,b-l*.6,a,b,a+.09,b-l);
        line('#9b986e',.04,a,b,a+l*.6,b-l*.63);
      }
    }
    trees.sort((a,b)=>a[1]-b[1]);for(const t of trees)spruce(...t);
    for(const f of fires){
      oval('#36291f65',f.x,f.y,2.13,1.43);oval('#bc9f746e',f.x,f.y,1.93,1.32);
      for(let j=0;j<20;j++){
        const a=TAU*j/20;stone(f.x+1.92*cos(a),f.y+1.34*sin(a),r(.14,.41));
      }
    }
  }
  function pennant(x,y,p,s,t){
    here(x,y,s);
    line('#2b2822',.1,0,.33,0,-1.33);line('#b59061',.038,-.025,.29,-.025,-1.32);
    const v=sin(t*4+x)*.1;
    poly(p.main,[0,-1.25,.55,-1.19+v,1,-1.3,.74,-1.01+v,1.09,-.85,.65,-.79+v,0,-.7],ink,.055);
    line(p.light,.045,.04,-1.23,.51,-1.17+v,.89,-1.24);oval(brass,0,-1.36,.075,.075);
    poly(bone,[.21,-1.15,.36,-.98,.22,-.82,.105,-.98]);end();
  }
  function barrel(x,y,s){
    here(x,y,s);
    oval('#241e1b88',.06,.03,.27,.098);
    poly('#845433',[-.18,-.41,.18,-.41,.22,-.23,.18,0,-.17,0,-.22,-.2],ink,.04);
    for(const v of [-.3,-.12])line('#303238',.052,-.19,v,0,v+.034,.21,v);
    oval('#c7a56d',0,-.41,.19,.063);end();
  }
  function pier(x,y,s,l){
    here(x,y,s);
    for(let i=0;i<l;i++){
      const k=i*.2;
      poly(['#967652','#b5986b','#997f61'][i%3],[-1.5,k,1.5,k,1.48,k+.2,-1.52,k+.19],'#49352b',.032);
      if(i%3===1)for(let z of [-1.33,1.29]){
        line(ink,.16,z,k+.27,z,k-.27);oval('#b99f79',z,k-.27,.081,.044);
      }
    }
    end();
  }
  // Gabled plank houses. Y is the foot of the doorway.
  function hut(x,y,s,p,tall=0){
    here(x,y,s);
    const h=1+tall;
    poly('#51382c',[-1,-h,.37,-h,1,-h-.31,1,-.28,.37,0,-1,0],ink,.08);
    rect('#9e7650',-.96,-h,1.3,h-.03);
    for(let i=1;i<h*6;i++)line('#70492fd4',.034,-.96,-.16*i,.37,-.16*i);
    for(let a of [-.93,.3,.93])line('#362d29',.112,a,-h+.05,a,a>.32?-.28:0);
    rect('#292322',-.54,-.7,.44,.7);
    for(let a of [-.51,-.36,-.21])line('#674532',.079,a,-.63,a,-.04);
    line('#ccab75',.053,-.55,-.56,-.1,-.14);
    rect('#4d3526',.02,-.67,.22,.29);rect('#ffdc8b',.06,-.59,.14,.17);
    line(brass,.037,.51,-.78,.73,-.91);line('#f39c4a',.086,.53,-.71,.74,-.83);
    // Oriented shingle courses.
    poly('#604d3d',[-.32,-h-.93,1.16,-h-.37,.29,-h+.04],ink,.085);
    poly(p.dark,[-1.27,-h+.09,-.51,-h-.97,.94,-h-1.02,1.26,-h-.29,.87,-h-.48,.43,-h+.08],ink,.088);
    poly(p.main,[-1.27,-h+.03,-.51,-h-.97,.94,-h-1.02,.43,-h+.02],ink,.05);
    for(let i=0;i<5;i++){
      const j=.18*i;
      line('#0c222770',.047,-1.17+.71*j,-h-.09-j,.44+.51*j,-h-.1-j);
      line('#e4e4c73d',.028,-1.12+.71*j,-h-.13-j,.45+.51*j,-h-.14-j);
    }
    for(const a of [-1.2,-.39,.42])line('#373431',.079,a,-h+.04,a+.68-(a+1.2)*.093,-h-.96);
    line('#c19b63',.067,-1.25,-h+.05,.45,-h+.05,1.02,-h-.99,1.27,-h-.29);
    line(p.light,.078,-.57,-h-.99,.99,-h-1.025);
    end();
  }
  function house(k,p,age){
    oval('#0b1b1e76',.24,.12,k==='Lodge'||k==='Watch'?1.22:1.82,.56,.05);
    if(k==='Dock'){
      pier(0,-1,1.07,13);hut(-.59,.24,.71,p);
      line('#362617',.18,.77,.21,.77,-1.87,1.88,-1.2);
      line('#e5ba76',.063,.78,-1.87,1.88,-1.2);
      line('#27211d',.045,.73,-.46,1.56,-1.41,1.55,-.33);
      barrel(1.55,.01,.94);barrel(-.72,1.03,1.24);return;
    }
    if(k==='Watch'){
      for(const a of [-.61,.59]){
        line('#291e19',.19,a,.29,a*.63,-1.42);
        line('#a17c56',.088,a-.04,.29,a*.63,-1.42);line('#6e513b',.129,a,.19,-a*.83,-1.09);
      }
      hut(0,-.93,.74,p,-.07);pier(0,-1.31,.7,3);return;
    }
    if(k==='Hall'){
      const scale=age>=2?1.08:1;
      here(0,0,scale);
      if(age>0){
        for(let i=0;i<7;i++){
          const a=i*.44-1.5;
          poly('#84897b',[a,.11,a+.14,-.28,a+.48,-.26,a+.47,.16,a+.18,.23],ink,.04);
        }
      }
      hut(.73,-.32,.83,p,.32);hut(-.48,.25,1.04,p,.15);
      if(age>=2){
        line('#37312c',.1,-1.78,.28,-1.78,-1.49);
        line('#cc9c59',.072,-1.78,-1.49,-1.16,-1.94);
        poly(p.main,[-1.77,-1.46,-1.44,-1.67,-1.47,-.42,-1.78,-.21],ink);
      }
      if(age>=3)poly(bone,[.5,-2.17,.54,-3.39,1.39,-2.31],ink);
      barrel(.71,.45,1.21);barrel(1.13,.38,.95);end();return;
    }
    if(k==='Lodge'){hut(-.06,.22,.88,p);barrel(.85,.29,.94);return;}
    if(k==='Forge'){
      poly('#5c6261',[.2,.03,.25,-1.37,.58,-1.66,.58,-2.56,1.1,-2.56,1.11,-1.62,1.54,-1.05,1.57,.2],ink,.091);
      for(let i=0;i<4;i++)line('#333a39',.046,.58,-2.4+.19*i,1.12,-2.4+.19*i);
      rect('#a2a99c',.44,-2.63,.81,.22);rect(ink,.83,-.83,.51,.97);rect('#fa8a35',.87,-.52,.4,.63);
      hut(-.55,.28,.8,p);barrel(.12,.44,.8);return;
    }
    hut(-.51,-.07,.83,p);
    for(let i=-5;i<=5;i++){
      const x=i*.28;
      poly('#986743',[x,.37,x+.1,-.27,x+.19,-.41,x+.26,.36],ink,.035);
    }
    line('#52342a',.11,-1.4,.16,1.66,.16);
    if(k==='Range'){
      line('#32261c',.16,.9,.2,.9,-.97);
      for(const [i,col] of [ink,bone,p.main,bone,'#ad3d27'].entries()){
        const a=.61-i*.12;oval(col,.94,-.97,a,a);
      }
      line('#231c1b',.064,.91,-1.02,1.72,-1.6);
    }else{
      for(const s of [1,-1]){
        line('#281e17',.13,.91-s*.48,-1.85,.91+s*.53,.06);
        poly('#c7d5cd',[.91-s*.58,-2.18,.91-s*.27,-1.69,.91-s*.52,-1.59],ink);
      }
      oval(ink,.92,-.7,.56,.56);oval(brass,.92,-.7,.5,.5);oval(p.main,.92,-.7,.42,.42);oval(brass,.92,-.7,.13,.13);
    }
  }
  function ship(k,p,layer='full'){
    const big=k==='Bombard', small=k==='Skiff';here(0,0,small?.8:big?1.15:1);
    if(layer!=='sails'){
    oval('#0c2536b8',.04,.18,1.48,.45);
    line('#b5ded5ae',.08,-1.48,.01,-.75,.52,.4,.49,1.38,-.13);
    poly('#734633',[-1.3,-.47,-.63,-.18,.56,-.22,1.41,-.7,1.11,.03,.63,.34,-.79,.35,-1.14,.05],ink,.1);
    poly('#a46941',[-1.23,-.41,-.67,-.26,.53,-.25,1.32,-.58,.95,-.19,-.58,-.02]);
    line('#442c20',.046,-1.06,.05,-.71,.25,.61,.22,1.08,-.06);
    line('#d6ac6c',.06,-1.17,-.12,-.72,.11,.53,.1,1.23,-.35);
    for(const x of [-.74,-.43,.23,.56])line('#58402b',.052,x,-.18,x+.05,.24);
    }
    if(layer!=='hull'){
    line('#272425',.102,-.17,-.19,-.17,-2.16);
    line('#d6c5a5',.035,-1.15,-.45,-.17,-2,1.26,-.6);
    if(!small)poly(p.main,[-.25,-2.2,-1.04,-.68,-.33,-.53],ink,.082);
    if(small){
      poly(p.main,[-.16,-2.15,1.16,-.72,-.18,-.51],ink,.092);
      poly(p.light,[-.11,-1.85,.1,-1.62,.2,-.64,-.12,-.58]);
    }else{
      poly(bone,[-.12,-2.11,.71,-1.75,1,-.75,.34,-.57,-.16,-.7,.03,-1.39],ink,.07);
      poly(p.main,[-.03,-1.71,.76,-1.54,.86,-1.16,-.035,-1.29]);
      poly(p.dark,[.02,-1.12,.94,-.98,.99,-.72,.33,-.61,-.13,-.73]);
      line('#b9906e9a',.029,.24,-1.91,.43,-1.26,.51,-.66);
      line('#fff9dd99',.041,.71,-1.74,.97,-.78);
    }
    line(brass,.045,-.14,-2.33,-.14,-2.02);
    poly(p.main,[-.16,-2.28,-.7,-2.36,-.17,-2.09],ink,.03);
    }
    if(big&&layer!=='sails'){
      for(let i=0;i<3;i++)oval(ink,-.55+i*.43,0,.12,.118);
      line(ink,.24,.58,-.43,1.44,-.82);line('#a68654',.06,.53,-.53,1.48,-.93);
    }else if(!big&&layer==='full'){
      for(let x of [-.61,-.25,.1,.49])line(brass,.077,x,-.1,x-.39,.51);
    }
    end();
  }
  function siege(k,p){
    oval('#151819a3',.12,.17,1.03,.34);
    line(ink,.44,-.81,-.22,.85,-.22);line('#976d47',.25,-.81,-.27,.85,-.27);
    if(k==='Ram'){
      line(ink,.38,-.65,-.52,1.21,-.52);
      line('#c29459',.22,-.65,-.52,1.21,-.52);rect('#8c9893',1,-.76,.3,.46);
      poly(p.main,[-1.08,-.68,-.56,-1.38,.64,-1.38,.98,-.69],ink,.09);
      for(let x of [-.85,-.27,.27,.73])line(brass,.061,x,-.72,.65*x,-1.35);
    }else{
      line(ink,.23,-.46,-.26,.29,-1.28,.67,-.3);line('#d2ae74',.11,-.47,-.26,.3,-1.28,.67,-.3);
      line(ink,.22,-.9,-.46,.73,-1.88);line('#8f6036',.11,-.9,-.46,.73,-1.88);
      oval(ink,.77,-1.92,.31,.28);oval('#848582',.73,-2.03,.21,.18);
      poly(p.main,[-.45,-.24,.24,-1.23,.68,-.22],ink,.04);
    }
    for(const x of [-.54,.57]){
      oval(ink,x,-.07,.34,.34);oval('#b89663',x,-.07,.25,.25);oval('#473221',x,-.07,.15,.15);
    }
  }
  function person(k,p,layer='full'){
    if(k==='Boar'){
      oval('#191c1ab8',.08,.12,.82,.24);
      for(let a of [-.41,.38])line('#231a18',.16,a,.08,a-.02,-.43);
      poly('#603929',[-.76,-.37,-.61,-.85,-.23,-1.16,.36,-1.1,.78,-.69,.84,-.31,.4,-.26,-.2,-.18],ink,.088);
      poly('#9b7659',[-.75,-.46,-.6,-.85,-.23,-1.12,.32,-1.07,-.13,-.88]);
      poly('#412419',[.22,-.94,.28,-1.32,.53,-1.02]);oval('#ffb35e',.56,-.72,.066,.066);
      line(bone,.085,.67,-.36,.82,-.43,.91,-.62);return;
    }
    if(k==='Ram'||k==='Sling')return siege(k,p);
    if(k==='Skiff'||k==='Cutter'||k==='Bombard')return ship(k,p,layer);
    const shield=k==='Guard', miss=k==='Bow'||k==='Bolt', hood=k==='Bow'||k==='Runner'||k==='Worker', axe=k==='Axe';
    here(0,0,layer==='full'?(k==='Runner'?.91:shield||axe?1.12:1):1);
    if(layer==='full'){
    oval('#0e1617bd',.04,.086,.66,.22);
    for(const a of [-.2,.2]){
      line(ink,.234,a*.57,-.53,a,.015,a+.11,.025);line('#6f4834',.113,a*.6,-.53,a,-.14);
    }
    }
    if(layer!=='arm'){
    poly(p.dark,[-.33,-1.15,-.66,-.21,-.05,-.31,.22,-1.05],ink,.09);
    poly(p.main,[-.38,-1,-.16,-1.24,.26,-1.16,.43,-.93,.26,-.64,.39,-.26,-.39,-.31,-.24,-.66],ink,.086);
    line(p.light,.109,-.36,-.99,-.19,-1.12,.13,-1.13);
    line('#65432a',.124,-.22,-.72,.26,-.7);line(brass,.077,-.17,-.69,-.03,-.7);
    line(p.dark,.045,-.28,-.53,.09,-.44,.31,-.5);
    line('#c9a56c',.055,-.21,-1.11,.18,-.73);
    if(!hood)poly('#98aaa4',[-.39,-1.05,-.22,-1.18,-.04,-1.1,-.11,-.92,-.4,-.91],ink,.04);
    }
    if(layer!=='body'){
    line(ink,.194,.24,-.96,.55,-.68);oval('#d7a275',.53,-.71,.123,.126);
    if(!miss){
      const y=k==='Pike'?-2.46:axe?-1.9:-1.49;
      line(ink,.125,.37,-.2,.72,y+.13);line('#c68951',.057,.37,-.2,.72,y+.13);
      if(axe){
        poly('#b5bab0',[.37,-1.81,.78,-1.88,1.16,-2.14,1.27,-1.92,1.28,-1.37,1.11,-1.26,.76,-1.51,.38,-1.58],ink,.07);
        line('#fff9dd',.066,1.17,-1.99,1.22,-1.63,1.14,-1.36);
      }
      else poly('#e3e5ce',[.66,y+.52,.58,y+.26,.84,y-.25,.86,y+.28],ink,.052);
    }else{
      const bow=k==='Bow';
      line('#dbc19a',.043,.46,bow?-1.54:-1.23,.27,-.86,.5,bow?-.07:-.48);
      line(ink,.146,.43,bow?-1.54:-1.22,.68,-1.14,.77,-.82,.68,-.55,.5,bow?-.07:-.43);
      line(bow?brass:'#c5d3c7',.072,.43,bow?-1.54:-1.22,.68,-1.14,.77,-.82,.68,-.55,.5,bow?-.07:-.43);
      line(ink,k==='Bolt'?.183:.078,k==='Bolt'?-.44:.19,-.79,1.01,-.87);
      line(bone,.059,.24,-.82,.98,-.87);
      if(k==='Bolt'){
        poly('#945e33',[-.68,-.86,.68,-.94,.75,-.71,-.65,-.57],ink,.055);
        line('#fae5bd',.071,-.5,-.82,1.11,-.89);
      }
    }
    }
    if(layer!=='arm'){
    if(shield||k==='Runner'){
      const a=shield?.496:.31;
      oval('#17232a',-.35,-.72,a+.07,a+.093);
      oval(brass,-.35,-.72,a,a+.025);oval(p.main,-.35,-.72,a*.8,a*.85);
      line(p.light,.05,-.35,-.72-a*.83,-.35,-.72+a*.83);
      oval(brass,-.35,-.72,.114,.114);
    }
    oval(ink,-.01,-1.37,.38,.405);
    oval(hood?p.dark:'#8a9c98',-.02,-1.4,.316,.317);
    poly(hood?p.main:'#bdc8bf',[-.32,-1.32,-.27,-1.58,-.12,-1.72,.12,-1.68,.27,-1.48,-.05,-1.55]);
    oval('#342725',.092,-1.34,.223,.184);
    line('#e9b085',.094,.08,-1.33,.255,-1.35);
    line(hood?p.light:bone,.074,-.25,-1.47,.32,-1.5);
    if(!hood)line('#aabfbf',.073,.15,-1.62,.18,-1.32);
    if(shield)line(p.trim,.094,-.19,-1.71,-.045,-1.88,.15,-1.82);
    }
    end();
  }
  const atlas=new Map();
  function imageFor(e,age,layer='full'){
    const building=!!Sim.buildings[e.k], key=e.k+team(e.s).main+(e.k==='Hall'?age:0)+layer;
    if(!atlas.has(key)){
      const p=team(e.s);
      const img=cache(5,5,building?40:30,()=>{
        here(2.5,3.5);
        if(building)house(e.k,p,age);else person(e.k,p,layer);
        end();
      });
      atlas.set(key,img);
    }
    return atlas.get(key);
  }
  function smoke(x,y,t,dark){
    for(let i=0;i<7;i++){
      const a=(i/7+t*.38)%1;
      const col=dark?'rgba(20,26,28,'+(1-a)*.45+')':'rgba(218,223,208,'+(1-a)*.24+')';
      oval(col,x+.94*a+.13*sin(9*a+t),y-a*1.64,.065+.22*a,.086+.19*a);
    }
  }
  function flame(x,y,t,s){
    here(x,y,s);
    lamp(0,-.35,1.91,'#ffad5292');
    for(let i=-1;i<2;i++){
      const v=.26*i,l=sin(t*11+i)*.17;
      poly('#ec7432',[v-.28,0,v+l,-.89+l,v+.13,-.46,v+.27,-.73+l,v+.2,0]);
      poly('#fff2a2',[v-.19,0,v-l,-.51+l,v+.12,0]);
    }
    end();
  }
  function fire(f,t,low,high){
    const p=team(f.s),owner=f.s>=0;
    here(f.x,f.y);
    c.save();
    if(f.k==='Shoal'){c.beginPath();c.rect(-2.5,-2,5,4);c.clip();}
    c.setLineDash([.26,.19]);
    strokeOval(p.light+'9c',.072,0,0,2.5,2.5);
    c.restore();
    if(f.k==='Shoal'&&high){
      strokeOval('#d7eae997',.09,0,.24,1.5,.82);
      pier(0,-.38,.74,6);
    }
    oval(p.dark+'77',0,0,2,1.38);
    strokeOval('#1b2022cf',.32,0,0,2.02,1.45);
    strokeOval(f.contested?'#fed086':p.trim,.125,0,0,2.02,1.45);
    if(f.contested)strokeOval('#ffe9b0a6',.128,0,0,2.28+.1*sin(t*5),1.65+.05*sin(t*5));
    if(f.progress>0&&f.claim>=0)strokeOval(team(f.claim).light,.21,0,0,2.32,1.68,f.progress/60);
    oval('#201b19cc',0,.05,.81,.45);
    for(let i=0;i<5;i++){
      line('#392c27',.19,-.61+i*.28,.27,.42-i*.23,-.62);
      line('#af8560',.054,-.65+i*.28,.24,.35-i*.23,-.62);
    }
    pennant(-.69,-.54,p,1.27,t);
    if(!low)smoke(0,-.54,t,false);
    flame(0,-.19,t,owner?1.13:.65);
    end();
  }
  function meter(y,v,w,col){
    rect(ink,-w/2-.066,y-.052,w+.132,.217);
    rect(col,-w/2,y,w*Math.max(0,Math.min(1,v)),.112);
  }
  // Work crews are ambient figures. Their route density follows assignments.
  // They have no individual game state, collision body or selection outline.
  function crews(h,workers,t,low){
    if(!workers)return;
    here(h.x,h.y);
    if(h.s===1)c.scale(-1,1);
    const goals=[[-2.73,2.48],[-3.05,-1.98],[2.62,2.76],[2.48,-2.62]];
    for(let i=0;i<4;i++){
      const count=workers[i];if(!count)continue;
      const [x,y]=goals[i];
      here(x,y);
      oval('#14211e75',.12,.06,.91,.23);
      if(!i){
        for(const a of [-.62,.61])line('#46372a',.109,a,.06,a,-1.04);
        line('#c19c6a',.082,-.76,-.96,.71,-.96);
        for(let k=-1;k<=1;k++){
          const a=k*.34;
          line('#bfad88',.026,a,-.96,a,-.71);
          poly('#a8bebe',[a,-.72,a+.13,-.54,a,-.33,a+.08,-.21,a-.11,-.24,a-.034,-.34,a-.12,-.57],ink,.037);
        }
        barrel(.77,.12,.86);
      }else if(i===1){
        for(let j=0;j<3;j++){
          const a=-.5+j*.24,b=j===1?-.42:-.15;
          line('#473121',.33,a,b,a+.75,b-.36);oval('#bc9567',a,b,.155,.135);
        }
      }else{
        for(let j=-1;j<=1;j++){
          const a=j*.39,b=j?0:-.33;
          poly(i===2?'#989b8d':'#9f6651',[a-.26,b,a-.17,b-.34,a+.12,b-.39,a+.27,b],ink,.05);
        }
      }
      end();
      if(low)continue;
      for(let j=0;j<Math.min(3,count);j++){
        const q=(t*.17+j/3+i*.13)%1,travel=.5-.5*cos(q*TAU);
        const px=(x*.77)*travel-1.06*(1-travel)+(j-1)*.24;
        const py=(y*.81)*travel+.82*(1-travel)+(j-1)*.16;
        here(px,py+.039*sin(t*10+j));
        oval('#172324ab',0,0,.25,.085);
        line('#3e2b20',.22,0,-.32,0,-.05);
        line(team(h.s).main,.26,0,-.37,0,-.22);
        oval('#d4a26d',0,-.5,.126,.14);oval('#574437',0,-.61,.16,.072);
        if(q>.5)oval(i<2?'#c39962':'#aaa99b',-.124,-.34,.144,.132);
        end();
      }
    }
    end();
  }
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const ease=q=>q*q*(3-2*q);
  const drawLayer=(e,layer)=>c.drawImage(imageFor(e,0,layer),-2.5,-3.5,5,5);
  function armedCrew(e,t,step,speed,attack){
    const type=e.k,ranged=type==='Bow'||type==='Bolt';
    const scale=type==='Runner'?.91:type==='Guard'||type==='Axe'?1.12:1;
    const sway=sin(step)*speed,bounce=Math.abs(sway)*.072;
    const breath=.014*sin(t*2.5+e.id);
    here(0,0,scale);
    oval('#0e161795',.04,.086,.64,.19);
    // Opposed feet plant and recover separately. Lift the swing foot only.
    for(const sign of [-1,1]){
      const stride=sign*.28*sway,lift=speed*Math.max(0,sign*cos(step))*.16;
      const x=sign*.17+stride,y=.02-lift,knee=.03+sign*.11+stride*.56+.64*lift;
      line(ink,.211,sign*.11,-.5-bounce,knee,-.25-lift*.5,x,y,x+.09,y);
      line(sign===1?'#a26c44':'#704328',.082,sign*.1,-.48-bounce,knee,-.25-lift*.5,x,y-.105);
    }
    here(.06*speed+.13*attack,breath-bounce,1,.022*sway+.045*attack);
    drawLayer(e,'body');
    const tilt=ranged?-.21:type==='Axe'?1.04:type==='Pike'?1.24:.97;
    // Pivot the weapon at the grip so its weight follows the torso.
    here(.49+.1*attack,-.78+.028*sway,1,tilt*attack-.105*sway);
    c.translate(-.49,.78);drawLayer(e,'arm');end();
    end();end();
  }
  function sailing(e,t,speed,attack,storm){
    const z=e.k==='Skiff'?.8:e.k==='Bombard'?1.15:1;
    const wind=storm?1.7:1,q=t*2.24*wind+e.id*1.79;
    if(speed>.05){
      here(0,.11);c.globalAlpha*=speed;
      for(const side of [-1,1]){
        const len=2.16+.29*sin(q*1.38+side);
        line('#84c9cda3',.106,-.13,0,-1.1,side*.39,-len,side*.61);
        line('#e9f9e8c4',.052,.12,0,-1.09,side*.3,-1.87,side*.46);
        for(let i=0;i<3;i++){
          const a=(t*1.18+i/3)%1;
          oval('#c5eee382',-1.21-a*1.84,side*(.28+.48*a),.112*(1-a),.057*(1-a));
        }
      }
      end();
    }
    const roll=.046*sin(q*.86)*wind+.032*speed*sin(q*1.5);
    here(-.085*attack,.061*wind*sin(q)+.033*cos(q*.63),1,roll);
    drawLayer(e,'hull');
    here(-.15,-.28,1,.032*sin(q*.83+.63)*wind);
    c.translate(.15,.28);drawLayer(e,'sails');end();
    if(e.k!=='Bombard'){
      const oar=sin(t*5.6+e.id)*speed;
      for(let i=0;i<4;i++){
        const x=(-.66+.33*i)*z,tip=x+(-.37+.32*oar)*z,y=(.48-.12*Math.abs(oar))*z;
        line('#e8b36e',.076,x,-.09*z,tip,y);
        line('#67442c',.095,tip,y,tip-.067,y+.074);
      }
    }
    end();
  }
  function machine(e,t,step,speed,attack){
    const beast=e.k==='Boar',push=beast?.18:e.k==='Ram'?.31:-.06;
    here(attack*push,-Math.abs(sin(step))*speed*(beast?.12:.041),1,beast?.11*attack:.03*speed*sin(step));
    drawLayer(e,'full');
    if(!beast)for(const x of [-.54,.57]){
      const a=step*.47;
      line('#a68355',.052,x-.14*cos(a),-.07-.14*sin(a),x+.14*cos(a),-.07+.14*sin(a));
    }
    if(beast&&speed>.15)for(const x of [-.39,.42]){
      line('#241b19',.125,x,-.22,x+Math.sign(x)*.22*sin(step),.07);
    }
    end();
  }
  function actor(b,e,t,selected,low,ghost=false){
    const building=!!Sim.buildings[e.k],water=Sim.units[e.k]?.class==='Ship';
    const p=team(e.s),big=building||water;
    const face=e.facing||(e.tx>e.x+.05?1:e.tx<e.x-.05?-1:e.s===1?-1:1);
    const age=b.p[e.s]?.age||0;
    here(e.x,e.y);
    if(selected){
      const rad=building?2.06:water?1.59:.94;
      oval(p.main+'76',0,.04,rad,rad*.56);
      strokeOval(ink,.22,0,.03,rad,rad*.56);
      strokeOval('#fff3ba',.115,0,.03,rad,rad*.56);
    }else if(!building&&!ghost){
      if(e.s!==viewer&&e.s!==2){
        const radius=water?1.29:.78;
        poly(null,[-radius,0,0,-.49*radius,radius,0,0,.49*radius],p.trim,.102);
      }else strokeOval(p.trim,.095,0,.03,water?1.07:.63,water?.49:.293);
    }
    if(ghost)c.globalAlpha=.43;
    if(building){
      if(e.left)c.globalAlpha=.47;
      c.drawImage(imageFor(e,age),-2.5,-3.5,5,5);
      if(e.left){
        c.globalAlpha=1;
        for(const a of [-1.18,1.18]){
          line(ink,.141,a,.25,a,-1.61);line('#b79561',.081,a,.25,a,-1.61);
          line('#624831',.109,a,-.11,-a,-1.33);
        }
        line(brass,.076,-1.37,-1.31,1.37,-1.31);
      }else if(!ghost){
        if(e.k==='Hall'||e.k==='Watch')pennant(e.k==='Hall'?-.93:.18,e.k==='Hall'?-1.84:-2.24,p,e.k==='Hall'?1.14:.86,t);
        if(!low&&(e.k==='Hall'||e.k==='Forge'))smoke(.84,e.k==='Hall'?-2.13:-2.63,t+e.s,true);
        if(e.k==='Forge')flame(1,.01,t,.52);
        if(e.hp<.4*e.max){flame(-.44,-.21,t,.7);if(!low)smoke(-.5,-.81,t,true);}
        if(Sim.night(b.t))lamp(.16,-.23,2.7,'#ffbd699c');
      }
    }else{
      c.save();c.scale(face,1);
      if(low||e.speed==null)drawLayer(e,'full');
      else if(water)sailing(e,t,e.speed,e.attack,Sim.storm(b.t));
      else if(e.k==='Boar'||e.k==='Ram'||e.k==='Sling')machine(e,t,e.step,e.speed,e.attack);
      else armedCrew(e,t,e.step,e.speed,e.attack);
      c.restore();
    }
    if(!ghost){
      if(selected||e.hp<e.max&&!e.left)meter(.44,e.hp/e.max,big?2.1:1.32,e.hp/e.max<.28?'#fb966d':p.trim);
      const work=e.left?e:e.queue?.[0];
      if(work&&work.total)meter(.69,1-work.left/work.total,2.14,brass);
      if(e.demolish)meter(.69,e.demolish/50,2.14,'#ff8d71');
    }
    end();
  }
  function openPads(b,side,k,t){
    for(const pad of Sim.pads(side)){
      if(pad.dock!==(k==='Dock')||b.buildings.some(e=>e.x===pad.x&&e.y===pad.y))continue;
      here(pad.x,pad.y);
      const a=1.68+.055*sin(t*4);
      poly('#133b3bc9',[-a,-.92,a,-.92,a,.92,-a,.92],ink,.2);
      c.setLineDash([.31,.17]);
      poly(null,[-a,-.92,a,-.92,a,.92,-a,.92],'#fbda8e',.099);
      c.setLineDash([]);
      line('#ffde9c',.17,-.39,0,.39,0);line('#ffde9c',.17,0,-.39,0,.39);end();
    }
  }
  function interval(b,e){
    const d=Sim.units[e.k]||Sim.buildings[e.k];
    const fast=(e.upgrades||b.p[e.s]?.tech||[]).includes('Rapid Winch')&&(e.k==='Sling'||e.k==='Bombard');
    return d?Math.ceil(10*d.interval*(fast?.85:1)-1e-9):15;
  }
  function swing(b,e,phase){
    if(e.wind){
      const q=(2-e.wind+phase)*.5;
      return q<.44?-.35*ease(q/.44):1.35*ease((q-.44)/.56)-.35;
    }
    if(e.cd)return 1-ease(clamp01((interval(b,e)-e.cd+phase)/2.45));
    return 0;
  }
  function attackFX(b,e,z,phase,low){
    if(!z||(!e.cd&&!e.wind))return;
    const d=Sim.units[e.k]||Sim.buildings[e.k];
    const travel=e.wind?2-e.wind+phase:2+interval(b,e)-e.cd+phase;
    if(travel<0||travel>3)return;
    const dx=z.x-e.x,dy=z.y-e.y,dir=dx<0?-1:1;
    const heavy=e.k==='Sling'||e.k==='Bombard';
    const y=e.y-(e.k==='Watch'?1.97:e.k==='Sling'?1.82:.81);
    const impactY=z.y-(Sim.buildings[z.k]?1.01:.72);
    const q=clamp01(travel*.5);
    if(low){line(team(e.s).light+'bf',.071,e.x,y,z.x,impactY);return;}
    if((d?.range||1)>2){
      const h=heavy?(e.k==='Sling'?1.86:.92):.36;
      const start=e.x+dir*(e.k==='Watch'?0:.44);
      const at=v=>[start+(z.x-start)*v,y+(impactY-y)*v-h*4*v*(1-v)];
      const [x,u]=at(q),[a,v]=at(Math.max(0,q-.21));
      if(q<1){
        line('#ffe4a37a',heavy?.14:.077,a,v,x,u);
        if(heavy){
          oval(ink,x,u,.193,.195);oval(e.k==='Bombard'?'#ffb65a':'#bfac89',x-.023,u-.04,.117,.115);
          for(let i=1;i<=3;i++){
            const [cx,cy]=at(Math.max(0,q-i*.115));oval('#d9d4bf63',cx,cy,.127,.12);
          }
        }else{
          here(x,u,1,Math.atan2(u-v,x-a));
          line('#ffe099',.071,-.49,0,.08,0);poly('#fff9de',[.16,0,-.076,-.099,-.076,.099]);
          line(team(e.s).light,.074,-.59,-.065,-.39,0,-.59,.065);end();
        }
      }
      if(e.k==='Bombard'&&q<.59)lamp(start+.61*dir,y,1.25,'#ffb055de');
    }else if(travel>1.13&&travel<2.55&&e.k!=='Boar'){
      const mid=Math.atan2(dy,dx),len=Math.min(1.3,.69*Math.hypot(dx,dy));
      const v=mid-.61+1.1*clamp01((travel-1.13)/1.24);
      c.beginPath();c.arc(e.x,y,len,v-.73,v+.41);
      c.strokeStyle='#ffedbace';c.lineWidth=.089;c.stroke();
    }
  }
  // Account for actual observed losses only. Disappearing into fog is not a kill.
  let lastActors=new Map(),lastKills={},events=[],lastFires=[],frameAt=0;
  function record(b,side,now,reset){
    if(reset){events.length=0;lastActors.clear();lastFires=[];lastKills={};}
    if(!reset&&b.t===sampleTick)return;
    frameAt=now;
    const present=new Map(),targets=new Set();
    for(const e of [...b.units,...b.buildings]){
      const a=lastActors.get(e.id);
      present.set(e.id,{x:e.x,y:e.y,s:e.s,k:e.k,hp:e.hp,id:e.id,wind:e.wind,focus:e.focus});
      if(a&&e.hp<a.hp)events.push({kind:'hit',x:e.x,y:e.y,s:e.s,k:e.k,id:e.id,heavy:a.hp-e.hp>32,at:now});
    }
    const kills=b.p[side]?.stats?.kills||{},spent={};
    for(const previous of lastActors.values())if(previous.wind)targets.add(previous.focus);
    for(const e of lastActors.values())if(!present.has(e.id)){
      const owned=e.s===side;
      if(!owned){
        if(!targets.has(e.id)||(kills[e.k]||0)-(lastKills[e.k]||0)<=(spent[e.k]||0))continue;
        spent[e.k]=(spent[e.k]||0)+1;
      }
      events.push({...e,kind:'fall',at:now});
    }
    for(let i=0;i<b.fires.length;i++){
      const f=b.fires[i];
      if(lastFires[i]!=null&&f.s>=0&&lastFires[i]!==f.s)events.push({kind:'take',x:f.x,y:f.y,s:f.s,at:now});
    }
    lastFires=b.fires.map(f=>f.s);lastKills={...kills};lastActors=present;
    if(events.length>64)events.splice(0,events.length-64);
  }
  function effects(now,low){
    if(low){events.length=0;return;}
    let head=0;
    for(const event of events){
      const {kind,x,y,k,s,id}=event,loss=kind==='fall',capture=kind==='take';
      const q=clamp01((now-event.at)/(loss?730:capture?770:290));
      if(q===1)continue;
      events[head++]=event;
      if(!visibleAt(x,y))continue;
      const water=Sim.units[k]?.class==='Ship',structure=!!Sim.buildings[k];
      here(x,y);c.globalAlpha*=1-q*q;
      if(capture){
        const radius=1.93+1.79*ease(q);strokeOval(team(s).light,.11,0,0,radius,radius*.74);
        for(let j=0;j<11;j++){
          const a=j*TAU/11;oval(team(s).light,cos(a)*(.61+q),sin(a)*.57-2.3*q,.052,.092);
        }
      }else if(loss){
        if(water){
          strokeOval('#defaf0',.097,0,0,1.15+q,.31+q*.45);
          c.save();c.beginPath();c.rect(-2.55,-3.15,5.1,3.36);c.clip();
          here(0,q*2.11,1,.49*q);drawLayer(event,'full');end();c.restore();
        }else if(structure){
          const fallen=1-ease(q)*.88;
          c.save();c.scale(1,fallen);drawLayer(event,'full');c.restore();
          for(let i=0;i<7;i++)oval('#d6b58683',cos(i*3.7)*(1+q),sin(i*9.3)*.31-q*.71,.26+q*.23,.21+q*.31);
        }else{
          const a=(id%2?1:-1)*1.47*ease(clamp01(q*1.89));
          here(.27*sin(a),0,1,a);drawLayer(event,'full');end();
        }
        for(let i=0;i<7;i++){
          const v=i*2.28+id*.76;
          const a=cos(v)*q*(structure?2.1:1.34),d=sin(v)*.35-4*q*(1-q)*(structure?1.88:.91);
          line(water?'#dff4df':i%2?'#9c7a51':'#e9bf74',.09,a,d,a+.18*sin(v+q*4),d-.18*cos(v+q*4));
        }
      }else{
        c.translate(0,structure?-1.13:-.68);
        const size=event.heavy?1.41:.89;
        if(q<.62)lamp(0,0,size*(1-q),'#ffcd68ed');
        for(let i=0;i<(event.heavy?9:6);i++){
          const a=i*2.399+id*.52,u=size*(.09+.66*q),v=u+.26*(1-q);
          line(i%2?'#ffffe6':'#ffbd62',.078,cos(a)*u,sin(a)*u,cos(a)*v,sin(a)*v);
        }
      }
      end();
    }
    events.length=head;
  }
  function surface(b,t,low){
    const high=Sim.high(b.t),y=high?26:30;
    if(bounds.y1<24)return;
    if(high){
      const grad=c.createLinearGradient(0,26,0,31.2);
      grad.addColorStop(0,'#82b6ae');grad.addColorStop(.26,'#478589ea');grad.addColorStop(1,'#39727b86');
      c.save();c.beginPath();for(let j=0;j<=480;j++)c.lineTo(j/6,26+edge(j/6));c.lineTo(80,31.3);c.lineTo(0,31.3);c.closePath();c.clip();
      rect(grad,0,25,80,6.34);c.restore();waveLine(y,.015,'#e0efdcbe',.21);
    }
    if(!low)waveLine(y,.33+.19*sin(t*1.63),'#cee3d77a',.083);
    for(let type=0;type<3;type++){
      c.beginPath();
      for(let i=type;i<(low?56:191);i+=3){
        const x=(i*12.367+.17*t)%80,j=i*8.27;
        const a=type?y+.56+(i*11.723)%(47-y):y+edge(x)+.26;
        if(!visibleAt(x,a))continue;
        const dx=.89+.49*sin(j+t*1.98),u=a+.09*sin(j+t*2);
        c.moveTo(x,u);c.lineTo(x+dx*.51,u-.05);c.lineTo(x+dx,u);
      }
      c.strokeStyle=type?'#accfcb64':'#e6f4e9c9';c.lineWidth=.058;c.stroke();
    }
    if(!low){
      for(const edgeTick of [1800,2700,3900,4800]){
        const q=(b.t-edgeTick)/17;if(q<0||q>=1)continue;
        c.save();c.globalAlpha*=1-q;
        waveLine(high?30-4*ease(q):26+4*ease(q),0,'#d4f2dbad',.37);c.restore();
      }
      for(let i=0;i<4;i++){
        const x=(11*t+i*2.6+7)%96-8;
        const y=40+2*sin(t*.75+i)+i*.43;
        if(visibleAt(x,y))gull(x,y,.043+i*.007,t+i,'#d2ddcd91');
      }
    }
  }
  let mask=null,maskKey='';
  function fog(b,side,actors){
    const key=[b.map,b.t,side,actors.length].join('/');
    if(!mask)mask=cache(80,48,9,()=>{});
    if(key!==maskKey){
      maskKey=key;
      const g=mask.getContext('2d');g.clearRect(0,0,80,48);
      g.save();g.fillStyle='#08192365';g.fillRect(0,0,80,48);g.globalCompositeOperation='destination-out';
      const blockers=Sim.rocks(b.map).filter(a=>!a.reef);
      for(const e of actors)if(e.s===side){
        const n=Sim.sight?Sim.sight(b,e):(Sim.units[e.k]||Sim.buildings[e.k])?.sight||7;
        g.save();
        // Clip each line-of-sight disc at the same rock tangents as the simulation.
        for(const rock of blockers){
          const x=rock.x-e.x,y=rock.y-e.y,d=Math.hypot(x,y);
          if(d>=n*1.05+rock.r||d<rock.r)continue;
          const dir=Math.atan2(y,x),theta=Math.asin(rock.r/d);
          const a=dir+theta,z=dir-theta,far=n*1.7;
          g.beginPath();g.rect(0,0,80,48);
          g.moveTo(e.x+far*cos(a),e.y+far*sin(a));
          g.arc(rock.x,rock.y,rock.r,a+Math.PI/2,z+3*Math.PI/2);
          g.lineTo(e.x+far*cos(z),e.y+far*sin(z));
          g.arc(e.x,e.y,far,z,a);g.closePath();g.clip('evenodd');
        }
        const l=g.createRadialGradient(e.x,e.y,n*.76,e.x,e.y,n*1.05);
        l.addColorStop(0,'black');l.addColorStop(1,'rgba(0,0,0,0)');
        g.fillStyle=l;g.fillRect(e.x-n*1.1,e.y-n*1.1,n*2.2,n*2.2);
        g.restore();
      }
      g.restore();
    }
    c.drawImage(mask,0,0,80,48);
  }
  function weather(t,low,storm){
    if(low)return;
    if(storm){
      c.beginPath();
      for(let i=0;i<440;i++){
        const x=((i*13.72-t*14)%80+80)%80,y=(i*21.323+t*30)%48;
        if(!visibleAt(x,y))continue;
        c.moveTo(x,y);c.lineTo(x-.39,y+.81);
      }
      c.strokeStyle='#dbf0f54a';c.lineWidth=.047;c.stroke();
    }
    for(let i=0;i<16;i++){
      const x=(i*31.43+t*.71)%104-12,y=2+(i*8.53)%44;
      here(x,y);c.scale(1,.22);
      lamp(0,0,10,storm?'#bdcbd740':'#d9dfcd22');end();
    }
  }
  function orders(e){
    const dest=e.rally||((e.mode==='advance'||e.mode==='attack'||e.mode==='move')&&{x:e.tx,y:e.ty});
    if(!dest)return;
    c.save();c.setLineDash([.29,.24]);line(e.mode==='attack'?'#ffaf87':'#ffdf97ab',.078,e.x,e.y,dest.x,dest.y);c.restore();
    if(e.rally)pennant(dest.x,dest.y,paints[2],.72,0);
  }
  let mapImg=null,mapKey='',sampleTick=-1,sampleSide=-1;
  const motion=new Map();
  // Smooth successive 10 Hz snapshots, snapping discontinuous replays.
  function positions(b,side,now,low,phase){
    const reset=sampleSide!==side||sampleTick>b.t||b.t-sampleTick>4||now<frameAt;
    if(reset||low)motion.clear();
    record(b,side,now,reset);
    sampleTick=b.t;sampleSide=side;
    if(low)return b.units;
    for(const id of motion.keys())if(!lastActors.has(id))motion.delete(id);
    return b.units.map(u=>{
      let a=motion.get(u.id);
      if(!a||a.x!==u.x||a.y!==u.y||a.k!==u.k){
        const dx=a?u.x-a.x:0,dy=a?u.y-a.y:0,d=Math.hypot(dx,dy);
        const smooth=a&&a.k===u.k&&d<1.46;
        // A late network sample converges from the previous rendered position.
        // The server's coordinates remain the sole input to gameplay.
        const gap=smooth?Math.max(45,Math.min(115,now-a.start)):100;
        a={x:u.x,y:u.y,k:u.k,dx:smooth?a.px-u.x:0,dy:smooth?a.py-u.y:0,start:now,gap,
          px:u.x,py:u.y,length:smooth?a.distance+d:0,distance:smooth?a.distance:0,
          rate:smooth?Math.min(1,d*700/gap):0,dir:Math.abs(dx)>.032?Math.sign(dx):a?.dir||0};
        motion.set(u.id,a);
      }
      const q=clamp01((now-a.start)/a.gap);
      a.px=a.x+a.dx*(1-q);a.py=a.y+a.dy*(1-q);
      a.distance=a.length-(1-q)*Math.hypot(a.dx,a.dy);
      const z=lastActors.get(u.focus),face=z&&Math.abs(z.x-u.x)>.13?Math.sign(z.x-u.x):a.dir;
      const speed=a.rate*(1-ease(clamp01((now-a.start-a.gap)/132)));
      return {...u,x:a.px,y:a.py,facing:face,speed,step:a.distance*5.19+u.id,attack:swing(b,u,phase)};
    });
  }
  let bounds={x0:0,x1:80,y0:0,y1:48};
  function visibleAt(x,y){return x>=bounds.x0&&x<=bounds.x1&&y>=bounds.y0&&y<=bounds.y1;}
  function draw(ctx,b,{side=0,selected=[],build='',now=performance.now(),low=false,marker=null}={}){
    viewer=side===1?1:0;
    c=ctx;c.save();c.lineCap='round';c.lineJoin='round';
    const m=c.getTransform?.();
    bounds=m&&m.a>0&&m.d>0&&!m.b&&!m.c&&c.canvas?
      {x0:-m.e/m.a-4,x1:(c.canvas.width-m.e)/m.a+4,y0:-m.f/m.d-4,y1:(c.canvas.height-m.f)/m.d+4}:
      {x0:-4,x1:84,y0:-4,y1:52};
    const key=b.map+'-'+low,res=low?16:26,t=low?0:now/1000;
    if(key!==mapKey){
      mapImg=cache(80,48,res,()=>terrain(b,res));mapKey=key;motion.clear();maskKey='';sampleSide=-1;
    }
    c.drawImage(mapImg,0,0,80,48);surface(b,t,low);
    const night=Sim.night(b.t),storm=Sim.storm(b.t);
    if(night||storm){
      const [start,stop]=storm?[2100,2400]:b.t<2000?[1050,1500]:[4200,4650];
      c.save();if(!low)c.globalAlpha*=.55+.45*ease(clamp01(Math.min(b.t-start,stop-b.t)/21));
      rect(storm?'#172f3f55':'#0b1e3b77',0,0,80,48);c.restore();
    }
    const phase=low||b.t!==sampleTick?0:clamp01((now-frameAt)/100);
    const actors=b.buildings.concat(positions(b,side,now,low,phase)).sort((a,z)=>a.y-z.y||a.id-z.id);
    const index=new Map(actors.map(u=>[u.id,u])),active=new Set(selected);
    if(side===0||side===1)fog(b,side,b.units.concat(b.buildings));
    for(const h of b.buildings)if(h.k==='Hall'&&h.s===side&&visibleAt(h.x,h.y))crews(h,b.p[side]?.workers,t,low);
    for(const f of b.fires)if(visibleAt(f.x,f.y))fire(f,t,low,Sim.high(b.t));
    for(const e of b.ghosts||[])if(!index.has(e.id))actor(b,e,t,false,low,true);
    for(const e of actors)if(active.has(e.id))orders(e);
    for(const e of actors)if(visibleAt(e.x,e.y))actor(b,e,t,active.has(e.id),low);
    for(const e of actors)if(e.focus)attackFX(b,e,index.get(e.focus),phase,low);
    effects(now,low);
    weather(t,low,storm);
    if(build)openPads(b,side,build,t);
    if(marker){
      const u=(now-marker.at)/780;
      if(u>=0&&u<1){
        here(marker.x,marker.y);
        c.globalAlpha=1-u;strokeOval('#ffe39a',.103,0,0,.62+u, .38+u*.58);
        for(let i=0;i<4;i++){c.rotate(TAU/4);line('#ffedba',.097,.09,-.56,-.01,-.34,-.11,-.56);}
        end();
      }
    }
    c.restore();
  }
  // Home is a separate side-on panorama. Layering is by depth, not purchase
  // order. The fixed seed keeps the same coast under every restoration.
  function harborBackdrop(ctx,home){
    const previous=c,oldSeed=seed;
    c=ctx;c.save();c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.rect(0,0,1000,300);c.clip();
    const done=new Set(home.done),has=id=>done.has(id),feast=home.time<home.lit;
    const roof={main:'#336869',dark:'#1c383e',light:'#74a8a0'};
    const slate={main:'#536875',dark:'#283b43',light:'#96a6a8'};
    const wood={main:'#936045',dark:'#593a2d',light:'#c29978'};
    const sky=c.createLinearGradient(0,0,0,152);
    for(const [k,v] of (feast?[[0,'#13263d'],[.62,'#49576d'],[1,'#d58a65']]:[[0,'#425e69'],[.55,'#9ea8a1'],[1,'#f2ce8d']]))sky.addColorStop(k,v);
    rect(sky,0,0,1000,154);
    seed=91071;
    lamp(654,102,123,feast?'#f2c1884c':'#ffe2a89e');
    for(let i=0;i<65;i++){
      const x=r(-25,1020),y=r(-6,118),w=r(14,120);
      poly(i%3?'#30475329':'#ffe0b222',[x-w,y,x-w*.21,y-r(4,17),x+w*.17,y-4,x+w,y+2,x-w*.2,y+3]);
    }
    oval(feast?'#f7dbab':'#ffe4ad',654,102,22,22);
    line('#e4c89988',2,577,111,639,109,693,110);
    function massif(pts,dark,light,edgeColor){
      const shape=[];
      for(let j=0;j<pts.length-2;j+=2){
        const x=pts[j],y=pts[j+1],x2=pts[j+2],y2=pts[j+3];
        shape.push(x,y);
        for(let k=1;k<=5;k++)shape.push(x+(x2-x)*k/6,y+(y2-y)*k/6+r(-6,6));
      }
      shape.push(...pts.slice(-2));poly(dark,[...shape,1000,154,0,154]);
      for(let j=0;j<shape.length-2;j+=2){
        const x=shape[j],y=shape[j+1],x2=shape[j+2],y2=shape[j+3],s=x<650?-1:1;
        if((y-y2)*s>0){
          poly(light,[x,y,x2,y2,x+30*s,y+28,x+74*s,154]);
          if(y<85)line(edgeColor,2.1,x,y,x2,y2);
        }
      }
    }
    massif([0,21,69,42,132,12,210,89,271,43,322,77,364,37,434,93,480,74,535,114,611,123,682,134,737,109,798,69,833,98,910,27,1000,46],feast?'#424e5f':'#748788','#ccd3be44','#dfdfcda0');
    massif([0,11,93,57,145,46,243,107,276,85,398,131,471,119,549,144,618,148,690,149,765,132,847,94,910,105,1000,39],feast?'#2a3a4b':'#435f64','#82999550','#acb7a46b');
    for(let i=0;i<160;i++){
      const x=r(0,1000),y=x<610?Math.min(149,73+x*.15):Math.min(150,57+(1000-x)*.36);
      const z=r(3,19);
      poly('#2b4547',[x-z*.29,y+2,x,y-z,x+z*.29,y+2,x+1,155,x-1,155]);
    }
    const sea=c.createLinearGradient(0,150,0,300);
    sea.addColorStop(0,feast?'#695b5e':'#a8ad97');sea.addColorStop(.24,'#38616a');sea.addColorStop(1,'#102f3d');
    rect(sea,0,150,1000,150);
    for(let i=0;i<446;i++){
      const x=r(0,1000),y=r(151,300);
      line(i%3?'#b6d5c83a':'#09263565',r(.5,2),x,y,x+r(2,45),y+r(-1.6,1.6));
    }
    function treeLine(x1,x2,y,amount,scale){
      const trees=[];
      for(let i=0;i<amount;i++){
        const x=r(x1,x2);trees.push([x,y(x)+r(-6,6),r(.5,1.16)*scale]);
      }
      for(const v of trees.sort((a,b)=>a[1]-b[1]))spruce(...v);
    }
    poly('#1d3234',[715,177,791,142,861,151,955,106,1000,118,1000,195,876,187,802,180]);
    treeLine(773,1015,x=>172-(x-773)*.13,56,22);
    for(let i=0;i<29;i++)stone(726+10*i,173+i*.51+r(-3,4),r(12,28),true);
    if(has(3)){
      seed=2075;
      for(let i=0;i<18;i++)stone(704+i*11,211-i*1.47+r(-2,2),r(15,26),true);
      line(ink,4,716,209,716,189);oval(brass,716,187,3,4);
      lamp(716,187,17,'#efac55c4');
    }
    if(has(10)){
      here(787,166,18);house('Forge',wood,0);end();
    }
    if(has(7)){
      here(898,164,30);house('Watch',roof,0);end();
    }
    if(has(11)){
      pier(961,201,44,4);
      line('#35291f',9,973,211,973,123,884,174);
      line('#b48c59',3,969,209,969,129,883,178);
      line(ink,2,973,210,930,150,894,174,894,194,900,199,907,193);

    }
    // The founding shore and wreck never move as the village expands.
    seed=75193;
    poly('#253b3a',[0,50,125,103,225,114,296,136,409,151,474,173,565,203,492,232,269,253,0,287]);
    treeLine(-20,315,x=>81+x*.22,88,34);
    treeLine(-10,458,x=>122+x*.136,62,25);
    poly('#524e3f',[0,150,123,147,220,169,348,169,481,185,537,205,467,230,288,248,0,271]);
    for(let i=0;i<370;i++){
      const x=r(0,493),y=r(151+.079*x,272-.116*x);
      oval(i%4?'#ba9c6a46':'#172b2878',x,y,r(1,6),r(1,2.6));
    }
    for(let i=0;i<51;i++){
      const x=i*10.9,y=274-i*1.2+r(-4,3);
      stone(x,y,r(11,35),true);line('#afd1c98c',1.6,x-9,y+6,x+8,y+5);
    }
    for(let i=0;i<45;i++)stone(r(27,286),r(171,232),r(3,9));
    for(let i=0;i<4;i++){
      line('#2d221b',8,221+i*7,228,250+i*7,217);
      oval('#c49c74',221+i*7,228,4.2,4.2);
    }
    if(!has(0)){
      line('#37271c',4,152,213,162,162);line('#a4885e',2,160,171,257,180);
      poly('#958260',[179,173,225,177,218,199,196,193,182,198],ink,2);
      line('#dac796',1.2,181,176,222,180);
      barrel(164,220,32);barrel(183,224,24);
    }
    if(has(6)){
      here(237,156,34);hut(0,0,1,slate,.15);end();
      for(let i=0;i<5;i++)oval(brass,201+i*12,121,1.8,1.8);
    }
    if(has(12)){
      here(543,195,28);
      poly('#6d7470',[-.72,0,-.48,-2.6,.5,-2.6,.71,0],ink,.08);
      for(let i=0;i<5;i++)line('#3b4c4f',.052,-.53-i*.023,-2+i*.44,.55+i*.023,-2+i*.44);
      rect(ink,-.34,-2.14,.68,1.04);oval('#e3a457',0,-1.68,.22,.34);
      line(brass,.12,-.32,-1.39,.32,-1.39);
      poly(roof.main,[-.89,-2.5,0,-3.78,.92,-2.5],ink,.102);
      line(brass,.08,-.87,-2.47,.91,-2.47);line(brass,.075,0,-3.8,0,-4.43);
      poly(brass,[-.43,-4.32,-.19,-4.27,.41,-4.4,.06,-4.07,-.29,-4.09]);end();
    }
    if(has(4)){
      here(126,191,28);hut(0,0,1,wood);end();
      line(ink,2,94,159,143,175,185,165);
      for(let i=0;i<5;i++){const x=108+i*16,y=177-Math.abs(x-145)*.27;oval('#ffc871',x,y,2.9,4);lamp(x,y,14,'#e68f32ac');}
    }
    if(has(8)){
      here(391,186,46);house('Hall',paints[0],3);end();
    }else if(has(2)){
      here(363,201,36);house('Hall',roof,1);end();
    }else{
      // Sailcloth shelters lashed to driftwood spars.
      line('#422a1c',5,375,200,348,132,310,209);
      poly('#be9c69',[300,202,348,135,378,201,344,210],ink,3);
      poly('#e1c993',[348,136,397,143,431,199,375,202],ink,3);
      poly('#2a2722',[320,205,348,158,362,205]);
      line('#988158',2,275,213,348,135,397,142,453,203);
      line('#786d57',2,368,141,395,201);
      line('#8a4e39',6,375,140,406,200);

    }
    if(has(2)){

      for(let i=0;i<7;i++)stone(303+15*i,208,17);
      lamp(342,188,39,'#f8a94b8e');
    }
    if(has(0)){
      line('#33271f',5,190,222,190,176,253,176,253,222);
      for(let i=0;i<6;i++){
        line('#dbc493',1.1,190+i*10,178,199+i*10,203);
        line('#dbc493',1.1,200+i*10,178,192+i*10,203);
      }
      here(219,187,22);hut(0,0,1,roof,-.25);end();
      for(let i=0;i<3;i++)oval('#91b0a5',203+i*15,198,3,8,.25);
    }
    if(has(1)){
      for(let i=0;i<33;i++){
        const x=188+i*11,y=247-(x-188)*.038;
        poly(i%3?'#926b48':'#b28862',[x,y-10,x+10,y-10,x+17,y+9,x+6,y+9],'#362b23',1);
        if(i%4===0){line(ink,5,x+10,y+18,x+10,y-6);oval('#bfa474',x+10,y-6,3.5,2);}
      }
      line('#3b2a21',4,192,256,553,242);
    }
    if(has(5)){
      for(let i=0;i<4;i++)line('#282f31',4,466+i*9,206,507+i*10,261);
      poly('#593c2c',[458,198,492,209,532,204,557,188,542,220,478,227],ink,4);
      line('#e4aa61',3,462,201,491,212,533,206,557,189);
      for(let i=0;i<5;i++)line('#403029',3,480+i*13,219,479+i*13,194);
    }
    if(has(9)){
      pier(151,221,31,6);here(155,228,22);hut(0,0,1,roof);end();

    }
    seed=221;
    wreck(68,251,28,-.22);
    for(let i=0;i<7;i++)stone(13+i*22,288-i*2,r(25,44),true);
    barrel(281,224,29);barrel(296,226,24);
    line('#28201a',6,422,231,451,220);line('#69432d',5,422,221,452,231);
    for(const [id,x,y,color] of [[16,225,219,'#dde7db'],[17,379,211,'#ffb149'],[18,527,206,'#56f4ce']]){
      if(!has(id))continue;
      line(ink,4,x,y+31,x,y-13);rect('#513c2a',x-6,y-11,12,20);
      rect(color,x-4,y-9,8,14);poly(ink,[x-9,y-10,x,y-17,x+9,y-10]);
      lamp(x,y,29,color+'d0');
      for(let j=0;j<5;j++)line(color+'75',2,x-8+j,266+j*5,x+8-j,267+j*5);
    }
    if(feast){
      seed=544;
      for(const [x1,y1,x2,y2,n] of [[95,138,303,80,11],[303,80,542,94,12],[542,94,899,67,16],[898,68,994,110,5]]){
        const at=q=>[x1+(x2-x1)*q,y1+(y2-y1)*q+sin(q*Math.PI)*34];
        const cord=[];for(let i=0;i<=n;i++)cord.push(...at(i/n));line('#322b27',1.8,...cord);
        for(let i=1;i<n;i++){
          const [x,y]=at(i/n);line(ink,1.5,x,y,x,y+6);oval('#fb822b',x,y+10,4.5,6.5);
          lamp(x,y+10,19,'#fb9a34c4');oval('#fff2b0',x,y+10,2.7,4.6);
        }
      }
    }
    const vignette=c.createRadialGradient(500,167,232,500,167,559);
    vignette.addColorStop(0,'#0a1b2300');vignette.addColorStop(1,'#07131f85');rect(vignette,0,0,1000,300);
    c.restore();c=previous;seed=oldSeed;
  }

  const harborFlags=[[13,304,94,paints[0]],[14,384,65,paints[1]],[15,901,74,paints[2]]];
  const harborSites=[[217,214],[330,243],[358,187],[718,204],[119,182],[487,212],[222,159],[894,165],[395,184],[166,233],[779,164],[934,218],[528,184]];
  function harborFlag(id,x,y,p,t){
    const v=sin(t*2.7+x*.04)*3.3+.8*sin(t*4.6);
    line('#322a24',3,x,y+42,x,y-28);oval(brass,x,y-31,4,4);
    const tail=id===13?[34,-11-v*.22,51,1+v]:id===14?[]:[43,v];
    const tip=id===14?[49,-13+v]:[id===15?43:51,-24+v];
    here(x,y);
    poly(p.main,[0,-26,24,-25-v*.38,...tip,...tail,20,-v*.38,0,0],ink,2);
    poly(p.dark+'76',[21,-24-v*.38,31,-22,30,-2,21,-1-v*.38]);
    line(p.light,1.8,2,-24,24,-23-v*.38,tip[0]-3,tip[1]+1);
    poly(bone,[7,-12,13,-20,19,-12,13,-6]);end();
  }
  function gull(x,y,z,t,col){
    // Unequal, arcing wingbeats. Upstrokes fold the outer primaries.
    const v=sin(t*5),tip=sin(t*5-.91),w=10+2.6*tip;
    here(x,y,z);
    poly(col,[-w,-4-5*tip,-6,-3-4*v,0,-1,6,-4-4*v,w,-5-5*tip,6,-1-4*v,0,2,-6,-1-4*v]);
    end();
  }
  function shoreCrew(x,y,q,s,p,carry,hammer=false){
    here(x,y,s);
    oval('#14211e83',0,0,4.5,1.7);
    for(const a of [-1,1])line(ink,1.9,0,-4,a*1.7,0,a*1.7+1.1,0);
    line('#32241e',4.8,0,-3,0,-8);
    line(p.main,4.5,0,-5,0,-8);
    oval('#d8a777',0,-10,2.4,2.5);oval(p.dark,-.2,-11.6,3.2,1.5);
    if(carry){
      rect('#53351f',-3,-7,8,6);rect('#b08149',-2,-6,6,4);
      line('#e1b27d',1,-2,-6,4,-2);
    }
    if(hammer){
      here(1,-6,1,.1+1.1*sin(q));line('#9d804c',1.6,0,0,6,-4);line(ink,3,4,-6,8,-2);end();
    }
    end();
  }
  function harborConstruction(home,t){
    for(const job of [home.active,home.second,home.paused]){
      if(!job||!harborSites[job.id])continue;
      const [x,y]=harborSites[job.id],q=job===home.paused?-1.2:t*5;
      const h=14+23*(job.worked||0)/Math.max(1,(job.worked||0)+(job.remaining||0));
      for(const sign of [-1,1]){
        line('#493120',4,x+sign*18,y,x+sign*18,y-h-4);
        line('#d5ab72',2,x+sign*19,y-h,x-sign*19,y-3);
      }
      line('#4c3621',4,x-24,y-h,x+24,y-h);line('#ebc78e',1.3,x-24,y-h-2,x+24,y-h-2);
      shoreCrew(x-9,y-h-2,q,1.17,paints[2],false,true);
      if(job!==home.paused&&sin(q)>.84)lamp(x-1,y-h-4,10,'#ffc15da8');
    }
  }
  function glints(t){
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let i=j;i<120;i+=3){
        const v=i*43.87,drift=sin(v+t*1.38),s=sin(v*.31+t*2);
        const y=152+i*1.216+drift*1.34,x=654+sin(v*7.6193)*(y-143)*.24+4*s;
        const w=1.4+i*.149*(1+s*.65);
        c.moveTo(x-w,y);c.lineTo(x+w,y+drift*.43);
      }
      c.strokeStyle=['#ffeda6b8','#f7d19086','#ffebad53'][j];c.lineWidth=1.67-.4*j;c.stroke();
    }
    c.beginPath();
    for(let i=0;i<58;i++){
      const q=(i*.618+t*.047)%1,x=568+q*407,y=219+(i*58.3)%81+sin(t*2+i)*1.42;
      c.moveTo(x,y);c.lineTo(x+13+8*sin(t*1.76+i),y+.8);
    }
    c.strokeStyle='#b0dcd64e';c.lineWidth=1.08;c.stroke();
  }
  function lanterns(t){
    seed=544;
    for(let i=0;i<25;i++){
      const x=r(551,948)+5*sin(t*.55+i),y=r(251,305)+1.55*sin(t*2.31+i),v=r(.6,1.16);
      here(x,y,v,.067*sin(t*1.7+i));
      oval(ink,0,0,7,2.5);oval('#ffda77',0,-4,3,5);
      lamp(0,-3,18+2.7*sin(t*3+i),'#ffc560cd');line('#d88c58',1,-3,6,4,6);end();
    }
    for(let i=0;i<17;i++){
      const x=60+i*54+12*sin(i*2.47+t*.4),y=298-((t*17+i*137)%310);
      const fade=Math.max(0,Math.min(1,(298-y)/44,y/60));
      if(fade<=0||x>544&&x<720)continue;
      here(x,y);c.globalAlpha*=fade;oval('#ffde8b',0,0,1.7,2.2);lamp(0,0,11,'#fff3aa96');end();
    }
  }
  let harborImage=null,harborKey=-1;
  function harbor(ctx,home,now=0,low=false){
    const old=c,startSeed=seed,t=low?0:now*.001,feast=home.lit>home.time;
    const bits=home.done.reduce((n,id)=>n|(1<<id),0),has=id=>!!(bits&(1<<id));
    const key=bits|(feast?1<<20:0);
    c=ctx;c.save();c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.rect(0,0,1000,300);c.clip();
    if(!harborImage||key!==harborKey){
      harborImage=cache(1000,300,1,()=>harborBackdrop(c,home));harborKey=key;
    }
    c.drawImage(harborImage,0,0);
    glints(t);
    // Stray gulls glide across the sun and tack in the wind.
    for(let i=0;i<5;i++){
      const phase=t*.24+i*.67;
      gull(617+132*sin(phase)+i*12,45+21*cos(phase*1.48)+i*3,1-i*.105,t*.74+i*.6,'#1b3443');
    }
    here(436,223,24);flame(0,0,t,.97);smoke(0,-.65,t,false);end();
    if(!has(2))pennant(347,138,paints[0],26,t);
    if(has(2)){here(326,has(8)?100:129,27);smoke(0,0,t+2,false);end();}
    if(has(4)){here(118,133,28);smoke(0,0,t+1.1,true);end();}
    if(has(7)){
      const top=132+11*sin(t*.67);
      poly('#ffcb822c',[881,111,669,top,673,top+14,883,123]);
      lamp(884,116,31+4*sin(t*.67),'#ffba50cf');
    }
    if(has(10)){here(787,166,18);flame(1,.04,t,.72);smoke(.83,-2.54,t,true);end();}
    if(has(9)){
      here(260+2*cos(t*.91),281+1.27*sin(t*1.72),26,.044*sin(t*1.6));
      ship('Skiff',{...paints[2],main:'#966445'});end();
    }
    if(has(11)){
      here(858+3*sin(t*.7),250+1.85*sin(t*1.8),31,.044*sin(t*1.47));
      ship('Cutter',{...paints[0],main:'#336869',dark:'#1c383e'});end();
    }
    if(has(1)){
      const q=(t*.051+.22)%1;
      const x=257+(.5-.5*cos(q*TAU))*203;
      shoreCrew(x,246-.038*(x-188)-Math.abs(sin(t*5.87)),t,1.11,paints[0],q<.5);
    }
    if(has(0))shoreCrew(204,221,t,1,paints[2],false);
    for(const [id,x,y,p] of harborFlags)if(has(id))harborFlag(id,x,y,p,t);
    for(let i=0;i<3;i++)if(has(16+i)){
      const x=[225,379,527][i],y=[219,211,206][i],col=['#e7eada','#ffa337','#65f3da'][i];
      lamp(x,y,23+6*sin(2.7*t+i),col+'7c');
    }
    harborConstruction(home,t);
    if(feast)lanterns(t);
    c.restore();c=old;seed=startSeed;
  }
  function portrait(kind,age=0){
    if(!Object.hasOwn(Sim.units,kind)&&!Object.hasOwn(Sim.buildings,kind)&&kind!=='Boar')return null;
    return imageFor({k:kind,s:viewer},Math.max(0,Math.min(3,Math.trunc(age)||0)));
  }
  globalThis.Art=Object.freeze({draw,harbor,portrait});
})();
