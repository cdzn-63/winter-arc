# aliments scannes (Poly Haven, CC0) sur une table. python food.py scene sortie largeur echantillons
import bpy,sys,math,random,glob
from mathutils import Vector
sc,out,W,SP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);D='/tmp/ph/mod/'
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;random.seed(3);bpy.ops.preferences.addon_enable(module='io_scene_gltf2')
C_={}
def pose(k,x,y,rot=0,inc=(0,0),t=None,z=0,ech=1,part=None):   # pose l'objet a plat sur la table ; t = plus grand cote voulu en metres
    if k not in C_:
        av=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{D}{k}/{k}.gltf');bpy.context.view_layer.update();C_[k]=[o for o in bpy.data.objects if o not in av and o.type=='MESH']
        for o in C_[k]:o.data.transform(o.matrix_world);o.parent=None;o.matrix_world.identity();o.hide_render=True
        for o in C_[k]:print('OBJ',k,o.name,[round(v,3) for v in o.dimensions])
    src=C_[k] if part is None else [C_[k][part%len(C_[k])]]
    from mathutils import Matrix,Euler
    P=[v.co for o in src for v in o.data.vertices];mi=Vector([min(p[i] for p in P) for i in range(3)]);ma=Vector([max(p[i] for p in P) for i in range(3)]);c=(mi+ma)/2
    if t:ech=t/max(ma-mi)
    M=Euler((inc[0],inc[1],rot)).to_matrix().to_4x4()@Matrix.Scale(ech,4)@Matrix.Translation(-c);b=min((M@p).z for p in P);M=Matrix.Translation((x,y,z-b))@M
    for o in src:
        n=o.copy();S.collection.objects.link(n);n.hide_render=False;n.matrix_world=M
