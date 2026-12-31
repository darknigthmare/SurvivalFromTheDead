"""Original fleet: blender -b --factory-startup -P scripts/blender_fleet.py -- --blend --render"""
from pathlib import Path
import sys
import bpy
import bmesh
from mathutils import Vector
from math import cos,sin,tau

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
mat=bpy.data.materials.new('Peinture et acier')
mat.use_nodes=True
shader=mat.node_tree.nodes.get('Principled BSDF')
shader.inputs['Metallic'].default_value=.31
shader.inputs['Roughness'].default_value=.48
color=mat.node_tree.nodes.new('ShaderNodeVertexColor')
color.layer_name='Patine'
mat.node_tree.links.new(color.outputs['Color'],shader.inputs['Base Color'])
tyre='212328'
black='0e1519'
rubber='282c2e'
metal='858c8a'
chrome='b0b4b1'
glass='203746'
red='a72415'
amber='e27823'
white='e2ded1'
dark='454a4a'

def start():
    global bm,layer
    bm=bmesh.new()
    layer=bm.loops.layers.color.new('Patine')

def loft(rings,tint,bevel=0):
    # Author in the vehicle frame. Forward is -Z in the exported game.
    rgb=[int(tint[i:i+2],16)/255 for i in [0,2,4]]
    rows=[[bm.verts.new((x,-z,y)) for x,y,z in row] for row in rings]
    faces=[bm.faces.new(rows[0]),bm.faces.new(rows[-1][::-1])]
    for a,b in zip(rows,rows[1:]):
        for i in range(len(a)):
            faces.append(bm.faces.new((a[i-1],b[i-1],b[i],a[i])))
    for face in faces:
        for loop in face.loops:
            loop[layer]=(*rgb,1)
    if bevel:
        bmesh.ops.bevel(bm,geom=list({e for f in faces for e in f.edges}),offset=bevel,segments=1,affect='EDGES',clamp_overlap=True)

def box(x,y,z,w,h,d,col,bevel=0):
    loft([[(x+i*w/2,y+v*h/2,z+j*d/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]] for v in [-1,1]],col,bevel)

def shell(y,z,w,d,Y,Z,W,D,tint,edge=.04):
    def ring(a,b,c,e):
        return [(i*(c/2-.095),a,b+j*e/2) if k==0 else (i*c/2,a,b+j*(e/2-.12)) for i,j,k in [(-1,-1,0),(1,-1,0),(1,-1,1),(1,1,1),(1,1,0),(-1,1,0),(-1,1,1),(-1,-1,1)]]
    loft([ring(y,z,w,d),ring(Y,Z,W,D)],tint,edge)

def rod(a,b,r,c,n=8):
    axis=(Vector(b)-Vector(a)).normalized()
    x=axis.orthogonal().normalized()*r
    y=axis.cross(x)
    loft([[Vector(t)+x*cos(i*tau/n)+y*sin(i*tau/n) for i in range(n)] for t in (a,b)],c)

def finish(name,location=(0,0,0)):
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    mesh.color_attributes.active_color_index=0
    ob=bpy.data.objects.new(name,mesh)
    ob.location=location
    scene.collection.objects.link(ob)
    return ob

def wheel(name,x,r,z,width):
    start()
    def axle(size,w,color):
        rod((-w/2,0,0),(w/2,0,0),r*size,color,18)
    axle(1,width,tyre)
    axle(.84,width+.012,rubber)
    axle(.64,width+.023,metal)
    axle(.54,width+.033,black)
    axle(.21,width+.066,chrome)
    for i in range(8):
        y=r*.54*cos(tau*i/8)
        dz=r*.54*sin(tau*i/8)
        for s in [-1,1]:
            e=s*(width+.04)/2
            rod((e,0,0),(e,y,dz),r*.061,metal,5)
    return finish(name,(x,-z,r))

