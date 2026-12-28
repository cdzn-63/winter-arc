const {webkit,devices}=require('playwright'),http=require('http'),fs=require('fs');
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png'};
const mock=`window.WA_CONFIG={url:'http://x',key:'k',providers:{google:true}};window.LOG=[];window.FAIL=new URLSearchParams(location.search).get('fail')||'';
const files=['a','b','c'].map(n=>({id:n,name:n}));const U={id:'u1',email:'test@exemple.fr'};
const D=JSON.parse(localStorage.getItem('mockdocs')||'{}');const sv=()=>localStorage.setItem('mockdocs',JSON.stringify(D));
window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:localStorage.getItem('in')?{user:U,access_token:'t'}:null}}),signUp:async()=>{if(FAIL==='mail')return{data:{session:null},error:null};localStorage.setItem('in','1');return{data:{session:{user:U,access_token:'t'}},error:null}},signInWithPassword:async()=>{localStorage.setItem('in','1');return{data:{session:{user:U,access_token:'t'}},error:null}},signOut:async()=>{LOG.push('signout');localStorage.setItem('gone','1');return{}},onAuthStateChange(){}},
rpc:async(n,a)=>{LOG.push(n+':'+a.confirmer);if(FAIL==='absent')return{error:{code:'PGRST202'}};if(FAIL==='net'&&a.confirmer)return{error:{code:'x'}};return{data:'ok',error:null}},
from:()=>({select:()=>({range:async()=>({data:Object.entries(D).map(([path,data])=>({path,data})),error:null})}),upsert:async r=>{LOG.push('up');D[r.path]=r.data;sv();return{error:null}},delete:()=>({eq:async(_,p)=>{delete D[p];sv();return{error:null}}})}),
storage:{from:()=>({list:async()=>({data:[...files],error:null}),remove:async l=>{LOG.push('rm'+l.length);if(FAIL==='photos')return{data:[],error:null};files.splice(0);return{data:l,error:null}},createSignedUrls:async()=>({data:[]}),upload:async()=>({error:null})})}})};`;
const srv=http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/config.js'){r.writeHead(200,{'content-type':T.js});return r.end(mock)}if(u==='/supabase.js'){r.writeHead(200);return r.end('')}let f=process.cwd()+(u==='/'?'/index.html':u);fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'text/plain'});if(f.endsWith('index.html'))d=String(d).replace('let m3=null,m3n=0;','let m3=null,m3n=0;window.T_={get S(){return S},get m3(){return m3},exSheet:i=>exSheet(i),close:()=>close(),mvOf:n=>mvOf(n),exInfo:x=>exInfo(x),typ:x=>typ(x),mvSvg:n=>mvSvg(n),MV,shareImg:s=>shareImg(s),bilSheet:k=>bilSheet(k),mon,TT:()=>T(),add,flam:()=>flam(),render:()=>render(),go:t=>{tab=t;render()},mealSheet:m=>mealSheet(m),flFete:()=>flFete(),setTu:()=>{tu=null;tg=null;tuOff();S.core.prefs.tuto="done"}};');r.end(d)})}).listen(+process.env.P);
(async()=>{const b=await webkit.launch();try{const F=process.env.F;for(const fail of F==='ok'?['']:F==='pages'?[]:[F]){
 const c=await b.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,colorScheme:process.env.CS||'light',locale:process.env.LGX||'fr-FR',serviceWorkers:'block',reducedMotion:process.env.RM?'reduce':'no-preference'}),p=await c.newPage();p.setDefaultTimeout(15000);p.on('pageerror',e=>console.log(fail,'ERR',e.message));
 let ai=0;await c.route('**/functions/v1/gemini',r=>{ai++;r.fulfill({json:{candidates:[{content:{parts:[{text:'{"title":"Riz","items":[{"name":"Riz","grams":100,"kcal100":130,"protein100":3}]}'}]}}]}})});

 const ok=(t,v)=>console.log(v?'ok  ':'RATE',t);

 const sh=n=>p.screenshot({path:'verif/i-'+(process.env.NM||process.env.LGX)+'-'+n+'.png'});const over=async n=>{const o=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('button,.seg,h1,h2')].filter(e=>e.offsetParent&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline').map(e=>e.textContent.slice(0,40))]);if(o[0]>0||o.length>1)console.log('deborde',n,JSON.stringify(o))};
 await p.goto('http://localhost:'+process.env.P+'/?fail=');await p.waitForSelector('#qz');await p.waitForTimeout(500);await sh('quiz');await over('quiz');
 for(let i=0;i<12;i++){const s=p.locator('.qz-s.on');if(await s.locator('[data-a=obgo]').count()){await over('fin');await s.locator('[data-a=obgo]').click();break}if(await s.locator('.qz-in').count())await s.locator('.qz-in').fill('Zed');const n=s.locator('[data-a=qzn]');if(await n.count())await n.click();else await s.locator('.qz-o').first().click();await p.waitForTimeout(300);await over('q'+i)}
 await p.locator('#wa-auth [data-k=sw]').click();await p.locator('#wa-auth [data-k=sw]').click();await sh('compte');await p.fill('#wa-auth [name=e]','a@b.fr');await p.fill('#wa-auth [name=p]','12345678');await p.locator('#wa-auth .go').click();
 await p.waitForSelector('#nav button');await p.waitForTimeout(700);
 for(let i=0;i<7;i++){const b=p.locator('#tu button');if(!await b.count())break;await b.last().click().catch(()=>{});await p.waitForTimeout(150)}
 await p.evaluate(()=>T_.setTu());if(process.env.TH)await p.evaluate(()=>{T_.S.core.prefs.theme='light';document.documentElement.dataset.theme='light'});
 await p.evaluate(()=>{const {S,add,TT}=T_,t=TT();const X=S.core.exercises;for(let k=9;k>=1;k--){const x=X[k%X.length],y=X.find(z=>z.name==='Course sur tapis'),e=X.find(z=>z.name==='Étirement du dos');S.sessions.push({id:'s'+k,title:k%2?'Push':'Séance libre',date:add(t,-k),startTime:'17:00',endTime:'18:10',notes:'',entries:[{exerciseId:x.id,name:x.name,sets:[{weight:40+k,reps:8,kind:'warmup',completed:true,drops:[]},{weight:60-k,reps:8,kind:'normal',completed:true,drops:[]}],muscles:[],mode:'bilateral',loadMode:'total'},{exerciseId:y.id,name:y.name,sets:[{weight:0,reps:0,sec:1200,km:3.2,kind:'normal',completed:true,drops:[]}],muscles:[]},{exerciseId:e.id,name:e.name,sets:[{weight:0,reps:0,sec:30,kind:'normal',completed:true,drops:[]}],muscles:[]}],muscles:[]})}
  for(let k=5;k>=1;k--)S.weights.push({id:'w'+k,date:add(t,-k*3),value:70-k/3});S.meals.push({id:'m1',date:t,kind:'lunch',title:'Zzz',photo:'',items:[{id:'a',name:'Xx',grams:150,kcal100:165,protein100:31,carbs100:2,fat100:3.6}]});T_.render()});
 const go=async t=>{await p.evaluate(()=>T_.go('profil'));await p.waitForTimeout(500);await p.evaluate(t=>{scrollTo(0,0);T_.go(t)},t)};
 const txt=()=>p.evaluate(()=>[...document.querySelectorAll('#app .big,#app .ring text,#app .mac b,#app .fln')].map(e=>e.textContent));

 
 for(const [nm,w,h,t,b] of [['pro',402,874,62,34],['se',320,568,20,0]]){
 await p.setViewportSize({width:w,height:h});
 for(const L of [['2026-10-25','2027-05-22']]){await p.evaluate(L=>{const x=T_.S.core.settings;x.start=L[0];x.end=L[1];T_.render()},L)}



 if(nm==='se')continue;const tg=process.env.TH?'l':'';let k=0;

 for(const v of (process.env.V||'home').split(',')){if(v==='repas'||v==='corps')continue;await go(v);await p.waitForTimeout(1500);
 await p.evaluate(()=>{const h=[...document.querySelectorAll('#app h2')].filter(e=>e.offsetParent&&e.getBoundingClientRect().top+scrollY>820)[0]||[...document.querySelectorAll('#app h2')].filter(e=>e.offsetParent).pop();window.HY=h.getBoundingClientRect().top+scrollY});
 for(let q=0;q<6;q++){await p.evaluate(q=>{const n=document.querySelector('#nav').getBoundingClientRect().top;document.body.style.paddingBottom='600px';scrollTo(0,HY-n+20-q*9)},q);await p.waitForTimeout(200);await p.screenshot({path:`verif/r${tg}-${v}-${q}.png`,clip:{x:0,y:750,width:402,height:124}});
  if(process.env.DIFF){await p.addStyleTag({content:'nav,#vf,#verre{} nav{opacity:0!important}'});await p.evaluate(()=>{document.querySelector('#verre').shadowRoot.querySelector('#vf').style.filter='none'});await p.waitForTimeout(150);await p.screenshot({path:`verif/da-${v}-${q}.png`,clip:{x:0,y:750,width:402,height:124}});await p.addStyleTag({content:'#verre{opacity:0!important}'});await p.waitForTimeout(150);await p.screenshot({path:`verif/db-${v}-${q}.png`,clip:{x:0,y:750,width:402,height:124}});await p.evaluate(()=>{document.querySelectorAll('body style,head style').forEach(e=>{if(e.textContent.length<90)e.remove()});document.querySelector('#verre').shadowRoot.querySelector('#vf').style.filter=''})}}}
 }
 console.log('clone',await p.evaluate(()=>document.documentElement.className));console.log('images/s',await p.evaluate(()=>new Promise(r=>{let n=0,t0=0;const f=t=>{t0=t0||t;scrollTo(0,200+Math.abs((n*6)%600-300));n++;t-t0<3000?requestAnimationFrame(f):r([Math.round(n/3),document.documentElement.classList.contains('vclone')])};requestAnimationFrame(f)})));await c.close()}}finally{await b.close();srv.close()}})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
