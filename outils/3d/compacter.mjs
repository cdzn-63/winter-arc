// Allege et compresse le corps sorti de corps.py -> corps3d.bin (lu par mouv3d.js)
import fs from 'fs';import {MeshoptSimplifier as S,MeshoptEncoder as E} from 'meshoptimizer';
const [,,src,os,out,cible]=process.argv;await S.ready;await E.ready;
const b=fs.readFileSync(src),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length),[n,m]=new Uint32Array(ab,0,2);let o=8;const f=(T,c)=>{const a=new T(ab,o,c);o+=a.byteLength;return a};
const P=f(Float32Array,n*3),N=f(Float32Array,n*3),F=f(Float32Array,n),B=f(Float32Array,n),A=f(Float32Array,n),L=f(Float32Array,n),X=f(Float32Array,n),Ve=f(Float32Array,n),I=f(Uint32Array,m*3),K=f(Uint8Array,n*4),W=f(Uint8Array,n*4);
const at=new Float32Array(n*5);for(let i=0;i<n;i++)at.set([N[i*3],N[i*3+1],N[i*3+2],B[i],L[i]/12],i*5);
const [J,err]=S.simplifyWithAttributes(new Uint32Array(I),P,3,at,5,[.5,.5,.5,.35,.6],Uint8Array.from({length:n},(_,i)=>P[i*3+1]>1.5475?1:0),(+cible||130000)*3,.02,[]);
const [map,u]=E.reorderMesh(J,true,true);const pos=new Uint16Array(u*4),nor=new Int8Array(u*4),inf=new Uint8Array(u*4),fib=new Int16Array(u*2),k=new Uint8Array(u*4),w=new Uint8Array(u*4);
const c8=v=>Math.max(0,Math.min(255,Math.round(v)));
for(let i=0;i<n;i++){const j=map[i];if(!(j<u))continue;for(let c=0;c<3;c++){pos[j*4+c]=Math.round((P[i*3+c]+1)*20000);nor[j*4+c]=Math.round(N[i*3+c]*127)}fib[j*2]=Math.max(-32767,Math.min(32767,Math.round(F[i]*40)));fib[j*2+1]=Math.round(Math.max(-1,X[i])*32000);inf.set([L[i],c8(B[i]*255),c8(A[i]*255),c8(Ve[i]*255)],j*4);k.set(K.subarray(i*4,i*4+4),j*4);w.set(W.subarray(i*4,i*4+4),j*4)}
const bl=[[pos,8],[nor,4],[inf,4],[fib,4],[k,4],[w,4]].map(([a,s])=>E.encodeVertexBuffer(new Uint8Array(a.buffer),u,s)),ix=E.encodeIndexBuffer(new Uint8Array(new Uint32Array(J).buffer),J.length,4);
const h=Buffer.from(JSON.stringify({n:u,i:J.length,t:[...bl,ix].map(x=>x.length),...JSON.parse(fs.readFileSync(os,'utf8'))}));const l=Buffer.alloc(4);l.writeUInt32LE(h.length);
fs.writeFileSync(out,Buffer.concat([l,h,...bl.map(x=>Buffer.from(x)),Buffer.from(ix)]));console.log(u,'sommets',J.length/3,'triangles, erreur',err,fs.statSync(out).size,'octets');
