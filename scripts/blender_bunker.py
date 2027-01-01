"""Original M-217 sealed freight containers, in metres.
blender -b --factory-startup -t 2 -P scripts/blender_bunker.py
"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
mats = []
for name, metal, rough, emit in [('Acier', .64, .29, 0), ('Émail', .11, .38, 0), ('Tube', .1, .6, 2)]:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    vc = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    mat.node_tree.links.new(vc.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if emit:
        mat.node_tree.links.new(vc.outputs['Color'], shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value = emit
    mats.append(mat)


def finish(rgb, mat, bevel=0):
    obj = bpy.context.object
    layer = obj.data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
    rgba = [((rgb >> i) & 255) / 255 for i in (16, 8, 0)] + [1]
    for v in layer.data:
        v.color_srgb = rgba
    obj.data.materials.append(mats[mat])
    if bevel:
        edge = obj.modifiers.new('Congés', 'BEVEL')
        edge.width = bevel
        edge.segments = 2 if bevel >= .015 else 1
        edge.harden_normals = True
        obj.modifiers.new('Pondération', 'WEIGHTED_NORMAL')


def block(x,y,z,w,d,h,color,mat=1,bevel=.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    bpy.context.object.dimensions = (w,d,h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(color, mat, bevel)


def bar(a,b,r,color,mat=0,n=12,bevel=0):
    a,b = Vector(a),Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=(b-a).length,location=(a+b)/2)
    bpy.context.object.rotation_euler = (b-a).to_track_quat('Z','Y').to_euler()
    finish(color, mat, bevel)


steel, ink, white = 0xa2adb1, 0x222c34, 0xe9e9dc
brass, amber, petrol = 0xd59f6b, 0xf4943c, 0x0d525c
led, glass = 0x68d9de, 0x1d3b49

# Retaining rings and inspection panels
block(0,0,.116, 1.94,1.94,.232, ink,0,.065)
for z,r,h,col,mat in [
    (.214,.94,.13,steel,0),(.38,.91,.23,white,1),(.48,.93,.048,petrol,1),
    (1.55,.76,2.24,white,1),(.71,.775,.046,ink,1),(.753,.79,.055,petrol,1),
    (2.43,.79,.065,petrol,1),(2.6,.81,.068,ink,1),(2.735,.9,.243,steel,0),
    (2.898,.9,.18,white,1),(3,.89,.053,petrol,1),(3.074,.75,.112,ink,0),
    (3.15,.62,.062,steel,0),(3.214,.38,.096,white,1),
    (.561,.78,.043,led,2),(2.51,.791,.037,led,2)]:
    bar((0,0,z-h/2),(0,0,z+h/2),r,col,mat,48,.009 if h>.08 else .002)
for i in range(12):
    a = math.tau*i/12
    x,y = math.sin(a),math.cos(a)
    for z in (.272,3):
        bar((.845*x,.845*y,z),(.845*x,.845*y,z+.05),.038,steel,n=6)
    if i%2:
        bar((.85*x,.85*y,.4),(.85*x,.85*y,2.76),.049,steel)
        for z in (.59,2.53):
            bar((.85*x,.85*y,z-.1),(.85*x,.85*y,z+.1),.072,ink)
        for z in (1,2.1):
            bar((.74*x,.74*y,z),(.91*x,.91*y,z),.052,steel)
for s in (-1,1):
    x=s*.86
    bar((x,0,.38),(x,0,2.71),.097,brass,0,16)
    for z in (.64,1.92,2.44):
        bar((x,0,z-.045),(x,0,z+.045),.121,ink,0,16,.008)
    for y in (-.87,.87):
        bar((x,y,.224),(x,y,.27),.06,steel,n=6)
    block(0,s*.735,1.585, .55,.15,1.56, ink,0,.045)
    block(0,s*.812,1.585, .43,.04,1.42,glass,0,.018)
    block(0,s*.833,1.544, .074,.007,1.28,led,2)
    for direction in (-1,1):
        block(direction*.236,s*.815,1.585,.023,.029,1.39,steel,0)
    for i in range(15):
        block(-.12,s*.834,1.052+.073*i, .047 if i%5 else .084,.006,.008,white)
    for z in (.38,2.89):
        for i in range(-2,3):
            block(i*.052,s*.91,z, .026,.026,.13, ink)
    block(0,s*.866,2.097,.495,.14,.31,white,1,.031)
    block(-.051,s*.94,2.097,.313,.018,.193,ink)
    for i in range(6):
        block(-.17+i*.042,s*.953,2.1,.022,.009,.101,led if i!=4 else amber,2)
    bar((.157,s*.91,2.097),(.157,s*.977,2.097),.044,amber,1)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
unit=bpy.context.object
unit.name='Douanes • coffre sous pression M-217'
bpy.context.scene.cursor.location=(0,0,0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
target=Path(__file__).resolve().parents[1]/'src/art/bunker.glb'
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT')
print('Bunker',len(unit.data.vertices),'vertices',len(unit.data.polygons),'polygons')
