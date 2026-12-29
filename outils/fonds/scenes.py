# fonds realistes de GoPeck : barre chargee, halteres, kettlebell. python sc.py scene sortie largeur echantillons
import bpy,sys,math,random,glob,os
REEL=os.environ.get('REEL');ROT=float(os.environ.get('ROT','0'))   # REEL = vraie salle photographiee (gym_01, Poly Haven, CC0)
from mathutils import Vector
sc,out,W,SP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
DOS='/tmp/rend/tex/'
class G:   # petites aides pour les nuanciers
    def __init__(s,m):s.N=m.node_tree.nodes;s.L=m.node_tree.links
    def n(s,t,**k):
        o=s.N.new(t)
        for a,v in k.items():setattr(o,a,v)
        return o
    def m(s,op,a,b=None,c=None):
        o=s.n('ShaderNodeMath',operation=op)
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):o.inputs[i].default_value=v
            else:s.L.new(v,o.inputs[i])
        return o.outputs[0]
    def bruit(s,v,sc,det=8,ro=.6):
        o=s.n('ShaderNodeTexNoise');o.inputs['Scale'].default_value=sc;o.inputs['Detail'].default_value=det;o.inputs['Roughness'].default_value=ro;s.L.new(v,o.inputs['Vector']);return o.outputs['Fac']
    def seuil(s,v,a,b,c=0,d=1):
        o=s.n('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP')
        for i,x in zip(('From Min','From Max','To Min','To Max'),(a,b,c,d)):o.inputs[i].default_value=x
        s.L.new(v,o.inputs['Value']);return o.outputs['Result']
    def mel(s,f,a,b):
        o=s.n('ShaderNodeMix',data_type='RGBA')
        for i,x in ((0,f),(6,a),(7,b)):
            if isinstance(x,(int,float)):o.inputs[i].default_value=x
            elif isinstance(x,tuple):o.inputs[i].default_value=(*x,1)
            else:s.L.new(x,o.inputs[i])
        return o.outputs[2]
