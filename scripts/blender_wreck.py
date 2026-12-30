"""blender -b --factory-startup -P scripts/blender_wreck.py [-- --blend --render]

Original Massilia rescue airlifter. Blender 4.3, Pillow, numpy, DejaVu Sans.
Metres, X forward to the wrecked cargo bay, Y north. Export is Y-up.
"""
import math
import random
import sys
import tempfile
from pathlib import Path
from math import sin, cos, pi, tau
import bpy
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from mathutils import Vector as V

root = Path(__file__).resolve().parents[1]
output = root / 'src/art/wreck.glb'
random.seed(217)
rand = random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
W, H = 2048, 1536
paints = {
    'olive': '#686d59', 'green': '#464d41', 'rim': '#c5c6b6', 'steel': '#88877d',
    'cavity': '#353931', 'carbon': '#25262a', 'amber': '#dba035', 'rescue': '#f7500a',
    'copper': '#73492f', 'black': '#141518', 'blood': '#9c2a21', 'glass': '#192729',
    'slate': '#525a61', 'light': '#dfdbce', 'fabric': '#655b44', 'deck': '#494941',
}


def atlas():
    im = Image.new('RGB', (W, H), '#686f5e')
    d = ImageDraw.Draw(im)
    # Camouflage applied BEFORE the repair plates and bare metal chips.
    for i in range(10):
        x, y = rand(100, W), rand(8, 1018)
        d.polygon([(x + rand(180, 400) * cos(t/2), y + rand(72, 196)*sin(t/2))
                   for t in range(13)], random.choice(['#565d52','#51564d','#777766']))
    d.rectangle((0, 0, 2047, 100), '#484b44')
    d.rectangle((0, 925, 2047, 1024), '#484b44')
    for x, w, color in [(1435, 194, '#e1d8ba'), (1450, 164, '#ab411c'), (1532, 10, '#d7ccad')]:
        d.rectangle((x, 0, x+w, 1023), color)
    d.rectangle((0, 0, 177, 1023), '#28302f')
    d.rectangle((180, 0, 186, 1023), '#3a3b34')
    for x in range(17, 2048, 141):
        d.line((x, 0, x, 1024), '#343731', 2)
        d.line((x+2, 0, x+2, 1024), '#969883')
        for y in range(0, 1024, 9):
            d.rectangle((x+6, y, x+7, y+1), '#222522')
            d.point((x+6, y+2), '#c1c3b0')
    for y in range(8, 1024, 78):
        d.line((0, y, W, y), '#414439', 1)
        for x in range(2, 2048, 8):
            d.rectangle((x, y+3, x+1, y+4), '#3d413a')

    def label(x, y, s, t, ink='#dad2b2', flip=False):
        font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
        if flip:
            a = Image.new('RGBA', (s*len(t), 2*s))
            ImageDraw.Draw(a).text((0, 0), t, font=font, fill=ink)
            a = a.crop(a.getbbox()).transpose(Image.Transpose.ROTATE_180)
            im.paste(a, (x, y), a)
        else:
            d.text((x, y), t, font=font, fill=ink)
    for y, f in [(220, True), (724, False)]:
        label(508, y, 81, 'M-217', flip=f)
        label(518, y + 88, 14, 'AEROMOBILE    /    MASSILIA', flip=f)
        for x in (845, 1196, 1658):
            d.rounded_rectangle((x, y+20, x+97, y+128), radius=7, outline='#383630', width=3)
            label(x+12, y+34, 11, 'CAUTION', '#ddaf4d', f)
            for i in range(4):
                d.line((x+12, y+56+i*4, x+71, y+56+i*4), '#b9b497')
        # Rescue chevron.
        d.polygon([(360,y+88),(381,y+66),(381,y+76),(461,y+76),
                   (461,y+100),(381,y+100),(381,y+110)], '#dab94c')
        label(385, y+80, 10, 'RESCUE', '#332f25')
    for i, c in enumerate(paints.values()):
        x, y = i%8*256, 1024+i//8*256
        d.rectangle((x, y, x+255, y+255), c)
    # Separate textured faces for the flight data recorder.
    d.rounded_rectangle((1804, 1038, 2034, 1266), radius=12, outline='#88250e', width=4)
    for i in range(7):
        x = 1817+30*i
        d.polygon([(x,1053),(x+18,1053),(x+6,1076),(x-12,1076)], '#e9dfc4')
    label(1819, 1107, 23, 'ENREGISTREUR', '#fdf9dd')
    label(1819, 1137, 20, 'NE PAS OUVRIR', '#fdf9dd')
    label(1821, 1205, 15, 'FDR  /  MA-217', '#2d2423')
    # Tactical roundel on the port wing.
    d.rectangle((1280,1280,1535,1535),paints['olive'])
    for r, ink in [(111,'#454940'), (96,'#cec6a3'), (79,'#454940')]:
        d.ellipse((1408-r,1408-r,1408+r,1408+r),fill=ink)
    d.polygon([(1408,1340),(1465,1444),(1408,1418),(1351,1444)],fill='#cec6a3')
    d.polygon([(1408,1371),(1436,1421),(1408,1408),(1380,1421)],fill='#454940')
    label(1396,1436,14,'17','#cec6a3')
    for i in range(2900):
        x,y = rand(0,W),rand(0,H)
        c = random.choice(['#322820','#8d5834','#a6a399','#c0b9a2'])
        d.line((x,y,x+rand(-9,6),y+rand(-3,4)),c,random.choice([1,1,1,2]))
    scars=random.Random(137)
    for i in range(122):
        x,y=scars.choice([(393,810),(970,690),(1280,233),(425,218),(1735,789)])
        x+=scars.gauss(0,39)
        y+=scars.gauss(0,29)
        r=scars.uniform(1,5)
        d.ellipse((x-r-1,y-r-1,x+r+1,y+r+1),fill='#977052')
        d.ellipse((x-r,y-r,x+r,y+r),fill='#272820')
        d.line((x-r,y-r,x-r-2,y-r-3),'#c5c6a9')
        d.line((x+r,y,x+scars.uniform(7,29),y+scars.uniform(-2,2)),'#38352e')
    rng = np.random.default_rng(42)
    pixels = np.asarray(im, dtype='float32')

    def grain(sx, sy):
        g = rng.normal(128, 30, (H//sy, W//sx)).clip(0,255).astype('uint8')
        return (np.asarray(Image.fromarray(g).resize((W,H),Image.Resampling.BICUBIC)).astype('float32')-128)/30
    noise = grain(1,1)*5 + grain(4,4)*4 + grain(15,15)*5 + grain(3,53)*5 + grain(70,70)*7
    pixels += noise[:,:,None]
    yy,xx=np.mgrid[:1024,:W]
    for x,y,r in [(1776,730,250),(1589,660,125),(1720,280,185),(990,340,114),(2040,472,195)]:
        smoke = np.clip(1.3-np.hypot((xx-x)*0.7,yy-y)/r + noise[:1024]*.009,0,1)
        pixels[:1024] *= (1-.76*smoke)[:,:,None]
    with tempfile.TemporaryDirectory() as cache:
        path = str(Path(cache) / 'Massilia217.jpg')
        Image.fromarray(pixels.clip(0,255).astype('uint8')).save(path, quality=76, optimize=True)
        img = bpy.data.images.load(path)
        img.pack()
        return img


texture = atlas()


def paint(name, metal, rough, emit=None):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    tex = material.node_tree.nodes.new('ShaderNodeTexImage')
    tex.image = texture
    tex.location = (-530, 320)
    material.node_tree.links.new(tex.outputs['Color'], shader.inputs['Base Color'])
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if emit:
        shader.inputs['Emission Color'].default_value = (*emit,1)
        shader.inputs['Emission Strength'].default_value = 1.5
    return material


mats = [paint('Peinture écaillée', .32,.68),paint('Inox',.75,.39),paint('Pare-brise',.55,.14),
        paint('Toile',0,.85),paint('Balise',.2,.36,(1,.11,.015))]
mat_map = dict(steel=1,rim=1,copper=1,glass=2,fabric=3,black=3,flare=4)


class Part:
    def __init__(self):
        self.pts = {}
        self.faces = []
        self.face_keys = set()
        self.props = []

    def face(self, pts, c, uvs=None, smooth=False):
        indices = [self.pts.setdefault(tuple(v),len(self.pts)) for v in pts]
        # Neighbours can share a mullion, spar or a face at the end of a beam.
        key = tuple(sorted(indices))
        if key in self.face_keys:
            return
        self.face_keys.add(key)
        self.faces.append(indices)
        if uvs is None:
            i = list(paints).index('rescue' if c=='flare' else c)
            u,v = i%8*256+6, 1030+i//8*256
            s = 244 if c not in ('rescue','light') else 36
            uvs = [(u,v+s),(u+s,v+s),(u+s,v),(u,v)]
        self.props.append((mat_map.get(c,0),uvs,smooth))

    def build(self, name):
        data = bpy.data.meshes.new(name)
        data.from_pydata(list(self.pts.keys()),[],self.faces)
        uv=data.uv_layers.new()
        indexes = sorted(set(p[0] for p in self.props))
        for i in indexes:
            data.materials.append(mats[i])
        for poly,(idx, coords, smooth) in zip(data.polygons,self.props):
            poly.material_index = indexes.index(idx)
            poly.use_smooth = smooth
            for k,(u,v) in zip(poly.loop_indices,coords):
                uv.data[k].uv = (u/W, 1-v/H)
        if data.validate():
            raise RuntimeError(f'Invalid mesh: {name}')
        data.update()
        obj = bpy.data.objects.new(name, data)
        bpy.context.collection.objects.link(obj)
        obj.select_set(True)
        return obj

    def box(self,p,size,c,angle=0,labels=()):
        a,b,d = (x*.5 for x in size)
        vx = V((cos(angle),sin(angle),0))*a
        vy = V((-sin(angle),cos(angle),0))*b
        self.block(V(p),vx,vy,V((0,0,d)),c,labels)

    def block(self,p,x,y,z,c,labels=()):
        for i,(a,b,r) in enumerate(((x,z,-y),(y,z,x),(-x,z,y),(-y,z,-x),(x,y,z),(-x,y,-z))):
            self.face([p+r-a-b,p+r+a-b,p+r+a+b,p+r-a+b],c,
                      [(1798,1274),(2042,1274),(2042,1030),(1798,1030)] if i in labels else None)

    def beam(self,a,b,width,c,height=None):
        axis=V(b)-V(a)
        x=axis.normalized()
        y=x.cross(V((0,0,1)) if abs(x.z)<.95 else V((0,1,0))).normalized()
        self.block((V(a)+V(b))/2,axis/2,y*width/2,x.cross(y)*(height or width)/2,c)

    def lathe(self,center,sections,n=18,axis='x'):
        prev=None
        for d,r,c in sections:
            line = []
            for i in range(n):
                y,z=r*cos(i*tau/n), r*sin(i*tau/n)
                v=(d,y,z) if axis=='x' else (y,z,d) if axis=='z' else (z,d,y)
                line.append(V(center)+V(v))
            if prev:
                for i in range(n):
                    self.face((prev[i-1],prev[i],line[i],line[i-1]),c,smooth=True)
            prev=line



# Cross-sections are elliptical along the cargo bay, lowered across the radome.
hull = Part()
gear = Part()
bay = Part()
sections = [
    (-7.16,.025,.02,1.22),(-7.12,.43,.33,1.21),(-6.9,.85,.67,1.2),
    (-6.52,1.24,1,1.18),(-6.05,1.51,1.24,1.17),(-5.71,1.69,1.36,1.21),
    (-5.06,1.88,1.68,1.45),(-4.37,2,1.88,1.57),(-3.64,2.13,2.02,1.62),
    (-2.85,2.17,2.11,1.66),
] + [(x,2.19,2.12,1.69+.02*x) for x in (-2,-1.2,-.4,.4,1.2,2,2.8,3.55,4.35,5.08,5.79)]
n = 32
cut = [20,20,20,19,18,16,15,16,14,15,14,15,17,18,20,19,
       20,19,20,20,19,20,20,20,20,19,20,19,19,20,20,20]
jitter = [(rand(-.34,.38),rand(-.14,.28)) for _ in range(n)]


def surface(k,i,r=0):
    i %= n
    x,a,b,h = sections[k]
    t=i*tau/n
    dx=dr=0
    if k>=min(cut[i],cut[i-1]):
        dx, dr = jitter[i]
    return V((x+dx,-(a+r+dr)*sin(t), h-(b+r+dr)*cos(t)))


# Fuse outer skin and inner insulation at the ruptured lip.
for i in range(n):
    for k in range(cut[i]):
        corners=[(k,i),(k+1,i),(k+1,i+1),(k,i+1)]
        uv=[(1+(sections[a][0]+7.16)/12.95*2046,1023-1022*b/n) for a,b in corners]
        is_glass = k==5 and 10<=i<22 or k in (6,7) and (9<=i<12 or 20<=i<23)
        outer = [surface(*p) for p in corners]
        hull.face(outer,'glass' if is_glass else 'olive',None if is_glass else uv,True)
        if k>=10:
            inner = [surface(*p,-.084) for p in corners]
            hull.face(inner[::-1],'cavity' if k<18 else 'carbon',smooth=True)
            edges = []
            if k+1==cut[i]: edges.append((1,2))
            if k>=cut[i-1]: edges.append((0,1))
            if k>=cut[(i+1)%n]: edges.append((2,3))
            for a,b in edges:
                pa,pb = outer[a],outer[b]
                hull.face([pa,pb,inner[b],inner[a]],'rim')
                if 3<=i<=28:
                    tip = pa.lerp(pb,rand(.1,.8)) + V((rand(.18,.7),rand(-.3,.15),rand(-.3,.12)))
                    hull.face([pa,pb,tip], random.choice(['olive','steel','carbon','green']))
        if is_glass:
            for a,b in [(0,1),(1,2)] + ([(3,0)] if k==5 else []) + ([(2,3)] if i in (11,21,23) else []):
                gear.beam(surface(*corners[a],.01),surface(*corners[b],.01),.062,'green')
            if k==6 and i in (10,21):
                p=outer[0].lerp(outer[2],.54)
                for q in outer:
                    gear.beam(p,q,.009,'rim')
# Pressure bulkhead and armoured access door.
bay.lathe((-2,0,1.66),[(0,2,'carbon'),(.01,.01,'carbon')],24)
bay.box((-1.95,0,1.58),(.08,1.17,2.32),'steel')
bay.box((-1.88,0,1.58),(.1,1,2.2),'green')
bay.box((-1.8,0,1.91),(.09,.53,.39),'black')
bay.box((-1.8,.33,1.43),(.12,.22,.06),'amber')
for k in range(10,20):
    for i in range(4,28):
        if cut[i]<k+1: continue
        def profile(b):
            point = surface(k,b,-.075)
            rim = surface(k,b,-.215)
            dx = V((.046,0,0))
            return [point-dx,point+dx,rim+dx,rim-dx]
        q,s=profile(i),profile(i+1)
        for j in range(1,4):
            bay.face([q[j],s[j],s[(j+1)%4],q[(j+1)%4]],'steel' if j==2 else 'slate')
for i in [9,11,13,16,19,21,23,25]:
    bay.beam(surface(10,i,-.24),surface(min(19,cut[i]-1),i,-.24),.054,'green')
bay.box((1.78,0,.387),(7.7,3.19,.18),'deck')
for i in range(-4,5):
    bay.box((1.75,i*.35,.49),(7.63,.036,.03),'amber' if abs(i)==4 else 'steel')
# Delaminated ramp edge, worn black and amber striping.
bay.box((5.64,0,.402),(.045,3.2,.166),'carbon')
for j in range(14):
    y=-1.52+j*.22
    bay.face([(5.665,y,.338),(5.665,y+.11,.338),(5.665,y+.19,.462),(5.665,y+.08,.462)],'amber')
for k in range(10):
    bay.box((-1.74+.79*k,0,.48),(.04,3.15,.011),'carbon')
# Canvas jump seats and harnesses.
for k in range(7):
    x=-1.38+k*.84
    bay.box((x,1.44,.97),(.73,.56,.11),'fabric')
    bay.box((x,1.74,1.54),(.71,.086,1.1),'fabric')
    bay.beam((x,1.7,.48),(x,1.21,.95),.058,'steel')
    for s in (-1,1):
        bay.beam((x+s*.21,1.68,2.09),(x+s*.05,1.66,1.27),.019,'carbon',.065)
    bay.box((x,1.644,1.29),(.14,.05,.074),'rim')
for x in (-.96,1.61,4.08):
    bay.box((x,0,3.49),(.51,.21,.08),'black')
    bay.box((x,0,3.44),(.38,.09,.04),'flare')


def wire(part,points,color,width=.025):
    for a,b in zip(points,points[1:]):
        part.beam(a,b,width,color)


for i in range(9):
    y=rand(-1.3,1.31)
    h=3.46-y*y*.28
    x=rand(2,5.2)
    wire(bay,[(x-.6,y,h+.12),(x,y,h-.05),(x+.19,y+.08,h-.4),
              (x+.21,y+.11,h-rand(.71,1.46)),(x+.5,y+.2,h-1.6)],
         random.choice(['carbon','copper','blood','amber']))
# Round cargo ports, aerials and nose pitot probes.
for s in [-1,1]:
    for x in [-2.44,-1.38,1.08]:
        gear.lathe((x,s*2.08,2.24),[(0,.253,'black'),(s*.1,.248,'green'),(s*.1,.205,'steel'),
                                    (s*.09,.003,'glass')],12,'y')
    gear.beam((-6.18,1.5*s,1.48),(-6.75,1.77*s,1.53),.046,'steel')
    gear.beam((-6.73,1.77*s,1.53),(-7.15,1.77*s,1.55),.024,'rim')
gear.box((-2.66,0,3.78),(.53,.36,.19),'green')
gear.beam((-2.71,0,3.8),(-2.51,0,4.37),.057,'black')
gear.beam((-2.51,0,4.37),(-2.17,.09,4.43),.022,'black')
gear.box((-1.96,0,3.81),(.27,.2,.12),'rim')

hull.build('M-217 • cellule')
bay.build('Soute')
gear.build('Poste de pilotage')


# Deformed swept airfoils, cracked at the port root.
wing = Part()
airfoil=[(-1.6,0),(-1.54,.13),(-1.23,.23),(-.49,.29),(.34,.24),(1.21,.13),(1.72,.075),
         (1.72,-.03),(1.21,-.07),(.34,-.14),(-.49,-.19),(-1.23,-.16),(-1.54,-.098)]
for s, stations in [
    (1,[(.6,3.54),(1.91,3.26),(3.86,2.77),(5.4,2.39),(6,2.3),(7.16,1.58),(8.21,.93),(9.46,.06)]),
    (-1,[(.6,3.54),(1.84,3.05),(2.3,2.59),(3.42,1.68),(3.63,1.28),(4.34,.46),(4.82,.11)])]:
    prev=None
    for j,(d,h) in enumerate(stations):
        row=[]
        last=j==len(stations)-1
        for dx,dz in airfoil:
            y=d+rand(-.3,.33) if last else d
            z=h+dz+rand(-.17,.23) if last else h+dz
            row.append(V((dx*(1.09-.043*d)+d*.106,s*y,z)))
        if prev:
            for i in range(len(row)):
                pts=[prev[i-1],prev[i],row[i],row[i-1]]
                c='green' if i in (0,1,6,7,8) else 'olive'
                if j==4: c='amber' if s<0 else 'carbon'
                if j==3 and i in (2,3) and s>0: c='carbon'
                if s<0 and j==3 and i in (3,4):
                    u0,u1=[1286,1408,1530][i-3:i-1]
                    wing.face(pts[::-1],c,[(u0,1530),(u1,1530),(u1,1286),(u0,1286)])
                else:
                    wing.face(pts if s>0 else pts[::-1],c)
                if i in (2,5,6):
                    wing.beam(prev[i-1],row[i-1],.035,'carbon')
                if i<6 and i>1:
                    wing.beam(row[i-1],row[i],.017,'cavity')
                if last:
                    wing.face([row[i-1],row[i],row[i].lerp(row[i-1],.46)+
                               V((rand(-.07,.06),s*rand(.12,.48),rand(-.1,.24)))],'steel')
        prev=row
# Dangling hydraulic lines under the torn high wing.
for off,c in [(-.09,'copper'),(.04,'black'),(.19,'steel')]:
    wire(wing,[(2.01,-1.62,2.79),(2.19+off,-2.36,2.02),(1.99+off,-2.83,1.43),
               (1.96+off,-2.72,.92),(2.16+off,-2.61,.69+off)],c)
for y in (-2.67,-3.11,-3.82):
    z=(1.68 if y>-3.43 else .5)+(-3.42-y)*-.79
    wing.beam((1.91,y,z),(2.14,y-.16,z-.35),.077,'slate')
wing.build('Voilure bâbord et tribord')

motor=Part()
center=(-.56,5.6,1.12)
motor.lathe(center,[
    (-.76,.006,'black'),(-.76,.82,'black'),(-1.49,.86,'carbon'),(-1.58,.9,'steel'),
    (-1.6,.96,'rim'),(-1.53,1.03,'steel'),(-1.36,1.06,'steel'),(-1.24,1.074,'amber'),
    (-.2,1.12,'green'),(.06,1.12,'carbon'),(.49,1.04,'steel'),(.9,.89,'carbon'),
    (1.28,.76,'copper'),(1.54,.68,'steel'),(1.55,.65,'rim'),(.83,.56,'black'),
    (.78,.29,'black'),(1.82,.012,'slate')],24)
motor.lathe(center,[(-1.38,.006,'steel'),(-1.28,.18,'steel'),(-1.12,.25,'rim'),
                     (-1.06,.27,'amber'),(-.8,.26,'steel')])
for j in range(22):
    a=j*tau/22
    def vane(x,r,da):
        return V(center)+V((x,r*cos(a+da),r*sin(a+da)))
    motor.face([vane(-1.05,.23,0),vane(-.92,.22,.46),
                vane(-.91,.854,.27),vane(-1.18,.847,.015)],'slate' if j%2 else 'steel')
    if j%3==0:
        motor.beam(vane(.02,1.14,0),vane(1.23,.79,.07),.054,'copper')
for y in (5.23,5.95):
    motor.beam((-1.4,y,1.88),(.53,y,2.2),.16,'steel',.25)
motor.build('Turbine')

# Skid debris, detached undercarriage, cables, relief kits.
debris = Part()
for x,y in [(3.3,-4.13),(6.12,2.48)]:
    debris.lathe((x,y,.17),[(-.16,.22,'carbon'),(-.17,.37,'carbon'),(-.11,.48,'black'),
                 (.085,.48,'carbon'),(.16,.4,'black'),(.17,.24,'carbon'),(.2,.216,'steel'),
                 (.14,.14,'rim'),(.14,.08,'cavity'),(.2,.065,'steel'),(.2,.004,'black')],16,'z')
    for j in range(6):
        a=j*tau/6
        debris.box((x+.145*cos(a),y+.145*sin(a),.16),(.028,.028,.034),'black',a)
for side in [-1,1]:
    wire(debris,[(5.21,side*1.35,.52),(5.98,side*1.32,.37),(6.13,side*1.49,.18),
                 (6.32,side*1.59,.07),(6.56,side*1.3,.03),(6.69,side*.73,.03)],'copper')
wire(debris,[(3.29,-4.14,.36),(3.92,-3.75,.41),(4.85,-3.96,.14)],'steel',.096)
wire(debris,[(3.25,-4.05,.33),(3.8,-3.6,.56),(4.53,-3.81,.18)],'copper')
for x,y,z in [(4.68,.64,.76),(5.5,-1.7,.32),(3.03,-.33,.75)]:
    debris.box((x,y,z),(.72,.53,.49),'green')
    debris.box((x,y,z+.23),(.75,.56,.11),'olive')
    for s in (-1,1):
        debris.box((x+.23*s,y,z),(.062,.574,.58),'fabric')
        debris.box((x+.23*s,y-.3,z+.1),(.1,.03,.13),'steel')
for k in range(122):
    a=rand(0,tau)
    r=rand(2.9,8.35)
    x,y=1.04+r*cos(a),r*sin(a)*.95
    if y<-7.5 or (x-7)**2+(y+3.5)**2<1:continue
    w=rand(.08,.81)
    p=V((x,y,.036))
    v=V((cos(3*a),sin(3*a),0))*w
    u=V((-v.y,v.x,0))*rand(.14,.58)
    c=random.choice(['green','steel','olive','carbon','black','amber','copper'])
    debris.face([p,p+v,p+v+u+V((0,0,w*rand(.05,.4))),p+u*.88],c)
    if k%4==0:
        debris.face([p,p+u*.88,p-v*.25+V((0,0,.13))],'steel')
    if k%11==0:
        debris.beam(p,p-v,.067,'slate')
debris.build('Traînée de débris')

# Actual recoverable object, intentionally one independent mesh in the GLB.
rec = Part()
x,y=7,-3.5
rec.box((x,y,.077),(.94,.66,.109),'carbon')
rec.box((x,y,.324),(.78,.52,.408),'rescue',labels=(0,1,2,3,4))
for s in (-1,1):
    rec.box((x+.35*s,y,.335),(.056,.548,.43),'steel')
    rec.box((x+.416*s,y,.17),(.055,.614,.11),'rescue')
    rec.box((x+.35*s,y,.555),(.023,.483,.015),'carbon')
    for m in (-1,1):
        rec.box((x+.35*s,y+.282*m,.411),(.032,.024,.087),'rim')
        rec.box((x+.437*s,y+.279*m,.124),(.045,.044,.058),'rim')
rec.lathe((x+.198,y+.179,.519),[(0,.076,'black'),(.042,.076,'black'),(.067,.064,'rim'),
                                 (.137,.064,'flare'),(.177,.037,'flare'),(.178,.005,'flare')],12,'z')
rec.lathe((x-.228,y+.179,.52),[(0,.042,'steel'),(.065,.04,'black'),(.074,.01,'steel'),
                                (.42,.006,'black')],8,'z')
wire(rec,[(x+.38,y-.11,.28),(x+.552,y-.22,.21),(x+.66,y-.21,.054),(x+.813,y-.13,.035),
          (x+.87,y+.13,.023),(x+.67,y+.19,.03)],'carbon',.033)
recorder=rec.build('Recorder')

# Bake static geometry into one mesh with five material slots for WebGL.
# Preserve individual editable components in the source .blend.
recorder.select_set(False)
bpy.ops.object.duplicate(linked=False)
bpy.context.view_layer.objects.active=bpy.context.selected_objects[0]
bpy.ops.object.join()
aircraft=bpy.context.view_layer.objects.active
aircraft.name='Carlingue'
recorder.select_set(True)

bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB', use_selection=True,
                          export_yup=True,export_image_format='AUTO',export_cameras=False,export_lights=False)
print('Wreck',output.stat().st_size,'bytes')
bpy.data.objects.remove(aircraft,do_unlink=True)

if '--blend' in sys.argv or '--render' in sys.argv:
    scene=bpy.context.scene
    texture.filepath='//Massilia217.jpg'
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.013))
    bpy.context.object.name='Plateau de présentation'
    ground=bpy.data.materials.new('Béton')
    ground.diffuse_color=(.164,.165,.154,1)
    bpy.context.object.data.materials.append(ground)
    sky=bpy.data.worlds.new('Horizon')
    sky.color=(.42,.51,.63)
    scene.world=sky
    bpy.ops.object.light_add(type='SUN', location=(-1,-5,9))
    light=bpy.context.object
    light.data.energy=3
    light.data.color=(1,.79,.55)
    light.data.angle=.11
    light.rotation_euler=V((.5,.7,-.72)).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.camera_add(location=(13,-19,8))
    camera=bpy.context.object
    scene.camera=camera
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1000
    scene.render.resolution_y=635
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    for i,(eye,target,lens) in enumerate([((13,-19,8),(0,.3,1.6),42),
                                         ((-13,15,7),(0,2,1.63),40),((9,-6,2.7),(4,-1.5,1.28),30)]):
        camera.location=V(eye)
        camera.rotation_euler=(V(target)-camera.location).to_track_quat('-Z','Y').to_euler()
        camera.data.lens=lens
        if not i and '--blend' in sys.argv:
            for area in bpy.context.screen.areas:
                if area.type == 'VIEW_3D':
                    view=area.spaces.active
                    view.region_3d.view_perspective='CAMERA'
                    view.shading.color_type='TEXTURE'
                    view.overlay.show_overlays=False
            bpy.context.preferences.filepaths.save_version=0
            bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Epave.blend'),compress=True)
        if '--render' in sys.argv:
            scene.render.filepath=str(root.parent/f'scratch/wreck-preview-{i}.jpg')
            bpy.ops.render.render(write_still=True)
