"""Horloge des Deux-Heures, fonte, émail et cuivre patiné.
blender -t 2 -b --factory-startup --python-exit-code 1 -P scripts/blender_paris.py -- --source
"""
import sys
import math
from mathutils import Vector
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / 'scripts'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
from blender_parts import Part, ink, black, iron, skin, alloy, yellow, glass, led

# Le devant du kiosque, vers le point de chute, est -Y Blender, +Z glTF.
# Emprise au sol 4,48 x 3,74 m. Repère centré sur les dalles du parvis.
tau = math.tau
brass='cc9e53'
copper='497a69'
jade='305950'
dark='193834'
grey='afa990'
stone='d0c8b3'
porcelain='f4e3bf'
oxblood='932f21'
base=Part('Comptoir de Jules')
clock=Part('Cadrans de 06h14 et 06h17')
dome=Part('Flèche en cuivre')

def cut(z,w,d,bevel=.23):
    return [(x,y,z) for x,y in [
        (-w+bevel,-d),(w-bevel,-d),(w,-d+bevel),(w,d-bevel),
        (w-bevel,d),(-w+bevel,d),(-w,d-bevel),(-w,-d+bevel)
    ]]
def ring(part,z,h,w,d,color,bevel=.22):
    part.extrusion(cut(z,w,d,bevel),cut(z+h,w,d,bevel),color)

for z,h,w,d,c in [
    (0,.16,2.24,1.87,grey),(.16,.12,2.19,1.84,stone),
    (.28,.22,2.12,1.78,dark),(.5,.32,2.03,1.71,jade),(.82,2.19,1.95,1.63,dark),
    (3.01,.22,2,1.67,jade),(3.23,.12,2.19,1.8,brass),(3.35,.17,2.35,1.94,dark),
    (3.52,.11,2.47,2.04,copper), (3.63,.036,2.49,2.06,brass)
]:
    ring(base,z,h,w,d,c)
base.extrusion(cut(3.66,2.46,2.04),cut(4.49,1.25,1.25),copper)
for i in [-1,1]:
    for j in [-1,1]:
        x=i*1.78
        y=j*1.52
        for z,h,r,c in [(.41,2.87,.178,brass),(.7,2.27,.195,jade),(.83,.096,.212,brass),
                        (2.76,.11,.214,brass),(.47,.19,.246,dark),(2.93,.19,.237,dark)]:
            base.tube((x,y,z),(x,y,z+h),r,c,0,12)
        for k in range(10):
            a=k*tau/10
            X=x+.195*math.cos(a)
            Y=y+.195*math.sin(a)
            base.tube((X,Y,.95),(X,Y,2.74),.017,dark,0,5)
        base.tube((i*2.25,j*1.91,3.67),(i*1.17,j*1.17,4.49),.046,brass)
        base.tube((i*1.42,j*1.37,4.18),(i*1.42,j*1.37,5.04),.073,brass)
        base.tube((i*1.42,j*1.37,4.75),(i*1.42,j*1.37,4.99),.132,dark)
    for k in range(-2,3):
        x=k*.588
        base.box(x,i*1.64,1.88,.526,.059,1.91,jade)
        base.box(x,i*1.672,1.97,.41,.035,1.61,glass,1)
        for z in [1.32,2.58]:
            base.box(x,i*1.706,z,.507,.035,.038,brass)
        base.box(x,i*1.69,1.863,.024,.044,1.59,iron)
        base.box(0,i*1.697,2.984,2.96,.032,.17,dark)
    for k in range(-1,2):
        y=k*.73
        base.box(i*1.962,y,1.93,.103,.656,1.94,jade)
        base.box(i*2.014,y,2.04,.054,.552,1.58,glass,1)
        base.box(i*2.043,y,2.48,.055,.552,.043,brass)
    base.box(0,i*1.823,1.12,3,.43,.14,brass)
    for n in range(-7,8):
        base.tube((n*.21,i*1.674,.73),(n*.21,i*1.874,.73),.035,brass)
base.box(0,-1.915,1.443,1.14,.42,.49,oxblood)
base.box(0,-2.14,1.441,1.04,.028,.39,black)
for i in range(-3,4):
    base.box(i*.055,-2.169,1.51,.037,.031,.083,led,3)
