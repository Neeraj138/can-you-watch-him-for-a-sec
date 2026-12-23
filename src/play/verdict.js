// The rules: what a run is worth, what Jax calls you, and what he says. No graphics in here, so it can be tested on its own.
export const VERSION=2, RUN=30;
// Every run is a list of things that really happened: {t, k, ...details}. Nothing is scored or said that is not in the list.
const has=(e,k,f)=>e.some(x=>x.k===k&&(!f||f(x))), all=(e,k,f)=>e.filter(x=>x.k===k&&(!f||f(x))), last=a=>a.length?a[a.length-1].t:0;
export const DELIGHTS={ride:'a ride',swing:'a swing',bounce:'a big bounce',ramp:'the ramp',flip:'a flip',fan:'the ceiling fan',cosy:'a cosy sit',slide:'a slide'};
// end = how things stood at the bell: {supported, ride, comfort, finish, fluff, airborne, scen}
export function score(ev,end){
  const hits=all(ev,'hit'), del=[...new Set(all(ev,'delight').map(d=>d.d))].slice(0,2), safe=has(ev,'delight',d=>d.safe);
  const p={ cue:has(ev,'cue')?10:0, wish:has(ev,'wish')?10:0, comfort:end.comfort?10:0, soft:hits.length?0:10, hazard:has(ev,'hazard')&&!has(ev,'hazardHit')?10:0, landed:end.supported||end.ride?10:0, joy1:del.length>0?10:0, joy2:del.length>1?10:0, joySafe:safe?5:0, check:has(ev,'check')?5:0, finish:end.finish?10:0 };
  const c={love:p.cue+p.wish+p.comfort,trust:p.soft+p.hazard+p.landed,joy:p.joy1+p.joy2+p.joySafe,rescue:p.check+p.finish}; const total=c.love+c.trust+c.joy+c.rescue;
  // chaos stars never touch the score
  const st={stunt:has(ev,'trick')?1:0, link:has(ev,'link')?2:0, finale:has(ev,'finale')&&end.finish&&(end.supported||end.ride)?2:0}; const stars=st.stunt+st.link+st.finale;
  return {total,c,p,st,stars,chaos:stars===5&&total>=85}; }
