# fonds realistes de GoPeak : barre chargee, halteres, kettlebell. python sc.py scene sortie largeur echantillons
import bpy,sys,math,random
from mathutils import Vector
sc,out,W,SP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def mat(n,col,rough,metal=0,bump=0,scale=60,coat=0,var=.0,em=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat
    if em:b.inputs['Emission Color'].default_value=(*em[0],1);b.inputs['Emission Strength'].default_value=em[1]
    tc=N.new('ShaderNodeTexCoord')
    # usure : la rugosite varie, rayures et poussiere
    n1=N.new('ShaderNodeTexNoise');n1.inputs['Scale'].default_value=7;n1.inputs['Detail'].default_value=12;n1.inputs['Roughness'].default_value=.7;L.new(tc.outputs['Object'],n1.inputs['Vector'])
    r=N.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.3;r.inputs['From Max'].default_value=.75;r.inputs['To Min'].default_value=max(.03,rough-.12);r.inputs['To Max'].default_value=min(1,rough+.2);L.new(n1.outputs['Fac'],r.inputs['Value']);L.new(r.outputs['Result'],b.inputs['Roughness'])
    if var:
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[6].default_value=(*col,1);mx.inputs[7].default_value=(*[c*(1-var)+var*.32 for c in col],1)
        rr=N.new('ShaderNodeMapRange');rr.inputs['From Min'].default_value=.55;rr.inputs['From Max'].default_value=.8;rr.inputs['To Max'].default_value=.55;L.new(n1.outputs['Fac'],rr.inputs['Value']);L.new(rr.outputs['Result'],mx.inputs[0]);L.new(mx.outputs[2],b.inputs['Base Color'])
    if bump:
        n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=scale;n2.inputs['Detail'].default_value=8;L.new(tc.outputs['Object'],n2.inputs['Vector'])
        bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.002;L.new(n2.outputs['Fac'],bp.inputs['Height']);L.new(bp.outputs['Normal'],b.inputs['Normal'])
    return m
red=mat('rouge',(.42,.012,.01),.42,bump=.25,scale=220,var=.25);noir=mat('noir',(.012,.012,.013),.48,bump=.35,scale=260,var=.2)
acier=mat('acier',(.62,.6,.57),.2,1,bump=.05,scale=90);fonte=mat('fonte',(.03,.029,.028),.46,.55,bump=.9,scale=150,var=.12)
sol=mat('sol',(.016,.0155,.016),.62,bump=.8,scale=420,var=.35)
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
def disque(x,R,e,m,loc=(0,0,0)):   # disque olympique : jante, creux, moyeu
    h=e/2
    c=[(-h,.026),(-h,.075),(-h+.006,.082),(-h+.006,R*.36),(-h+.014,R*.42),(-h+.014,R*.76),(-h+.004,R*.82),(-h,R*.86),(-h,R-.008),(-h+.008,R),(h-.008,R),(h,R-.008),(h,R*.86),(h-.004,R*.82),(h-.014,R*.76),(h-.014,R*.42),(h-.006,R*.36),(h-.006,.082),(h,.075),(h,.026)]
    o=tour(c,m);o.location=(x+loc[0],loc[1],loc[2]);o2=tour([(-h-.001,.0255),(-h-.001,.062),(-h-.004,.060),(-h-.004,.0255)],acier);o2.location=o.location
    o3=tour([(h+.001,.0255),(h+.001,.062),(h+.004,.060),(h+.004,.0255)],acier);o3.location=o.location
def cyl(x0,x1,r,m,loc=(0,0,0)):return tour([(x0,.0001),(x0,r),(x1,r),(x1,.0001)],m,loc=loc)
def aire(loc,cible,taille,en,col):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=taille;l.energy=en;l.color=col;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def boite(loc,dim,m,rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=dim;o.rotation_euler[2]=rot;o.data.materials.append(m);return o
bpy.ops.mesh.primitive_plane_add(size=40);bpy.context.object.data.materials.append(sol)
chaud=mat('neon',(0,0,0),.5,em=((1,.30,.10),8));blanc=mat('neon2',(0,0,0),.5,em=((1,.55,.28),6));mur=mat('mur',(.05,.028,.022),.8,bump=.6,scale=12)
def salle(d,rot=0):   # fond flou : mur, neons, rack
    boite((0,d+2.2,1.5),(16,.1,5),mur)
    for x,z,l,m in[(-1.1,.62,.9,chaud),(.25,.98,.6,blanc),(1.5,.66,1.0,chaud),(2.7,1.0,.8,blanc),(-.2,.34,.35,chaud),(3.6,.5,.9,chaud)]:boite((x,d+2,z),(l,.03,.03),m)
    for x in(-2.3,-1.2,1.4,2.6):boite((x,d+1.2,1.1),(.07,.07,2.2),noir)
random.seed(4)
if sc=='barre':
    salle(1.2);R=.225;z=R
    disque(0,R,.062,red,(0,0,z));disque(.066,R,.062,noir,(0,0,z));disque(-.058,R*.72,.04,noir,(0,0,z))
    cyl(-.42,.02,.0249,acier,(0,0,z));cyl(.1,.13,.037,acier,(0,0,z));cyl(.13,2.2,.014,acier,(0,0,z))
    tour([(-.128,.0252),(-.128,.046),(-.124,.05),(-.094,.05),(-.09,.046),(-.09,.0252)],noir,loc=(0,0,z))
    for x in(1.55,1.62):disque(x,R,.062,red if x<1.6 else noir,(0,0,z))
    cam=(-.72,-.66,.40);cib=(-.0,.02,.185);foc=(-.05,-.1,.25);lens=46;fs=1.4
elif sc=='halteres':
    salle(1.4)
    def halt(y,x0,s=1):
        for sg in(-1,1):
            c=sg*.115*s;h=.052*s;r=.068*s
            tour([(c-h,.0001),(c-h,r*.60),(c-h+.003,r*.62),(c-h+.003,r*.80),(c-h,r*.82),(c-h,r-.007),(c-h+.007,r),(c+h-.007,r),(c+h,r-.007),(c+h,r*.3),(c+h,.0001)],noir,loc=(x0,y,r))
            tour([(c+sg*h+sg*.0006-.002,.0001),(c+sg*h+sg*.0006-.002,r*.58),(c+sg*h+sg*.0006+.002,r*.56),(c+sg*h+sg*.0006+.002,.0001)],acier if y<.05 else red,loc=(x0,y,r))
        p=[];n=60
        for i in range(n+1):
            t=i/n*2-1;p.append((t*.066*s,(.0145+.0035*(1-t*t)+(.0004 if i%2 else 0))*s))
        tour(p,acier,loc=(x0,y,.068*s))
    for i in range(6):halt(.0+i*.17,(.02*(-1)**i),1+.03*i)
    cam=(-.62,-.56,.36);cib=(-.03,.14,.055);foc=(-.12,-.02,.09);lens=48;fs=1.4
else:
    salle(1.3)
    def kb(x,y,s,m,rot):
        o=tour([(0,.0001),(0,.062),(.004,.07),(.02,.088),(.05,.103),(.085,.108),(.12,.101),(.15,.083),(.172,.058),(.182,.035),(.186,.0001)],m,axe='Z',loc=(x,y,0));o.scale=(s,)*3
        cu=bpy.data.curves.new('a','CURVE');cu.dimensions='3D';cu.bevel_depth=.0165;cu.bevel_resolution=10;cu.resolution_u=24;sp=cu.splines.new('BEZIER')
        P=[(-.052,.135),(-.066,.215),(-.03,.252),(.03,.252),(.066,.215),(.052,.135)];sp.bezier_points.add(len(P)-1)
        for q,(a,b) in zip(sp.bezier_points,P):q.co=(a,0,b);q.handle_left_type=q.handle_right_type='AUTO'
        a=bpy.data.objects.new('a',cu);S.collection.objects.link(a);cu.materials.append(m);a.location=(x,y,0);a.scale=(s,)*3;a.rotation_euler[2]=rot
    kb(0,0,1,fonte,.45);kb(.27,.3,1.1,red,-.3);kb(-.24,.42,.9,fonte,.2);kb(.62,.7,1.1,fonte,.1)
    cam=(-.34,-.86,.30);cib=(.04,.03,.112);foc=(0,-.09,.15);lens=50;fs=1.4
aire((-1.4,-.5,1.7),(0,0,.15),(.9,.5),34,(1,.86,.74));aire((1.3,.9,1.0),(0,0,.2),(.5,1.2),52,(1,.36,.16));aire((-1.1,1.0,.8),(0,0,.2),(.4,.9),20,(1,.5,.3))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.05,.03,.025,1);w.node_tree.nodes['Background'].inputs[1].default_value=.35
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=cam;o.rotation_euler=(Vector(cib)-Vector(cam)).to_track_quat('-Z','Y').to_euler();c.lens=lens*(.62 if len(sys.argv)>5 else 1);c.sensor_fit='HORIZONTAL';c.sensor_width=30
c.dof.use_dof=True;c.dof.focus_distance=(Vector(foc)-Vector(cam)).length;c.dof.aperture_fstop=fs;c.dof.aperture_blades=8;c.clip_start=.01
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SP;C.use_adaptive_sampling=True;C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;C.sample_clamp_indirect=6
S.render.resolution_x=W;S.render.resolution_y=int(W*(.62 if len(sys.argv)>5 else 1.3));S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.file_format='PNG';S.render.filepath=out
bpy.ops.render.render(write_still=True)