for i in [-1,1]:
    base.tube((i*.389,-2.235,1.441),(i*.389,-2.169,1.441),.087,alloy,2,16)
base.tube((.475,-1.98,1.694),(.66,-1.91,2.74),.018,alloy)
for z,h,w,c in [(4.42,.12,1.291,brass),(4.54,.12,1.29,dark),(4.66,2.94,1.2,jade),
                (7.6,.19,1.315,dark),(7.79,.084,1.394,brass),(7.874,.12,1.435,jade)]:
    ring(clock,z,h,w,w,c,.075)
for i in [-1,1]:
    for j in [-1,1]:
        clock.tube((1.114*i,1.114*j,4.54),(1.114*i,1.114*j,7.77),.112,brass)
for number in range(4):
    yaw=number*tau/4
    def mark(u,v,r):
        return (u*math.cos(yaw)+r*math.sin(yaw),u*math.sin(yaw)-r*math.cos(yaw),v+6.114)
    for near,far,r,c in [(1.19,1.247,1.136,dark),(1.247,1.307,1.105,brass),
                         (1.307,1.334,1.042,black),(1.334,1.356,.982,porcelain)]:
        clock.tube(mark(0,0,near),mark(0,0,far),r,c,0,48)
    def hand(a,d,r=1.374):
        return mark(math.sin(a)*d,math.cos(a)*d,r)
    for k in range(60):
        a=k*tau/60
        clock.tube(hand(a,.785 if k%5==0 else .88),hand(a,.936),.032 if k%5==0 else .01,ink,0,5)
    minute=14 if number%2==0 else 17
    for a,d,r,w in [((6+minute/60)*tau/12,.562,1.391,.058),(minute*tau/60,.77,1.44,.034)]:
        clock.tube(hand(a,-.148,r),hand(a,d,r),w,black)
    clock.tube(mark(0,0,1.44),mark(0,0,1.49),.09,brass)
    for s in [-1,1]:
        clock.tube(mark(-.91,s*1.248,1.224),mark(.91,s*1.248,1.224),.031,brass)
def curve(z,r):
    return [(math.cos(i*tau/24)*r,math.sin(i*tau/24)*r,z) for i in range(24)]
profile=[(7.98,1.37),(8.18,1.337),(8.51,1.178),(8.83,.96),(9.18,.66),(9.6,.478),
         (9.94,.39),(10.07,.42),(10.13,.418),(10.22,.307),(10.69,.122),(11.35,.049)]
for n,((z,r),(Z,R)) in enumerate(zip(profile,profile[1:])):
    lower=curve(z,r)
    upper=curve(Z,R)
    dome.extrusion(lower,upper,brass if n in [0,6,7,10] else copper)
    for i in range(0,24,3):
        dome.tube(lower[i],upper[i],.023,dark,0,6)
dome.tube((0,0,11.3),(0,0,11.92),.031,brass)
dome.tube((-.61,0,11.6),(.61,0,11.6),.028,brass)
dome.box(.32,0,11.62,.39,.042,.182,brass)
for part in [base,clock,dome]:
    obj=part.build()
    obj['units']='metres'
    obj['front']='-Y'
target=root/'src/art/paris.glb'
bpy.ops.export_scene.gltf(filepath=str(target),export_format="GLB",export_texcoords=False,export_vertex_color="ACTIVE")
print('GLB',target.stat().st_size)
if '--source' in sys.argv:
    for position,power,size in [((5,-9,12),3100,6),((-4,-7,7),1100,8),((-3,6,8),1500,7)]:
        bpy.ops.object.light_add(type='AREA',location=position)
        light=bpy.context.object
        light.data.energy=power
        light.data.shape='DISK'
        light.data.size=size
        light.rotation_euler=(Vector((0,0,5))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
    mat=bpy.data.materials.new('Parvis')
    mat.diffuse_color=(.038,.052,.065,1)
    bpy.context.object.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(11,-18,8))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((0,0,5.66))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=48
    scene.world=bpy.data.worlds.new('Aube')
    scene.world.color=(.18,.23,.27)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=False
    scene.render.resolution_x=850
    scene.render.resolution_y=1180
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'scratch/10-paris-horloge.jpg')
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Paris.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
