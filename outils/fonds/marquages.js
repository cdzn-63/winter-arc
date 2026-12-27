// textures des marquages GoPeak : blanc = relief peint
const {chromium}=require('playwright'),fs=require('fs');const ff=(fs.readFileSync('/tmp/wa/index.html','utf8').match(/@font-face\{[^}]*\}/)||[''])[0];
const GO=(x,y,w,sw=18)=>`<g transform="translate(${x},${y}) scale(${w/256})"><rect x="60" y="44" width="96" height="22" rx="11" fill="#fff"/><path d="M100 16 A42 42 0 1 0 104 84 L104 66" fill="none" stroke="#fff" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="196" cy="55" r="40" fill="none" stroke="#fff" stroke-width="${sw}"/></g>`;
const F='font-family="GPeak,Inter,Helvetica,sans-serif" fill="#fff"';
const rot=(a,s)=>`<g transform="rotate(${a} 1024 1024)">${s}</g>`;
// mot GoPeak courbe : le signe GO puis P E A K le long du cercle (R = rayon de la ligne)
const arc=(a0,R,h)=>{let s=rot(a0-22.5,`<g transform="translate(1024,${1024-R})">${GO(-h*1.27,-h*.93,h*2.42,20)}</g>`);[...'PEAK'].forEach((c,i)=>s+=rot(a0-5.5+i*9.4,`<text x="1024" y="${1024-R}" font-size="${h*1.42}" font-weight="600" text-anchor="middle" ${F}>${c}</text>`));return s};
const kg=(a,R,n,h)=>rot(a,`<text x="1024" y="${1024-R}" font-size="${h}" font-weight="700" text-anchor="middle" letter-spacing="-4" ${F}>${n}<tspan font-size="${h*.5}" dx="12">KG</tspan></text>`);
const disque=n=>arc(4,715,165)+rot(180,arc(4,715,165))+kg(80,690,n,270)+kg(-80,690,n,270);
const halt=n=>GO(560,300,430)+`<text x="1010" y="482" font-size="205" font-weight="600" ${F}>PEAK</text><text x="1024" y="1230" font-size="800" font-weight="700" text-anchor="middle" letter-spacing="-30" ${F}>${n}</text><text x="1024" y="1640" font-size="300" font-weight="600" text-anchor="middle" ${F}>KG</text>`;
const J={d25:disque(25),d20:disque(20),d10:disque(10),h16:halt(16),h20:halt(20),h24:halt(24),h28:halt(28),h32:halt(32)};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:2048,height:2048}});for(const k in J){await p.setContent(`<style>${ff}body{margin:0;background:#000}</style><svg width="2048" height="2048">${J[k]}</svg>`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await p.screenshot({path:`/tmp/rend/tex/${k}.png`})}await b.close()})()
