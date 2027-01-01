"""Télécabine de secours du Val des Cerfs.
blender -t 3 -b --factory-startup --python-exit-code 1 -P scripts/blender_alps.py -- --source
"""
import sys
import bpy
import math
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "scripts"))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
from blender_parts import Part, ink, black, iron, skin, alloy, yellow, glass, led

cab = Part("Aiguille Blanche")
red = "c1271c"
ruby = "8d1c17"
snow = "eeeae6"

# Enveloppe octogonale à pans chanfreinés et joues inclinées.
def rim(z, w, d):
    r = .22
    return [(x,y,z) for x,y in [
        (-w+r,-d),(w-r,-d),(w,-d+r),(w,d-r),(w-r,d),(-w+r,d),(-w,d-r),(-w,-d+r)
    ]]

profile = [
    (.02,1.37,.96,black),(.14,1.50,1.06,iron),(.26,1.56,1.12,ruby),
    (.63,1.66,1.19,red),(.77,1.69,1.20,snow),(.85,1.69,1.20,red),
    (.91,1.70,1.21,black),(1.05,1.70,1.21,glass),(1.9,1.63,1.17,glass),
    (2.20,1.56,1.10,black),(2.28,1.56,1.11,red),(2.43,1.58,1.12,skin),
    (2.52,1.51,1.06,snow),(2.55,1.46,1.02,snow)
]
for (z,w,d,c),(h,x,y,_) in zip(profile,profile[1:]):
    cab.extrusion(rim(z,w,d),rim(h,x,y),c,1 if c == glass else 0)

for i in range(8):
    for (z,w,d,c),(h,x,y,_) in zip(profile[3:9],profile[4:10]):
        cab.tube(rim(z,w+.01,d+.01)[i],rim(h,x+.01,y+.01)[i],.031,ink)

for s in (-1,1):
    for x in (-.67,0,.67):
        for (z,w,d,c),(h,_,y,_) in zip(profile[1:11],profile[2:12]):
            cab.tube((x,s*(d+.012),z),(x,s*(y+.012),h),.023,black)
        if x:
            cab.tube((x,s*1.22,1.01),(x,s*1.13,2.1),.012,alloy)
    for x in (-1.10,1.10):
        cab.box(x,s*1.182,.51,.39,.066,.12,snow)
        cab.box(x,s*1.182,.51,.12,.068,.39,snow)
    for x in (-.065,.065):
        cab.tube((x,s*1.234,.75),(x,s*1.26,1.15),.017,alloy)
    cab.box(0,s*1.161,.17,1.44,.21,.057,iron)
    for i in range(-5,6):
        cab.box(i*.13,s*1.187,.196,.025,.17,.011,alloy)
    for y in (-.46,.46):
        cab.tube((s*1.71,y,.91),(s*1.574,y,2.2),.034,black)
    cab.box(s*1.558,0,.23,.09,1.58,.075,ink)
    for y in (-.76,.76):
        cab.box(s*1.576,y,2.34,.046,.16,.075,led,3)

# Suspension et pince débrayable. Axe du câble à 4,25 m du plancher.
fork = Part("Suspente")
fork.box(0,0,2.6,2.51,.91,.12,iron)
for s in (-1,1):
    fork.box(s*.52,0,2.69,.13,1.2,.09,alloy)
    fork.tube((s*.52,0,2.72),(s*.10,0,3.55),.087,iron,2)
    fork.tube((s*.10,0,3.5),(s*.10,-.18,4.23),.075,iron,2)
    fork.tube((s*.52,-.19,2.7),(s*.52,.19,2.7),.12,alloy,2)
    for j in (.23,.49):
        fork.tube((s*j,-.23,4.24),(s*j,.23,4.24),.135,black,2,16)
        fork.tube((s*j,-.245,4.24),(s*j,.245,4.24),.071,alloy,0,12)
for i in range(6):
    fork.box(.055*i-.138,-.19,4.19,.019,.083,.15,yellow)
fork.box(0,-.17,4.11,1.31,.11,.14,iron,2)
cab.build()
fork.build()
target=root / "src/art/alps.glb"
bpy.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_texcoords=False,export_vertex_color="ACTIVE")
print("GLB",target.stat().st_size)
if "--source" in sys.argv:
    for position,power,size in [((2,-4,7),1100,7),((-4,5,6),750,5),((6,4,2),450,5)]:
        bpy.ops.object.light_add(type="AREA",location=position)
        light=bpy.context.object
        light.data.energy=power
        light.data.shape="DISK"
        light.data.size=size
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
    mat=bpy.data.materials.new("Sol")
    mat.diffuse_color=(.038,.052,.065,1)
    bpy.context.object.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(6,-9,4))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((0,0,2.08))-scene.camera.location).to_track_quat("-Z","Y").to_euler()
    scene.camera.data.lens=48
    scene.world=bpy.data.worlds.new("Atelier")
    scene.world.color=(.15,.18,.23)
    scene.render.engine="CYCLES"
    scene.cycles.samples=6
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="JPEG"
    scene.render.filepath=str(root.parent / "scratch/09-alpes-cabine.jpg")
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent / "Massilia-Alpes.blend"),compress=True)
    bpy.ops.render.render(write_still=True)
