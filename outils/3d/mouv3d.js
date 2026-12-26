// Mouvements en 3D : le corps (corps3d.bin), le materiel, l'animation et le zoom sur les muscles.
// Assemble avec three.js par esbuild -> ../../mouv3d.js
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {EXOS} from './exos.js';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),arr=a=>v(a[0],a[1],a[2]),mel=(a,b,t)=>a+(b-a)*t,dx=t=>t*t*(3-2*t);

/* ---------- corps ---------- */
let corpsP;
function lireCorps(src){return corpsP||(corpsP=(async()=>{
  await MeshoptDecoder.ready;const b=typeof src==='string'?await(await fetch(src)).arrayBuffer():src,hl=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl)));
  let o=4+hl;const lit=(i,s)=>{const r=new Uint8Array(h.n*s);MeshoptDecoder.decodeVertexBuffer(r,h.n,s,new Uint8Array(b,o,h.t[i]));o+=h.t[i];return r.buffer};
  const pos=new Uint16Array(lit(0,8)),nor=new Int8Array(lit(1,4)),inf=new Uint8Array(lit(2,4)),fib=new Int16Array(lit(3,4)),os=new Uint8Array(lit(4,4)),pds=new Uint8Array(lit(5,4)),ix=new Uint8Array(h.i*4);MeshoptDecoder.decodeIndexBuffer(ix,h.i,4,new Uint8Array(b,o,h.t[6]));
  const P=new Float32Array(h.n*3);for(let i=0;i<h.n;i++)for(let c=0;c<3;c++)P[i*3+c]=pos[i*4+c]/20000-1;
  const F=new Float32Array(h.n*2);for(let i=0;i<h.n;i++){F[i*2]=fib[i*2]/40;F[i*2+1]=fib[i*2+1]/32000}
  return {h,P,nor,inf,F,os,pds,ix:new Uint32Array(ix.buffer)}})().catch(e=>{corpsP=null;throw e}))}

