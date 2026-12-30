"""Lits de campagne du refuge. Blender 4, mètres, Z vertical.
blender -t 3 -b --factory-startup --python-exit-code 1 -P scripts/blender_bunks.py -- --source
"""
import bpy
import math
from pathlib import Path
from mathutils import Vector
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
from blender_parts import Part, alloy, black, tangerine, ink, yellow, green, mats, finish
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
mats.append(finish('Toile et coutil',0,.93))
frame = Part('Dortoir LH   /   Tube ovale')
tube,box = frame.tube,frame.box
khaki, ivory, steel = '5c6351','cabda4','36474b'
for x in [-.49,.49]:
    for y in [-1,1]:
        tube((x,y,.03),(x,y,1.93),.03,steel,2,12)
        tube((x,y,1.92),(x,y,1.96),.034,alloy)
        tube((x,y,.01),(x,y,.08),.04,black)
        for h in [.34,1.34]:
            tube((x,y,h-.05),(x,y,h+.05),.04,green)
            tube((x,y-.04,h),(x,y+.04,h),.009,alloy)
for level,z in enumerate([.34,1.34]):
    for y in [-1,1]:
        for h in [z,z+.35,z+.52]:
            tube((-.49,y,h),(.49,y,h),.021,steel)
    for x in [-.48,.48]:
        box(x,0,z,.039,1.99,.088,steel)
        box(x,0,z+.044,.038,1.99,.012,alloy)
        for i in range(6):
            box(x,-.76+.3*i,z,.043,.015,.068,alloy)
    for j in range(12):
        box(0,-.93+j*.17,z,.93,.064,.025,khaki)
    for h in [.34,.49]:
        tube((-.48,-1,h+z),(-.48,.44,h+z),.017,steel)
    tube((-.48,.44,z),(-.48,.44,z+.5),.017,steel)
    box(0,-1.013,z,.36,.028,.07,tangerine)
    for x in [-.12,.12]:
        box(x,-1.03,z,.009,.009,.036,ivory)
    def linen(name,zc,xr,yr,yc,deep,tint,folds):
        cloth=Part(name)
        nv,nu=20,14
        faces=[]
        coords=[]
        for i in range(nv+1):
            u=2*i/nv-1
            for j in range(nu+1):
                v=2*j/nu-1
                k=i*(nu+1)+j
                edge=max(abs(u)**6,abs(v)**6)
                f = math.sin(14*v+u*3+level)+.44*math.sin(19*u+v*5)+.67*math.cos(8*v-9*u)
                coords.append((xr*v*(1-.045*abs(u)**8),yc+yr*u*(1-.02*abs(v)**6),zc+deep*(1-edge*.72)+f*folds))
                if i<nv and j<nu:faces.append((k,k+1,k+nu+2,k+nu+1))
        ring=[*range(nu)]+[j*(nu+1)+nu for j in range(nv)]+[nv*(nu+1)+i for i in range(nu,0,-1)]+[j*(nu+1) for j in range(nv,0,-1)]
        n=len(coords)
        for i,k in enumerate(ring):
            coords.append((*coords[k][:2],zc-.052))
            faces.append((ring[(i+1)%len(ring)],k,n+i,n+(i+1)%len(ring)))
        faces.append(list(reversed(range(n,len(coords)))))
        cloth.add(coords,faces,tint,4)
        obj=cloth.build()
        for face in obj.data.polygons:face.use_smooth=True
    linen('Matelas',z+.1,.46,.967,0,.078,ivory,.002)
    linen('Oreiller',z+.203,.369,.175,.73,.086,'e3d7be',.007)
    linen('Couverture',z+.194,.477,.717,-.25,.054,khaki if level else '686c65',.013)
    for y in [-.76,-.715]:
        box(0,y,z+.263,.947,.024,.009,'b5ab78',4)
for y in [-.68,-.29]:
    tube((.64,y,.02),(.51,y,1.58),.021,alloy)
for i in range(5):
    x=.625-i*.022
    tube((x,-.68,.22+i*.277),(x,-.29,.22+i*.277),.017,black)
for x in [-.26,.24]:
    box(x,0,.14,.41,1.28,.24,khaki)
    box(x,0,.236,.426,1.29,.067,steel)
    for y in [-.43,.43]:box(x,y,.236,.43,.07,.074,black)
frame.build()
bpy.ops.export_scene.gltf(filepath=str(root/'src/art/bunks.glb'),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE')
if '--source' in sys.argv:
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(.18,.21,.23)
    bpy.ops.mesh.primitive_plane_add(size=120, location=(0,0,0))
    surface=bpy.data.materials.new('Studio')
    surface.diffuse_color=(.036,.058,.068,1)
    bpy.context.object.data.materials.append(surface)
    for pos,power in [((-1,-2,4),130),((2,0,3),90),((-3,2,2),90)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        light=bpy.context.object
        light.data.energy=power
        light.data.size=2
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(4.50,-3.3,2.76))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((0,0,.98))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=46
    scene.render.engine='CYCLES'
    scene.cycles.samples=10
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'Massilia-Dortoir-0.8.jpg')
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Dortoir.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