def mat(nom,col,rough,metal=0,grain=0,gs=900,craie=.0,marque=None,em=None,molette=False,sol=False,brosse=False,peinture=(.82,.81,.78),coat=0):
    m=bpy.data.materials.new(nom);m.use_nodes=True;g=G(m);b=g.N['Principled BSDF'];L=g.L
    if em:b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Emission Color'].default_value=(*em[0],1);b.inputs['Emission Strength'].default_value=em[1];return m
    P=g.n('ShaderNodeTexCoord').outputs['Object'];x=g.n('ShaderNodeSeparateXYZ');L.new(P,x.inputs[0]);X,Y,Z=x.outputs
    gros=g.bruit(P,9,10,.68);fin=g.bruit(P,70,6);tr=g.bruit(P,26,12,.75)
    c=g.mel(g.seuil(gros,.35,.75,0,.55),col,tuple(min(1,k*.62) for k in col))
    r=g.m('ADD',g.seuil(tr,.3,.75,-.09,.16),rough);h=None;met=metal
    if grain:h=g.m('MULTIPLY',g.bruit(P,gs,3),grain)
    if sol:   # caoutchouc : eclats de couleur, joints de dalles, poussiere
        v=g.n('ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=210;L.new(P,v.inputs['Vector']);sp=g.n('ShaderNodeSeparateColor');L.new(v.outputs['Color'],sp.inputs[0])
        ec=g.m('MULTIPLY',g.m('GREATER_THAN',sp.outputs[0],.93),g.m('LESS_THAN',v.outputs['Distance'],.42));c=g.mel(ec,c,(.16,.165,.175))
        c=g.mel(g.seuil(g.bruit(P,3.2,12,.7),.5,.78,0,.33),c,(.17,.16,.15));h=g.m('ADD',h,g.m('MULTIPLY',v.outputs['Distance'],.0009))
        for ax,of in((X,.33),(Y,.41)):
            j=g.m('ABSOLUTE',g.m('SUBTRACT',g.m('FRACT',g.m('ADD',ax,of)),.5));k=g.seuil(j,.0,.0035,1,0);h=g.m('SUBTRACT',h,g.m('MULTIPLY',k,.004));c=g.mel(k,c,(.003,.003,.003))
    if molette:
        an=g.m('ARCTAN2',Y,Z);u=g.m('MULTIPLY',X,2600);w=g.m('MULTIPLY',an,46);kn=g.m('MULTIPLY',g.m('ABSOLUTE',g.m('SINE',g.m('ADD',u,w))),g.m('ABSOLUTE',g.m('SINE',g.m('SUBTRACT',u,w))));h=g.m('MULTIPLY',kn,.0007)
    if brosse:   # acier tourne : fines stries concentriques
        ra=g.m('SQRT',g.m('ADD',g.m('MULTIPLY',Y,Y),g.m('MULTIPLY',Z,Z)));w=g.n('ShaderNodeTexNoise',noise_dimensions='1D');w.inputs['Scale'].default_value=2600;L.new(ra,w.inputs['W']);r=g.m('ADD',r,g.m('MULTIPLY',g.m('SUBTRACT',w.outputs['Fac'],.5),.22));h=g.m('MULTIPLY',w.outputs['Fac'],.00006)
    if marque:   # marquage moule en relief et peint, un peu use
        f,mode,t=marque;im=g.n('ShaderNodeTexImage',extension='CLIP');im.image=bpy.data.images.load(DOS+f+'.png');im.image.colorspace_settings.name='Non-Color'
        cb=g.n('ShaderNodeCombineXYZ')
        if mode=='x':L.new(g.m('ADD',g.m('MULTIPLY',Y,-1/t),.5),cb.inputs[0]);L.new(g.m('ADD',g.m('MULTIPLY',Z,1/t),.5),cb.inputs[1]);cote=g.m('LESS_THAN',X,0)
        else:L.new(g.m('ADD',g.m('MULTIPLY',X,1/t),.5),cb.inputs[0]);L.new(g.m('ADD',g.m('MULTIPLY',g.m('SUBTRACT',Z,mode),1/t),.5),cb.inputs[1]);cote=g.m('LESS_THAN',Y,-.03)
        L.new(cb.outputs[0],im.inputs['Vector']);k=g.m('MULTIPLY',im.outputs['Color'],cote)
        us=g.m('MULTIPLY',g.seuil(g.bruit(P,55,12,.8),.34,.46,.12,1),g.seuil(g.bruit(P,300,6),.25,.4,.55,1));c=g.mel(g.m('MULTIPLY',k,us),c,peinture)
        r=g.m('ADD',r,g.m('MULTIPLY',k,.08));h=g.m('ADD',h or 0,g.m('MULTIPLY',k,.0016))
    if craie:   # traces de magnesie et de poussiere
        q=g.m('MULTIPLY',g.seuil(g.bruit(P,13,14,.78),.5,.72),g.seuil(fin,.3,.7));q=g.m('MULTIPLY',q,craie);c=g.mel(q,c,(.62,.6,.57));r=g.m('ADD',r,g.m('MULTIPLY',q,.5));met=g.m('MULTIPLY',g.m('SUBTRACT',1,q),metal)
    # rayures fines
    ry=g.n('ShaderNodeTexNoise');mp=g.n('ShaderNodeMapping');mp.inputs['Scale'].default_value=(3,900,40);mp.inputs['Rotation'].default_value=(.5,.3,.9);L.new(P,mp.inputs[0]);L.new(mp.outputs[0],ry.inputs['Vector']);ra2=g.m('MULTIPLY',g.seuil(ry.outputs['Fac'],.68,.74),g.seuil(gros,.45,.6));r=g.m('ADD',r,g.m('MULTIPLY',ra2,.18))
    L.new(c,b.inputs['Base Color']);L.new(g.m('MINIMUM',g.m('MAXIMUM',r,.05),1),b.inputs['Roughness'])
    if isinstance(met,(int,float)):b.inputs['Metallic'].default_value=met
    else:L.new(met,b.inputs['Metallic'])
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.25
    if h is not None:
        bp=g.n('ShaderNodeBump');bp.inputs['Strength'].default_value=1;bp.inputs['Distance'].default_value=1;L.new(h,bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
    return m
def gomme(nom,col,marque=None,craie=.3):return mat(nom,col,.5,grain=.00028,gs=1400,craie=craie,marque=marque)
rouge=gomme('rouge',(.36,.012,.014),('d25','x',.45));noir=gomme('noir',(.018,.018,.019),('d20','x',.45));bleu=gomme('bleu',(.01,.045,.2),('d20','x',.45));uni=gomme('uni',(.02,.02,.021));rg=gomme('rg',(.33,.012,.014))
acier=mat('acier',(.66,.65,.63),.17,1,brosse=True,craie=.1);chrome=mat('chrome',(.7,.69,.67),.11,1,grain=.00002,gs=400,craie=.12);molet=mat('molet',(.55,.54,.52),.26,1,molette=True,craie=.45)
sol=mat('sol',(.021,.021,.022),.72,grain=.0007,gs=650,sol=True)
def tour(prof,m,n=160,axe='X',loc=(0,0,0)):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*math.pi*i/n
        for x,r in prof:v.append((x,r*math.cos(a),r*math.sin(a)) if axe=='X' else (r*math.cos(a),r*math.sin(a),x))
    for i in range(n):
        for j in range(k-1):f.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1))
    me=bpy.data.meshes.new('t');me.from_pydata(v,[],f);me.validate();me.shade_smooth()
    o=bpy.data.objects.new('t',me);S.collection.objects.link(o);me.materials.append(m);o.location=loc
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    b=o.modifiers.new('b','BEVEL');b.width=.0022;b.segments=3;b.limit_method='ANGLE';b.angle_limit=.5;b.harden_normals=True
    return o
