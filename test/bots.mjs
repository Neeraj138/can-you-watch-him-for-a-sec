// Autopilots that try for a very good run of each scenario, stepping the game by hand. node test/play.mjs OUT test/bots.mjs, SCEN=sofa|gran|moon
export default async(p,pic)=>{ const which=process.env.SCEN||'sofa'; await p.evaluate(()=>{ G.pause(true); const T=G.THREE,V=T.Vector3; window.b={arm:[false,false]};
  window.adv=(s,f)=>{ for(let i=0;i<Math.round(s*60);i++){ if(f&&f(i/60)) return true; if(G.mode!=='run'&&G.mode!=='count') return; G.tick(1/60,false); } };
  G.auto=(I,t)=>{ const q=G.h.pos; I.m.set(0,0,0); I.arm=[...b.arm]; I.hug=!!b.hug; I.run=!!b.run; I.hold=!!b.hold; if(b.jump){ I.jump=true; b.jump=0; } if(b.flop){ I.flop=true; b.flop=0; } if(b.to){ const dx=b.to[0]-q.x,dz=b.to[1]-q.z,l=Math.hypot(dx,dz); if(l>.1) I.m.set(dx/l,0,dz/l).multiplyScalar(G.h.ride?1:Math.min(1,l*2+.3)); } if(b.aim){ const d=new V(...b.aim).sub(G.cam.position).normalize(); I.d.copy(d); I.o.copy(G.cam.position).addScaledVector(d,Math.max(0,G.C.dd-.25)); } };
  window.face=(x,z,p)=>{ const q=G.h.pos; G.C.yaw=Math.atan2(x-q.x,z-q.z); if(p!=null) G.C.pitch=p; }; window.at=(x,z,r=.2)=>Math.hypot(G.h.pos.x-x,G.h.pos.z-z)<r;
  window.danger=()=>G.g.scen==='gran'&&G.g.set.peeks.some(([a,l])=>G.T>a-.3&&G.T<a+l+.12);
  window.go=(x,z,max=6,r=.2)=>{ b.run=true; const k=adv(max,()=>{ if(danger()){ b.to=null; return; } b.to=[x,z]; face(x,z,.2); return at(x,z,r); }); b.to=null; b.run=false; return !!k; };
  window.grab=(t,i=0,max=1.6)=>{ b.to=null; let k0=0; return !!adv(max,k=>{ const c=t.isVector3?t:t.mesh.position; face(c.x,c.z,c.y>1.8?-.25:.2); b.aim=c.toArray(); b.arm[i]=k%.7>.1; const a=G.h.arms[i]; return a.st===2&&(t.isVector3||a.th===t)||t.worn; }); };
  window.climb=(x,y,z,max=1.8,i=0)=>{ let on=0; adv(max,k=>{ face(x,z,.2); b.aim=[x,y,z]; b.arm[i]=k>.1&&!on; if(G.h.vault) on=1; return on&&k>.3&&G.h.ground&&!G.h.vault; }); b.arm[i]=false; b.aim=null; };
  window.free=()=>{ b.arm=[false,false]; b.aim=null; b.to=null; b.hug=false; b.hold=false; }; window.hug=(max=3.6)=>{ b.to=null; const n=G.g.E.filter(e=>e.k==='hug').length; b.hug=true; adv(max,()=>G.g.E.filter(e=>e.k==='hug').length>n); b.hug=false; adv(.05); };
  window.flip=()=>{ b.jump=1; adv(.3); b.jump=1; adv(.9,()=>G.h.ground); };
  window.st=n=>{ const h=G.h,q=h.pos; return n+' T='+G.T.toFixed(1)+' '+h.mode+(h.ground?' g':' air')+' p='+[q.x,q.y,q.z].map(v=>v.toFixed(2))+' fl='+(h.fluff|0)+' ride='+(h.ride?.n||'-')+' on='+(h.under?.n)+' arms='+h.arms.map(a=>a.st+(a.th?.n||'')).join()+' | '+G.g.E.map(e=>e.k+(e.d?':'+e.d:'')+(e.safe?'*':'')+'@'+e.t.toFixed(1)).join(' '); };
  window.end=()=>{ const c=G.cur; return JSON.stringify({score:c.r.total,c:c.r.c,chaos:c.r.stars,v:c.v.name,line:c.v.line,end:c.end}); };
  window.begin=async(s,n)=>{ await G.open(s,n); b.arm=[false,false]; G.start(); adv(1.85); }; });
 const run=async(n,f)=>{ const r=await p.evaluate(f); console.log(r); await p.evaluate(()=>{ if(G.mode==='run') G.tick(1/240,true); }); await pic(which+'_'+n); };
 if(which==='sofa'){
  await run(1,async()=>{ await begin('sofa',+(window.SEED||1)); go(1.3,3.75,8.5,.35); adv(8.4-G.T,()=>{ b.to=[1.3,3.75]; }); return st('lined up'); });
  await run(2,()=>{ b.to=[1.3,-4.4]; adv(4,()=>{ face(1.3,-4,.2); return !!G.g.f.launched; }); return st('launched'); });
  await run(3,()=>{ const c=G.st.T.cushion.mesh.position; adv(1.5,()=>{ b.to=[c.x,c.z]; return G.h.ground; }); adv(.6,()=>{ b.to=[c.x,c.z]; }); return st('landed'); });
  await run(4,()=>{ free(); const H=G.st.T.hat; adv(6,k=>{ if(H.worn) return true; const c=H.mesh.position,d=G.h.pos.distanceTo(c); face(c.x,c.z,.2); b.aim=c.toArray(); b.arm[0]=k%.7>.1&&d<3.4; b.to=d>2.2?[c.x,c.z]:null; }); free(); return st('hat '+H.worn); });
  await run(5,()=>{ const c=G.st.T.cushion.mesh.position,q=G.h.pos; if(q.y<1.1){ go(Math.min(2.8,Math.max(-.2,c.x)),-2.75,5,.35); climb(c.x,1.12,-3.75,2); } go(c.x,c.z,2,.22); hug(); return st('cushion hug'); });
  await run(6,()=>{ flip(); const c=G.st.T.cushion.mesh.position; adv(30,()=>{ b.to=at(c.x,c.z,.15)?null:[c.x,c.z]; }); return end(); }); }
 if(which==='gran'){
  await run(1,async()=>{ let s=1; for(;s<90;s++){ await G.open('gran',s); const q=G.g.set; if(q.place.duck[1]===2.1&&q.spot[0]===-.6) break; } await begin('gran',s); go(.3,.0,3,.3); climb(.7,.89,-.7); go(.9,-1.1,.6); return s+' '+st('table'); });
  await run(2,()=>{ go(-1.6,3.5,4,.25); grab(G.st.T.duck,0); return st('duck'); });
  await run(3,()=>{ const s=G.st.T.skate.mesh.position; b.aim=null; adv(5,()=>{ if(danger()){ b.to=null; return; } face(s.x,s.z,.2); b.to=[s.x,s.z]; b.run=true; return G.h.ride?.n==='skate'; }); return st('skate'); });
  await run(4,()=>{ const s=G.g.set.spot; adv(4,()=>{ if(danger()){ b.to=null; return; } b.to=[s[0],s[1]]; face(...s,.2); return at(...s,.8)&&G.h.rideT>1.5; }); b.jump=1; adv(.5); adv(.6,()=>G.h.ground); go(...s,3,.2); return st('back'); });
  await run(5,()=>{ adv(11.1-G.T); hug(); if(G.T<16) flip(); return st('hugged'); });
  await run(6,()=>{ const s=G.g.set.spot; adv(30,()=>{ b.to=danger()||at(...s,.3)?null:s; if(G.T>29.8&&!window.pp){ window.pp=st('last')+' duck '+G.st.T.duck.mesh.position.toArray().map(v=>v.toFixed(2)); } }); return window.pp+'\n'+end(); }); }
 if(which==='moon'){
  await run(1,async()=>{ await begin('moon',2); go(.3,3.9,3,.25); grab(G.st.T.tripod,0); b.aim=null; b.run=true; adv(3.5,()=>{ b.to=[1.6,4.0]; return G.g.f.up; }); b.run=false; free(); return st('tripod'); });
  await run(2,()=>{ const d=G.st.T.duck.mesh.position; go(d.x+1.5,3.5,3,.3); const r=grab(d.isVector3?G.st.T.duck:0,1); b.aim=null; go(.45,2.5,3,.3); free(); go(.45,3.3,1,.2); flip(); return st('duck '+r); });
  await run(3,()=>{ go(3.1,2.0,3,.35); go(2.9,-.2,3,.35); const r=grab(G.st.T.bowl,0,2); free(); return st('bowl '+r+' '+G.st.T.bowl.worn); });
  await run(4,()=>{ go(3.1,1.4,3,.4); const w=G.st.T.pillow0.mesh.position; go(w.x+.9,w.z,2,.3); b.jump=1; b.hold=true; adv(1.7,()=>{ b.to=[w.x,w.z]; }); free(); adv(1.2,()=>G.h.ground); return st('pillow'); });
  await run(5,()=>{ const s=G.st.T.stool.mesh.position; go(s.x,2.35,3,.3); climb(s.x,.93,s.z+.1); const e=G.st.T.globe.mesh.position; b.jump=1; adv(1.6,k=>{ b.to=[e.x,e.z]; if(k>.34&&k<.36&&G.h.pos.y<1.7) b.jump=1; face(e.x,e.z,.2); return k>.4&&G.h.ground; }); b.to=null; return st('globe'); });
  await run(6,()=>{ hug(); const n=G.photoCount(); adv(30); return n+' '+end(); }); }
 await p.evaluate(()=>G.pause(false)); await p.waitForTimeout(2600); await pic(which+'_card'); };