def table(k,taille,som=1):
    bpy.ops.mesh.primitive_plane_add(size=6);p=bpy.context.object;m=bpy.data.materials.new('t');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];mp=N.new('ShaderNodeMapping');tc=N.new('ShaderNodeTexCoord');L.new(tc.outputs['Object'],mp.inputs[0]);mp.inputs['Scale'].default_value=(1/taille,)*3;mp.inputs['Rotation'].default_value[2]=.35
    def im(s,nc):
        i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{D}tex/{k}_{s}.jpg');L.new(mp.outputs[0],i.inputs[0])
        if nc:i.image.colorspace_settings.name='Non-Color'
        return i.outputs[0]
    h=N.new('ShaderNodeHueSaturation');h.inputs['Value'].default_value=som;h.inputs['Saturation'].default_value=.8;L.new(im('Diffuse',0),h.inputs['Color']);L.new(h.outputs[0],b.inputs['Base Color']);L.new(im('Rough',1),b.inputs['Roughness']);nm=N.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=1.2;L.new(im('nor_gl',1),nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal']);p.data.materials.append(m)
def aire(loc,cible,taille,en,col):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=taille;l.energy=en;l.color=col;o=bpy.data.objects.new('l',l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(cible)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
froid=(.86,.93,1);chaud=(1,.62,.36);cam=(0,-.56,.46);cib=(0,.02,.03);foc=(0,-.04,.05);fs=3.2;key=13
H=math.pi/2
if sc=='vert':
    table('dark_wood',.8,.8);pose('wooden_cutting_board',.02,.06,.25,t=.40);z=.03
    pose('food_avocado_01',-.09,.02,.5,(H,0),t=.125,z=z);pose('food_avocado_01',.0,.10,2.4,(H,.2),t=.125,z=z);pose('food_lime_01',.03,.0,1,(1.2,0),t=.066,z=z);pose('food_lime_01',.09,.05,2.5,(1.4,0),t=.066,z=z);pose('food_lime_01',.15,.10,.5,(.4,0),t=.066,z=z);pose('food_kiwi_01',-.02,-.045,.7,(H,.1),t=.072,z=.0);pose('food_kiwi_01',.055,-.075,2,(H,0),t=.072);pose('lemon',-.16,-.06,.3,(H,0),t=.088);pose('food_lime_01',.17,-.05,.2,(H,0),t=.066);pose('food_avocado_01',-.20,.09,1.2,(H,0),t=.125);pose('lemon',.12,.19,2.3,(H,0),t=.088)
elif sc=='fruits':
    table('wood_table_worn',.9,.42);pose('wooden_bowl_01',.0,.08,0,t=.28)
    for i,(k,x,y,z,t) in enumerate((('food_apple_01',-.06,.05,.03,.085),('food_apple_01',.05,.10,.03,.085),('food_apple_01',.035,.02,.035,.082),('lemon',-.03,.13,.035,.09),('food_apple_01',-.005,.075,.085,.082))):pose(k,x,y,i*1.3,(.35*i,.2),t=t,z=z)
    pose('food_pomegranate_01',-.185,-.02,.6,t=.108);pose('food_pomegranate_01',.19,.05,2,(.5,.2),t=.105)
    for x,y in((-.09,-.10),(-.05,-.125),(-.10,-.145),(.11,-.08),(.15,-.05),(.085,-.115),(.035,-.09)):pose('food_lychee_01',x,y,x*30,(x*20,y*9),t=.042)
elif sc=='matin':
    table('wood_table_worn',.9,.5);pose('carved_wooden_plate',.0,.06,.2,t=.30);pose('croissant',-.04,.03,.5,t=.165,z=.022);pose('croissant',.05,.10,2.1,(.1,.1),t=.16,z=.035);pose('food_apple_01',-.19,.13,1.4,t=.09);pose('food_pomegranate_01',.20,.16,1,t=.11);pose('food_apple_01',.19,.0,.4,t=.085);pose('lemon',-.16,-.07,.8,(H,0),t=.088);pose('food_lychee_01',.13,-.06,0,t=.04);pose('food_lychee_01',.09,-.085,2,t=.04)
elif sc=='legumes':
    table('dark_wood',.8,.7);pose('wooden_cutting_board',.03,.08,-.3,t=.42);z=.03
    pose('sweet_potato',-.06,.05,.9,(H,0),t=.18,z=z);pose('sweet_potato',.0,.14,1.2,(H,.3),t=.17,z=z);pose('yellow_onion',.08,.04,.2,t=.09,z=z);pose('yellow_onion',.15,.09,2,(.4,0),t=.088,z=z);pose('food_ginger_01',-.13,-.055,.4,t=.13);pose('yellow_onion',.17,-.04,1,(1,0),t=.085);pose('lemon',-.20,.05,1,(H,0),t=.088);pose('food_avocado_01',.02,-.045,1.9,(H,0),t=.125);pose('food_lime_01',.10,-.075,.4,(H,0),t=.066)
elif sc=='dessus':   # vu du dessus
    table('dark_wood',.9,.5);cam=(0,-.06,.86);cib=(0,.0,0);foc=(0,0,.05);fs=5
    R=[('food_avocado_01',.12),('food_lime_01',.062),('food_pomegranate_01',.1),('food_kiwi_01',.066),('lemon',.08),('food_apple_01',.08),('sweet_potato',.16),('yellow_onion',.085),('food_ginger_01',.11),('food_lychee_01',.037)]
    pts=[]
    for i in range(2500):
        k,t=R[len(pts)%len(R)] if random.random()<.8 else random.choice(R);x,y=random.uniform(-.24,.24),random.uniform(-.13,.30)
        if all((x-a)**2+(y-b)**2>((t+c)*.46)**2 for a,b,c in pts):pts.append((x,y,t));pose(k,x,y,random.uniform(0,6.28),(random.uniform(-.5,.5),random.uniform(-.5,.5)),t=t)
aire((-.9,.75,.8),(0,.03,0),(.7,.9),key*2.2,froid);aire((.9,.5,.35),(0,.03,.03),(.2,.5),7,chaud)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];en=w.node_tree.nodes.new('ShaderNodeTexEnvironment');en.image=bpy.data.images.load(glob.glob('/tmp/rend/v/lib/python3*/site-packages/bpy/*/datafiles/studiolights/world/interior.exr')[0]);w.node_tree.links.new(en.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.16
c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);S.camera=o;o.location=cam;o.rotation_euler=(Vector(cib)-Vector(cam)).to_track_quat('-Z','Y').to_euler();G_=len(sys.argv)>5;c.lens=46*(.62 if G_ else 1);c.sensor_fit='HORIZONTAL';c.sensor_width=30;c.shift_y=(-.22 if sc!='dessus' else -.17)*(.3 if G_ else 1)
c.dof.use_dof=True;c.dof.focus_distance=(Vector(foc)-Vector(cam)).length;c.dof.aperture_fstop=fs;c.dof.aperture_blades=8;c.clip_start=.01
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SP;C.use_adaptive_sampling=True;C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;C.sample_clamp_indirect=6
S.render.resolution_x=W;S.render.resolution_y=int(W*(.62 if G_ else 1.3));S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.file_format='PNG';S.render.filepath=out
bpy.ops.render.render(write_still=True)
