// Outils pour decrire un mouvement : cinematique du buste, bras par directions, et pieces de machines partagees.
export const m=(a,b,t)=>a+(b-a)*t,PI=Math.PI;
const nz=a=>{const l=Math.hypot(...a)||1;return a.map(q=>q/l)},cx=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const add=(a,b,k=1)=>a.map((q,i)=>q+b[i]*k),lv=(a,b,t)=>a.map((q,i)=>m(q,b[i],t));
export const tx=([x,y,z],a)=>[x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)];
// direction dans le plan de profil : 0 = vers le bas, PI/2 = vers l'avant, PI = vers le haut
export const sag=(a,x=0)=>[x,-Math.cos(a),Math.sin(a)],sup=a=>[0,Math.sin(a),Math.cos(a)],pro=a=>[0,-Math.sin(a),-Math.cos(a)];
const J={Bassin:[0,.97,0],Dos1:[0,1.07,-.02],Dos2:[0,1.2,-.02],Cou:[0,1.5,-.03],Tete:[0,1.61,-.005]},ORD=['Bassin','Dos1','Dos2','Cou','Tete'];
// buste : b = bassin, rx = inclinaison (+ vers l'avant), d1 d2 = enroulement du dos ; p.at(os,point) suit un point du corps
export function buste({b,rx=0,d1=0,d2=0,cou=0,tete=0,clav=[0,0]}){
  const an=[rx,rx+d1,rx+d1+d2,rx+d1+d2+cou,rx+d1+d2+cou+tete],po=[b];for(let i=1;i<5;i++)po.push(add(po[i-1],tx(add(J[ORD[i]],J[ORD[i-1]],-1),an[i-1])));
  const p={bassin:b,rot:[rx,0,0],dos1:[d1,0,0],dos2:[d2,0,0],cou:[cou,0,0],tete:[tete,0,0],clav};
  p.at=(os,pt)=>{const i=ORD.indexOf(os);return add(po[i],tx(add(pt,J[os],-1),an[i]))};p.dir=(os,d)=>tx(d,an[ORD.indexOf(os)]);
  const c=Math.cos(clav[0]),s=Math.sin(clav[0]);p.ep=p.at('Dos2',[.03+.148*c,1.455+.148*s,-.012+.148*clav[1]]);return p}
// main posee en un point : d = axe des doigts, pa = cote de la paume, co = direction du coude
export const main=(prise,d,pa,coude,ferme=1)=>{d=nz(d);return {prise,doigts:d,pouce:nz(cx(nz(pa),d)),coude,ferme}};
// bras decrit par la direction du bras (u) et de l'avant-bras (w)
export function bras(p,u,w,pa,{d,ferme=1,pole}={}){u=nz(u);w=nz(w);d=nz(d||w);const po=nz(cx(nz(pa),d)),pl=cx(d,po),W=add(add(p.ep,u,.30),w,.262);return {prise:add(add(W,d,.086),pl,.0315),doigts:d,pouce:po,coude:pole||add(u,w,-1),ferme}}
export const hanche=p=>p.at('Bassin',[.09,.95,0]);

