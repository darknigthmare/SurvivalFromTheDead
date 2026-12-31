"""Original Massilia rescue pallet, dimensions in metres.

Build with blender -b --factory-startup -t 2 -P scripts/blender_medevac.py
Add -- --studio for a separate authoring scene and catalogue render.
Local long axis is Y in Blender and Z in Three.js. The patient and the
live monitor are separate in-game elements, deliberately not baked in.
"""
from pathlib import Path
import math
import sys
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
mats = []
for name, metal, rough in [('Plastiques et textiles', .06, .58), ('Inox et galets', .68, .28)]:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    vc = mat.node_tree.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Color'
    mat.node_tree.links.new(vc.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    mats.append(mat)


def colorize(name, rgb, gloss=0, bevel=0):
    obj = bpy.context.object
    obj.name = name
    layer = obj.data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='CORNER')
    rgba = [((rgb >> i) & 255) / 255 for i in (16, 8, 0)] + [1]
    for v in layer.data:
        v.color_srgb = rgba
    obj.data.materials.append(mats[gloss])
    if bevel:
        edge = obj.modifiers.new('Congés', 'BEVEL')
        edge.width = bevel
        edge.segments = 2 if bevel >= .015 else 1
        edge.harden_normals = True
        obj.modifiers.new('Pondération', 'WEIGHTED_NORMAL')


def block(name, x, y, z, w, d, h, color, bevel=0, metal=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x,y,z))
    obj = bpy.context.object
    obj.dimensions = (w,d,h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    colorize(name, color, metal, bevel)


def bar(name, a, b, radius, color, metal=0, n=8):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=radius, depth=(b-a).length, location=(a+b)/2)
    obj = bpy.context.object
    obj.rotation_euler = (b-a).to_track_quat('Z','Y').to_euler()
    colorize(name, color, metal)


white, steel, teal = 0xe9e9dc, 0xa2adb1, 0x278788
ink, tire, amber = 0x233541, 0x151d27, 0xf4943c
block('Sommier', 0,0,.662, .706,1.976,.095,white,.025)
block('Surmatelas', 0,0,.745, .657,1.927,.109,0x45797c,.041)
block('Oreiller', 0,-.696,.844, .487,.389,.137,white,.058)
block('Plateau', 0,0,.201, .569,1.496,.07,ink,.021)
block('Batteries', 0,.24,.286, .468,.536,.133,teal,.026)
for s in (-1,1):
    x = s * .319
    bar('Longeron', (x,-1.052,.641), (x,1.052,.641), .026, steel,1)
    bar('Rail de sécurité', (x,-.393,.922), (x,.429,.922), .018,steel,1)
    bar('Manchon', (x,-.261,.922), (x,.297,.922), .021,teal)
    bar('Vérin', (x*.76,-.493,.217), (x*.76,.54,.633), .031, steel,1)
    bar('Compas', (x*.626,.546,.217), (x*.626,-.489,.633), .032, white)
    bar('Axe', (x*.62,.015,.436), (x*.89,.015,.436), .044, amber)
    for t in (-1,1):
        z = t * .74
        bar('Verrou', (x,.35*t,.676), (x,.35*t,.914), .016,steel,1)
        block('Collier', x,.35*t,.696, .08,.083,.045, ink,.004)
        bar('Axe roue', (x*.81,z,.067), (x*.81,z,.194), .022,steel,1)
        bar('Roue', (x*.74,z,.067), (x*.883,z,.067), .067,tire,n=14)
        bar('Moyeu', (x*.72,z,.067), (x*.91,z,.067), .043,steel,1,12)
        block('Frein', x*.83,z-.069,.104, .056,.074,.02,amber,.004)
        bar('Poignée', (x,t*.95,.641), (x,t*1.065,.641), .033,ink)
        block('Attache', x*.88,t*.845,.609, .129,.123,.064, amber,.005)
    bar('Réserve', (s*.11,-.711,.314), (s*.11,-.133,.314), .078,white,n=12)
    bar('Bague', (s*.11,-.682,.314), (s*.11,-.629,.314), .08,teal)
    bar('Raccord', (s*.11,-.738,.314), (s*.11,-.692,.314), .028,steel,1)
    bar('Support', (s*.219,-.934,.687), (s*.219,-.934,1.459), .016,steel,1)
    bar('Collier', (s*.219,-.934,1.107), (s*.219,-.934,1.173), .024,teal)

