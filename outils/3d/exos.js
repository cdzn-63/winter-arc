// Chaque exercice : la pose du corps (f = 0 au depart, 1 en fin d'effort), le materiel, les muscles et les vues.
import {SOUFFLE} from './souffle.js';
import {m,PI,add,lv,sag,sup,pro,buste,main,bras,hanche,pieces} from './gestes.js';
const PEC=['pectoraux','pec-haut'],TRI=['triceps'],EAV=['epaule-avant'],ECO=['epaule-cote'],EAR=['epaule-arriere'],BIC=['biceps'],BRA=['brachial','long-supinateur'],LAT=['dorsaux'],TRA=['trapezes'],THA=['trapezes-haut'],ROT=['rotateurs'],QUA=['droit-femoral','vaste-externe','vaste-interne'],ISC=['biceps-femoral','semi'],FES=['fessiers'],MFE=['moyen-fessier'],ADD=['adducteurs'],MOL=['mollet-interne','mollet-externe'],SOL=['soleaire'],LOM=['lombaires'],ABD=['abdos'],OBL=['obliques'],FLE=['flechisseurs'],EXT=['extenseurs'];
const Z=(nom,texte,m,dir,r=1.2,cote=0)=>({nom,texte,m,dir,r,cote});
const V=(dir,c,r,asp)=>({dir,c,r,...(asp?{asp}:{})});
const PIEDS={p:[.13,.085,-.012],genou:[.18,0,1],ouvre:.18},ASSIS={p:[.16,.085,.44],genou:[.15,1,.6],ouvre:.15};
const debout=(o={})=>buste({b:[0,.965,0],...o}),couche=(o={})=>{const p=buste({b:[0,.583,.02],rx:-PI/2+.05,d1:-.12,d2:.02,cou:.10,tete:.06,...o});p.pied={p:[.25,.085,.40],genou:[.12,1,.35],ouvre:.30};return p};
export const EXOS={
 debout:{nom:'Le corps',prim:[],sec:[],vue:{dir:[0,.02,1],c:[0,.92,0],r:3.9,asp:.55},zooms:[],tourne:true,temps:[2,.1,2,.1],
  pose(f){const r=m(0,.012,f);return {bassin:[0,.97,.062],rot:[-.05,0,0],dos1:[-.05,0,0],dos2:[.10-r,0,0],cou:[.16+r,0,0],tete:[-.10,0,0],clav:[-.05,0],main:{prise:[.262,.822,.085],doigts:[.10,-1,.10],pouce:[1,.12,-.10],coude:[.35,0,-1],ferme:.10},pied:{p:[.066,.085,-.012],genou:[.05,0,1],ouvre:.10}}},
  materiel(){return null}},
 bench:{nom:'Développé couché',prim:['pectoraux','pec-haut'],sec:['triceps','epaule-avant'],
  vue:{dir:[.86,.62,.95],c:[.02,.64,-.22],r:4.55},
  zooms:[{nom:'Pectoraux',texte:'Ils poussent la barre',m:['pectoraux','pec-haut'],dir:[.25,.95,.85],r:1.3},{nom:'Triceps',texte:'Ils tendent les bras',m:['triceps'],cote:1,dir:[1,.10,.45],r:1.1},{nom:'Avant des épaules',texte:'Elles aident à monter la barre',m:['epaule-avant'],cote:1,dir:[1,.85,-.55],r:1.1}],
  pose(f){const y=m(.748,1.160,f),z=m(-.345,-.470,Math.pow(f,.7));return {bassin:[0,.583,.02],rot:[-PI/2+.05,0,0],dos1:[-.12,0,0],dos2:[.02,0,0],cou:[.10,0,0],tete:[.06,0,0],clav:[m(-.10,.0,f),m(-.16,.10,f)],b:[y,z],
    main:{prise:[.395,y,z],doigts:[-.05,1,-.10],pouce:[-1,-.05,0],coude:[.55,-.75,.42]},pied:{p:[.25,.085,.40],genou:[.12,1,.35],ouvre:.30}}},
  materiel(A,g){const {v}=A;pieces(A,g).banc();const b=A.barre();g.add(b);for(const s of [-1,1]){g.add(A.poutre(v(s*.54,.03,-.66),v(s*.54,1.16,-.66),.06,'cadre'),A.poutre(v(s*.54,.03,-1.0),v(s*.54,.03,-.12),.06,'cadre'));for(const y of [.80,1.08]){const c=A.boite(.05,.018,.10,'rouge',.006);c.position.set(s*.54,y,-.60);const e=A.boite(.05,.055,.016,'rouge',.006);e.position.set(s*.54,y+.025,-.555);g.add(c,e)}for(let i=0;i<9;i++){const t=A.tube(v(s*.54,.32+i*.085,-.6295),v(s*.54,.32+i*.085,-.6285),.009,'gomme');g.add(t)}}g.add(A.poutre(v(-.54,.03,-.98),v(.54,.03,-.98),.055,'cadre'),A.poutre(v(-.54,.28,-.66),v(.54,.28,-.66),.05,'cadre'));
   return (f,p)=>b.position.set(0,p.b[0],p.b[1])}},
 fly:{nom:'Écarté couché',prim:PEC,sec:EAV,vue:V([.80,.72,.95],[0,.66,-.24],3.7),
  zooms:[Z('Pectoraux','Ils ramènent les bras l’un vers l’autre',PEC,[.25,.95,.85],1.35),Z('Avant des épaules','Elles aident à refermer',EAV,[.55,1,.35],1.1,1)],
  pose(f){const p=couche({clav:[0,m(-.12,.12,f)]});p.main=bras(p,lv([.97,-.10,.10],[.22,1,.06],f),lv([.80,.62,.06],[-.10,1,0],f),lv([-.5,.85,0],[-1,0,0],f));return p},
  materiel(A,g){const q=pieces(A,g);q.banc();const h=q.halteres();return (f,p)=>h(p)}},
 incline:{nom:'Développé incliné',prim:['pec-haut','pectoraux'],sec:[...EAV,...TRI],vue:V([.95,.50,.95],[0,.78,-.12],3.7),
  zooms:[Z('Pectoraux','Le haut travaille le plus',PEC,[.35,.75,1],1.3),Z('Avant des épaules','Elles poussent avec toi',EAV,[.45,.85,.9],1.1,1),Z('Triceps','Ils tendent les bras',TRI,[1,-.1,-.3],1.1,1)],
  pose(f){const p=buste({b:[0,.575,.03],rx:-.93,cou:.12,clav:[0,m(-.12,.08,f)]});p.main=bras(p,lv([.82,-.55,.22],[.16,1,.16],f),lv([.02,1,.03],[-.12,1,.02],f),[0,0,1],{pole:[.8,-.5,.3]});p.pied={p:[.25,.085,.46],genou:[.12,1,.35],ouvre:.25};return p},
  materiel(A,g){const q=pieces(A,g);q.coussin(.30,.36,.07,0,.415,.07);q.coussin(.29,.84,.075,0,.735,-.41,.64);q.po([0,.36,.16],[0,.36,-.16]);q.po([0,.36,-.14],[0,.93,-.80],.05);q.po([0,.03,-.62],[0,.74,-.62],.055);for(const z of [.14,-.62]){q.po([-.25,.03,z],[.25,.03,z],.055)}q.po([0,.03,.14],[0,.36,.14]);q.po([0,.03,.14],[0,.03,-.62],.05);const h=q.halteres(1.1);return (f,p)=>h(p)}},
 pushup:{nom:'Pompes',prim:PEC,sec:[...TRI,...EAV],vue:V([1,.42,.75],[0,.32,-.12],3.7),
  zooms:[Z('Pectoraux','Ils poussent le sol',PEC,[.75,-.10,1],1.4),Z('Triceps','Ils tendent les bras',TRI,[1,.35,-.3],1.1,1),Z('Avant des épaules','Elles aident à remonter',EAV,[.8,.35,1],1.1,1)],
  pose(f){const t=Math.asin((m(.225,.60,f)-.15)/1.36),c=Math.cos(t),s=Math.sin(t),p=buste({b:[0,.15+.885*s,-.86+.885*c],rx:PI/2-t,cou:-.22,tete:-.12,clav:[0,m(-.15,.15,f)]});p.main=main([.285,.014,.42],[-.08,0,1],[0,-1,0],[.62,.35,-.7],0);p.pied={p:[.09,.15,-.86],genou:[0,-1,0],pointe:1.32};return p},
  materiel(A,g){pieces(A,g).pose(A.boite(.95,.012,2.05,'tapis',.005),0,.004,-.10);return null}},
 dips:{nom:'Dips',prim:['pectoraux','triceps'],sec:EAV,vue:V([1,.22,.85],[0,1.10,0],4.3,.80),
  zooms:[Z('Triceps','Ils tendent les bras',TRI,[.75,.15,-1],1.15,1),Z('Pectoraux','Le bas pousse le plus',PEC,[.35,.1,1],1.4),Z('Avant des épaules','Elles aident à remonter',EAV,[.9,.35,.8],1.1,1)],
  pose(f){const l=m(.42,.16,f),y=m(1.47,1.735,f),p0=buste({b:[0,0,0],rx:l}),p=buste({b:[0,y-p0.ep[1],-p0.ep[2]+m(.10,.03,f)],rx:l,cou:-.18,clav:[m(.10,-.06,f),0]});p.main=main([.285,1.15,0],[.72,-.7,0],[-.6,-.75,0],[.25,.1,-1]);const h=hanche(p);p.pied={p:[.07,h[1]-.52,h[2]-.42],genou:[.05,-.4,1],pointe:1.1};return p},
  materiel(A,g){const q=pieces(A,g);for(const s of [-1,1]){q.tu([s*.285,1.15,-.55],[s*.285,1.15,.26],.021,'grip');q.po([s*.285,.03,-.52],[s*.285,1.15,-.52]);q.po([s*.285,.03,-.80],[s*.285,.03,.30],.055)}q.po([-.285,.03,-.78],[.285,.03,-.78],.055);q.po([-.285,.75,-.52],[.285,.75,-.52],.05);return null}},
 ohp:{nom:'Développé militaire',prim:[...EAV,...ECO],sec:[...TRI,...THA],vue:V([.75,.18,1],[0,1.14,0],4.9,.95),
  zooms:[Z('Épaules','Elles poussent la barre au-dessus de la tête',[...EAV,...ECO],[1,.12,-.30],1.15,1),Z('Triceps','Ils finissent de tendre les bras',TRI,[.8,.05,-1],1.15,1),Z('Haut des trapèzes','Ils soutiennent les épaules',THA,[.2,.5,-1],1.2)],
  pose(f){const p=debout({rx:m(-.06,0,f),cou:m(-.10,.05,f),clav:[m(0,.30,f),0]});p.main=main([.27,m(1.485,2.045,f),m(.135,-.02,f)+.05*Math.sin(f*PI)],[0,1,0],[0,0,1],[.45,-1,.35]);p.pied=PIEDS;return p},
  materiel(A,g){const b=pieces(A,g).barre();return (f,p)=>b(p)}},
 lateral:{nom:'Élévations latérales',prim:ECO,sec:[...EAV,...THA],vue:V([.35,.15,1],[0,.98,0],3.9,.85),
  zooms:[Z('Côté des épaules','Il lève les bras',ECO,[1,.45,.45],1.1,1),Z('Avant des épaules','Elles accompagnent le geste',EAV,[.5,.25,1],1.1,1),Z('Haut des trapèzes','Ils stabilisent',THA,[.2,.6,-1],1.2)],
  pose(f){const p=debout({rx:.05,clav:[m(-.03,.14,f),0]}),a=m(.13,1.5,f);p.main=bras(p,[Math.sin(a),-Math.cos(a),.10],[Math.sin(a+.04),-Math.cos(a+.04),.26],[-Math.cos(a),-Math.sin(a),0],{pole:[.2,.3,-1]});p.pied=PIEDS;return p},
  materiel(A,g){const h=pieces(A,g).halteres(.9);return (f,p)=>h(p)}},
 frontraise:{nom:'Élévations frontales',prim:EAV,sec:['pec-haut',...ECO],vue:V([1,.15,.8],[0,.98,.1],3.9,.85),
  zooms:[Z('Avant des épaules','Il lève les bras devant toi',EAV,[.75,.85,.30],1.1,1),Z('Haut des pectoraux','Il aide au départ',['pec-haut'],[.25,.35,1],1.2),Z('Côté des épaules','Il stabilise',ECO,[1,.45,.1],1.1,1)],
  pose(f){const a=m(.16,1.55,f),p=debout({rx:-.02,clav:[m(-.03,.12,f),m(0,.12,f)]});p.main=bras(p,sag(a,.02),sag(a+.08,-.02),pro(a),{pole:[1,-.2,-.3]});p.pied=PIEDS;return p},
  materiel(A,g){const h=pieces(A,g).halteres(.9);return (f,p)=>h(p)}},
 triceps:{nom:'Triceps à la poulie',prim:TRI,sec:EXT,vue:V([1,.16,.30],[0,1.08,.22],4.2,.85),
  zooms:[Z('Triceps','Ils tendent les bras vers le bas',TRI,[1,.10,-.75],1.1,1),Z('Avant-bras','Ils tiennent la barre',EXT,[1,.3,.5],1.05,1)],
  pose(f){const p=debout({rx:.16,cou:-.05});p.main=bras(p,sag(.10,.06),sag(m(2.05,.22,f),-.10),pro(m(2.05,.22,f)));p.pied=PIEDS;return p},
  materiel(A,g){const q=pieces(A,g),L=q.colonne(0,.92),c=q.cable();q.poulie(0,2.02,.50);q.po([0,2.09,.92],[0,2.09,.46],.05);const b=q.tige(.0145,'grip'),d=q.tige(.011);return (f,p)=>{const [,y,z]=p.main.prise;b([-.24,y,z],[.24,y,z]);d([0,y,z],[0,y+.07,z+.006]);c([0,y+.07,z+.006],[0,2.02,.46]);L(Math.max(0,1.42-y)*.9)}}},
 ohtri:{nom:'Extension au-dessus de la tête',prim:TRI,sec:EAV,vue:V([1,.15,-.35],[0,1.15,-.20],4.7,.85),
  zooms:[Z('Triceps','Ils tendent les bras vers le haut',TRI,[1,.25,-.7],1.15,1)],
  pose(f){const p=debout({b:[0,.955,0],rx:.14,cou:.05,clav:[.32,.05]}),w=m(-2.15,.12,f);p.main=bras(p,[.06,.95,.30],[-.10,Math.cos(w),Math.sin(w)],[-1,0,0],{pole:[.15,.2,1]});p.piedG={p:[.11,.085,.20],genou:[0,0,1],ouvre:.05};p.piedD={p:[-.11,.115,-.24],genou:[0,0,1],ouvre:.05,pointe:.25};return p},
  materiel(A,g){const q=pieces(A,g),L=q.colonne(0,-1.05),c=q.cable(),r=[q.tige(.012,'gomme'),q.tige(.012,'gomme')];q.poulie(0,.32,-.86);q.po([0,.32,-1.05],[0,.32,-.90],.05);return (f,p)=>{const [x,y,z]=p.main.prise,n=[0,y-.16,z-.09];r[0]([x,y+.05,z],n);r[1]([-x,y+.05,z],n);c(n,[0,.32,-.82]);L(Math.max(0,m(0,.42,f)))}}},
 skull:{nom:'Barre au front',prim:TRI,sec:[],vue:V([1,.50,.55],[0,.66,-.32],3.8),
  zooms:[Z('Triceps','Ils tendent les bras, coudes fixes',TRI,[1,.15,.35],1.1,1)],
  pose(f){const p=couche({clav:[0,.05]}),a=m(-1.75,.02,f);p.main=bras(p,[-.02,1,-.20],[-.03,Math.cos(a),Math.sin(a)],[0,-Math.sin(a),Math.cos(a)],{pole:[.1,.5,1]});return p},
  materiel(A,g){const q=pieces(A,g);q.banc();const b=q.barre([[.13,.04,'rouge'],[.10,.03,'gomme']]);return (f,p)=>b(p)}},
 machfly:{nom:'Pec fly à la machine',prim:PEC,sec:EAV,vue:V([.45,.32,1],[0,.98,-.02],4.3,.85),
  zooms:[Z('Pectoraux','Ils ramènent les poignées devant toi',PEC,[.2,.15,1],1.4),Z('Avant des épaules','Elles aident à refermer',EAV,[.8,.3,1],1.1,1)],
  pose(f){const a=m(1.62,.16,f),p=buste({b:[0,.62,-.05],rx:-.10,cou:.05,clav:[0,m(-.18,.18,f)]});p.main=bras(p,[Math.sin(a),-.10,Math.cos(a)],[Math.sin(a-.30),.0,Math.cos(a-.30)],[-Math.cos(a-.30),0,Math.sin(a-.30)],{pole:[.6,-.6,-.4]});p.pied=ASSIS;return p},
  materiel(A,g){return volante(A,g,-.17,1)}},
 cablefly:{nom:'Écarté à la poulie haute',prim:PEC,sec:EAV,vue:V([.35,.20,1],[0,1.10,0],5.0,1.05),
  zooms:[Z('Pectoraux','Ils ramènent les mains devant toi',PEC,[.25,.05,1],1.4),Z('Avant des épaules','Elles aident à refermer',EAV,[.8,.3,1],1.1,1)],
  pose(f){const p=debout({b:[0,.945,-.06],rx:.22,cou:-.12,clav:[0,m(-.16,.16,f)]});p.main=bras(p,lv([.95,-.02,-.05],[.20,-.80,.55],f),lv([.88,.38,.20],[-.42,-.60,.62],f),lv([-.1,-.5,1],[-1,.2,-.2],f),{pole:[.6,.1,-.8]});fente(p);return p},
  materiel(A,g){return vis(A,g,1.98)}},
 cableflyup:{nom:'Écarté à la poulie basse',prim:['pec-haut','pectoraux'],sec:EAV,vue:V([.35,.20,1],[0,1.05,0],5.0,1.05),
  zooms:[Z('Pectoraux','Le haut travaille le plus',PEC,[.25,.2,1],1.4),Z('Avant des épaules','Elles lèvent les bras',EAV,[.8,.3,1],1.1,1)],
  pose(f){const p=debout({b:[0,.945,-.06],rx:.08,cou:-.04,clav:[0,m(-.14,.18,f)]});p.main=bras(p,lv([.62,-.78,-.12],[.10,-.02,1],f),lv([.62,-.70,.25],[-.32,.42,.85],f),lv([-.4,.2,1],[-.5,.85,-.2],f),{pole:[.7,-.5,-.4]});fente(p);return p},
  materiel(A,g){return vis(A,g,.30)}},

 pullup:{nom:'Tractions',prim:LAT,sec:[...BIC,...TRA],vue:V([.60,.10,-1],[0,1.30,0],5.0,.72),
  zooms:[Z('Dorsaux','Ils tirent ton corps vers la barre',LAT,[.45,.1,-1],1.6),Z('Biceps','Ils plient les bras',BIC,[.9,-.1,1],1.1,1),Z('Milieu du dos','Il serre les omoplates',TRA,[.1,.15,-1],1.3)],
  pose(f){const l=m(.02,-.22,f),y=m(1.625,2.02,f),p0=buste({b:[0,0,0],rx:l}),p=buste({b:[0,y-p0.ep[1],-p0.ep[2]+m(-.02,-.17,f)],rx:l,cou:m(-.15,-.05,f),clav:[m(.32,-.05,f),m(0,-.12,f)]});p.main=main([.36,2.22,0],[-.12,1,0],[0,.2,1],[.65,-1,.15]);const h=hanche(p);p.pied={p:[.07,h[1]-.66,h[2]-.42],genou:[.05,0,1],pointe:1.1};return p},
  materiel(A,g){const q=pieces(A,g);q.tu([-.66,2.22,0],[.66,2.22,0],.0165,'grip');for(const s of [-1,1]){q.po([s*.66,0,0],[s*.66,2.26,0],.07);q.po([s*.66,.03,-.55],[s*.66,.03,.55],.06);q.po([s*.66,.03,-.45],[s*.66,.55,0],.045)}q.po([-.66,.03,.52],[.66,.03,.52],.055);return null}},
 pulldown:{nom:'Tirage vertical',prim:LAT,sec:[...BIC,...TRA],vue:V([1,.22,-.85],[0,1.02,.18],4.7,.85),
  zooms:[Z('Dorsaux','Ils tirent la barre vers toi',LAT,[.5,.1,-1],1.5),Z('Biceps','Ils plient les bras',BIC,[1,.1,.8],1.1,1),Z('Milieu du dos','Il serre les omoplates',TRA,[.1,.15,-1],1.3)],
  pose(f){const p=buste({b:[0,.62,-.05],rx:m(-.02,-.26,f),cou:.05,clav:[m(.30,-.06,f),m(0,-.14,f)]});p.main=main([.38,m(1.70,1.20,f),m(.08,.145,f)],[-.15,1,m(0,.12,f)],[0,0,1],[.55,-1,m(.1,-.35,f)]);p.pied={p:[.15,.085,.40],genou:[.1,1,.5],ouvre:.1};return p},
  materiel(A,g){const q=pieces(A,g);q.siege(.50,-.20,.16);const L=q.colonne(0,.92,2.22),c=q.cable();q.poulie(0,2.12,.10);q.po([0,2.19,.92],[0,2.19,.05],.055);q.po([0,.45,.14],[0,.45,.89],.055);q.po([0,.45,.36],[0,.76,.36],.045);q.coussin(.46,.13,.09,0,.775,.30);const b=q.tige(.0145,'grip'),e=[q.tige(.0145,'grip'),q.tige(.0145,'grip')];return (f,p)=>{const [,y,z]=p.main.prise;b([-.30,y+.012,z],[.30,y+.012,z]);e[0]([.30,y+.012,z],[.50,y-.05,z]);e[1]([-.30,y+.012,z],[-.50,y-.05,z]);c([0,y+.02,z],[0,2.12,.10]);L((1.70-y)*.9)}}},
 row:{nom:'Rowing barre',prim:[...LAT,...TRA],sec:[...BIC,...EAR,...LOM],vue:V([1,.42,-.55],[0,.72,.05],3.9),
  zooms:[Z('Dorsaux','Ils tirent la barre vers le ventre',LAT,[.75,.8,-.6],1.5),Z('Milieu du dos','Il serre les omoplates',TRA,[.2,1,-.55],1.3),Z('Biceps','Ils plient les bras',BIC,[1,0,.6],1.1,1),Z('Arrière des épaules','Il finit le geste',EAR,[.8,.9,-.3],1.1,1)],
  pose(f){const p=buste({b:[0,.855,-.21],rx:1.02,cou:-.35,tete:-.15,clav:[0,m(.16,-.16,f)]});const e=p.ep;p.main=main([m(.23,.25,f),m(e[1]-.615,.765,f),m(e[2]+.02,.10,f)],[0,-1,m(0,.15,f)],[0,-.1,-1],[.32,.6,-1]);p.pied={...PIEDS,p:[.13,.085,-.03]};return p},
  materiel(A,g){const b=pieces(A,g).barre();return (f,p)=>b(p)}},
 cablerow:{nom:'Tirage horizontal',prim:[...LAT,...TRA],sec:[...BIC,...EAR],vue:V([1,.42,-.40],[0,.68,.22],4.6,1),
  zooms:[Z('Dorsaux','Ils tirent la poignée vers le ventre',LAT,[.75,.2,-1],1.5),Z('Milieu du dos','Il serre les omoplates',TRA,[.15,.2,-1],1.3),Z('Biceps','Ils plient les bras',BIC,[1,.35,.6],1.1,1),Z('Arrière des épaules','Il finit le geste',EAR,[.9,.4,-.8],1.1,1)],
  pose(f){const p=buste({b:[0,.485,-.34],rx:m(.22,-.08,f),cou:m(-.12,.04,f),clav:[0,m(.20,-.20,f)]});p.main=main([.048,m(.80,.70,f),m(.40,-.10,f)],[0,-.12,1],[-1,0,0],[.35,-.75,-.8]);p.pied={p:[.11,.33,.44],genou:[.12,1,-.2],pointe:-1.15};return p},
  materiel(A,g){const q=pieces(A,g);q.coussin(.34,.62,.07,0,.325,-.25);q.po([0,.25,-.50],[0,.25,.88],.06);q.po([0,.03,-.45],[0,.25,-.45]);q.po([-.24,.03,-.45],[.24,.03,-.45],.055);const L=q.colonne(0,.95,1.75),c=q.cable();q.poulie(0,.74,.84);for(const s of [-1,1]){const t=A.boite(.16,.30,.025,'gomme',.008);t.rotation.x=.42;q.pose(t,s*.13,.345,.556);q.po([s*.13,.25,.60],[0,.25,.60],.04)}const h=[q.tige(.0145,'grip'),q.tige(.0145,'grip')],k=[q.tige(.009),q.tige(.009)];return (f,p)=>{const [x,y,z]=p.main.prise;[1,-1].forEach((s,i)=>{h[i]([s*x,y-.06,z],[s*x,y+.06,z]);k[i]([s*x,y,z+.0],[0,y,z+.15])});c([0,y,z+.15],[0,.74,.80]);L(m(0,.50,f))}}},
 deadlift:{nom:'Soulevé de terre',prim:[...FES,...ISC],sec:[...LOM,...QUA,...TRA],vue:V([1,.28,.75],[0,.72,0],4.3,.95),
  zooms:[Z('Fessiers','Ils poussent les hanches vers l’avant',FES,[.7,.15,-1],1.4),Z('Ischios','Ils tendent les hanches',ISC,[.55,-.05,-1],1.4),Z('Bas du dos','Il garde le dos droit',LOM,[.4,.45,-1],1.2),Z('Quadriceps','Ils tendent les genoux',QUA,[.7,.1,1],1.4)],
  pose(f){const p=buste({b:[0,m(.655,.955,f),m(-.36,0,f)],rx:m(1.12,-.02,f),cou:m(-.38,0,f),clav:[-.03,0]}),e=p.ep;p.main=main([.23,e[1]-.632,m(.085,.135,f)],[0,-1,0],[0,0,-1],[1,0,-.5]);p.pied={p:[.115,.085,-.03],genou:[.25,0,1],ouvre:.16};return p},
  materiel(A,g){const b=pieces(A,g).barre();return (f,p)=>b(p)}},
 curl:{nom:'Curl biceps',prim:BIC,sec:[...BRA,...FLE],vue:V([.75,.14,1],[0,.98,.05],3.9,.85),
  zooms:[Z('Biceps','Ils plient les bras',BIC,[.55,.15,1],1.1,1),Z('Avant-bras','Ils aident à monter',BRA,[1,.25,.4],1.05,1)],
  pose(f){const a=m(.12,2.42,f),p=debout();p.main=bras(p,sag(m(.02,.16,f),.07),sag(a,.10),sup(a),{pole:[.05,-.4,-1]});p.pied=PIEDS;return p},
  materiel(A,g){const h=pieces(A,g).halteres();return (f,p)=>h(p)}},
 preacher:{nom:'Curl au pupitre',prim:BIC,sec:[...BRA,...FLE],vue:V([1,.35,.55],[0,.84,.18],3.7),
  zooms:[Z('Biceps','Ils plient les bras',BIC,[.5,.9,.6],1.1,1),Z('Avant-bras','Ils aident à monter',BRA,[1,.4,.4],1.05,1)],
  pose(f){const a=m(.98,2.65,f),p=buste({b:[0,.62,-.16],rx:.20,cou:.08,clav:[0,.22]});p.main=bras(p,sag(.90,-.04),sag(a,.02),sup(a),{pole:[.05,-1,-.2]});p.pied={p:[.23,.085,.24],genou:[.35,1,.8],ouvre:.3};return p},
  materiel(A,g){const q=pieces(A,g);q.siege(.50,-.32,0);const c=PI/2-.90;q.coussin(.46,.40,.06,0,.835,.225,c);q.po([0,.03,.30],[0,.76,.23],.06);q.po([-.24,.03,.30],[.24,.03,.30],.055);q.po([0,.03,-.16],[0,.03,.30],.055);const b=q.barre([[.12,.035,'rouge']]);return (f,p)=>b(p)}},
 forearm:{nom:'Curl des poignets',prim:FLE,sec:[],vue:V([1,.42,.85],[0,.68,.18],3.4),
  zooms:[Z('Avant-bras','Ils plient les poignets',FLE,[.35,.9,.7],1.0,1)],
  pose(f){const p=buste({b:[0,.575,-.06],rx:.50,d2:.10,cou:.05}),a=m(.55,2.45,f),d=sag(a),pa=sup(a);p.main=main(add(add([.125,.655,.50],d,.086),pa,.0315),d,pa,[.15,-.7,-.7]);p.pied={p:[.125,.085,.40],genou:[.02,1,.6],ouvre:.05};return p},
  materiel(A,g){const q=pieces(A,g);q.banc(-.75,.14);const b=q.barre([[.10,.03,'rouge']]);return (f,p)=>b(p)}},
 revfly:{nom:'Oiseau à la machine',prim:EAR,sec:[...TRA,...ROT],vue:V([.65,.40,-1],[0,.98,.05],4.3,.85),
  zooms:[Z('Arrière des épaules','Il ouvre les bras vers l’arrière',EAR,[.7,.45,-1],1.1,1),Z('Milieu du dos','Il serre les omoplates',TRA,[.15,.15,-1],1.3)],
  pose(f){const a=m(.10,1.68,f),p=buste({b:[0,.62,-.08],rx:.08,cou:.0,clav:[0,m(.18,-.20,f)]});p.main=bras(p,[Math.sin(a),-.04,Math.cos(a)],[Math.sin(a-.12),0,Math.cos(a-.12)],[-Math.cos(a-.12),0,Math.sin(a-.12)],{pole:[.5,-.4,-.6]});p.pied={p:[.24,.085,.20],genou:[.5,1,.7],ouvre:.35};return p},
  materiel(A,g){return volante(A,g,.14,-1)}},

 squat:{nom:'Squat',prim:[...QUA,...FES],sec:[...ADD,...LOM,...ISC],vue:V([1,.22,.90],[0,.86,-.03],4.6,.85),
  zooms:[Z('Quadriceps','Ils tendent les genoux',QUA,[.8,.25,1],1.4),Z('Fessiers','Ils remontent les hanches',FES,[.7,.1,-1],1.4),Z('Ischios','Ils aident les fessiers',ISC,[.8,-.15,-1],1.4),Z('Bas du dos','Il garde le buste solide',LOM,[.3,.45,-1],1.2)],
  pose(f){const p=buste({b:[0,m(.50,.955,f),m(-.27,-.01,f)],rx:m(.72,.06,f),cou:m(-.35,-.02,f),clav:[.05,-.18]}),k=p.at('Dos2',[0,1.505,-.125]);p.k=k;p.main=main([.40,k[1],k[2]],[-.15,1,.10],[0,-.1,1],[.30,-1,-.35]);p.pied={p:[.17,.085,-.03],genou:[.42,0,1],ouvre:.38};return p},
  materiel(A,g){const q=pieces(A,g),b=q.barre();for(const s of [-1,1]){q.po([s*.56,0,-.72],[s*.56,1.75,-.72],.065);q.po([s*.56,.03,-1.05],[s*.56,.03,.42],.06);const c=A.boite(.05,.02,.11,'rouge',.006);q.pose(c,s*.56,1.36,-.65);q.pose(A.boite(.05,.06,.016,'rouge',.006),s*.56,1.385,-.60)}q.po([-.56,1.72,-.72],[.56,1.72,-.72],.06);q.po([-.56,.03,-1.02],[.56,.03,-1.02],.055);return (f,p)=>b(p)}},
 lunge:{nom:'Fentes',prim:[...QUA,...FES],sec:[...ISC,...ADD],vue:V([1,.18,.45],[0,.80,-.02],4.0,.90),
  zooms:[Z('Quadriceps','Ils tendent le genou avant',QUA,[.85,.2,1],1.3,1),Z('Fessiers','Ils remontent les hanches',FES,[.8,.1,-1],1.4,1),Z('Ischios','Ils aident les fessiers',ISC,[1,-.1,-.7],1.3,1)],
  pose(f){const p=buste({b:[0,m(.53,.835,f),m(.0,-.03,f)],rx:.06,cou:-.04});p.main=bras(p,sag(.0,.12),sag(.08,.04),[-1,0,0],{pole:[.1,0,-1]});p.piedG={p:[.10,.085,.40],genou:[.05,.2,1],ouvre:.05};p.piedD={p:[-.10,m(.165,.150,f),-.44],genou:[0,-.8,1],pointe:m(1.0,.72,f)};return p},
  materiel(A,g){const h=pieces(A,g).halteres();return (f,p)=>h(p)}},
 legpress:{nom:'Presse à cuisses',prim:[...QUA,...FES],sec:[...ISC,...ADD],vue:V([1,.40,.18],[0,.68,.12],4.5,1.05),
  zooms:[Z('Quadriceps','Ils tendent les genoux',QUA,[.8,1,-.1],1.4),Z('Fessiers','Ils poussent la plateforme',FES,[1,-.25,.25],1.4,1),Z('Ischios','Ils aident les fessiers',ISC,[1,-.35,.5],1.4,1)],
  pose(f){const p=buste({b:[0,.40,-.36],rx:-.88,cou:.25}),h=hanche(p),L=m(.50,.835,f),k=Math.SQRT1_2;p.L=L;p.pied={p:[.13,h[1]+k*L,h[2]+k*L],genou:[.32,1,-1],pointe:-2.356,ouvre:0};p.main=main([.27,.36,-.42],[0,-1,.25],[-1,0,0],[.6,.1,-1]);return p},
  materiel(A,g){const q=pieces(A,g),k=Math.SQRT1_2;q.coussin(.42,.38,.08,0,.235,-.33,-.20);q.coussin(.40,.86,.08,0,.56,-.80,PI/2-.90);q.po([0,.17,-.18],[0,.17,-.62],.06);q.po([0,.17,-.55],[0,.82,-1.12],.055);
   for(const s of [-1,1]){q.po([s*.36,.10,-.20],[s*.36,1.42,1.12],.06);q.po([s*.36,.03,-1.05],[s*.36,.03,1.15],.06);q.po([s*.36,.03,1.10],[s*.36,1.40,1.10],.06);q.tu([s*.27,.36,-.52],[s*.27,.36,-.32],.016,'grip');q.po([s*.27,.33,-.50],[s*.27,.06,-.50],.035)}for(const z of [-1.02,1.10])q.po([-.36,.03,z],[.36,.03,z],.055);q.po([-.36,1.40,1.10],[.36,1.40,1.10],.055);q.po([0,.03,-1.02],[0,.78,-1.08],.05);
   const C=new A.T.Group();g.add(C);const pl=A.boite(.62,.42,.03,'gomme',.01);C.add(pl);const ca=A.boite(.70,.10,.06,'cadre',.01);ca.position.z=.05;C.add(ca);const cb=A.boite(.66,.07,.07,'cadre',.01);cb.position.z=.24;C.add(cb);for(const x of [-.25,.25]){const w=A.boite(.05,.05,.22,'cadre',.008);w.position.set(x,0,.14);C.add(w)};for(const s of [-1,1]){const d=A.tube(A.v(s*.33,0,.24),A.v(s*.62,0,.24),.024,'acier');C.add(d);[0,1].forEach(i=>{const e=A.disque(.20,.045,i?'gomme':'rouge');e.position.set(s*(.44+i*.05),0,.24);C.add(e)})}C.rotation.x=-PI/4;
   return (f,p)=>{const [,y,z]=p.pied.p;C.position.set(0,y+k*.105+.03,z+k*.105-.03)}}},
 legext:{nom:'Leg extension',prim:QUA,sec:[],vue:V([1,.30,.70],[0,.72,.02],3.9,.95),
  zooms:[Z('Quadriceps','Ils tendent les genoux',QUA,[.6,1,.5],1.4)],
  pose(f){const p=jambes(m(-.05,1.42,f));return p},
  materiel(A,g){return levier(A,g,1)}},
 legcurl:{nom:'Leg curl assis',prim:ISC,sec:MOL,vue:V([1,.22,.60],[0,.72,.02],3.9,.95),
  zooms:[Z('Ischios','Ils plient les genoux',ISC,[1,-.55,.15],1.4,1),Z('Mollets','Ils aident un peu',MOL,[1,-.2,-.6],1.2,1)],
  pose(f){return jambes(m(1.30,-.35,f))},
  materiel(A,g){return levier(A,g,-1)}},
 calf:{nom:'Mollets debout',prim:MOL,sec:SOL,vue:V([.90,.18,-1],[0,.98,0],4.4,.78),
  zooms:[Z('Mollets','Ils te montent sur la pointe des pieds',MOL,[.45,.05,-1],1.2),Z('Soléaire','Il travaille sous le mollet',SOL,[1,0,-.35],1.0,1)],
  pose(f){const a=m(-.28,.62,f),c=Math.cos(a),s=Math.sin(a),y=.155+.065*c+.125*s,z=.06+.065*s-.125*c,p=buste({b:[0,y+.880,z+.012],cou:.02,clav:[.06,0]});p.a=a;p.pied={p:[.10,y,z],genou:[.05,0,1],pointe:a,ouvre:.05};p.main=main([.20,p.ep[1]-.02,.24],[0,.5,1],[0,-1,.5],[.5,-1,.1]);return p},
  materiel(A,g){const q=pieces(A,g);q.pose(A.boite(.52,.13,.22,'cadre',.012),0,.065,.15);q.pose(A.boite(.50,.012,.21,'gomme',.004),0,.133,.15);const L=q.colonne(0,.78,2.05),b=[],t=[];for(const s of [-1,1]){const c=A.coussin(.115,.30,.07);g.add(c);b.push(c);t.push(q.tige(.022,'cadre'),q.tige(.0145,'grip'))}const e=q.tige(.03,'cadre');q.po([-.19,.03,.10],[-.19,.03,.78],.05);q.po([.19,.03,.10],[.19,.03,.78],.05);return (f,p)=>{const y=p.ep[1]+.090;[1,-1].forEach((s,i)=>{b[i].position.set(s*.150,y,p.ep[2]+.03);t[i*2]([s*.150,y+.03,p.ep[2]+.12],[s*.12,y+.05,.72]);t[i*2+1]([s*.150,p.main.prise[1],p.main.prise[2]],[s*.28,p.main.prise[1],p.main.prise[2]])});e([-.17,y+.05,.70],[.17,y+.05,.70]);L(Math.max(0,m(0,.14,f)))}}},
 adductor:{nom:'Adducteurs',prim:ADD,sec:[],vue:V([.35,.50,1],[0,.74,.05],3.9,.95),
  zooms:[Z('Intérieur des cuisses','Il resserre les jambes',ADD,[.05,.55,1],1.35)],
  pose(f){return ouvre(m(.80,.10,f))},materiel(A,g){return cuisses(A,g,-1)}},
 abductor:{nom:'Abducteurs',prim:MFE,sec:FES,vue:V([1,.55,.80],[0,.74,.0],3.9,.95),
  zooms:[Z('Moyen fessier','Il écarte les jambes',MFE,[.75,.75,-.75],1.25,1),Z('Fessiers','Ils aident à ouvrir',FES,[1,.0,-.5],1.3,1)],
  pose(f){return ouvre(m(.10,.80,f))},materiel(A,g){return cuisses(A,g,1)}},
 hipthrust:{nom:'Hip thrust',prim:FES,sec:[...ISC,...QUA],vue:V([1,.35,.55],[0,.42,-.05],3.7),
  zooms:[Z('Fessiers','Ils montent les hanches',FES,[1,-.15,.35],1.4,1),Z('Ischios','Ils aident les fessiers',ISC,[1,-.25,.5],1.3,1),Z('Quadriceps','Ils stabilisent les genoux',QUA,[.9,.8,.5],1.4)],
  pose(f){const rx=m(-1.00,-PI/2-.03,f),r=buste({b:[0,0,0],rx}).at('Dos2',[0,1.37,-.125]),p=buste({b:[0,.445-r[1],-.45-r[2]],rx,cou:m(.30,.55,f)}),k=p.at('Bassin',[0,.955,.150]);p.main=main([.30,k[1],k[2]],[-.1,-.35,1],[0,-1,-.35],[.7,.2,-.8]);p.pied={p:[.16,.085,.42],genou:[.15,1,.2],ouvre:.2};return p},
  materiel(A,g){const q=pieces(A,g);q.coussin(1.05,.32,.08,0,.39,-.52);for(const s of [-1,1]){q.po([s*.42,.03,-.66],[s*.42,.03,-.38],.055);q.po([s*.42,.03,-.52],[s*.42,.33,-.52],.055)}q.po([-.42,.31,-.52],[.42,.31,-.52],.05);const b=q.barre(),r=new A.T.Mesh(new A.T.CylinderGeometry(.038,.038,.36,32),A.M.gomme);r.rotation.z=PI/2;g.add(r);return (f,p)=>{b(p);r.position.set(0,p.main.prise[1],p.main.prise[2])}}},

 crunch:{nom:'Crunch',prim:ABD,sec:OBL,vue:V([1,.45,.35],[0,.26,-.02],3.1),
  zooms:[Z('Abdos','Ils enroulent le buste',ABD,[.5,1,.55],1.3),Z('Obliques','Ils aident sur les côtés',OBL,[1,.55,.1],1.2,1)],
  pose(f){const p=buste({b:[0,.128,0],rx:-PI/2,d1:m(0,.30,f),d2:m(0,.42,f),cou:m(.08,.28,f),tete:.05});p.main=main(p.at('Tete',[.092,1.715,-.055]),p.dir('Tete',[-.25,.35,-.9]),p.dir('Tete',[-1,0,.25]),p.dir('Tete',[1,.45,.25]),.25);p.pied={p:[.13,.085,.47],genou:[.05,1,.1],ouvre:.1};return p},
  materiel(A,g){pieces(A,g).pose(A.boite(.85,.014,1.95,'tapis',.005),0,.004,-.10);return null}},
 legraise:{nom:'Relevé de jambes',prim:ABD,sec:[...OBL,'droit-femoral'],vue:V([1,.18,.80],[0,1.08,.08],4.6,.82),
  zooms:[Z('Abdos','Ils montent les jambes et le bassin',ABD,[.5,.1,1],1.3),Z('Obliques','Ils gardent le buste stable',OBL,[1,.15,.6],1.2,1),Z('Avant des cuisses','Il lève les jambes',['droit-femoral'],[.7,.6,1],1.4)],
  pose(f){const t=m(.04,1.50,f),q=m(0,-.22,f),p=buste({b:[0,1.18,m(0,.04,f)],rx:q,d1:-q*.9,cou:.05,clav:[.12,0]});p.main=bras(p,[.10,-1,.02],[.02,.03,1],[-1,0,0],{pole:[.1,-1,-.6]});const h=hanche(p);p.pied={p:[.075,h[1]-Math.cos(t)*.852,h[2]+Math.sin(t)*.852],genou:[.05,Math.sin(t),Math.cos(t)],pointe:.55-t};return p},
  materiel(A,g){const q=pieces(A,g);q.coussin(.30,.72,.07,0,1.42,-.165,PI/2);for(const s of [-1,1]){q.coussin(.11,.40,.06,s*.225,1.285,.12);q.po([s*.225,1.23,-.24],[s*.225,1.23,.30],.045);q.po([s*.30,0,-.30],[s*.30,1.80,-.30],.06);q.po([s*.30,1.23,-.30],[s*.225,1.23,-.24],.045);q.po([s*.30,.03,-.62],[s*.30,.03,.42],.06);q.tu([s*.225,1.23,.29],[s*.225,1.42,.29],.0155,'grip')}q.po([-.30,1.77,-.30],[.30,1.77,-.30],.055);q.po([-.30,1.35,-.26],[.30,1.35,-.26],.05);q.po([-.30,.03,-.58],[.30,.03,-.58],.055);return null}},
 plank:{nom:'Gainage',prim:ABD,sec:[...OBL,...FES,...EAV],temps:[1.8,.3,1.8,.3],vue:V([1,.24,.62],[0,.26,-.20],4.0),
  zooms:[Z('Abdos','Ils gardent le corps droit',ABD,[1,-.13,.12],1.2),Z('Obliques','Ils tiennent les côtés',OBL,[1,.2,0],1.2,1),Z('Fessiers','Ils bloquent le bassin',FES,[.8,.8,-.6],1.4)],
  pose(f){const t=Math.asin((m(.340,.348,f)-.15)/1.36),p=buste({b:[0,.15+.885*Math.sin(t)+m(0,.006,f),-.86+.885*Math.cos(t)],rx:PI/2-t,cou:-.10,clav:[0,.08]});p.main=main([.13,.052,p.ep[2]+.345],[-.1,0,1],[-1,0,0],[.08,-1,-.3]);p.pied={p:[.09,.15,-.86],genou:[0,-1,0],pointe:1.32};return p},
  materiel(A,g){pieces(A,g).pose(A.boite(.95,.012,2.05,'tapis',.005),0,.004,-.10);return null}},
 ...SOUFFLE
};
/* ---------- postures et machines communes ---------- */
function fente(p){p.piedG={p:[.11,.085,.22],genou:[0,0,1],ouvre:.05};p.piedD={p:[-.11,.115,-.36],genou:[0,0,1],ouvre:.1,pointe:.28}}
// assis, jambes qui tournent autour du genou : t = 0 tibia vertical, PI/2 jambe tendue
function jambes(t){const p=buste({b:[0,.675,-.30],rx:-.26,cou:.12}),h=hanche(p),k=[.105,h[1]+.012,h[2]+.444];p.t=t;p.k=k;p.pied={p:[.105,k[1]-Math.cos(t)*.42,k[2]+Math.sin(t)*.42],genou:[0,1,.35],pointe:-t+.12};p.main=main([.265,.555,-.24],[0,-1,.15],[-1,0,0],[.5,.1,-1]);return p}
function levier(A,g,s){const q=pieces(A,g);q.siege(.55,-.40,.07,{dos:-.40,a:.26,H:.74,l:.42});for(const x of [-1,1]){q.tu([x*.265,.555,-.32],[x*.265,.555,-.15],.016,'grip');q.po([x*.265,.52,-.30],[x*.17,.48,-.24],.03)}
  const L=q.colonne(0,-1.05,1.55),r=q.rouleau(.34,.047),b=q.tige(.022,'cadre'),e=q.tige(.016,'acier'),ax=q.tige(.03,'acier'),h=.30;q.po([h,.03,.15],[h,.64,.15],.055);q.po([h,.03,-.25],[h,.03,.30],.05);q.po([-.26,.03,-.90],[-.26,.03,-.25],.05);if(s<0){q.coussin(.36,.11,.08,0,.785,.02);q.po([h,.60,.15],[h,.80,.02],.04);q.po([h,.80,.02],[0,.83,.02],.035)}
  return (f,p)=>{const t=p.t,k=p.k,d=[0,-Math.cos(t),Math.sin(t)],n=[0,Math.sin(t),Math.cos(t)],c=add(add([0,k[1],k[2]],d,.355),n,s*(s>0?.082:.092));r.position.set(...c);ax([h-.05,k[1],k[2]],[h+.05,k[1],k[2]]);b([h-.05,k[1],k[2]],[h-.05,c[1],c[2]]);e([0,c[1],c[2]],[h-.05,c[1],c[2]]);L(m(0,.30,f))}}
