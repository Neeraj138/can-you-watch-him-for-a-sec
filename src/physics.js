import * as THREE from 'three'; import RAPIER from '@dimforge/rapier3d-compat';
export {RAPIER}; const V=(x,y,z)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion();
export const G={STATIC:1,PROP:2,CAPS:4,LIMB:8}; export const grp=(m,f)=>((m<<16)|f)>>>0; export const DT=1/120;
export async function makeWorld(){ await RAPIER.init(); const w=new RAPIER.World({x:0,y:-9.81,z:0}); w.timestep=DT; w.integrationParameters.numSolverIterations=8; return w; }
// one rigid body per stuffed section: [bone, end point bone or offset, radius, mass, parent, stiffness, damping]
const SEG=[['hips','spine',.100,2.2,null,0,0],['chest','neck',.098,2.6,'hips',3.4,.26],['head',null,.115,1.7,'chest',1.4,.085],
 ...['L','R'].flatMap(s=>[['arm'+s,'fore'+s,.048,.55,'chest',.24,.018],['fore'+s,'hand'+s,.043,.6,'arm'+s,.17,.012],['leg'+s,'shin'+s,.060,.85,'hips',.38,.028],['shin'+s,'foot'+s,.050,.8,'leg'+s,.25,.020]])];
export class Doll{
  constructor(world,jax){ this.w=world; this.j=jax; this.on=false; this.b={}; this.list=[]; const B=jax.bones; jax.root.updateMatrixWorld(true);
    const wp=n=>jax.restPos[n].clone();
    for(const [n,e,r,m,p,k,c] of SEG){ const rb=world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setCanSleep(false).setCcdEnabled(true).setAngularDamping(.6).setLinearDamping(.05)); const o=wp(n); let cd;
      if(n==='head') cd=RAPIER.ColliderDesc.ball(.130).setTranslation(0,.116,-.008);
      else{ const a=V(0,0,0),b=wp(e).sub(o); if(n==='chest') a.set(0,-.05,0); const L=a.distanceTo(b),q=Q().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()),mid=a.clone().add(b).multiplyScalar(.5); cd=RAPIER.ColliderDesc.capsule(Math.max(L/2-(n==='hips'||n==='chest'?.03:0),.01),r).setTranslation(mid.x,mid.y,mid.z).setRotation(q); }
      cd.setMass(m).setFriction(.95).setRestitution(.12).setCollisionGroups(grp(G.LIMB,G.PROP)); const col=world.createCollider(cd,rb); const extra=[];
      if(/^fore|^shin/.test(n)){ const s=n.slice(-1),h=n[0]==='f'?'fingers'+s:'toes'+s,c=wp(h).sub(o); extra.push(world.createCollider(RAPIER.ColliderDesc.ball(.033).setTranslation(c.x,c.y,c.z).setMass(.12).setFriction(1).setCollisionGroups(grp(G.LIMB,G.PROP)),rb)); }
      if(n==='head') extra.push(world.createCollider(RAPIER.ColliderDesc.ball(.056).setTranslation(0,.022,.098).setMass(.15).setFriction(.9).setCollisionGroups(grp(G.LIMB,G.PROP)),rb));
      const it={n,rb,cols:[col,...extra],p,k,c,bone:B[n]}; this.b[n]=it; this.list.push(it); }
    this.handles=new Map(this.list.flatMap(i=>i.cols.map(c=>[c.handle,i]))); this.joints=[]; this.sleepT=0; }
  world_(it,p,q){ it.bone.getWorldPosition(p); it.bone.getWorldQuaternion(q); }
  follow(){ const p=V(),q=Q(); for(const it of this.list){ this.world_(it,p,q); it.prev??=p.clone(); it.vel=p.clone().sub(it.prev).divideScalar(Math.max(this.dt||1/60,1/240)); it.prev.copy(p); it.rb.setNextKinematicTranslation(p); it.rb.setNextKinematicRotation(q); } }
  start(vel){ if(this.on) return; this.on=true; this.sleepT=0; const p=V(),q=Q(); this.rest={};
    for(const it of this.list){ this.world_(it,p,q); it.rb.setBodyType(RAPIER.RigidBodyType.Dynamic,true); it.rb.setTranslation(p,true); it.rb.setRotation(q,true); const v=it.vel?it.vel.clone().clampLength(0,3).multiplyScalar(.5):V(0,0,0); if(vel) v.add(vel); it.rb.setLinvel(v,true); it.rb.setAngvel({x:0,y:0,z:0},true); for(const c of it.cols) c.setCollisionGroups(grp(G.LIMB,G.STATIC|G.PROP)); }
    for(const it of this.list) if(it.p){ const pa=this.b[it.p],a=this.j.restPos[it.n].clone().sub(this.j.restPos[it.p]); this.joints.push(this.w.createImpulseJoint(RAPIER.JointData.spherical(a,{x:0,y:0,z:0}),pa.rb,it.rb,true)); } }
  stop(){ if(!this.on) return; this.on=false; for(const j of this.joints) this.w.removeImpulseJoint(j,true); this.joints=[]; for(const it of this.list){ it.rb.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true); it.prev=null; for(const c of it.cols) c.setCollisionGroups(grp(G.LIMB,G.PROP)); } }
  // stuffing: every section springs softly back toward its resting angle, equal and opposite on its neighbour
  stuff(){ const qc=Q(),qp=Q(),e=V(); for(const it of this.list){ if(!it.p) continue; const pa=this.b[it.p]; qc.copy(it.rb.rotation()); qp.copy(pa.rb.rotation()).multiply(this.j.flop[it.n]); qc.multiply(qp.invert()); if(qc.w<0) qc.set(-qc.x,-qc.y,-qc.z,-qc.w);
      const s=Math.sqrt(Math.max(0,1-qc.w*qc.w)),an=2*Math.acos(Math.min(1,qc.w)); e.set(qc.x,qc.y,qc.z).multiplyScalar(s<1e-5?2:an/s); const stiff=it.k*(1+Math.max(0,an-1.1)*2.5),wc=it.rb.angvel(),wp=pa.rb.angvel();
      const t={x:(-stiff*e.x-it.c*(wc.x-wp.x))*DT,y:(-stiff*e.y-it.c*(wc.y-wp.y))*DT,z:(-stiff*e.z-it.c*(wc.z-wp.z))*DT}; it.rb.applyTorqueImpulse(t,true); pa.rb.applyTorqueImpulse({x:-t.x,y:-t.y,z:-t.z},true); } }
  pull(g){ const rb=g.it.rb,p=V().copy(g.local).applyQuaternion(Q().copy(rb.rotation())).add(rb.translation()),v=rb.velocityAtPoint(p),d=V().copy(g.target).sub(p).multiplyScalar(11).clampLength(0,7); rb.applyImpulseAtPoint({x:(d.x-v.x)*.42,y:(d.y-v.y)*.42+.95*DT*9.81*11*.5,z:(d.z-v.z)*.42},p,true); g.at=p; }
  speed(){ let s=0; for(const it of this.list){ const v=it.rb.linvel(); s=Math.max(s,Math.hypot(v.x,v.y,v.z)); } return s; }
}
export class Vine{
  constructor(world,scene,top,len,mat,leaf){ this.n=Math.round(len/.3); this.L=len/this.n; this.w=world; this.seg=[]; let prev=world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(top.x,top.y,top.z)); this.top=top;
    for(let i=0;i<this.n;i++){ const rb=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(top.x,top.y-this.L*(i+.5),top.z).setLinearDamping(.12).setAngularDamping(1.2)); rb.setAdditionalSolverIterations(12); world.createCollider(RAPIER.ColliderDesc.capsule(this.L/2-.02,.02).setMass(1.1).setCollisionGroups(grp(G.PROP,G.STATIC)),rb);
      world.createImpulseJoint(RAPIER.JointData.spherical(i?{x:0,y:-this.L/2,z:0}:{x:0,y:0,z:0},{x:0,y:this.L/2,z:0}),prev,rb,true); prev=rb; this.seg.push(rb); }
    this.R=9; this.S=this.n*3; const g=new THREE.BufferGeometry(),nv=(this.S+1)*(this.R+1); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(nv*3),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(nv*3),3)); const uv=new Float32Array(nv*2),id=[]; for(let i=0;i<=this.S;i++) for(let j=0;j<=this.R;j++){ const k=i*(this.R+1)+j; uv[k*2]=j/this.R; uv[k*2+1]=i*.35; if(i<this.S&&j<this.R) id.push(k,k+1,k+this.R+1,k+1,k+this.R+2,k+this.R+1); } g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setIndex(id);
    this.mesh=new THREE.Mesh(g,mat); this.mesh.frustumCulled=false; this.mesh.castShadow=this.mesh.receiveShadow=true; scene.add(this.mesh); this.leaf=leaf; this.lm=[]; if(leaf){ this.leaves=new THREE.InstancedMesh(leaf.geometry,leaf.material,this.n*3); this.leaves.castShadow=true; this.leaves.frustumCulled=false; scene.add(this.leaves); for(let i=0;i<this.n*3;i++) this.lm.push([Math.random(),Math.random()*6.28,.10+.10*Math.random(),Math.random()*.9+.5]); } this.draw(); }
  points(){ const p=[V().copy(this.top)]; const q=Q(); for(const s of this.seg) p.push(V(0,-this.L/2,0).applyQuaternion(q.copy(s.rotation())).add(s.translation())); return p; }
  draw(){ const c=new THREE.CatmullRomCurve3(this.points()),P=this.mesh.geometry.attributes.position,N=this.mesh.geometry.attributes.normal,p=V(),t=V(),a=V(),b=V(); let k=0; for(let i=0;i<=this.S;i++){ const u=i/this.S; c.getPoint(u,p); c.getTangent(u,t); a.set(1,0,.2).cross(t).normalize(); b.crossVectors(t,a); const r=.021+.004*Math.sin(i*1.9)+(i===this.S?-.016:0); for(let j=0;j<=this.R;j++,k++){ const h=j/this.R*6.2832,cx=Math.cos(h),sx=Math.sin(h); N.setXYZ(k,a.x*cx+b.x*sx,a.y*cx+b.y*sx,a.z*cx+b.z*sx); P.setXYZ(k,p.x+N.getX(k)*r,p.y+N.getY(k)*r,p.z+N.getZ(k)*r); } } P.needsUpdate=N.needsUpdate=true;
    if(this.leaves){ const m=new THREE.Matrix4(),q=Q(),e=new THREE.Euler(),s=V(); this.lm.forEach(([u,h,z,d],i)=>{ c.getPoint(u,p); q.setFromEuler(e.set(d,h,0,'YXZ')); m.compose(p,q,s.setScalar(z)); this.leaves.setMatrixAt(i,m); }); this.leaves.instanceMatrix.needsUpdate=true; } }
  nearest(p,minI=2){ let b=null,d=9; for(let i=minI;i<this.n;i++){ const t=this.seg[i].translation(),q=Math.hypot(t.x-p.x,t.y-p.y,t.z-p.z); if(q<d){d=q;b=i;} } return {i:b,d}; }
}
