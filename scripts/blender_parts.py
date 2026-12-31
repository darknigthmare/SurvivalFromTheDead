"""Géométrie commune aux accessoires de Massilia, couleurs par sommet."""
import bpy
import math
from mathutils import Vector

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
