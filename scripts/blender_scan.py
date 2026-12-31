"""Original CT gantry for the Saint-Roch trauma ward. Blender 4.3.
Rebuild: blender -b --factory-startup -P scripts/blender_scan.py [-- --source]
Positions in metres. Blender +Y points to the front of the instrument.
"""
import bpy
import sys
import math
from math import cos, sin, tau
from pathlib import Path
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[]
for name,metal,roughness,glow in [
    ('Émail',.09,.34,False),('Chrome',.79,.27,False),('Voyants',.04,.28,True)
]:
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    vertex=m.node_tree.nodes.new('ShaderNodeVertexColor')
    vertex.layer_name='Color'
    vertex.location=(-380,270)
    m.node_tree.links.new(vertex.outputs['Color'],shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=roughness
    if glow:
        shader.inputs['Emission Color'].default_value=(.24,.93,.87,1)
        shader.inputs['Emission Strength'].default_value=1.4
    mats.append(m)

enamel=0xd7d8cb
seal=0x35434b
rubber=0x141d23
panel=0x798486
teal=0x267677
amber=0xf09b3c


def finish(obj,name,tint,index=0,bevel=0):
    obj.name=name
    mesh=obj.data
    c=mesh.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    rgba=[((tint>>shift)&255)/255 for shift in (16,8,0)]+[1]
    for v in c.data:
        v.color_srgb=rgba
    mesh.materials.append(mats[index])
    if bevel:
        mod=obj.modifiers.new(name='Arrondi',type='BEVEL')
        mod.width=bevel
        mod.segments=2 if bevel>.017 else 1
        mod.harden_normals=True
        obj.modifiers.new(name='Pondération',type='WEIGHTED_NORMAL')


def block(name,center,size,color,bevel=0,index=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=center)
    obj=bpy.context.object
    obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(obj,name,color,index,bevel)


def spin(name,profile,color,index=0,n=48):
    pts=[]
    polys=[]
    for i in range(n):
        angle=i*tau/n
        for radius,along in profile:
            pts.append((radius*sin(angle),along-.42,1.26+radius*cos(angle)))
    m=len(profile)
    for i in range(n):
        for j in range(m):
            u,v=i*m,((i+1)%n)*m
            k=(j+1)%m
            polys.append([u+j,u+k,v+k,v+j])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],polys)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    for f in mesh.polygons:
        f.use_smooth=True
    finish(obj,name,color,index)


spin('Bâti principal',[(.61,-.58),(.61,.27),(.96,.27),(1.04,.22),
                       (1.07,.15),(1.07,-.46),(1.03,-.57),(.89,-.63)],enamel)
spin('Joint de carter',[(1.063,-.2),(1.075,-.2),(1.075,-.17),(1.063,-.17)],seal)
spin('Ouverture',[(.51,-.54),(.51,.28),(.56,.38),(.62,.42),(.91,.42),
                  (.97,.364),(.98,.26),(.60,.23),(.60,-.55)],0xecefe7)
spin('Tunnel',[(.50,-.56),(.50,.26),(.516,.28),(.516,-.56)],panel,1)
spin('Anneau',[(.652,.418),(.667,.443),(.823,.447),(.846,.426),(.846,.418)],teal)
spin('Couronne',[(.623,.418),(.63,.426),(.649,.426),(.656,.418)],0x5bc3c6,2)
spin('Liseré',[(.892,.416),(.905,.424),(.916,.416)],seal)
block('Assise',(0,-.415,.115),(2.58,1.27,.23),seal,.072)
for sign in [-1,1]:
    p=1.053*sign
    block('Carter',(p,-.414,.917),(.618,1.224,1.572),enamel,.128)
    block('Volet',(p,-.416,.365),(.58,1.232,.13),teal,.021)
    block('Pupitre',(p,.205,1.285),(.32,.147,.48),seal,.042)
    block('Affichage',(p,.279,1.374),(.255,.016,.148),rubber,.006)
    for i in range(3):
        for j in range(2):
            block('Commande',(p+(i-1)*.081,.283,1.137+j*.068),(.055,.014,.042),
                  amber if i==0 and j==0 else enamel,.004)
    for i in range(3):
        block('Diode',(p+.032*i,.292,1.35),(.021,.005,.012),0x92dbd6,0,2)
    for j in range(9):
        block('Ventilation',(sign*1.364,-.42,.552+.037*j),(.012,.664,.016),panel)
    for i in range(2):
        rail=sign*(.27-.04*i)
        block('Rail',(rail,.391,.703-.044*i),(.022,1.49,.045),panel,.006,1)
block('Écran central',(0,.028,2.074),(.44,.053,.172),rubber,.035)
for j,digits in enumerate(['abcdef','abdeg','abfge']):
    for seg,(dx,dz,w,h) in zip('abcdefg',[
        (0,.047,.044,.008),(.023,.024,.008,.042),(.023,-.024,.008,.042),
        (0,-.047,.044,.008),(-.023,-.024,.008,.042),(-.023,.024,.008,.042),(0,0,.044,.008)
    ]):
        if seg in digits:
            block('Dose',(dx+(j-1)*.081,.057,2.074+dz),(w,.006,h),0x95d1ce,0,2)
block('Socle de table',(0,.63,.089),(.744,.99,.178),seal,.049)
block('Colonne',(0,.666,.39),(.55,.676,.631),enamel,.078)
block('Vérin',(0,.676,.619),(.46,.694,.161),panel,.03,1)
block('Chariot',(0,.39,.721),(.57,1.564,.107),enamel,.039)
block('Matelas',(0,.39,.804),(.534,1.539,.081),0x2d5154,.037)
block('Appuie-tête',(0,-.126,.878),(.351,.38,.094),panel,.044)
for y in (.16,.877):
    block('Sangle',(0,y,.855),(.559,.072,.022),0x657879,.01)
    block('Boucle',(.187,y,.87),(.073,.092,.019),seal,.005,1)

# Bake the modifiers on a copy: the artist's .blend retains the controls.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.duplicate(linked=False)
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
obj=bpy.context.object
obj.name='Scanner R17'
bpy.ops.export_scene.gltf(filepath=str(root/'src/art/scanner.glb'),export_format='GLB',
                          use_selection=True,export_texcoords=False,export_vertex_color='ACTIVE')
bpy.data.objects.remove(obj,do_unlink=True)

if '--source' in sys.argv:
    scene=bpy.context.scene
    bpy.ops.mesh.primitive_plane_add(size=100,location=(0,0,-.002))
    finish(bpy.context.object,'Plateau',0x475354)
    world=bpy.data.worlds.new('Salle')
    world.color=(.25,.36,.4)
    scene.world=world
    for pos,energy,size,color in [((3,4,5),550,4,(1,.82,.59)),((-2,2,4),330,3,(.65,.88,1))]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        key=bpy.context.object
        key.rotation_euler=(Vector((0,0,1))-key.location).to_track_quat('-Z','Y').to_euler()
        key.data.energy=energy
        key.data.size=size
        key.data.color=color
    bpy.ops.object.camera_add(location=(3,5,2.6))
    eye=bpy.context.object
    eye.rotation_euler=(Vector((0,0,1.12))-eye.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=eye
    scene.render.engine='CYCLES'
    scene.cycles.use_denoising=False
    scene.cycles.samples=10
    scene.render.resolution_x=800
    scene.render.resolution_y=550
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'Massilia-Scanner.jpg')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Scanner.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