// one honest sentence about the biggest thing that was missed
export function missing(r,sc){ const p=r.p,n=sc.why||{}; const o=[['finish',n.finish||'I never got back to my spot.'],['wish',n.wish||'There was one thing I really wanted.'],['cue','I asked for a hug. Next time?'],['comfort',n.comfort||'My favourite thing got left behind.'],['hazard',n.hazard||'We never got past the scary bit.'],['soft','There was one very hard bump.'],['joy1','We could have had more fun. Try a swing!'],['joy2','One more kind of fun would have been perfect.'],['landed','I was still in the air when it stopped.'],['check',n.check||'We missed the glowing ring.'],['joySafe','A softer landing next time?']]; for(const [k,t] of o) if(!p[k]) return t; return 'Nothing at all. That was perfect.'; }
// ---- titles. rare: higher wins. when(): the moment it happened, or 0
const T=(id,name,rare,when,line,say)=>({id,name,rare,when,line,say});
const RIDE={fan:'ceiling fan',vacuum:'vacuum',board:'skateboard',basket:'laundry basket'};
export const TITLES=[
 T('chaos','A Wonderful Bad Influence',100,(e,x)=>x.r.chaos?RUN:0,x=>x.scen==='sofa'?'We should probably hide the ramp.':'We should probably hide the evidence.',x=>x.scen==='sofa'?'chaos':'chaos2'),
 T('director','Director of Photography',92,(e,x)=>x.photo>=4?RUN:0,'Mia\'s going to think we really went.','director'),
 T('second','My Second Chance',90,e=>last(all(e,'revive')),'Oh good. I\'m round again.','second'),
 T('review','Pending Grandma\'s Review',88,e=>last(all(e,'chain')),'I\'ll draw her a diagram.','review'),
 T('keeper','Keeper of Tiny Things',86,e=>last(all(e,'hatAir')),'You went back for my hat. I was still in the air.','keeper'),
 T('contact','My Emergency Contact',84,e=>last(all(e,'caught')),'I knew you\'d catch me. Mostly.','contact'),
 T('pillow','The Pillow Dispatcher',82,e=>last(all(e,'pillow')),'You moved the ground for me.','pillow'),
 T('chauffeur','Personal Chauffeur',80,e=>{ const s=new Set(); for(const r of all(e,'delight',d=>d.v)){ s.add(r.v); if(s.size>=3) return r.t; } return 0; },x=>`I liked the ${RIDE[x.ride]||'vacuum'} best.`,x=>({fan:'chauffeur_fan',vacuum:'chauffeur_vac',board:'chauffeur_board'})[x.ride]||'chauffeur_vac'),
 T('legend','The Last-Second Legend',78,(e,x)=>x.end.finish&&x.end.finishT>=29?x.end.finishT:0,'I\'d already closed my eyes.','legend'),
 T('evict','The Hat Eviction Service',76,e=>{ const h=all(e,'hatLost'); return h.length>=2?h[1].t:0; },'Maybe it wants its own adventure.','evict'),
 T('aviation','Minister of Aviation',74,e=>last(all(e,'air',a=>a.s>=4)),x=>x.shelf?'I saw the top of the bookshelf!':'Are clouds always that close?',x=>x.shelf?'aviation':'aviation2'),
 T('alibi','Grandma\'s Best Alibi',72,e=>{ const f=all(e,'fooled'); return f.length>=2?last(f):0; },'We were on that shelf all day.','alibi'),
 T('stunt','My Stunt Double',70,e=>last(all(e,'combo')),'My ears are still catching up.','stunt'),
 T('floor','The Floor Is Optional',68,e=>last(all(e,'nofloor')),'Is the carpet in trouble?','floor'),
 T('mover','The Furniture Mover',66,e=>last(all(e,'sofa')),x=>x.window?'I liked it by the window too.':'The sofa needed a walk.',x=>x.window?'mover':'mover2'),
 T('heights','The Reason I Fear Heights',64,e=>last(all(e,'fall')),'I\'m taking the stairs tomorrow.','heights'),
 T('cameback','The One Who Came Back',62,e=>last(all(e,'cameback')),'I told him you\'d come.','cameback'),
 T('banana','The Banana Dealer',58,e=>{ const b=all(e,'banana'); return b.length>=3?b[2].t:0; },'I only asked for one.','banana'),
 T('cuddler','Professional Cuddler',54,e=>{ const h=all(e,'hug'); return h.length>=2?last(h):0; },'Can we do the quiet bit again?','cuddler'),
 T('dropped','The One Who Dropped Me',50,e=>last(all(e,'dropped')),'I\'m going to need a little ironing.','dropped'),
 T('adult','The Responsible Adult',44,(e,x)=>x.end.finish&&(x.end.supported||x.end.ride)&&x.end.fluff>=99.5?RUN:0,'Grandma says you can come back.','adult'),
 T('calm','The Calm Lap',34,(e,x)=>last(all(e,'rest'))||(!x.busy?RUN:0),'I like sitting with you.','calm'),
 T('sitter','My Very First Sitter',30,(e,x)=>x.first?RUN:0,'You came! I saved you a seat.','sitter'),
 T('uncle','The Fun Uncle',20,(e,x)=>x.busy?Math.max(1,last(all(e,'delight'))):0,x=>x.end.finish?'Again. Before she gets back.':'What do we tell Grandma?',x=>x.end.finish?'uncle':'uncle2')];
// rare beats common; then a title you do not own yet; then whatever happened last
export function verdict(ev,end,r,ctx={}){
  const rides=all(ev,'delight',d=>d.v), x={r,end,scen:ctx.scen,photo:ctx.photo||0,first:!!ctx.first,busy:has(ev,'delight')||has(ev,'trick')||all(ev,'move').length>0,ride:rides.length?rides[rides.length-1].v:null,window:has(ev,'sofa',s=>s.window),shelf:has(ev,'air',a=>a.shelf)};
  const own=new Set(ctx.owned||[]), ok=TITLES.map(t=>({t,at:t.when(ev,x)})).filter(o=>o.at>0); if(!ok.length) ok.push({t:TITLES.find(t=>t.id==='calm'),at:RUN});
  ok.sort((a,b)=>(Math.floor(b.t.rare/10)-Math.floor(a.t.rare/10))||(own.has(a.t.id)-own.has(b.t.id))||(b.t.rare-a.t.rare)||(b.at-a.at)); const {t,at}=ok[0]; const f=v=>typeof v==='function'?v(x):v; return {id:t.id,name:t.name,line:f(t.line),say:f(t.say),t:Math.min(at,RUN-.02),also:ok.slice(1).map(o=>o.t.id)}; }
// ---- setups
export const rng=s=>{ let a=(s*2654435761)>>>0||7; return ()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
export const SCEN=['sofa','gran','moon'];
export const daily=(d=new Date())=>{ const n=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); return {scen:SCEN[n%3],seed:1000+n%9000,day:n}; };
export const packLink=o=>btoa(unescape(encodeURIComponent(JSON.stringify([VERSION,SCEN.indexOf(o.scen),o.seed,o.target,o.note||''])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export function readLink(s){ try{ const a=JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))); if(!Array.isArray(a)||!SCEN[a[1]]||!Number.isInteger(a[2])||a[2]<1||a[2]>1e6) return null; return {v:a[0],scen:SCEN[a[1]],seed:a[2],target:Math.max(0,Math.min(100,a[3]|0)),note:String(a[4]||'').slice(0,80),old:a[0]!==VERSION}; }catch{ return null; } }
