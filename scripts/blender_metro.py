"""Original M2 rescue motor coach. Metres, platform datum z=0, nose toward +X.
blender -t 4 -b --factory-startup --python-exit-code 1 -P scripts/blender_metro.py -- --source
"""
import bpy
import sys
import math
import random
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
rng=random.Random(236)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'

def finish(name,metal,rough,glow=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    links=mat.node_tree.links
    bs=mat.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Color'
    links.new(attr.outputs['Color'],bs.inputs['Base Color'])
    if glow:
        bs.inputs['Emission Color'].default_value=(1,.79,.53,1)
        bs.inputs['Emission Strength'].default_value=glow
    return mat

mats=[finish('Aluminium peint',.26,.39),finish('Bandeau vitré',.62,.17),
      finish('Bogie acier',.42,.65),finish('Tubes fluorescents',0,.22,1.8)]
ink='18252b'
black='0f191c'
iron='33454d'
skin='d7d6c9'
alloy='93a4a8'
yellow='ffbf3b'
green='0a7682'
tangerine='ea6b21'
glass='173747'
led='ffe7b0'

class Part:
    def __init__(self,name):
        self.name=name
        self.v=[]
        self.faces=[]
        self.data=[]

    def add(self,points,faces,color,m=0):
        base=len(self.v)
        self.v.extend(points)
        for f in faces:
            self.faces.append(tuple(i+base for i in f))
            self.data.append((bytes.fromhex(color)+bytes([255]),m))

    def extrusion(self,ringA,ringB,color,m=0):
        n=len(ringA)
        faces=[list(reversed(range(n))),list(range(n,n*2))]
        faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
        self.add(ringA+ringB,faces,color,m)

    def box(self,x,y,z,w,d,h,color,m=0):
        self.extrusion(*[[(x+i*w/2,y+j*d/2,z+k*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                           for k in (-1,1)],color,m)

    def tube(self,a,b,r,color,m=0,n=8):
        a,b=Vector(a),Vector(b)
        w=(b-a).normalized()
        u=w.orthogonal().normalized()
        v=w.cross(u)
        ring=[(math.cos(i*math.tau/n)*u + math.sin(i*math.tau/n)*v)*r for i in range(n)]
        self.extrusion(*[[p+o for o in ring] for p in (a,b)],color,m)

    def build(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.v,[],self.faces)
        mesh.update()
        for mat in mats: mesh.materials.append(mat)
        attr=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
        for face,(color,m) in zip(mesh.polygons,self.data):
            face.material_index=m
            for i in face.loop_indices: attr.data[i].color_srgb=[v/255 for v in color]
        obj=bpy.data.objects.new(self.name,mesh)
        bpy.context.collection.objects.link(obj)
        return obj

car=Part('Massilia-204')
box=car.box
tube=car.tube
box(0,0,-.111,18.75,2.95,.205,iron,2)
box(0,0,-.015,18.71,2.94,.035,'616460',2)
box(0,0,-.38,12,2.28,.4,ink,2)
# Curved extrusion of the roof, with a folded rain gutter.
ring=[(-1.48,2.27),(1.48,2.27),(1.47,2.5),(1.37,2.63),(.98,2.72),(0,2.75),(-.98,2.72),(-1.37,2.63),(-1.47,2.5)]
car.extrusion(*[[(x,y,z) for y,z in ring] for x in (-9.21,9.21)],skin)
for x in (-4.65,0,4.65):
    box(x,0,2.79,3.8,1.74,.26,alloy)
    for i in range(-10,11):
        box(x+i*.16,0,2.923,.08,1.6,.024,iron)
for s in (-1,1):
    y=s*1.438
    box(0,y,2.3,18.55,.14,.23,green)
    box(0,y,2.41,18.55,.16,.03,alloy)
    box(0,y,2.164,18.55,.13,.057,tangerine)
    # Interior lighting, grab rails, double bench and joining partitions
    box(0,s*.88,2.26,16.3,.17,.04,led,3)
    tube((-8,s*.8,1.96),(8,s*.8,1.96),.029,alloy)
    box(8*s,0,1.12,.11,2.8,2.26,skin)
    box(7.92*s,0,1.08,.07,.95,2.1,iron)
    box(7.87*s,0,1.41,.06,.69,.79,glass,1)
    for t in (-1,1):
        for x in (1.36,3.8,6.45):
            tube((x*t,s*.8,0),(x*t,s*.8,2.17),.03,yellow)
        box(t*2.9,s*1.21,.26,2.84,.49,.3,ink)
        for i in range(5):
            box(t*(1.72+i*.58),s*1.195,.47,.546,.54,.117,green)
            box(t*(1.72+i*.58),s*1.39,.74,.546,.118,.446,green)
        # Laminated passenger windows with ceramic surrounds and reflected strip.
        box(4.53*t,y,1.08,7.14,.121,2.16,skin)
        box(4.53*t,1.507*s,.18,7.15,.048,.29,green)
        box(4.53*t,1.51*s,.774,7.15,.049,.12,tangerine)
        box(4.53*t,1.51*s,1.54,7.14,.058,1.33,ink)
        for x,w in [(2.41,2.52),(6.67,1.93)]:
            box(t*x,s*1.539,1.49,w,.039,1.087,alloy)
            box(t*x,s*1.567,1.49,w-.065,.031,1.034,glass,1)
            box(t*x,s*1.592,1.795,w-.09,.02,.031,iron)
            box(t*x,s*1.59,1.933,w-.15,.019,.055,'355263',1)
        for d in (-1,1):
            # Sealed end doors
            x=t*(4.635+.42*d)
            box(x,1.571*s,1.079,.823,.096,2.149,green)
            box(x,1.634*s,1.434,.599,.046,1.067,ink)
            box(x,1.663*s,1.434,.51,.025,.97,glass,1)
            box(x,1.632*s,.116,.788,.023,.091,alloy)
            box(x,1.632*s,.804,.785,.024,.044,yellow)
        box(t*5.606,1.59*s,.783,.116,.071,.241,ink)
        box(t*5.606,1.632*s,.811,.067,.017,.068,yellow)
        # Scraped lacquer and rain streaks below sliding windows
        for i in range(13):
            x=t*rng.choice([rng.uniform(1.11,3.6),rng.uniform(5.71,7.62)])
            z=rng.uniform(.36,.715)
            box(x,1.502*s,z,rng.uniform(.009,.049),.011,rng.uniform(.038,.23),rng.choice(['b9b8a8','a9aba4','d1c5ae']))
    # Nearest pair of doors slide apart on arrival.
    slide=Part('Port' if s<0 else 'Starboard')
    for f in (-1,1):
        dest=slide if f<0 else car
        x=s*.48
        dest.box(x,f*1.525,1.067,.95,.092,2.139,tangerine)
        dest.box(x,f*1.573,1.42,.73,.041,1.034,black)
        dest.box(x,f*1.604,1.42,.65,.023,.959,glass,1)
        dest.box(x,f*1.572,.23,.932,.028,.33,iron)
        dest.box(x,f*1.599,.362,.92,.032,.049,yellow)
        dest.box(s*.024,f*1.576,1.07,.041,.08,2.133,ink)
    slide.build()
    # Chamfered nose, black glass and sealed headlight housings
    def nose(start,end,z0,z1,a,b,col,m=0):
        def section(x,h,z):
            return [(s*p,q,z) for p,q in ([(8.108,-1.49),(x-.29,-1.494),(x,-h),(x,h),(x-.29,1.494),(8.108,1.49)][::s])]
        car.extrusion(section(start,a,z0),section(end,b,z1),col,m)
    nose(9.46,9.55,-.25,.25,1.055,1.18,green)
    nose(9.55,9.63,.25,.79,1.18,1.19,skin)
    nose(9.63,9.63,.79,.891,1.19,1.19,tangerine)
    nose(9.63,9.21,.891,2.256,1.19,1.16,glass,1)
    nose(9.21,9.15,2.256,2.55,1.16,1.073,green)
    box(9.616*s,0,.49,.092,2.18,.295,ink)
    box(9.34*s,0,2.113,.13,1.72,.23,ink)
    for d in (-1,1):
        tube((9.64*s,d*.825,.493),(9.696*s,d*.825,.493),.11,led,3 if s>0 else 0,12)
        tube((9.634*s,d*1.048,.494),(9.713*s,d*1.048,.494),.069,'c41b1b')
        tube((9.64*s,d*1.191,.898),(9.218*s,d*1.166,2.25),.044,iron)
        tube((9.61*s,d*.88,1),(9.4*s,d*.21,1.7),.021,black)
        box(8.194*s,1.5*d,1.491,.115,.11,1.252,iron)
    box(9.627*s,0,-.21,.53,.27,.25,iron,2)
    box(9.935*s,0,-.22,.136,.58,.34,black,2)
    for d in (-1,1):
        for x in (5.781,7.618):
            tube((x*s,d*.73,-.64),(x*s,d*.89,-.64),.391,iron,2,16)
            tube((x*s,d*.91,-.64),(x*s,d*1.08,-.64),.159,alloy,2,10)
        box(s*6.66,d*1.025,-.491,3.93,.26,.26,ink,2)
        box(s*2.396,d*1.296,-.313,4.581,.257,.337,iron,2)
        for i in range(7):
            box(s*(2.76+i*.21),d*1.436,-.291,.073,.04,.252,black,2)
car.build()

target=root/'src/art/metro.glb'
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE')
print('GLB',target.stat().st_size)
if '--source' in sys.argv:
    for position,power,size in [((2,-5,9),1800,13),((-7,5,6),900,8),((11,-4,2),450,5)]:
        bpy.ops.object.light_add(type='AREA',location=position)
        light=bpy.context.object
        light.data.energy=power
        light.data.shape='DISK'
        light.data.size=size
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.036))
    mat=bpy.data.materials.new('Sol du studio')
    mat.diffuse_color=(.03,.045,.053,1)
    bpy.context.object.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(17,-19,7))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((1.684,0,.825))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=48
    scene.world=bpy.data.worlds.new('Atelier')
    scene.world.color=(.15,.18,.23)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath='/workspace/scratch/06-train.jpg'
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Metro.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