function ouvre(a){const p=buste({b:[0,.62,-.14],rx:-.16,cou:.08}),h=hanche(p),k=[h[0]+Math.sin(a)*.44,h[1]+.0,h[2]+Math.cos(a)*.44];p.a=a;p.k=k;p.pied={p:[k[0]+Math.sin(a)*.03,k[1]-.418,k[2]+Math.cos(a)*.03],genou:[Math.sin(a),1,Math.cos(a)],ouvre:a};p.main=main([.27,.60,-.10],[0,-1,.2],[-1,0,0],[.6,.1,-1]);return p}
function cuisses(A,g,s){const q=pieces(A,g);q.siege(.50,-.30,.12,{dos:-.265,a:.16,H:.76,l:.38});for(const x of [-1,1]){q.tu([x*.27,.60,-.18],[x*.27,.60,-.02],.016,'grip');q.po([x*.27,.57,-.16],[x*.17,.44,-.10],.03)}const L=q.colonne(0,-.95,1.6);q.po([0,.03,-.90],[0,.03,-.2],.055);
  const c=[],t=[],w=[];for(const x of [-1,1]){const e=A.coussin(.17,.24,.07);const G=new A.T.Group();e.rotation.z=PI/2;G.add(e);g.add(G);c.push(G);t.push(q.tige(.022,'cadre'));w.push(q.tige(.018,'acier'))}
  return (f,p)=>{const k=p.k,a=p.a,n=[Math.cos(a),0,-Math.sin(a)],o=add(add(k,[Math.sin(a),0,Math.cos(a)],-.06),n,s*.118);[1,-1].forEach((x,i)=>{c[i].position.set(x*o[0],o[1],o[2]);c[i].rotation.y=x*a;const b=[x*(o[0]+n[0]*s*.05),.40,o[2]+n[2]*s*.05];w[i]([b[0],.40,b[2]],[b[0],o[1],b[2]]);t[i]([x*.10,.40,.06],b)});L(m(0,.25,f))}}