def disque(x,R,e,m,loc=(0,0,0),a=0):   # disque olympique en gomme : bande plate marquee, jante arrondie, insert acier
    h=e/2
    c=[(-h+.004,.026),(-h+.004,.066),(-h,.070),(-h,.084),(-h+.005,.089),(-h+.005,R-.020),(-h,R-.014),(-h,R-.006),(-h+.006,R),(h-.006,R),(h,R-.006),(h,R-.014),(h-.005,R-.02),(h-.005,.089),(h,.084),(h,.07),(h-.004,.066),(h-.004,.026)]
    P=(x+loc[0],loc[1],loc[2]);o=tour(c,m);o.location=P;o.rotation_euler[0]=a
    o=tour([(-h+.002,.0256),(-h-.001,.0275),(-h-.001,.058),(-h+.002,.0605),(-h+.006,.0605)],acier);o.location=P
    for i in range(5):
        t=2*math.pi*i/5+a;o=tour([(-h-.0035,.0001),(-h-.0035,.0045),(-h-.0025,.0055),(-h,.0055)],chrome,n=24);o.location=(P[0],P[1]+.045*math.cos(t),P[2]+.045*math.sin(t))
def cyl(x0,x1,r,m,loc=(0,0,0)):return tour([(x0,.0001),(x0,r),(x1,r),(x1,.0001)],m,loc=loc)
def aire(loc,cible,taille,en,col):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=taille;l.energy=en;l.color=col;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def boite(loc,dim,m,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=dim;o.rotation_euler[2]=rot;o.data.materials.append(m);return o
bpy.ops.mesh.primitive_plane_add(size=40);bpy.context.object.data.materials.append(sol)
neon=mat('neon',(0,0,0),.5,em=((1,.80,.60),9));chaud=mat('chaud',(0,0,0),.5,em=((1,.42,.16),7));jour=mat('jour',(0,0,0),.5,em=((.62,.78,1),1.6))
mur=mat('mur',(.05,.046,.044),.8,grain=.004,gs=9);bois=mat('bois',(.30,.17,.085),.5,grain=.0006,gs=40);rack=mat('rack',(.02,.02,.022),.38,.2);miroir=mat('miroir',(.8,.8,.8),.02,1);cuir=mat('cuir',(.016,.015,.015),.42,grain=.0006,gs=300)
def salle(ax):
    if REEL:return
    _salle(ax)
def _salle(ax):   # vraie salle derriere, floue : murs, miroirs, rack charge, banc, caisses, tubes au plafond. ax = angle de vue
    e=bpy.data.objects.new('salle',None);S.collection.objects.link(e);e.rotation_euler[2]=ax;av=set(S.collection.objects)
    boite((0,6.2,2),(16,.1,4.4),mur);boite((-6,2,2),(.1,9,4.4),mur);boite((6,2,2),(.1,9,4.4),mur);boite((0,2,4.1),(16,10,.1),mur)
    for x in(-3.1,-1.0):boite((x,6.1,1.35),(1.9,.02,2.1),miroir)
    for x in(1.6,3.5):boite((x,6.1,2.0),(1.3,.03,1.7),jour);boite((x,6.05,2.0),(.05,.06,1.7),rack);boite((x,6.05,2.0),(1.3,.06,.05),rack)
    for i,x in enumerate((-2.6,-.7,1.2,3.1)):boite((x,3.6,2.9),(.07,3.4,.05),neon if i!=1 else chaud)
    boite((-1.2,5.9,.55),(2.2,.04,.04),chaud);boite((2.1,5.9,.5),(1.4,.04,.04),chaud)
    for x in(-1.65,-.55):
        for y in(3.3,4.4):boite((x,y,1.15),(.075,.075,2.3),rack)
        boite((x,3.85,2.27),(.075,1.1,.075),rack)
    boite((-1.1,3.3,2.27),(1.1,.075,.075),rack);cyl(-1.1,1.1,.014,chrome,(-1.1,3.22,1.2))
    for sg in(-1,1):
        for k,mm in enumerate((rg,bleu,uni)):disque(sg*(.66+k*.066),.225,.062,mm,(-1.1,3.22,1.2))
    boite((1.1,3.4,.42),(.3,1.2,.09),cuir);boite((1.1,3.0,.2),(.07,.07,.4),rack);boite((1.1,3.8,.2),(.4,.07,.07),rack)
    boite((2.5,4.2,.3),(.6,.6,.6),bois);boite((2.55,4.25,.8),(.5,.5,.4),bois)
    for i in range(4):
        o=tour([(-.03,.03),(-.03,.225),(.03,.225),(.03,.03)],(uni,rg,uni,bleu)[i],axe='Z',loc=(-2.7,3.9,.03+i*.062))
    for o in set(S.collection.objects)-av:o.parent=e
random.seed(4)
if sc=='barre':
    salle(-1.12);R=.225;z=R
    disque(0,R,.066,rouge,(0,0,z),a=.06);disque(.069,R,.058,uni,(0,0,z),a=.5);disque(.130,R,.058,uni,(0,0,z),a=1)
    tour([(-.235,.0001),(-.235,.0195),(-.2325,.0235),(-.229,.0249),(-.12,.0249),(-.1195,.0244),(-.1185,.0244),(-.118,.0249),(.16,.0249)],chrome,loc=(0,0,z))
    tour([(-.2356,.0001),(-.2356,.0165),(-.2346,.0175)],mat('bout',(.02,.02,.021),.35),loc=(0,0,z))
    # collier de serrage
    tour([(-.076,.0252),(-.078,.033),(-.076,.0405),(-.071,.043),(-.045,.043),(-.040,.0405),(-.038,.033),(-.038,.0252)],uni,loc=(0,0,z));tour([(-.0605,.0432),(-.0605,.0438),(-.0555,.0438),(-.0555,.0432)],rg,loc=(0,0,z))
    o=boite((-.058,-.046,z+.018),(.026,.012,.052),uni);o.rotation_euler[0]=.45;bv=o.modifiers.new('b','BEVEL');bv.width=.003;bv.segments=3
    cyl(.16,.185,.037,chrome,(0,0,z));cyl(.185,1.5,.0142,molet,(0,0,z));cyl(1.5,1.525,.037,chrome,(0,0,z))
    for k in range(3):disque(1.57+k*.064,R,.06,uni if k else rg,(0,0,z))
    cam=(-1.02,-.47,.36);cib=(-.02,.012,.212);foc=(-.034,-.10,.30);lens=43;fs=1.9;dec=-.15
elif sc=='halteres':
    salle(-1.0)
    def halt(y,x0,n,s=1):
        cap=gomme('c'+n,(.02,.02,.021),(n,'x',.118*s),.22);r=.068*s;h=.05*s
        for sg in(-1,1):
            c=sg*.115*s
            tour([(-h,.0001),(-h,r*.86),(-h+.0012,r*.875),(-h+.0012,r*.90),(-h,r*.915),(-h,r-.007),(-h+.002,r-.003),(-h+.006,r),(h-.006,r),(h-.002,r-.003),(h,r-.007),(h,r*.42),(h+.006,r*.36),(h+.006,.0001)] if sg<0 else [(-h-.006,.0001),(-h-.006,r*.36),(-h,r*.42),(-h,r-.007),(-h+.002,r-.003),(-h+.006,r),(h-.006,r),(h,r-.007),(h,.0001)],cap if sg<0 else uni,loc=(x0+c,y,r)).rotation_euler[0]=random.uniform(-.12,.12)
            if sg<0:tour([(-h+.0011,r*.873),(-h-.0004,r*.880),(-h-.0004,r*.897),(-h+.0011,r*.903)],acier,loc=(x0+c,y,r))
        tour([((i/40*2-1)*.066*s,(.0148+.0028*(1-(i/40*2-1)**2))*s) for i in range(41)],molet,loc=(x0,y,r))
    for i,n in enumerate(('h24','h28','h32','h20','h16','h28')):halt(i*.165,(.012*(-1)**i),n,1+.02*i)
    cam=(-.92,-.30,.30);cib=(-.10,.125,.066);foc=(-.165,.0,.085);lens=52;fs=2.0;dec=-.27
elif sc=='pile':   # pile de disques et haltere pose dessus
    salle(-.5)
    M=[gomme('p%d'%i,c,(t,'x',.45),.3) for i,(c,t) in enumerate([((.36,.012,.014),'d25'),((.018,.018,.019),'d20'),((.018,.018,.019),'d20'),((.36,.012,.014),'d25')])]
    z=0
    for i,(R,e_,m) in enumerate([(.225,.058,uni),(.225,.058,uni),(.225,.066,rg),(.225,.058,uni)]):
        av=set(S.collection.objects);disque(0,R,e_,m,(0,0,0),a=i)
        g=bpy.data.objects.new('g',None);S.collection.objects.link(g)
        for o in set(S.collection.objects)-av-{g}:o.parent=g
        g.rotation_euler=(0,math.pi/2,0);g.location=(random.uniform(-.012,.012),random.uniform(-.012,.012),z+e_/2);z+=e_
    disque(0,.225,.066,M[0],(0,0,0),a=.15)
    # disque GoPeck appuye debout contre la pile
    av=[o for o in S.collection.objects if o.parent is None and o.type=='MESH'][-7:]
    g=bpy.data.objects.new('g2',None);S.collection.objects.link(g)
    for o in av:o.parent=g
    g.rotation_euler=(0,.26,.35);g.location=(-.335,-.05,.222)
    for i,(y,n) in enumerate(((-.02,'h24'),)):pass
    cam=(-1.25,-.62,.42);cib=(-.14,.0,.2);foc=(-.36,-.06,.25);lens=48;fs=2.2;dec=-.17
elif sc=='macro':   # gros plan sur le moyeu d'un disque
    salle(-1.12);R=.225
    disque(0,R,.066,noir,(0,0,R),a=.3);cyl(-.02,.2,.0249,chrome,(0,0,R))
    cam=(-.42,-.26,.33);cib=(0,.02,.235);foc=(-.034,.0,.27);lens=50;fs=2.4;dec=-.12
else:
    salle(-.12)
    def kb(x,y,s,m,rot,bande):
        o=tour([(0,.0001),(0,.058),(.002,.0625)]+[(.0885-.0955*math.cos(t),.110*math.sin(t)**.92) for t in [.62+i*(math.pi-.63)/56 for i in range(57)]],m,axe='Z',n=160);o.modifiers.clear()
        cu=bpy.data.curves.new('a','CURVE');cu.dimensions='3D';cu.bevel_depth=.0168;cu.bevel_resolution=10;cu.resolution_u=32;cu.use_fill_caps=True;sp=cu.splines.new('BEZIER')
        P=[(-.050,.120),(-.071,.200),(-.052,.243),(0,.254),(.052,.243),(.071,.200),(.050,.120)];sp.bezier_points.add(len(P)-1)
        for q,(a,b) in zip(sp.bezier_points,P):q.co=(a,0,b);q.handle_left_type=q.handle_right_type='AUTO'
        a=bpy.data.objects.new('a',cu);S.collection.objects.link(a);bpy.context.view_layer.update()
        me=bpy.data.meshes.new_from_object(a.evaluated_get(bpy.context.evaluated_depsgraph_get()));am=bpy.data.objects.new('am',me);S.collection.objects.link(am);bpy.data.objects.remove(a)
        for q in bpy.context.selected_objects:q.select_set(False)
        o.select_set(True);am.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.join()   # une seule fonte : corps et anse fondus
        rm=o.modifiers.new('r','REMESH');rm.mode='VOXEL';rm.voxel_size=.0021;rm.use_smooth_shade=True;sm=o.modifiers.new('s','SMOOTH');sm.factor=.5;sm.iterations=9
        o.location=(x,y,0);o.scale=(s,)*3;o.rotation_euler[2]=rot
        for sg in(-1,1):
            t=tour([(-.007,.0168),(-.007,.0180),(-.0055,.0186),(.0055,.0186),(.007,.0180),(.007,.0168)],bande,axe='Z',n=48);t.parent=o;t.location=(sg*.0665,0,.186);t.rotation_euler[1]=sg*.17
    fo=lambda n:mat('f'+n,(.022,.022,.023),.5,.15,grain=.0011,gs=420,craie=.28,marque=(n,.083,.135))
    jaune=gomme('j',(.5,.3,.01));kb(0,0,1,fo('h24'),-.36,rg);kb(.27,.27,1.06,fo('h28'),-.5,bleu);kb(-.25,.40,.93,fo('h16'),-.2,jaune);kb(.60,.62,1.1,fo('h32'),-.6,rg)
    cam=(-.36,-.90,.27);cib=(.045,.03,.118);foc=(-.035,-.10,.12);lens=50;fs=1.9;dec=-.25
aire((-1.7,-1.0,1.9),(0,0,.15),(1.2,.7),44,(1,.93,.85));aire((1.2,1.2,1.3),(0,0,.2),(.5,1.4),46,(1,.52,.28));aire((-1.0,1.5,1.0),(0,0,.2),(.3,1.1),16,(.75,.86,1))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];en=w.node_tree.nodes.new('ShaderNodeTexEnvironment');en.image=bpy.data.images.load(glob.glob('/tmp/rend/v/lib/python3*/site-packages/bpy/*/datafiles/studiolights/world/interior.exr')[0]);w.node_tree.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.10
if REEL:
    en.image=bpy.data.images.load('/tmp/ph/jpg/gym_01.hdr');bg.inputs[1].default_value=.55
    mp=w.node_tree.nodes.new('ShaderNodeMapping');tc=w.node_tree.nodes.new('ShaderNodeTexCoord');w.node_tree.links.new(tc.outputs['Generated'],mp.inputs[0]);w.node_tree.links.new(mp.outputs[0],en.inputs[0]);mp.inputs['Rotation'].default_value[2]=ROT
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=cam;o.rotation_euler=(Vector(cib)-Vector(cam)).to_track_quat('-Z','Y').to_euler();c.lens=lens*(.62 if len(sys.argv)>5 else 1);c.sensor_fit='HORIZONTAL';c.sensor_width=30
c.shift_y=dec*(.3 if len(sys.argv)>5 else 1);c.dof.use_dof=True;c.dof.focus_distance=(Vector(foc)-Vector(cam)).length;c.dof.aperture_fstop=fs;c.dof.aperture_blades=8;c.clip_start=.01
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SP;C.use_adaptive_sampling=True;C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;C.sample_clamp_indirect=6
S.render.resolution_x=W;S.render.resolution_y=int(W*(.62 if len(sys.argv)>5 else 1.3));S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.file_format='PNG';S.render.filepath=out
bpy.ops.render.render(write_still=True)
