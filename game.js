const zones=['无间狱渊','焦热狱层','阴寒狱层','中转狱层','幽府警戒区','幽囚狱门'];
const ends=[15,35,55,75,95,100];
const foes=['巡逻狱卒','步离逃犯','机巧巡卫','幽府猎犬','侦察鸟','镇狱金人'];
const names={jingliu:'镜流',luocha:'罗刹'};
const base=635, gap=116;
let G;
function zone(n=G.floorCount){
  if(G.mode==='endless') n=Math.max(0,n-1)%100+1;
  return ends.findIndex(e=>n<=e);
}
function randomMap(){
  G.seed=(Math.imul(1664525,G.seed)+1013904223)>>>0;
  return G.seed/4294967296;
}
function init(char,mode,seed){
  G={char,mode,seed,player:{x:181,y:base-58,w:58,h:58,vx:0,vy:-14.2},
    platforms:[],monsters:[],pickups:[],particles:[],floatTexts:[],monsterSprites:[sprites.monster1,sprites.monster2],
    keys:{},pointerX:null,face:1,frame:0,camY:0,floorCount:0,next:0,lastX:210,
    hearts:mode==='daily'?2:3,shield:false,invuln:0,shake:0,bumps:0,
    stack:0,chain:0,clean:0,heals:0,healAt:0,rescue:true,ready:true,dash:0,power:0,field:0,
    ice:0,hold:0,flight:0,alert:0,chases:0,chase:0,wall:Infinity,final:false,
    starts:0,over:false,earned:[],wheel:0,record:0,flash:0};
  generate();
}
function generate(){
  while(G.next<=G.floorCount+12 && (G.mode==='endless'||G.next<=100)){
    const n=G.next++,y=base-gap*n,z=zone(n),r=randomMap;
    const large=n%6===0||n===100, daily=G.mode==='daily';
    let w=large?306:96-Math.min(24,n*.32);
    if(!n)w=140;
    let cx=large?210:clamp(G.lastX+(r()<.5?-1:1)*(62+r()*97),62,358);
    G.lastX=cx;
    let type=large?'floor':'normal';
    if(!large && n>3){
      if(z===1&&n%3===1)type='fire';
      else if(z===2&&n%3===1)type='ice';
      else if(z>=2&&n%5===2)type='lift';
      else if(n%13===0)type='chain';
      else if(r()<(daily ? .36 : .18))type='fragile';
    }
    function add(x,width,t,side=false){
      const pl={x:x-width/2,origin:x-width/2,y,baseY:y,w:width,h:large?20:14,n,type:t,seed:r(),side};
      G.platforms.push(pl);
      return pl;
    }
    const primary=add(cx,w,type);
    if(n%15===8)G.pickups.push({x:cx,y:y-34,phase:0,pass:false,pl:primary});
    if(large && n && n!==100){
      const k=(n/6-1)%6;
      G.monsters.push({kind:k,index:k%2,n,w:58,h:58,x:100+r()*160,dir:r()<.5?-1:1,
        floorY:y,hoverY:y-6,phase:r()*6,speed:1.1+Math.min(n,120)*.008});
    }
    if(!large && n>=3 && (n%2 || n%10===0)){
      const x=cx>210?65:355;
      let t='normal';
      if(n<92||G.mode==='endless'){
        if(n%16===9||daily&&n%16===1)t='bird';
        else if(n%14===5 || z===3&&n%6===1)t='portal';
        else if(n%20===10)t='wheel';
        else if(n%8===3)t='seal';
      }
      const side=add(x,70,t,true);
      if(t==='normal'||t==='seal')G.pickups.push({x,y:y-34,phase:r()*6,pass:r()<.42,pl:side});
    }
  }
}
function mainAt(n){return G.platforms.find(pl=>pl.n===n&&!pl.side)}
function skill(){
  if(G.over||G.flight||G.hold)return;
  if(G.char==='jingliu'&&G.ready){
    G.ready=false;G.dash=10;G.player.vy=Math.min(-3,G.player.vy);
    G.dashDir=G.keys.left?-1:G.keys.right?1:G.face;
    sound('dash');
  }else if(G.char==='luocha'&&G.stack===2&&!G.field){
    G.stack=0;G.field=300;sound('shield');
  }
}
function alarm(d){
  if(G.chase||G.final)return;
  G.alert=clamp(G.alert+d,0,100);
  if(G.alert===100){
    G.chases++;if(G.chases===3)unlock(5);
    pursuit(false);
  }
}
function pursuit(final){
  G.final=final;G.chase=final?Infinity:600;
  G.wall=G.camY+H+40;
  toast(final?'最终封锁':'追捕 10 秒');
  sound('hit');
}
function hit(dir,reason){
  const p=G.player;
  if(G.invuln||G.field||G.flight||G.over)return;
  G.invuln=60;
  if(G.shield){
    G.shield=false;addLandParticles(p.x+29,p.y+30);
    showFloatText(p.x+29,p.y,'护盾抵消！','#ffda79');sound('shield');return;
  }
  G.bumps++;G.hearts--;G.clean=G.chain=0;
  G.hold=G.dash=0;G.shake=8;p.vx=dir*7;p.vy=-12;
  addHitParticles(p.x+29,p.y+25);sound('hit');
  if(!G.hearts)return finish(reason);
  if(G.char==='luocha'&&G.hearts===1&&G.floorCount>=G.healAt){
    G.hearts++;G.healAt=G.floorCount+20;G.heals++;
    if(G.heals===3)unlock(3);
    showFloatText(p.x+29,p.y,'白花疗愈 +1','#9affcd');
  }
}
function advance(n){
  const old=G.floorCount,delta=n-old;
  if(delta<=0){G.chain=0;return}
  G.floorCount=n;
  G.clean+=delta;G.chain++;
  if(G.char==='jingliu'){
    if(G.clean>=30)unlock(2);
    if(!G.power&&G.chain%3===0&&++G.stack===2){
      G.stack=0;G.power=300;sound('dash');
    }
  }else G.stack=Math.min(2,G.stack+Math.floor(n/5)-Math.floor(old/5));
  if(G.clean%10<delta)alarm(-10);
  if(G.mode==='endless'){if(n>=300)unlock(9)}
  else if(n>=100)return finish('通关');
  else if(n>=96&&!G.final)pursuit(true);
  generate();
  G.platforms=G.platforms.filter(a=>a.n>=n-6);
  G.pickups=G.pickups.filter(a=>a.pl.n>=n-6);
  G.monsters=G.monsters.filter(a=>a.n>=n-6);
}
function land(a){
  const p=G.player;
  p.y=a.y-58;p.vy=PHYS.jumpVy;G.ready=true;G.dash=0;
  if(!a.n&&!G.floorCount&&++G.starts===3)unlock(4);
  advance(a.n);
  if(G.over)return;
  addLandParticles(p.x+29,a.y);sound('jump');
  if(a.type==='fragile'){
    if(G.power)a.type='ice';
    else{a.broken=true;addBreakParticles(p.x+29,a.y);G.shake=3}
  }
  G.ice=a.type==='ice'?36:0;
  if(a.type==='chain'){G.hold=26;p.vy=0;p.vx=0}
  if(a.type==='fire'&&a.hot){hit(p.x+29<a.x+a.w/2?-1:1,'烈焰灼伤');p.vy=PHYS.jumpVy}
  if(a.side&&!a.used){
    if(a.type==='portal'||a.type==='bird'){
      a.used=true;G.target=mainAt(a.n+(a.type==='bird'?4:3));
      G.flight=a.type==='bird'?64:18;G.duration=G.flight;
      G.from=[p.x,p.y];G.bird=a.type==='bird';
      if(!G.bird)alarm(8);
      sound('dash');
    }
    if(a.type==='wheel'){
      a.used=true;G.wheel=a.n+5;toast('轮钥启动');
    }
  }
}
function obstacles(){
  const p=G.player;
  for(const a of G.platforms){
    a.prev=a.y;
    const t=(G.frame+Math.floor(a.seed*180))%180;
    if(a.type==='lift')a.y=a.baseY+16*Math.sin(t*Math.PI/90);
    if(!a.side&&a.n<=G.wheel&&a.n>G.wheel-5)a.x=lerp(a.x,210-a.w/2,.06);
    a.off=a.side&&(G.alert>=75&&a.n%3===1||a.type==='seal'&&t>120);
    a.warn=a.type==='fire'&&t>85;
    a.hot=a.warn&&t>132;
  }
  if(G.alert>=50){
    G.light=210+160*Math.sin(G.frame*.025);
    if(Math.abs(p.x+29-G.light)<24 && G.frame%60===0&&!G.field)alarm(6);
  }
  if(G.chase){
    G.wall=Math.min(G.wall+(G.final?-2.05:-1.75),G.camY+H+40);
    if(--G.chase===0){G.alert=30;G.wall=Infinity;toast('追捕结束')}
  }
}
function enemies(prev){
  const p=G.player;
  for(const m of G.monsters){
    const k=m.kind,t=(G.frame+Math.floor(m.phase*30))%180;
    const cx=p.x+29,near=Math.abs(p.y+29-m.floorY)<152;
    if(k===1&&near&&t===120)m.dir=cx<m.x+29?-1:1;
    m.x+=m.dir*m.speed*(G.alert>=25?1.35:1)*(k===1&&t>=120&&t<145?4:1);
    if(m.x<62||m.x>300){m.dir*=-1;m.x=clamp(m.x,62,300)}
    m.hoverY=m.floorY-5-(k===3?116*Math.max(0,Math.sin(t*Math.PI/90)):k===4?44+17*Math.sin(t*.07):0);
    const dx=cx-m.x-29,dy=p.y+29-m.hoverY;
    m.warning=t>=85&&t<133;m.active=t>=133&&t<149;
    if(!near||G.flight)continue;
    if(!m.seen&&!G.field&&Math.abs(dx)<(k===4?110:66)){
      m.seen=true;alarm(k===4?25:10);
    }
    if(m.active&&((k===2&&Math.abs(dx)<140&&Math.abs(dy+29)<18)||(k===5&&Math.abs(p.y+58-m.floorY)<14&&Math.abs(dx)<128)))hit(Math.sign(dx)||1,foes[k]);
    if(Math.abs(dx)>29||dy<-70||dy>10)continue;
    const stomp=p.vy>0&&prev<=m.hoverY-40&&k!==5;
    if(stomp||G.power&&G.dash){
      m.dead=true;addHitParticles(m.x+29,m.hoverY-24);alarm(5);sound('dash');
      if(stomp){p.vy=-17.5;G.ready=true;advance(m.n)}
    }else hit(Math.sign(dx)||1,foes[k]);
    if(G.over)return;
  }
  G.monsters=G.monsters.filter(m=>!m.dead);
}
function update(){
  if(G.over)return;
  G.frame++;
  const p=G.player,prev=p.y+58;
  for(const k of ['field','power','invuln','ice'])if(G[k])G[k]--;
  G.shake*=.84;
  obstacles();
  if(G.flight){
    const u=1-(--G.flight)/G.duration;
    p.x=lerp(G.from[0],G.target.x+G.target.w/2-29,u);
    p.y=lerp(G.from[1],G.target.y-58,u);p.vx=p.vy=0;
    if(!G.flight){G.invuln=Math.max(G.invuln,38);land(G.target)}
  }else if(G.hold){
    const dir=G.pointerX===null?Number(!!G.keys.right)-Number(!!G.keys.left):Math.sign(G.pointerX-p.x-29);
    if(dir)G.face=dir;
    p.vx=dir*4;
    if(!--G.hold)p.vy=PHYS.jumpVy;
  }else{
    const diff=G.pointerX===null?0:G.pointerX-p.x-29;
    const dir=G.pointerX===null?Number(!!G.keys.right)-Number(!!G.keys.left):Math.abs(diff)>2?Math.sign(diff):0;
    if(dir)G.face=dir;
    const speed=G.pointerX===null?PHYS.maxVx:Math.min(PHYS.maxVx,Math.sqrt(Math.abs(diff)*1.4),Math.abs(diff)*.28);
    if(G.dash){
      p.vx=G.dashDir*13;addLandParticles(p.x+29,p.y+29);
    }else if(dir){
      const accel=G.ice ? .48 : PHYS.moveAccel;
      p.vx+=clamp(dir*speed-p.vx,-accel,accel);
    }else p.vx*=G.ice ? .986 : PHYS.friction;
    p.x+=p.vx;
    if(p.x<-58)p.x+=478;
    if(p.x>420)p.x-=478;
    p.vy+=PHYS.gravity;p.y+=p.vy;
    if(p.vy>0){
      for(const a of G.platforms){
        if(a.off||a.broken||prev>a.prev+.01||p.y+58<a.y)continue;
        if(p.x+45>a.x&&p.x+13<a.x+a.w){land(a);break}
      }
    }
  }
  if(G.over)return;
  for(const pk of G.pickups){
    if(pk.pl.off||Math.hypot(p.x+29-pk.x,p.y+29-pk.y)>37)continue;
    if(pk.pass)alarm(-20);
    else if(!G.shield)G.shield=true;
    else continue;
    pk.taken=true;sound('shield');
    showFloatText(pk.x,pk.y-20,pk.pass?'通行令 −20':'护盾 +1','#ffe19a');
  }
  G.pickups=G.pickups.filter(pk=>!pk.taken);
  enemies(prev);
  if(G.over)return;
  if(G.dash&&!--G.dash)p.vx=G.dashDir*5;
  G.camY=Math.min(G.camY,p.y-H*PHYS.camLine);
  if(p.y+58>G.wall)return finish('封锁追及');
  if(p.y+58-G.camY>H+80){
    if(G.char==='luocha'&&G.stack===2&&G.rescue){
      G.rescue=false;G.stack=0;G.invuln=110;
      const a=mainAt(G.floorCount);
      a.broken=false;p.x=a.x+a.w/2-29;p.y=a.y-58;p.vy=-14.2;p.vx=0;G.ready=true;
      toast('救援');
    }else return finish('坠入深渊');
  }
  for(const pt of G.particles){pt.x+=pt.vx;pt.y+=pt.vy;pt.vy+=.06;pt.life--}
  for(const f of G.floatTexts){f.y-=.55;f.life--}
  G.particles=G.particles.filter(a=>a.life>0);
  G.floatTexts=G.floatTexts.filter(a=>a.life>0);
}