// machine a ecarter : s = 1 dos contre le dossier (pectoraux), -1 poitrine contre le coussin (arriere d'epaule)
function volante(A,g,z,s){const q=pieces(A,g);q.siege(.50,-.24,.14);if(s>0){q.coussin(.30,.74,.07,0,.99,-.225,PI/2-.10);q.po([0,.44,-.10],[0,.44,-.42],.05);q.po([0,.03,-.42],[0,1.78,-.42],.07)}else{q.coussin(.26,.42,.07,0,1.02,.165,PI/2+.06);q.po([0,1.02,.21],[0,1.02,.50],.05);q.po([0,.03,.50],[0,1.78,.50],.07);q.po([0,.03,0],[0,.03,.50],.055)}
  const zc=s>0?-.42:.50,L=q.colonne(0,s>0?-.78:.86,1.95),pz=-.06;q.po([0,1.76,zc],[0,1.76,pz],.06);q.po([-.20,1.76,pz],[.20,1.76,pz],.06);if(s>0)q.po([0,.03,-.42],[0,.03,0],.055);
  const a=[],b=[],h=[];for(let i=0;i<2;i++){a.push(q.tige(.024,'cadre'));b.push(q.tige(.022,'cadre'));h.push(q.tige(.0165,'grip'))}
  return (f,p)=>{const [x,y,zz]=p.main.prise,dx=x-.178,dz=zz-pz,l=Math.hypot(dx,dz)||1,ex=x+dx/l*.075,ez=zz+dz/l*.075;[1,-1].forEach((e,i)=>{a[i]([e*.178,1.72,pz],[e*ex,1.72,ez]);b[i]([e*ex,1.73,ez],[e*ex,y,ez]);h[i]([e*x,y-.075,zz],[e*x,y+.075,zz]);});L(m(0,.32,f));if(!g.userData.k){g.userData.k=[1,-1].flatMap(()=>[q.tige(.012,'acier'),q.tige(.012,'acier')])}[1,-1].forEach((e,i)=>{g.userData.k[i*2]([e*x,y-.07,zz],[e*ex,y-.0,ez]);g.userData.k[i*2+1]([e*x,y+.07,zz],[e*ex,y+.03,ez])})}}
