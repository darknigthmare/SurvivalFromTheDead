"""Radio et antenne du Poste Nord. Axe Z vertical, glissière à 1 m.
blender -t 3 -b --factory-startup --python-exit-code 1 -P scripts/blender_post.py -- --source
"""
import bpy
import sys
from pathlib import Path
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from blender_parts import Part, alloy, black, tangerine, ink, yellow, glass, mats
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
radio = Part('Relais de secours LH-07')
case, brass, lamp = '566143','ae864a','78deb2'
box = radio.box
tube = radio.tube

box(0,0,1.02,1.54,.59,.071,alloy)
for x in [-.63,.63]:
    for y in [-.31,.31]:
        box(x,y,.94,.06,.053,.233,black)
        tube((x,y,.97),(x,1.15*y,.97),.022,alloy,2,6)
box(0,0,1.29,.94,.488,.468,case)
box(0,-.249,1.295,.87,.026,.376,black)
box(0,-.27,1.295,.842,.028,.35,case)
for s in [-1,1]:
    box(s*.4,0,1.297,.055,.508,.49,black)
    tube((s*.44,-.313,1.14),(s*.44,-.313,1.44),.017,alloy)
    for z in [1.14,1.44]:
        tube((s*.44,-.313,z),(s*.44,-.193,z),.017,alloy)
    for i in range(10):
        box(s*.47,-.15+.032*i,1.31,.009,.014,.244,black)
box(-.13,-.292,1.355,.385,.026,.138,black)
box(-.13,-.307,1.355,.36,.011,.113,glass,1)
for i in range(11):
    box(.231,-.29,1.45-.014*i,.19,.018,.008,black)
for i in range(7):
    x = -.309+i*.099
    tube((x,-.275,1.206),(x,-.308,1.206),.047,alloy,2,16)
    tube((x,-.31,1.206),(x,-.349,1.206),.038,tangerine if i==0 else black,0,14)
    box(x,-.35,1.228,.006,.003,.022,alloy)
    tube((x,-.28,1.152),(x,-.301,1.152),.008,brass)
for s in [-1,1]:
    box(s*.27,0,1.596,.043,.045,.147,black)
box(0,0,1.658,.58,.05,.043,black)
for x in [-.59,.59]:
    tube((x,0,1.05),(x,0,1.27),.047,alloy)
    tube((x,0,1.25),(x,0,2.1),.023,brass)
    tube((x,0,2.08),(x,0,2.73),.012,alloy)
    tube((x,0,2.66),(x,0,2.78),.018,tangerine)
for x,y in [(1.31,-.125),(1.54,-.125),(1.425,.09)]:
    tube((x,y,.86),(x,y,4.23),.019,alloy)
for i in range(10):
    z=1+i*.32
    s=(-1)**i
    for end in [(1.425,.09,z+.32),(1.425-.115*s,-.125,z+.32)]:
        tube((1.425+.115*s,-.125,z),end,.009,tangerine if i>7 else alloy)
tube((1.425,0,4.1),(1.425,0,5.07),.033,case)
tube((.71,0,4.85),(2.14,0,4.85),.022,alloy)
for i in range(9):
    x=.76+.162*i
    tube((x,-.42+.019*i,4.86),(x,.42-.019*i,4.86),.012,alloy)
box(-1.22,0,1.32,.74,.082,.64,tangerine)
box(-1.22,-.041,1.32,.697,.011,.602,ink)
box(-1.22,-.051,1.51,.52,.008,.036,tangerine)
radio.build()

def label(x,y,z,body,sz):
    bpy.ops.object.text_add(location=(x,y,z),rotation=(1.57079633,0,0))
    data = bpy.context.object.data
    data.body, data.size, data.align_x = body, sz, 'CENTER'
    data.extrude = .00055
    data.resolution_u = 2
    bpy.ops.object.convert(target='MESH')
    material=bpy.data.materials.get('Ivoire')
    if not material:
        material=bpy.data.materials.new('Ivoire')
        material.diffuse_color=(.86,.89,.73,1)
    bpy.context.object.data.materials.append(material)

label(-.13,-.315,1.34,'147.750',.08)
label(0,-.292,1.459,'LH   /   CANAL  07',.041)
label(-1.22,-.051,1.254,'R 07',.285)
label(-1.22,-.051,1.106,'POSTE NORD',.087)
bpy.ops.export_scene.gltf(filepath=str(root/'src/art/post.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE')
if '--source' in sys.argv:
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.18,.21,.23)
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0,0,.79))
    surface=bpy.data.materials.new('Studio')
    surface.diffuse_color=(.036,.058,.068,1)
    bpy.context.object.data.materials.append(surface)
    for pos,power in [((-1,-2,4),130),((2,0,3),90),((-3,2,2),90)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        light=bpy.context.object
        light.data.energy=power
        light.data.size=2
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(1.03,-3.15,2.04))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((-.38,0,1.38))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=46
    scene.render.engine='CYCLES'
    scene.cycles.samples=10
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'Massilia-Radio-0.7.jpg')
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Radio.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