# The GLB bezel is aligned to the dynamic in-game screen in flight-aid-art.
block('Moniteur', 0,-.957,1.377, .524,.179,.309,white,.031)
block('Entourage', -.04,-1.048,1.373, .384,.025,.225,ink,.01)
block('Écran', -.04,-1.063,1.373, .346,.009,.194,0x101e29,.004)
for i in range(3):
    bar('Sélecteur',(.194,-1.032,1.455-i*.068),(.194,-1.076,1.455-i*.068),.019,[teal,amber,ink][i],n=10)
for i in range(5):
    block('Grille', -.189+i*.048,-1.048,1.238, .034,.008,.007,ink)
bar('Support de poche',(.301,-.485,.691),(.301,-.485,1.784),.012,steel,1)
bar('Crochet',(.152,-.485,1.773),(.301,-.485,1.773),.009,steel,1)
bar('Embout',(.18,-.485,1.7),(.18,-.485,1.78),.006,ink)
block('Poche', .18,-.485,1.591, .131,.061,.215,0xc0e1e3,.024)
block('Étiquette', .18,-.517,1.594, .104,.008,.066,white)
block('Série', .18,-.522,1.606, .067,.004,.014,teal)
tube=[(.18,-.485,1.489),(.18,-.485,1.407),(.241,-.49,1.278),(.311,-.385,1.204),(.316,-.273,1.151),(.262,-.144,1.057)]
for a,b in zip(tube,tube[1:]):
    bar('Tubulure',a,b,.0038,0xabc4bd,n=6)

target=root/'src/art/medevac.glb'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT')
if '--studio' in sys.argv:
    # The in-game ECG is generated by Three. A fixed trace for the
    # catalogue scene remains outside the exported GLB.
    bright=bpy.data.materials.new('Tracé de démonstration')
    bright.use_nodes=True
    led=bright.node_tree.nodes.get('Principled BSDF')
    led.inputs['Emission Color'].default_value=(.08,.94,.57,1)
    led.inputs['Emission Strength'].default_value=1.6
    verts=[(-.19,1.39),(-.132,1.39),(-.125,1.408),(-.117,1.39),(-.102,1.39),
           (-.097,1.373),(-.081,1.436),(-.07,1.362),(-.063,1.39),(-.018,1.39),
           (-.009,1.41),(.003,1.39),(.049,1.39)]
    for a,b in zip(verts,verts[1:]):
        bar('Tracé',(a[0],-1.071,a[1]),(b[0],-1.071,b[1]),.0015,teal)
        bpy.context.object.data.materials[0]=bright
    for x,z,label,size in [(-.19,1.445,'A S T E R   /   0 7',.015),(.064,1.38,'83',.041),
                           (-.19,1.31,'ECG      98      /      21',.018)]:
        bpy.ops.object.text_add(location=(x,-1.072,z),rotation=(math.pi/2,0,0))
        text=bpy.context.object.data
        text.body=label
        text.size=size
        text.materials.append(bright)
    scene=bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=120,location=(0,0,-.001))
    colorize('Studio',0x46525b)
    world=bpy.data.worlds.new('Reflets')
    world.color=(.24,.33,.41)
    scene.world=world
    aim=Vector((0,0,.825))
    for pos,power,size,rgb in [
        ((-3.5,-1.2,4.12),345,3,(1,.82,.62)),
        ((1.85,-3.24,2.4),225,3.8,(.67,.82,1)),
        ((.54,2.25,2.78),280,2.65,(.84,.93,1))]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        key=bpy.context.object
        key.rotation_euler=(aim-key.location).to_track_quat('-Z','Y').to_euler()
        key.data.energy,key.data.size,key.data.color=power,size,rgb
    bpy.ops.object.camera_add(location=(-3.25,-3.72,2.41))
    eye=bpy.context.object
    eye.rotation_euler=(aim-eye.location).to_track_quat('-Z','Y').to_euler()
    eye.data.lens=60
    scene.camera=eye
    scene.render.engine='CYCLES'
    scene.cycles.use_denoising=False
    scene.cycles.samples=40
    scene.render.resolution_x=1000
    scene.render.resolution_y=795
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'scratch/08-medevac.jpg')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Medevac.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