// vis-a-vis : deux colonnes, poulies a la hauteur h
function vis(A,g,h){const q=pieces(A,g),X=1.12,L=[q.colonne(X,-.12,2.18,PI/2),q.colonne(-X,-.12,2.18,PI/2)],c=[q.cable(),q.cable()],p1=[];q.po([-X,2.18,-.12],[X,2.18,-.12],.06);for(const s of [-1,1]){q.poulie(s*(X-.10),h,-.12,PI/2);q.pose(A.boite(.09,.12,.07,'cadre',.01),s*(X-.04),h,-.12)}
  const k=[q.tige(.0145,'grip'),q.tige(.0145,'grip')],e=[q.tige(.006),q.tige(.006),q.tige(.006),q.tige(.006)];
  return (f,p)=>{const M=p.main,a=M.prise,po=M.pouce,o=[(X-.12)-a[0],h-a[1],-.12-a[2]],l=Math.hypot(...o),n=add(a,o,.13/l);[1,-1].forEach((s,i)=>{const S=q=>[q[0]*s,q[1],q[2]],u=add(a,po,.06),w=add(a,po,-.06);k[i](S(u),S(w));e[i*2](S(u),S(n));e[i*2+1](S(w),S(n));c[i](S(n),S([X-.12,h,-.12]));L[i](m(0,.40,f))})}}
