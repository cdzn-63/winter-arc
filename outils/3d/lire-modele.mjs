import fs from 'fs';import {MeshoptDecoder as D} from 'meshoptimizer';await D.ready;
const R='/tmp/m4/authorod_svitylo-3d-anatomy-data/package/releases/1.2.0/',M=JSON.parse(fs.readFileSync(R+'manifest.json'));
const nm={};for(const x of M.structures)for(const m of x.meshes||[])nm[m]=[x.system,x.id.split('.').pop(),x.parent];
const out=[],P=[],I=[];let vo=0,io=0;
for(const ch of M.chunks){if(!['muscular','skeletal','regions','nervous'].includes(ch.system))continue;
const b=fs.readFileSync(R+ch.files.standard.path),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),bin=b.subarray(20+n+8);
const cache={};const bv=i=>{if(cache[i])return cache[i];const v=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(!e)return cache[i]=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);const o=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(o,e.count,e.byteStride,bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter);return cache[i]=o};
const acc=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],u=bv(a.bufferView),c={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],T={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType],st=v.extensions?.EXT_meshopt_compression?.byteStride||v.byteStride||c*T.BYTES_PER_ELEMENT;const d=new DataView(u.buffer,u.byteOffset),o=new Float64Array(a.count*c),g={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],m={5120:127,5121:255,5122:32767,5123:65535}[a.componentType];for(let k=0;k<a.count;k++)for(let q=0;q<c;q++){let x=d[g]((a.byteOffset||0)+k*st+q*T.BYTES_PER_ELEMENT,true);o[k*c+q]=a.normalized?Math.max(-1,x/m):x}return o};

const par={};j.nodes.forEach((x,i)=>(x.children||[]).forEach(c=>par[c]=i));
j.nodes.forEach((x,i)=>{if(x.mesh===undefined)return;for(const pr of j.meshes[x.mesh].primitives){const p=acc(pr.attributes.POSITION),ix=acc(pr.indices),ik=Object.keys(pr.attributes).find(k=>/ID/i.test(k)),id=acc(pr.attributes[ik]);const chain=[];for(let q=i;q!==undefined;q=par[q])chain.push(j.nodes[q]);
if(!globalThis.dit){globalThis.dit=1;console.log(Object.keys(pr.attributes),chain.map(c=>[c.scale,c.translation,c.rotation,c.matrix]),[...id.slice(0,8)],ch.meshStart)}
const T={};for(let k=0;k<ix.length;k+=3){const a=id[ix[k]*2]+65536*0;(T[a]??=[]).push(ix[k],ix[k+1],ix[k+2])}
for(const a in T){const mp=new Map(),f=[],o=[];for(const v of T[a]){if(!mp.has(v)){mp.set(v,mp.size);let w=[p[v*3],p[v*3+1],p[v*3+2]];for(const N of chain){const s=N.scale||[1,1,1],t=N.translation||[0,0,0];w=w.map((q,c)=>q*s[c]+t[c])}f.push(...w)}o.push(mp.get(v)+vo)}
const n=nm[a]||nm[+a+ch.meshStart]||[ch.system,'?'+a,''];if(n[0]=='nervous'&&!/^(iris|sclera)_/.test(n[1]))continue;out.push({nom:n[1],sys:n[0],p:n[2],v:[vo,vo+mp.size],i:[io,io+o.length]});vo+=mp.size;io+=o.length;P.push(Float32Array.from(f));I.push(Uint32Array.from(o))}}})}
fs.writeFileSync('P.bin',Buffer.concat(P.map(a=>Buffer.from(a.buffer))));fs.writeFileSync('I.bin',Buffer.concat(I.map(a=>Buffer.from(a.buffer))));fs.writeFileSync('o.json',JSON.stringify(out));console.log(out.length,vo,io/3);
for(const o of out)if(o.sys=='muscular'&&!/_r$/.test(o.nom))console.log(o.nom,(o.i[1]-o.i[0])/3)
