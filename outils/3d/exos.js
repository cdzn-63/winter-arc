// Chaque exercice : la pose du corps (f = 0 en bas, 1 en haut), le materiel, les muscles et les vues.
const m=(a,b,t)=>a+(b-a)*t,PI=Math.PI;
const banc=(A,g,z0=-.90,z1=.13,h=.45,l=.29)=>{const {v}=A,c=A.coussin(l,z1-z0,.075);c.position.set(0,h-.0375,(z0+z1)/2);g.add(c);g.add(A.poutre(v(0,h-.115,z0+.06),v(0,h-.115,z1-.08),.06,'cadre'));for(const z of [z0+.14,z1-.12]){g.add(A.poutre(v(0,.03,z),v(0,h-.10,z),.06,'cadre'),A.poutre(v(-.24,.03,z),v(.24,.03,z),.055,'cadre'));for(const x of [-.245,.245]){const q=A.boite(.03,.06,.062,'gomme',.008);q.position.set(x,.03,z);g.add(q)}}g.add(A.poutre(v(0,.03,z0+.14),v(0,.03,z1-.12),.05,'cadre'))};
export const EXOS={
 debout:{nom:'Le corps',prim:[],sec:[],vue:{dir:[0,.02,1],c:[0,.92,0],r:3.9,asp:.55},zooms:[],tourne:true,temps:[2,.1,2,.1],
  pose(f){const r=m(0,.012,f);return {bassin:[0,.97,0],rot:[0,0,0],dos1:[0,0,0],dos2:[-r,0,0],cou:[r,0,0],tete:[0,0,0],clav:[-.03,0],main:{prise:[.292,.822,.040],doigts:[.10,-1,.06],pouce:[1,.12,.25],coude:[.35,0,-1],ferme:.12},pied:{p:[.118,.085,-.012],genou:[.12,0,1],ouvre:.16}}},
  materiel(){return null}},
 bench:{nom:'Développé couché',prim:['pectoraux','pec-haut'],sec:['triceps','epaule-avant'],
  vue:{dir:[.86,.62,.95],c:[.02,.64,-.22],r:4.55},
  zooms:[{nom:'Pectoraux',texte:'Ils poussent la barre',m:['pectoraux','pec-haut'],dir:[.25,.95,.85],r:1.3},{nom:'Triceps',texte:'Ils tendent les bras',m:['triceps'],cote:1,dir:[1,.10,.45],r:1.1},{nom:'Avant des épaules',texte:'Elles aident à monter la barre',m:['epaule-avant'],cote:1,dir:[1,.85,-.55],r:1.1}],
  pose(f){const y=m(.748,1.160,f),z=m(-.345,-.470,Math.pow(f,.7));return {bassin:[0,.583,.02],rot:[-PI/2+.05,0,0],dos1:[-.12,0,0],dos2:[.02,0,0],cou:[.10,0,0],tete:[.06,0,0],clav:[m(-.10,.0,f),m(-.16,.10,f)],b:[y,z],
    main:{prise:[.395,y,z],doigts:[-.05,1,-.10],pouce:[-1,-.05,0],coude:[.55,-.75,.42]},pied:{p:[.25,.085,.40],genou:[.12,1,.35],ouvre:.30}}},
  materiel(A,g){const {v}=A;banc(A,g);const b=A.barre();g.add(b);for(const s of [-1,1]){g.add(A.poutre(v(s*.54,.03,-.66),v(s*.54,1.16,-.66),.06,'cadre'),A.poutre(v(s*.54,.03,-1.0),v(s*.54,.03,-.12),.06,'cadre'));for(const y of [.80,1.08]){const c=A.boite(.05,.018,.10,'rouge',.006);c.position.set(s*.54,y,-.60);const e=A.boite(.05,.055,.016,'rouge',.006);e.position.set(s*.54,y+.025,-.555);g.add(c,e)}for(let i=0;i<9;i++){const t=A.tube(v(s*.54,.32+i*.085,-.6295),v(s*.54,.32+i*.085,-.6285),.009,'gomme');g.add(t)}}g.add(A.poutre(v(-.54,.03,-.98),v(.54,.03,-.98),.055,'cadre'),A.poutre(v(-.54,.28,-.66),v(.54,.28,-.66),.05,'cadre'));
   return (f,p)=>b.position.set(0,p.b[0],p.b[1])}}
};