def car(kind,large=False):
    start()
    body='575f46' if large else '88412e'
    shell(.23,0,1.67,4.14,.47,0,1.87,4.38,rubber)
    shell(.4,0,1.91,4.38,.98,-.02,1.82,4.2,body)
    shell(.9,.47,1.81,3.21,1.52 if large else 1.43,.68,1.56,2.4,glass)
    box(0,.993,-1.63,1.66,.08,.87,body,.034)
    box(0,1.53 if large else 1.45,.67,1.61,.11,2.48,body,.055)
    box(0,.7,-2.14,.82,.39,.093,black,.022)
    for i in range(6):
        box(0,.57+.045*i,-2.196,.79,.015,.04,metal)
    for s in [-1,1]:
        box(0,.36,2.15*s,1.82,.19,.16,black,.03)
        box(0,.41,2.24*s,.54,.128,.03,white)
        box(0,.398,2.26*s,.41,.05,.01,dark)
        box(s*.65,.78,-2.131,.43,.169,.104,white,.03)
        box(s*.867,.77,-2.1,.075,.16,.12,amber)
        box(s*.738,.765,2.111,.26,.282,.12,red,.024)
        box(s*.738,.727,2.183,.24,.055,.025,amber)
        box(s*.958,.5,0,.03,.095,3.15,rubber)
        for z in [-.98,.37,1.37]:
            rod((s*.899,.94,z),(s*.748,1.45,z+.3 if z<0 else z),.048,body)
            box(s*.935,.721,z,.018,.5,.015,dark)
        for z in [.12,1.23]:
            box(s*.944,.828,z,.052,.04,.232,metal,.012)
        box(s*.953,1.056,-.698,.233,.14,.132,body,.034)
        box(s*.953,1.056,-.617,.187,.091,.022,glass)
        box(s*.632,1.55 if not large else 1.625,.678,.061,.079,2.15,black,.025)
        for z in [-1.4,1.39]:
            box(s*.89,.651,z,.168,.135,.903,dark,.034)
        if large:
            box(s*.931,.806,1.03,.099,.43,1.93,body,.04)
            box(s*.871,1.224,1.18,.15,.57,1.63,body,.033)
            for i in range(5):
                box(s*.936,1.094+.071*i,-.133,.06,.025,1.01,black)
            for j in range(7):
                box(s*.96,1.22,1.265+(j-3)*.17,.04,.071,.071,dark)
            for z in [-2.24,2.17]:
                rod((s*.73,.25,z),(s*.73,1.02,z),.052,black)
    if large:
        for i in range(4):
            box(0,.48+.157*i,-2.252,1.86,.078,.099,black,.018)
        for z in [.11,.5,.89,1.28]:
            box(0,1.71,z,1.53,.1,.124,metal)
        box(0,1.844,1.02,1.23,.25,.81,body,.041)
        for x in [-.48,.48]:
            box(x,1.866,1.02,.096,.264,.836,black)
        rod((.71,1.57,1.73),(.77,2.43,1.85),.012,black)
    else:
        for s in [-1,1]:
            box(.625*s,1.486,.74,.07,.092,2.18,metal)
        box(0,1.47,1.92,1.59,.07,.2,body)
    parent=finish(kind)
    for s in [-1,1]:
        for i,z in enumerate([-1.4,1.39]):
            wheel(kind+('Front' if not i else 'Rear')+str(s),s*.865,.37,z,.237).parent=parent
    if large:parent.scale=(1.16,1.23,1.16)
    return parent

def moto():
    start()
    box(0,.422,.075,.364,.396,.43,metal,.08)
    for i in range(4):
        box(0,.42+i*.065,.075,.442,.023,.55,black)
    box(0,.78,-.19,.47,.36,.53,'974128',.105)
    box(0,.855,.39,.445,.13,.69,black,.056)
    box(0,.94,.674,.464,.104,.158,red,.028)
    for s in [-1,1]:
        x=s*.133
        rod((x,.325,-.727),(x,1.18,-.413),.036,chrome)
        rod((x,.34,.72),(x,.45,0),.044,dark)
        rod((x,.3,.675),(x,.761,.348),.035,red)
        rod((x,.36,.09),(x,.94,-.38),.06,black)
        rod((x,.52,-.17),(x,.88,.54),.038,black)
        rod((0,1.15,-.435),(s*.376,1.207,-.25),.025,metal)
        rod((s*.28,1.207,-.25),(s*.449,1.207,-.25),.032,black)
        box(s*.296,.679,.468,.164,.34,.41,'554936',.031)
    rod((0,.95,-.532),(0,.95,-.684),.142,black,16)
    rod((0,.95,-.672),(0,.95,-.692),.12,white,16)
    rod((.18,.34,0),(.198,.52,.853),.077,metal,12)
    parent=finish('bike')
    for s in [-1,1]:
        wheel('bikeFront' if s<0 else 'bikeRear',0,.324,s*.72,.165).parent=parent
    return parent

collection=[car('car'),car('truck',True),moto()]
bpy.ops.export_scene.gltf(filepath=str(root/'src/art/fleet.glb'),export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_animations=False)
if '--blend' in sys.argv:
    for ob,x in zip(collection,[-3.4,0,3.4]):ob.location.x=x
    bpy.ops.object.light_add(type='SUN',rotation=(.35,.72,.44))
    bpy.context.object.data.energy=3
    bpy.ops.object.camera_add(location=(6.3,11.3,5.4))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((0,0,.83))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1200
    scene.render.resolution_y=720
    scene.render.image_settings.file_format='JPEG'
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Vehicules.blend'),compress=True)
    if '--render' in sys.argv:
        scene.render.filepath=str(root.parent/'scratch/flotte.jpg')
        bpy.ops.render.render(write_still=True)