// repere [axe, charniere, axe x charniere] -> rotation
const rep=(a,b)=>{a=a.clone().normalize();const c=a.clone().cross(b).normalize(),d=c.clone().cross(a);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,d,c))};
function torsion(q,axe){const p=axe.x*q.x+axe.y*q.y+axe.z*q.z;const t=new T.Quaternion(axe.x*p,axe.y*p,axe.z*p,q.w);if(t.lengthSq()<1e-9)return new T.Quaternion();t.normalize();if(t.w<0)t.set(-t.x,-t.y,-t.z,-t.w);return t}
// membre presque tendu : on arrive en douceur a la limite, sans claquer l'articulation
const doux=(L,mx)=>{const s=.012,a=mx-s;return L<=a?L:a+s*(1-Math.exp(-(L-a)/s))};
const fraction=(q,k)=>new T.Quaternion().slerp(q,k);
class Corps{
  constructor(d){
    this.d=d;const {h}=d,g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(d.P,3));g.setAttribute('normal',new T.BufferAttribute(d.nor,4,true));g.setAttribute('aInf',new T.BufferAttribute(d.inf,4,true));g.setAttribute('aFib',new T.BufferAttribute(d.F,2));
    this.act=new Uint8Array(h.n*4);g.setAttribute('aAct',this.aAct=new T.BufferAttribute(this.act,4,true));for(let i=0;i<h.n;i++){const l=d.inf[i*4];this.act[i*4+2]=Math.round((Math.sin(l*12.9898)*43758.5453%1+1)%1*255);this.act[i*4+3]=0}g.setAttribute('skinIndex',new T.BufferAttribute(d.os,4));g.setAttribute('skinWeight',new T.BufferAttribute(d.pds,4,true));g.setIndex(new T.BufferAttribute(d.ix,1));
    this.u={uEffort:{value:0},uZoom:{value:0},uCalme:{value:0}};
    const m=this.mat=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.47,sheen:.18,sheenRoughness:.6,sheenColor:new T.Color(0x99908a)});m.onBeforeCompile=s=>{Object.assign(s.uniforms,this.u);
      s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aInf;attribute vec2 aFib;attribute vec4 aAct;uniform float uEffort;varying float vFib,vTen,vMat,vBord,vAo;varying vec4 vAct;varying vec3 vR;`).replace('#include <begin_vertex>',`#include <begin_vertex>
vFib=aFib.x;vTen=aFib.y;vAct=aAct;vMat=aInf.w;vBord=aInf.y;vAo=aInf.z;vR=position;transformed+=normal*max(aAct.x,aAct.y)*uEffort*smoothstep(.0,1.,aInf.y)*.0055;`);
      s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform float uEffort,uZoom,uCalme;varying float vFib,vTen,vMat,vBord,vAo;varying vec4 vAct;varying vec3 vR;float gRel;
float hs(float n){return fract(sin(n*127.1)*43758.5453);}
float br(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hs(i),hs(i+1.),f);}`).replace('#include <color_fragment>',`
float bd=smoothstep(.04,.62,vBord),px=fwidth(vFib),wob=sin(vR.y*47.+vR.x*39.)*.30+sin(vR.z*59.)*.25,fx=vFib+wob;
// fibres a trois echelles : fines de pres, faisceaux de loin
float f1=(br(fx*1.7)-.5)*smoothstep(.75,.15,px),f2=(br(fx*.62+9.)-.5)*smoothstep(2.1,.45,px),f3=(br(fx*.24+31.)-.5)*smoothstep(6.,1.6,px),f4=(br(fx*.105+5.)-.5)*smoothstep(12.,4.,px);
float fin=f1*.6+f2*.85+f3*.95+f4*.16;
fin*=smoothstep(.06,.32,px/max(length(fwidth(vR))*1000.,1e-4));
float tet=smoothstep(1.625,1.66,vR.y);fin*=1.-.9*smoothstep(1.535,1.565,vR.y);
float te=smoothstep(.52,.92,vTen+(f1*.35+f2*.5+f3*.6+f4*.4)*smoothstep(1.02,.7,vTen)*(1.-.9*tet)*.75),pl=smoothstep(.05,.75,vTen),tt=vAct.z-.5;
vec3 chair=mix(vec3(.46,.060,.044),vec3(.54,.095,.066),vAct.z);chair*=1.+tt*.12;float ven=smoothstep(.04,.80,vMat);
chair=mix(chair*.62,vec3(.66,.185,.130),ven*.82);chair=mix(chair,vec3(.80,.47,.40),pl*.45);chair=mix(chair,chair*vec3(.58,.40,.38),smoothstep(.0,-.55,fin));chair=mix(chair,vec3(.90,.52,.42),smoothstep(.02,.62,fin)*(.40+.42*ven));
vec3 nacre=mix(vec3(.62,.555,.545),vec3(.70,.645,.61),smoothstep(.8,1.,vTen))*(1.+fin*.16);chair=mix(chair,nacre,te);
float a1=smoothstep(.12,.8,vAct.x),a2=smoothstep(.12,.8,vAct.y),a=max(a1,a2),e=mix(.55,1.,uEffort);
vec3 r1=vec3(.82,.010,.008),r2=vec3(.98,.235,.012);
r1=mix(r1,r1*.13,smoothstep(.09,-.36,fin));r2=mix(r2,r2*.22,smoothstep(.06,-.42,fin));r1=mix(r1,vec3(1.,.33,.27),smoothstep(.10,.65,fin)*.62);r2=mix(r2,vec3(1.,.62,.32),smoothstep(.10,.65,fin)*.6);
vec3 ca=mix(r2,r1,a1/max(a1+a2,.001))*e;ca=mix(ca,nacre*vec3(1.,.72,.62),te*.45);
chair=mix(chair,mix(vec3(dot(chair,vec3(.3,.6,.1))),chair,.88)*.86,uCalme);vec3 c0=mix(chair,ca,a);
diffuseColor.rgb=c0*mix(vec3(.24,.09,.08),vec3(1.),max(bd,te))*mix(vec3(.40,.28,.26),vec3(1.),min(1.,vAo+te*.45));gRel=fin*.00050*(1.-te*.6);
if(vTen<-.3){vec2 oe=vec2(abs(vR.x)-.0306,vR.y-1.6856);float ro=length(oe);vec3 iris=mix(vec3(.20,.095,.035),vec3(.045,.02,.01),smoothstep(.0036,.0060,ro));iris=mix(vec3(.004),iris,smoothstep(.0022,.0027,ro));
diffuseColor.rgb=mix(iris,vec3(.62,.58,.55),smoothstep(.0058,.0064,ro))*mix(.45,1.,smoothstep(.0085,.0015,oe.y));diffuseColor.rgb+=vec3(.8)*smoothstep(.0013,.0008,length(vec2(vR.x,vR.y)-vec2(vR.x>0.?.0322:-.0290,1.6880)));gRel=0.;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(gRel)*r1+dFdy(gRel)*r2);normal=normalize(max(abs(dt),1e-9)*normal-gr);
float fa=clamp(dot(normal,normalize(vViewPosition)),0.,1.);diffuseColor.rgb*=mix(vec3(.40,.27,.26),vec3(1.06),smoothstep(.05,.80,fa));}`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(1.,.05,.02)*a*uEffort*.02*bd*(1.-te);`)};
    const J=this.J={},N=h.os;N.forEach((n,i)=>{const p=n==='Bras0'?h.joints.Bras:n==='AvBras2'?h.joints.AvBras:n==='Doigts1'?h.fd1:n==='Doigts2'?h.fd2:n==='Pouce'?h.fpouce:h.joints[n];if(i<5)J[n]=arr(p);else{J[n+'G']=arr(p);J[n+'D']=arr(p).multiply(v(-1,1,1))}});
    this.noms=[...N.slice(0,5),...N.slice(5).map(n=>n+'G'),...N.slice(5).map(n=>n+'D')];
    this.b={};const bones=this.noms.map(n=>{const o=new T.Bone();o.position.copy(J[n]);this.b[n]=o;return o}),inv=this.noms.map(n=>new T.Matrix4().makeTranslation(J[n].clone().negate()));
    this.mesh=new T.SkinnedMesh(g,m);bones.forEach(o=>this.mesh.add(o));this.mesh.bind(new T.Skeleton(bones,inv),new T.Matrix4());this.mesh.frustumCulled=false;this.mesh.castShadow=this.mesh.receiveShadow=true;
    this.R={};for(const c of 'GD'){const s=c==='G'?1:-1,mi=a=>arr(a).multiply(v(s,1,1)),u=J['AvBras'+c].clone().sub(J['Bras'+c]).normalize(),w=J['Main'+c].clone().sub(J['AvBras'+c]).normalize(),d=mi(h.main.doigts),p=mi(h.main.pouce),k=mi(h.main.dos);
      this.R[c]={u,w,l1:J['AvBras'+c].distanceTo(J['Bras'+c]),l2:J['Main'+c].distanceTo(J['AvBras'+c]),hb:u.clone().cross(w).normalize(),d,p,k,prise:d.clone().multiplyScalar(.086).addScaledVector(k,-.0315),cr:p.clone().multiplyScalar(k.clone().cross(d).dot(p)>0?1:-1),
        t:J['Tibia'+c].clone().sub(J['Cuisse'+c]).normalize(),q:J['Pied'+c].clone().sub(J['Tibia'+c]).normalize(),m1:J['Tibia'+c].distanceTo(J['Cuisse'+c]),m2:J['Pied'+c].distanceTo(J['Tibia'+c])}}
  }
  muscles(prim,sec){this.u.uCalme.value=prim.length+sec.length?1:0;[prim,sec].forEach((l,c)=>this.allume(l,c));this.aAct.needsUpdate=true}
  allume(noms,canal){const niv=this.d.h.noms.map(n=>noms.includes(n)?255:0),L=this.d.inf;const n=L.length/4,I=this.d.ix;let a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=niv[L[i*4]]||0;
    if(!this.deg){this.deg=new Float32Array(n);for(let i=0;i<I.length;i++)this.deg[I[i]]+=2}for(let k=0;k<3;k++){const b=new Float32Array(n);for(let t=0;t<I.length;t+=3){const x=I[t],y=I[t+1],z=I[t+2];b[x]+=a[y]+a[z];b[y]+=a[x]+a[z];b[z]+=a[x]+a[y]}for(let i=0;i<n;i++)b[i]=.35*a[i]+.65*b[i]/(this.deg[i]||1);a=b}for(let i=0;i<n;i++)this.act[i*4+canal]=Math.round(a[i])}
  centre(noms,cote){ // milieu d'un muscle dans la pose actuelle
    const N=this.d.h.noms,ids=new Set(noms.map(n=>N.indexOf(n))),L=this.d.inf,P=this.d.P,o=v(),t=v();let n=0;this.mesh.updateMatrixWorld(true);this.mesh.skeleton.update();for(let i=0;i<L.length/4;i+=7)if(ids.has(L[i*4])&&(!cote||P[i*3]*cote>0)){t.fromBufferAttribute(this.mesh.geometry.attributes.position,i);this.mesh.applyBoneTransform(i,t);o.add(t);n++}return n?o.divideScalar(n):o}
  pose(p){
    const {J,b}=this,Q=(e)=>e?(e.isQuaternion?e:new T.Quaternion().setFromEuler(new T.Euler(e[0]||0,e[1]||0,e[2]||0,'YXZ'))):new T.Quaternion();
    const W={},pl=(n,par,q)=>{W[n]={p:W[par].p.clone().add(J[n].clone().sub(J[par]).applyQuaternion(W[par].q)),q}};
    W.Bassin={p:arr(p.bassin),q:Q(p.rot)};pl('Dos1','Bassin',W.Bassin.q.clone().multiply(Q(p.dos1)));pl('Dos2','Dos1',W.Dos1.q.clone().multiply(Q(p.dos2)));pl('Cou','Dos2',W.Dos2.q.clone().multiply(Q(p.cou)));pl('Tete','Cou',W.Cou.q.clone().multiply(Q(p.tete)));
    for(const c of 'GD'){const s=c==='G'?1:-1,r=this.R[c],m=p['main'+c]||p.main,G=arr(m.prise),X=s,mx=a=>v(a[0]*X,a[1],a[2]);if(!p['main'+c])G.x*=X;
      // main : axe des doigts et cote du pouce
      const hd=mx(m.doigts).normalize(),po=mx(m.pouce).normalize(),qm=rep(hd,po).multiply(rep(r.d,r.p).invert()),wr=G.clone().sub(r.prise.clone().applyQuaternion(qm));
      const cl=[...(p.clav||[0,0])];{const o0=W.Dos2.p.clone().add(J['Bras'+c].clone().sub(J.Dos2).applyQuaternion(W.Dos2.q)),dl=wr.clone().sub(o0).normalize().applyQuaternion(W.Dos2.q.clone().invert()),h=Math.max(0,Math.min(1,(dl.y+.15)/1.05)),av=Math.max(0,dl.z);cl[0]=Math.max(cl[0],mel(cl[0],.40,h*h*(3-2*h)));cl[1]+=.05*av*(1-h)}let qc=W.Dos2.q.clone().multiply(Q([0,-s*cl[1],s*cl[0]]));pl('Clav'+c,'Dos2',qc);pl('Bras'+c,'Clav'+c,null);
      const S=W['Bras'+c].p,dv=wr.clone().sub(S);let L=dv.length();const mxL=(r.l1+r.l2)*.9985;{const l=doux(L,mxL);if(l<L){wr.copy(S).addScaledVector(dv,l/L);L=l}}const D=dv.normalize(),pol=mx(m.coude),e=pol.addScaledVector(D,-pol.dot(D)).normalize(),A=(r.l1*r.l1-r.l2*r.l2+L*L)/(2*L),H=Math.sqrt(Math.max(r.l1*r.l1-A*A,0));
      const E=S.clone().addScaledVector(D,A).addScaledVector(e,H),hin=D.clone().cross(e).negate(),q1=rep(E.clone().sub(S),hin).multiply(rep(r.u,r.hb).invert()),q2=rep(wr.clone().sub(E),hin).multiply(rep(r.w,r.hb).invert());
      const t1=torsion(qc.clone().invert().multiply(q1),r.u);W['Bras0'+c]={p:S,q:q1.clone().multiply(fraction(t1,.65).invert())};W['Bras'+c]={p:S,q:q1};
      const t2=torsion(q2.clone().invert().multiply(qm),r.w);W['AvBras'+c]={p:E,q:q2.clone().multiply(fraction(t2,.12))};W['AvBras2'+c]={p:E,q:q2.clone().multiply(fraction(t2,.8))};W['Main'+c]={p:wr,q:qm};
      const f=m.ferme??1,pli=(a,k)=>new T.Quaternion().setFromAxisAngle(r.cr,a*k);pl('Doigts1'+c,'Main'+c,qm.clone().multiply(pli(1.15,f)));pl('Doigts2'+c,'Doigts1'+c,W['Doigts1'+c].q.clone().multiply(pli(1.05,f)));
      pl('Pouce'+c,'Main'+c,qm.clone().multiply(new T.Quaternion().setFromAxisAngle(r.d,s*-.55*f)).multiply(pli(.35,f)));
      // jambe
      const j=p['pied'+c]||p.pied,An=arr(j.p);if(!p['pied'+c])An.x*=X;const H0=W.Bassin.p.clone().add(J['Cuisse'+c].clone().sub(J.Bassin).applyQuaternion(W.Bassin.q)),dj=An.clone().sub(H0);let M=dj.length();const mM=(r.m1+r.m2)*.999;{const l=doux(M,mM);if(l<M){An.copy(H0).addScaledVector(dj,l/M);M=l}}const Dj=dj.normalize(),pg=mx(j.genou),eg=pg.addScaledVector(Dj,-pg.dot(Dj)).normalize(),Aj=(r.m1*r.m1-r.m2*r.m2+M*M)/(2*M),Hj=Math.sqrt(Math.max(r.m1*r.m1-Aj*Aj,0)),K=H0.clone().addScaledVector(Dj,Aj).addScaledVector(eg,Hj),hj=Dj.clone().cross(eg),x0=v(1,0,0);
      const qf=rep(K.clone().sub(H0),hj.clone()).multiply(rep(r.t,x0.clone().negate()).invert()),qt=rep(An.clone().sub(K),hj).multiply(rep(r.q,x0.clone().negate()).invert());W['Cuisse'+c]={p:H0,q:qf};W['Tibia'+c]={p:K,q:qt};W['Pied'+c]={p:An,q:Q([j.pointe||0,s*(j.ouvre||0),0])}}
    for(const n of this.noms){b[n].position.copy(W[n].p);b[n].quaternion.copy(W[n].q)}this.W=W}
}

/* ---------- materiel ---------- */
function atelier(){
  const M={acier:new T.MeshStandardMaterial({color:0xd3d6da,metalness:1,roughness:.24}),grip:new T.MeshStandardMaterial({color:0x9a9da2,metalness:1,roughness:.48}),tapis:new T.MeshStandardMaterial({color:0x2b3a44,roughness:.85}),cadre:new T.MeshStandardMaterial({color:0x26282c,metalness:.55,roughness:.42}),cuir:new T.MeshStandardMaterial({color:0x141414,roughness:.62}),rouge:new T.MeshStandardMaterial({color:0xd5281f,roughness:.55}),gomme:new T.MeshStandardMaterial({color:0x101011,roughness:.78}),couture:new T.MeshStandardMaterial({color:0x5c1a16,roughness:.7})};
  // moletage de la barre
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,64,64);x.lineWidth=5;for(const [k,d] of [['#bbb',1],['#333',-1]]){x.strokeStyle=k;for(let i=-64;i<128;i+=16){x.beginPath();x.moveTo(i,d>0?0:64);x.lineTo(i+64,d>0?64:0);x.stroke()}}const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,60);M.grip.bumpMap=t;M.grip.bumpScale=1.2;
  // grain du cuir
  const c2=document.createElement('canvas');c2.width=c2.height=128;const y=c2.getContext('2d'),im=y.createImageData(128,128);for(let i=0;i<im.data.length;i+=4){const g=120+Math.random()*50;im.data.set([g,g,g,255],i)}y.putImageData(im,0,0);const t2=new T.CanvasTexture(c2);t2.wrapS=t2.wrapT=T.RepeatWrapping;t2.repeat.set(5,5);M.cuir.bumpMap=t2;M.cuir.bumpScale=.35;
  const A={M,v,T,ombre(o){o.traverse(q=>{if(q.isMesh)q.castShadow=q.receiveShadow=true});return o},
    boite(l,h,p,m,r=.01){return new T.Mesh(new RoundedBoxGeometry(l,h,p,4,Math.min(r,l/2.01,h/2.01,p/2.01)),M[m])},
    tube(a,b,r,m){const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),24),M[m]);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o},
    poutre(a,b,l,m){const d=b.clone().sub(a),o=A.boite(l,d.length(),l,m,.006);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o},
    coussin(l,p,h=.07){const g=new T.Group(),a=A.boite(l,h,p,'cuir',.026),s=A.boite(l*.94,.018,p*.97,'cadre',.004);s.position.y=-h/2-.006;const k=A.boite(l+.002,.0035,p+.002,'couture',.0015);k.position.y=-h*.18;g.add(a,s,k);return g},
    disque(r,e,m='rouge'){const p=[];const R=r;[[.026,-e/2],[.075,-e/2],[.08,-e*.30],[R*.80,-e*.30],[R*.84,-e/2],[R-.008,-e/2],[R,-e/2+.008],[R,e/2-.008],[R-.008,e/2],[R*.84,e/2],[R*.80,e*.30],[.08,e*.30],[.075,e/2],[.026,e/2]].forEach(q=>p.push(new T.Vector2(...q)));const o=new T.Group(),d=new T.Mesh(new T.LatheGeometry(p,72),M[m]);const n=new T.Mesh(new T.CylinderGeometry(.052,.052,e*1.04,40),M.acier);o.add(d,n);o.rotation.z=Math.PI/2;const g=new T.Group();g.add(o);return g},
    barre(disques=[[.225,.052,'rouge'],[.17,.034,'gomme']]){const g=new T.Group();g.add(A.tube(v(-.655,0,0),v(.655,0,0),.014,'acier'));for(const s of [-1,1]){g.add(A.tube(v(s*.17,0,0),v(s*.60,0,0),.0144,'grip'),A.tube(v(s*.655,0,0),v(s*1.07,0,0),.025,'acier'),A.tube(v(s*.64,0,0),v(s*.665,0,0),.037,'acier'));let x=.667;for(const [r,e,m] of disques){const d=A.disque(r,e,m);d.position.x=s*(x+e/2);x+=e+.002;g.add(d)}g.add(A.tube(v(s*x,0,0),v(s*(x+.026),0,0),.036,'gomme'))}return g}};
  return A}

/* ---------- scene ---------- */
const CSS=`.m3d{position:relative;border-radius:16px;overflow:hidden;background:radial-gradient(120% 90% at 50% 30%,#34353a,#17181a 62%,#0d0d0e);touch-action:pan-y;user-select:none;-webkit-user-select:none}.m3d canvas{display:block;width:100%;height:auto;aspect-ratio:var(--m3r,4/4.3)}.m3d .m3n{position:absolute;left:14px;top:12px;color:#fff;font-weight:700;font-size:17px;opacity:0;transition:opacity .35s;pointer-events:none}.m3d .m3n small{display:block;font-weight:500;font-size:13px;opacity:.7}.m3d.z .m3n{opacity:1}.m3c{position:absolute;left:0;right:0;bottom:0;display:flex;gap:7px;padding:10px 12px;overflow-x:auto;scrollbar-width:none}.m3c::-webkit-scrollbar{display:none}.m3c button{flex:none;border:0;border-radius:99px;padding:9px 14px;min-height:40px;font:600 14px/1.2 inherit;font-family:inherit;color:#fff;background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.m3c button[aria-pressed=true]{background:#ff3b30}.m3c button i{display:inline-block;width:10px;height:10px;border-radius:9px;margin-right:7px;background:#ff2418}.m3c button i.o{background:#ff8a1c}.m3c button[aria-pressed=true] i{background:#fff}.m3d.l{touch-action:none}.m3d.l .m3n{right:72px}.m3d.l canvas{cursor:grab}.m3p{position:absolute;right:12px;top:12px;display:none;flex-direction:column;gap:8px}.m3d.l .m3p{display:flex}.m3p button{width:46px;height:46px;border:0;border-radius:50%;color:#fff;background:rgba(255,255,255,.16);display:grid;place-content:center;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}.m3p svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}.m3p button:focus-visible,.m3c button:focus-visible{outline:2px solid #fff;outline-offset:2px}`;
export {EXOS};
export async function monter(el,{exo='bench',corps='corps3d.bin',ratio,auto=true,test=false}={}){
  const D=EXOS[exo];if(!D)throw new Error('exo');if(!document.getElementById('m3css')){const s=document.createElement('style');s.id='m3css';s.textContent=CSS;document.head.appendChild(s)}
  const d=await lireCorps(corps);
  const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:test});r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=.92;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  el.classList.add('m3d');if(ratio)el.style.setProperty('--m3r',ratio);el.innerHTML='';el.appendChild(r.domElement);r.domElement.setAttribute('role','img');r.domElement.setAttribute('aria-label','Animation 3D du mouvement');
  const sc=new T.Scene(),pm=new T.PMREMGenerator(r);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.62;pm.dispose();
  const k=new T.DirectionalLight(0xfff4ea,2.7);k.position.set(1.6,3.4,2.0);k.castShadow=true;k.shadow.mapSize.set(2048,2048);const kc=k.shadow.camera;kc.left=kc.bottom=-1.6;kc.right=kc.top=1.6;kc.near=.5;kc.far=8;k.shadow.radius=5;k.shadow.bias=-.0004;k.shadow.normalBias=.012;const l2=new T.DirectionalLight(0xf6f2ff,2.7);l2.position.set(-2.4,1.8,-2.2);const l3=new T.DirectionalLight(0xffffff,.5);l3.position.set(-2,1,2.5);sc.add(k,k.target,l2,l3);
  const sol=new T.Mesh(new T.CircleGeometry(3,64),new T.ShadowMaterial({opacity:.5}));sol.rotation.x=-Math.PI/2;sol.receiveShadow=true;sc.add(sol);
  const src=String(D.materiel);if(D.libre===undefined)D.libre=/halteres\(/.test(src);if(D.barre===undefined)D.barre=/barre\(/.test(src);const co=new Corps(d);sc.add(co.mesh);co.muscles(D.prim,D.sec);const A=atelier(),mat=new T.Group();const maj=D.materiel(A,mat);A.ombre(mat);sc.add(mat);
  const cam=new T.PerspectiveCamera(30,1,.05,30),vue={d:arr(D.vue.dir).normalize(),c:arr(D.vue.c),r:D.vue.r};const calme=matchMedia('(prefers-reduced-motion: reduce)').matches;let vie=false,zoom=null,za=0,yaw=0,pit=0,vy=0,touche=false,libre=0,mort=false,vis=true;
  const cad=()=>{let t=0;return D.temps||[1.15,.35,1.9,.25]},TT=cad(),CY=D.cycle?3.2:TT.reduce((a,b)=>a+b),TC=Math.max(CY,3.2);
  // tempo humain : depart et arrivee en douceur, un passage difficile, des repetitions jamais tout a fait pareilles
  const ha=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)},mj=q=>q*q*q*(10-15*q+6*q*q),onde=(t,a,b=0)=>Math.sin(t*a+b)*.6+Math.sin(t*a*.53+b*2.1+1.3)*.4;
  const phase=t0=>{if(D.cycle)return [((t0/D.cycle)%1+1)%1,.78,0];const n=Math.floor(t0/CY),h=ha(n)-.5,h2=ha(n+50),T0=TT[0]*(1+h*.22),T2=TT[2]*(1+(ha(n+9)-.5)*.16),k1=(CY-T0-T2)/(TT[1]+TT[3]),T1=Math.max(.08,TT[1]*k1),haut=1-.022*h2,bas=.018*ha(n+20),bas2=.018*ha(n+21);let t=t0-n*CY;
    if(t<T0){const q=t/T0,g=q-.030*Math.sin(q*2*Math.PI)*(1+h2);return [mel(bas,haut,mj(Math.max(0,Math.min(1,g)))),.62+.38*Math.sin(Math.PI*Math.pow(q,.8)),1]}t-=T0;
    if(t<T1){const q=t/T1;return [haut+(1-haut)*.6*Math.sin(q*Math.PI),.62+.12*Math.sin(q*Math.PI),0]}t-=T1;
    if(t<T2){const q=t/T2;return [mel(haut,bas2,mj(Math.pow(q,.92))),.58-.18*Math.sin(q*Math.PI),-1]}return [bas2,.52,0]};
  // la vie autour du geste : respiration, tete, bassin et epaules qui accompagnent, sans lacher les prises ni bouger les pieds
  const POIDS=D.souple??1;let vf=0,fp=null,tp=0;
  const vivre=(p,t,f,e)=>{const dt=t-tp;if(fp!==null&&dt>0&&dt<.2)vf+=((f-fp)/dt-vf)*Math.min(1,dt*7);else vf=0;if(D.cycle)vf=0;fp=f;tp=t;
    const S=POIDS,so=Math.sin(t*2*Math.PI/CY-1.9),ef=Math.max(0,e-.62)*2.6,q={...p},pl=(k,x=0,y=0,z=0)=>{const a=p[k]||[0,0,0];q[k]=[a[0]+x,a[1]+y,a[2]+z]},v1=Math.max(-1,Math.min(1,vf));
    const br=.5+.5*so;q.bassin=[p.bassin[0]+S*.0045*onde(t,.9),p.bassin[1]+S*.0022*onde(t,1.3,2),p.bassin[2]+S*(.0040*onde(t,.75,4)-.006*v1)];
    pl('rot',S*.006*onde(t,.8,1),S*.010*onde(t,.6,3),S*.008*onde(t,.9));pl('dos1',S*(-.006*so+.010*v1),S*-.008*onde(t,.6,2.7),S*-.007*onde(t,.9,-.3));pl('dos2',-.020*br*S-.012*ef*S,S*.006*onde(t,.7),S*.004*onde(t,1.1));
    pl('cou',.012*br*S+.020*ef*S-.018*v1*S,S*.022*onde(t,.42,1),S*.010*onde(t,.5,2));pl('tete',-.028*ef*S+.014*onde(t,.7,5)*S,S*.030*onde(t,.37,.8),S*.014*onde(t,.45,3));
    const c=p.clav||[0,0];q.clav=[c[0]+S*(.012*br+.014*ef),c[1]+S*.010*v1];
    // les coudes et les genoux s'ouvrent un peu pendant l'effort, chaque cote a sa facon
    const cote=(m,s)=>{const c=m.coude;return {...m,coude:[c[0]+.10*ef+.05*onde(t,1.1,s*2),c[1]+.05*onde(t,.9,s),c[2]+.05*onde(t,1.0,s*3)],ferme:m.ferme===undefined?1:m.ferme<.5?m.ferme+.05*(1+onde(t,.8,s)):m.ferme}};
    const mir=m=>({...m,prise:[-m.prise[0],m.prise[1],m.prise[2]]});if(p.main){q.mainG=cote(p.mainG||p.main,1);q.mainD=cote(p.mainD||mir(p.main),2)}
    const gen=(j,s)=>({...j,genou:[j.genou[0]+.035*ef+.02*onde(t,.9,s*2),j.genou[1],j.genou[2]]}),mi2=j=>({...j,p:[-j.p[0],j.p[1],j.p[2]]});if(p.pied){q.piedG=gen(p.piedG||p.pied,1);q.piedD=gen(p.piedD||mi2(p.pied),2)}return q};
  // cible de zoom par muscle, calculee au milieu du mouvement
  const moy=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k),sou=D.souple??1;
  const compose=(f,t)=>{const p=D.pose(f),a=D.pose(phase(t+.09)[0]),d=D.pose(phase(Math.max(0,t-.16))[0]),q={...p};
    if(sou){for(const k of ['rot','dos1','dos2'])if(p[k])q[k]=moy(p[k],a[k],.75);for(const k of ['cou','tete'])if(p[k])q[k]=moy(p[k],d[k],.9);if(p.clav)q.clav=moy(p.clav,a.clav,.9);
      if(D.libre&&!p.mainG){const b=D.pose(phase(Math.max(0,t-.055-.03*Math.sin(t*.7)))[0]).main;q.mainG=p.main;q.mainD={...b,prise:[-b.prise[0],b.prise[1],b.prise[2]]}}}return q};
  const placer=(f,t,e)=>{const vif=t!==undefined&&!calme,p=vif?compose(f,t):D.pose(f);if(vif&&D.barre){const tr=Math.max(0,e-.7)*.0035*Math.sin(t*47)+.0035*onde(t,1.2),av=.004*onde(t,.95,2);p.main={...p.main,prise:[p.main.prise[0],p.main.prise[1]+tr,p.main.prise[2]+av]};if(p.b)p.b=[p.b[0]+tr,p.b[1]+av]}co.pose(vif?vivre(p,t,f,e):p);maj&&maj(f,p,co)};placer(.5);const cibles=D.zooms.map(z=>({...z,c:co.centre(z.m,z.cote||0),dir:arr(z.dir).normalize()}));
  const c=r.domElement,nom=document.createElement('div');nom.className='m3n';const bar=document.createElement('div');bar.className='m3c';el.append(nom,bar);const bt=[];const bouton=(t,z)=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.onclick=()=>{touche=true;va(z)};bar.appendChild(b);bt.push([b,z])};bouton(D.tourne?'Tour complet':'Mouvement',null);cibles.forEach(z=>{bouton(z.nom,z);const i=document.createElement('i');if(!z.m.some(n=>D.prim.includes(n)))i.className='o';bt[bt.length-1][0].prepend(i)});const LIB={libre:1};bouton('Vue libre',LIB);bar.insertBefore(bt[bt.length-1][0],bar.children[1]);
  // vue libre : tourner, zoomer (pincer, molette, boutons), se deplacer (deux doigts, clic droit), pause
  const L={on:false,c:v(),r:3,th:0,ph:1},ico={plus:'<path d="M12 5v14M5 12h14"/>',moins:'<path d="M5 12h14"/>',pause:'<path d="M9 6v12M15 6v12"/>',lire:'<path d="M8 5.5v13l10-6.5z" fill="currentColor"/>'},pan=document.createElement('div');pan.className='m3p';el.append(pan);let pause=false;
  const zr=k=>{L.r=Math.max(.32,Math.min(7,L.r*k))},pb=(k,lab,f)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',lab);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+ico[k]+'</svg>';b.onclick=f;pan.append(b);return b};
  pb('plus','Zoomer',()=>zr(.78));pb('moins','Dézoomer',()=>zr(1.28));const bp=pb('pause','Mettre en pause',()=>{pause=!pause;bp.firstChild.innerHTML=ico[pause?'lire':'pause'];bp.setAttribute('aria-label',pause?'Reprendre':'Mettre en pause')});
  const glisse=(dx,dy)=>{const h=c.clientHeight||400,k=2*L.r*Math.tan(cam.fov*Math.PI/360)/h,x=v().setFromMatrixColumn(cam.matrixWorld,0),y=v().setFromMatrixColumn(cam.matrixWorld,1);L.c.addScaledVector(x,-dx*k).addScaledVector(y,dy*k);L.c.x=Math.max(-1.3,Math.min(1.3,L.c.x));L.c.y=Math.max(0,Math.min(2.2,L.c.y));L.c.z=Math.max(-1.5,Math.min(1.5,L.c.z))};
  function libreOn(){const o=cam.position.clone().sub(cur.c),s=new T.Spherical().setFromVector3(o);L.c.copy(cur.c);L.r=s.radius;L.th=s.theta;L.ph=s.phi;L.on=true}
  function va(z){if(z===LIB){if(!L.on)libreOn()}else{if(L.on){cur.c.copy(L.c);cur.r=L.r;cur.d.setFromSpherical(new T.Spherical(1,L.ph,L.th))}L.on=false;if(pause)bp.click()}el.classList.toggle('l',L.on);if(L.on){zoom=null;el.classList.add('z');nom.textContent='Vue libre';const s=document.createElement('small');s.textContent=matchMedia('(pointer:coarse)').matches?'Un doigt pour tourner, deux doigts pour zoomer et te déplacer':'Glisse pour tourner, molette pour zoomer, clic droit pour te déplacer';nom.appendChild(s);co.muscles(D.prim,D.sec);bt.forEach(([b,q])=>b.setAttribute('aria-pressed',q===z));return}
    zoom=z;yaw=pit=0;el.classList.toggle('z',!!z);if(z){nom.textContent=z.nom;const s=document.createElement('small');s.textContent=z.texte;nom.appendChild(s);co.muscles(z.m.filter(n=>D.prim.includes(n)),z.m.filter(n=>!D.prim.includes(n)))}else co.muscles(D.prim,D.sec);bt.forEach(([b,q])=>{b.setAttribute('aria-pressed',q===z);if(q===z)bar.scrollTo({left:b.offsetLeft-(bar.clientWidth-b.offsetWidth)/2,behavior:calme?'auto':'smooth'})})}va(null);
  const pts=new Map();let ec=null;c.addEventListener('contextmenu',e=>{if(L.on)e.preventDefault()});
  c.addEventListener('pointerdown',e=>{touche=true;pts.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button===2||e.shiftKey});try{c.setPointerCapture(e.pointerId)}catch(_){}ec=null;if(pts.size===2&&!L.on)va(LIB)});
  c.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pts.size===2){const [a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(ec)zr(ec/Math.max(d,1));ec=d;glisse(dx/2,dy/2);return}
    if(L.on){if(p.b)glisse(dx,dy);else{L.th-=dx*.009;L.ph=Math.max(.08,Math.min(3.0,L.ph-dy*.008))}return}
    yaw-=dx*.009;if(e.pointerType==='mouse')pit=Math.max(-.5,Math.min(.7,pit+dy*.006))});
  ['pointerup','pointercancel','lostpointercapture'].forEach(n=>c.addEventListener(n,e=>{pts.delete(e.pointerId);ec=null}));
  c.addEventListener('wheel',e=>{if(!L.on)return;e.preventDefault();zr(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0035))},{passive:false});
  const taille=()=>{const w=el.clientWidth||360,h=c.clientHeight||w;r.setPixelRatio(Math.min(devicePixelRatio||1,2));r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};const ro=new ResizeObserver(taille);ro.observe(el);taille();
  const cur={d:vue.d.clone(),c:vue.c.clone(),r:vue.r};
  function image(t,dt,z01){const [f,e]=phase(t);placer(f,test&&dt===null&&!vie?undefined:t,e);if(L.on){cur.c.lerp(L.c,.35);const pr=1-Math.max(0,Math.min(1,(L.r-1.1)/1.2));za=mel(za,pr,.2);co.u.uEffort.value=e;co.u.uZoom.value=0;const op=mel(1,.14,za);for(const m of Object.values(A.M)){m.transparent=op<.98;m.opacity=op;m.depthWrite=op>.6}cur.r=mel(cur.r,L.r,.35);cam.position.setFromSpherical(new T.Spherical(L.r,L.ph,L.th)).add(L.c);cam.lookAt(L.c);r.render(sc,cam);return}const z=zoom||vue,kk=dt===null?1:1-Math.exp(-dt*3.2);za=mel(za,zoom?1:0,kk);cur.d.lerp(zoom?z.dir:vue.d,kk).normalize();cur.c.lerp(z.c,kk);cur.r=mel(cur.r,z.r,kk);co.u.uEffort.value=e;co.u.uZoom.value=za;
    const op=mel(1,.10,za);for(const m of Object.values(A.M)){m.transparent=op<.98;m.opacity=op;m.depthWrite=op>.6}
    const ba=zoom||touche?0:(D.tourne?t*.45:Math.sin(t*.32)*.28),s=new T.Spherical().setFromVector3(cur.d);s.theta+=yaw+ba+(zoom&&!touche?Math.sin(t*.7)*.16:0);s.phi=Math.max(.12,Math.min(1.52,s.phi-pit));const po=Math.max(1,(D.vue.asp||.93)/cam.aspect);cam.position.setFromSpherical(s).multiplyScalar(cur.r*(zoom?1:po)).add(cur.c);cam.lookAt(cur.c);r.render(sc,cam)}
  // visite guidee : 2 repetitions, puis un zoom par muscle, jusqu'a ce que la personne touche
  let t0=0,der=0,etape=-1,pro=TC*2;
  function boucle(n){if(mort)return;if(!el.isConnected){fin();return}requestAnimationFrame(boucle);if(!vis||document.hidden){der=n;return}const dt=Math.min((n-der)/1000||0,.05);der=n;if(!pause)t0+=dt;if(auto&&!touche&&!calme&&t0>pro){etape=etape+1>=cibles.length?-1:etape+1;va(etape<0?null:cibles[etape]);pro=t0+(etape<0?TC*2:TC*1.5)}image(calme&&!touche?TT[0]*.5:t0,dt)}
  const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(el);
  function fin(){mort=true;ro.disconnect();io.disconnect();sc.traverse(o=>{o.geometry&&o.geometry.dispose()});r.dispose();r.forceContextLoss()}
  const api={fin,L,image,libre:()=>va(LIB),va:i=>{touche=true;va(i<0?null:cibles[i])},fige(t,i=-1,y=0,v=false){vie=v;mort=true;va(i<0?null:cibles[i]);touche=true;yaw=y;taille();image(t,null)},CY,TT,co,cam,vue,cur};if(!test)requestAnimationFrame(boucle);return api}