/* ---------- pieces de machines ---------- */
export function pieces(A,g){const {v,T}=A,V=a=>v(...a);
  const pose=(o,x,y,z)=>{o.position.set(x,y,z);g.add(o);return o};
  const po=(a,b,l=.06,m='cadre')=>{const o=A.poutre(V(a),V(b),l,m);g.add(o);return o},tu=(a,b,r=.014,m='acier')=>{const o=A.tube(V(a),V(b),r,m);g.add(o);return o};
  const coussin=(l,p,h,x,y,z,rx=0,rz=0)=>{const c=A.coussin(l,p,h);c.rotation.set(rx,0,rz);return pose(c,x,y,z)};
  const rouleau=(L=.16,r=.045)=>{const q=new T.Group(),o=new T.Mesh(new T.CapsuleGeometry(r,L-r,8,20),A.M.cuir);o.rotation.z=PI/2;q.add(o);g.add(q);return q};
  const cable=()=>{const o=new T.Mesh(new T.CylinderGeometry(.0045,.0045,1,8),A.M.grip);g.add(o);const up=v(0,1,0);return (a,b)=>{const p=V(a),q=V(b),d=q.clone().sub(p),L=d.length();o.position.copy(p).addScaledVector(d,.5);o.scale.set(1,L,1);o.quaternion.setFromUnitVectors(up,d.divideScalar(L||1))}};
  const tige=(r=.014,m='acier')=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,1,20),A.M[m]);g.add(o);const up=v(0,1,0);return (a,b)=>{const p=V(a),q=V(b),d=q.clone().sub(p),L=d.length();o.position.copy(p).addScaledVector(d,.5);o.scale.set(1,L,1);o.quaternion.setFromUnitVectors(up,d.divideScalar(L||1))}};
  // colonne de poids : leve(h) souleve les plaques selectionnees
  const colonne=(x,z,h=2.12,ry=0)=>{const G=new T.Group();G.position.set(x,0,z);G.rotation.y=ry;g.add(G);const ad=o=>{G.add(o);return o};
    for(const s of [-1,1]){ad(A.poutre(v(s*.19,0,0),v(s*.19,h,0),.055,'cadre'));ad(A.tube(v(s*.085,.08,0),v(s*.085,h-.05,0),.009,'acier'))}ad(A.poutre(v(-.217,h,0),v(.217,h,0),.06,'cadre'));ad(A.poutre(v(-.217,.03,0),v(.217,.03,0),.06,'cadre'));ad(A.poutre(v(-.19,.03,-.26),v(-.19,.03,.26),.05,'cadre'));ad(A.poutre(v(.19,.03,-.26),v(.19,.03,.26),.05,'cadre'));
    const haut=new T.Group();ad(haut);for(let i=0;i<14;i++){const q=A.boite(.29,.030,.10,i%2?'gomme':'cadre',.004);q.position.y=.10+i*.034;(i<8?G:haut).add(q)}const e=A.boite(.05,.014,.012,'rouge',.003);e.position.set(0,.372,.052);haut.add(e);haut.add(A.tube(v(0,.55,0),v(0,.60,0),.012,'acier'));const c=new T.Mesh(new T.CylinderGeometry(.0045,.0045,1,8),A.M.grip);ad(c);
    const f=y=>{haut.position.y=y;const a=.60+y,L=h-a;c.position.set(0,a+L/2,0);c.scale.y=L};f(0);return f};
  const poulie=(x,y,z,ry=0)=>{const q=new T.Group(),o=new T.Mesh(new T.CylinderGeometry(.045,.045,.022,32),A.M.gomme),i=new T.Mesh(new T.CylinderGeometry(.014,.014,.05,16),A.M.acier);o.rotation.z=i.rotation.z=PI/2;q.add(o,i);q.rotation.y=ry;return pose(q,x,y,z)};
  const haltere=(k=1)=>{const q=new T.Group();q.add(A.tube(v(-.07,0,0),v(.07,0,0),.0145,'grip'));for(const s of [-1,1]){const c=new T.Mesh(new T.CylinderGeometry(.056*k,.056*k,.062,8),A.M.gomme);c.rotation.z=PI/2;c.position.x=s*.098;const d=new T.Mesh(new T.CylinderGeometry(.036*k,.036*k,.066,32),A.M.acier);d.rotation.z=PI/2;d.position.x=s*.098;q.add(c,d)}g.add(q);return q};
  const X=v(1,0,0),halteres=(k=1)=>{const h=[haltere(k),haltere(k)];return p=>[1,-1].forEach((s,i)=>{const M=p[s>0?'mainG':'mainD'],q=M||p.main,e=M?1:s;h[i].position.set(q.prise[0]*e,q.prise[1],q.prise[2]);h[i].quaternion.setFromUnitVectors(X,v(q.pouce[0]*e,q.pouce[1],q.pouce[2]))})};
  const barre=d=>{const b=A.barre(d);g.add(b);return p=>b.position.set(0,p.main.prise[1],p.main.prise[2])};
  const banc=(z0=-.90,z1=.13,h=.45,l=.29)=>{coussin(l,z1-z0,.075,0,h-.0375,(z0+z1)/2);po([0,h-.115,z0+.06],[0,h-.115,z1-.08]);for(const z of [z0+.14,z1-.12]){po([0,.03,z],[0,h-.10,z]);po([-.24,.03,z],[.24,.03,z],.055);for(const x of [-.245,.245])pose(A.boite(.03,.06,.062,'gomme',.008),x,.03,z)}po([0,.03,z0+.14],[0,.03,z1-.12],.05)};
  // siege : dessus a la hauteur y, dossier incline de a (0 = droit) qui passe par z
  const siege=(y,z0,z1,{dos,a=0,H=.72,l=.36,pied=true}={})=>{coussin(l,z1-z0,.07,0,y-.035,(z0+z1)/2);if(pied){const z=(z0+z1)/2;po([0,.03,z],[0,y-.09,z],.07);po([-.26,.03,z-.18],[.26,.03,z-.18],.055);po([-.26,.03,z+.18],[.26,.03,z+.18],.055);po([0,.03,z-.18],[0,.03,z+.18],.055)}
    if(dos!=null){const c=y+.03+H/2*Math.cos(a),z=dos-.035-(H/2)*Math.sin(a);coussin(l-.04,H,.07,0,c,z,PI/2-a);const q=[0,y-.05,dos-.09],r=[0,y+H*.8*Math.cos(a),dos-.10-H*.8*Math.sin(a)];po(q,r,.05);po(q,[0,y-.11,(z0+z1)/2],.05)}};
  return {V,pose,po,tu,coussin,rouleau,cable,tige,colonne,poulie,haltere,halteres,barre,banc,siege}}
