"""Hydravion Cigale et porteur Calanques du détachement de secours.
blender -t 4 -b --factory-startup --python-exit-code 1 -P scripts/blender_evac.py -- --source
"""
import bpy
import sys
import math
import random
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'scripts'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
from blender_parts import Part, ink, black, iron, skin, alloy, yellow, glass, led
from math import sin,cos,tau

rng=random.Random(652)
red='c82e22'
blue='174650'
rescue='ea5722'
orange='ff8e27'
ivory='ebdfc9'
olive='727353'
dark='343a2f'

def polygon(p,points,color,m=0):
    p.add(points,[tuple(range(len(points)))],color,m)

def line(p,points,r,color,m=0):
    for a,b in zip(points,points[1:]+points[:1]):
        p.tube(a,b,r,color,m)

def sweep(p,rings,colour,m=0):
    n=len(rings[0])
    faces=[]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    p.add(sum(rings,[]),faces,colour,m)
    polygon(p,rings[0][::-1],colour,m)
    polygon(p,rings[-1],colour,m)

def hull(part,profile,y,colour,n=18,expo=.82):
    def power(x):
        return math.copysign(abs(x)**expo,x)
    sweep(part,[[(x,y+w*power(cos(i*tau/n)),z+h*power(sin(i*tau/n))) for i in range(n)]
                for x,w,z,h in profile],colour)

def wing(part,stations,tint):
    # Rounded leading edge and thin trailing edge, with independent
    # taper, twist and dihedral stations.
    rings=[]
    for y,x,z,c,h in stations:
        def curve(t):
            u=(cos(t)+1)*.5
            return (x+(u-.5)*c,y,z+h*(.12*sin(t)**2+sin(t)*(.68+.5*u)))
        rings.append([curve(tau*i/18) for i in range(18)])
    sweep(part,rings,tint)

def port(part,corners):
    polygon(part,corners,glass,1)
    line(part,corners,.027,black)
    a,b,c,d=map(Vector,corners)
    polygon(part,[a.lerp(d,.6),b.lerp(c,.6),b.lerp(c,.7),a.lerp(d,.8)],'30596d',1)

def aircraft():
    p=Part('Cigale')
    box=p.box
    tube=p.tube
    profile=[
        (-5.85,.044,2.31,.074),(-5.65,.147,2.31,.183),
        (-4.2,.297,2.24,.343),(-2.2,.559,2.09,.593),
        (-1.38,.71,2,.734),(-.91,.775,1.966,.792),(1.85,.775,1.966,.792),
        (2.12,.738,1.925,.742),(2.86,.628,1.779,.562),
        (3.55,.569,1.816,.451),(3.85,.512,1.838,.413),(4.05,.417,1.868,.354)]
    hull(p,profile,0,ivory,28,.694)
    hull(p,[(2.82,.64,1.81,.59),(3.58,.587,1.847,.482),(3.94,.533,1.871,.43),(4.08,.427,1.88,.367)],0,rescue,24,.73)
    tube((4.04,0,1.89),(4.22,0,1.89),.312,black,1,24)
    tube((4.17,0,1.89),(4.33,0,1.89),.238,alloy,2,20)
    hull(p,[(4.26,.246,1.89,.246),(4.41,.193,1.89,.193),(4.55,.088,1.89,.088),(4.58,.015,1.89,.015)],0,ivory,24)
    # Rudder with swept foot, trim lines and signal paint.
    fin=[(-5.73,2.36),(-4.043,2.34),(-4.22,2.83),(-5.02,4.07),(-5.98,4.18)]
    p.extrusion(*[[(x,y,z) for x,z in fin[::-1]] for y in (-.086,.086)],rescue)
    for s in (-1,1):
        y=s*.093
        polygon(p,[(-5.81,y,2.81),(-4.34,y,2.81),(-4.64,y,3.27),(-5.85,y,3.27)],blue)
        polygon(p,[(-5.89,y,3.45),(-4.69,y,3.45),(-4.8,y,3.61),(-5.9,y,3.61)],ivory)
        tube((-5.38,y,2.35),(-5.64,y,4.12),.018,ink)
        for t in (0,1,2):
            tube((-1.4+t*1.285,.31*s,1.81),(-1.4+t*1.285,.795*s,1.81),.081,alloy)
        # Lacquered lateral stripe, steps, door seals and service ports.
        for (x,w,z,h),(X,W,Z,H) in zip(profile,profile[1:]):
            for offset,thickness,tint in [(-.042,.125,blue),(-.182,.042,rescue)]:
                polygon(p,[(x,s*(w+.006),z+offset),(X,s*(W+.006),Z+offset),
                           (X,s*(W+.006),Z+offset+thickness),(x,s*(w+.006),z+offset+thickness)],tint)
        for x in [-1.08,-.13,.91]:
            y=s*.796
            port(p,[(x,y,2.08),(x+.872,y,2.08),(x+.83,y*.97,2.589),(x+.05,y*.97,2.589)])
            box(x+.14,y*1.027,1.93,.145,.045,.038,alloy)
            tube((x,y,2.04),(x,y*.82,1.391),.011,iron)
        port(p,[(1.883,s*.799,2.094),(2.738,s*.681,2.121),(2.051,s*.747,2.641),(1.891,s*.77,2.589)])
        # Windshield rake and wipers
        port(p,[(2.738,s*.681,2.121),(3.041,s*.013,2.357),(2.092,s*.013,2.786),(2.051,s*.747,2.641)])
        tube((3.004,s*.148,2.324),(2.49,s*.424,2.536),.014,black)
        for x in [3.16,3.28,3.4,3.52]:
            box(x,s*.622,1.811,.063,.052,.23,iron,2)
        tube((3.971,s*.301,1.77),(4.117,s*.31,1.788),.117,ink,2,12)
        tube((3.219,s*.312,1.487),(2.887,s*.428,1.104),.073,iron)
        box(.39,s*.98,1.039,2.752,.354,.058,alloy,2)
        for x in (-.8,.15,1.58):
            tube((x,s*.923,1.009),(x,s*.491,1.328),.031,ink)
        # Wing, slotted flaps, identification tips and navigation lights.
        wing(p,[(s*.11,.572,2.757,2.33,.199),(s*5.25,.592,2.883,1.961,.141),
                (s*6.53,.653,2.921,1.713,.122)],ivory)
        wing(p,[(s*6.532,.653,2.921,1.713,.122),(s*7.02,.704,2.964,1.5,.112),
                (s*7.228,.71,2.97,1.15,.058),(s*7.29,.738,2.974,.52,.025)],rescue)
        tube((.615,s*7.175,2.975),(.615,s*7.312,2.975),.068,red if s>0 else '279b63',3)
        tube((1.28,s*.6,1.318),(1.15,s*4.77,2.873),.058,alloy)
        tube((-.8,s*.576,1.37),(.98,s*4.57,2.804),.044,iron)
        tube((.5,s*2.519,2.104),(.412,s*2.51,2.825),.036,alloy)
        tube((-.413,s*.73,2.694),(-.159,s*6.474,2.905),.028,iron)
        wing(p,[(0,-4.803,2.49,1.512,.086),(s*2.517,-5.072,2.52,.864,.053)],ivory)
        wing(p,[(s*2.515,-5.072,2.52,.864,.053),(s*2.69,-5.087,2.536,.61,.038)],rescue)
        # Twin chine pontoons and cross bracing.
        y=s*1.039
        hull(p,[(-3.48,.064,.03,.084),(-3.19,.176,.04,.176),(-1.79,.311,.064,.237),
                (-.49,.353,.067,.324),(1.985,.351,.104,.333),(3.08,.282,.237,.281),
                (3.649,.178,.389,.166),(3.939,.027,.483,.04)],y,ivory,16,.791)
        tube((-3.003,y+s*.216,.129),(2.047,y+s*.359,.198),.043,blue)
        tube((2.043,y+s*.359,.198),(3.708,y+s*.159,.473),.044,rescue)
        for x in (-.736,1.627):
            tube((x,y,.323),(x,s*.414,1.4),.065,alloy)
            tube((x,y,.323),(x,-s*.511,1.335),.013,iron)
            tube((x,y,.335),(x,0,.335),.053,alloy)
            tube((x+.05,y,.334),(x-.703,s*.481,1.39),.035,iron)
            box(x,y,.345,.406,.167,.094,ink,2)
        for i in range(16):
            box(-1.541+i*.17,y,.394,.033,.404,.027,iron)
        for i in range(12):
            box(-2.885+i*.568,s*(.29+min(1,i*.33)*.39),1.654,.021,.022,.021,alloy)
    tube((-.793,0,2.682),(-1.17,0,3.198),.031,ink)
    tube((-1.17,0,3.198),(-5.52,0,4.147),.009,ink)
    tube((-5.387,0,4.003),(-5.387,0,4.186),.081,red,3)
    plane=p.build()
    rotor=Part('Helice')
    for s in [-1,1]:
        def blade(rad,width,twist):
            return [(twist+a,s*d,s*rad) for a,d in [(-.029,-width),(.029,-width),(.028,width),(-.028,width)]]
        for j,(r,R,w,W,col) in enumerate([(.195,.78,.068,.117,ink),(.78,1.309,.117,.075,black),(1.309,1.438,.075,.061,yellow)]):
            rotor.extrusion(blade(r,w,s*r*.036),blade(R,W,s*R*.036),col)
    prop=rotor.build()
    prop.location=(4.25,0,1.89)
    return plane,prop


def convoy():
    p=Part('Calanques')
    box=p.box
    tube=p.tube
    box(-.07,0,.92,8.48,2.025,.527,dark,2)
    box(-2.39,0,.726,3.682,.81,.404,black,2)
    for axle in (-2.96,-1.47,2.69):
        tube((axle,-1.03,.582),(axle,1.03,.582),.155,iron,2)
        box(axle,0,.561,.48,.637,.427,black,2)
    # Angular cab with engraved radiator slots, corner guards and mirrors.
    for z,Z,end,E,color,m in [(1.168,1.912,4.163,4.034,olive,0),
                            (1.912,2.051,4.034,3.986,rescue,0),
                            (2.051,2.796,3.986,3.594,glass,1),
                            (2.796,2.994,3.61,3.6,dark,0)]:
        def section(z,x):
            return [(a,b,z) for a,b in [(1.118,-1.204),(x-.254,-1.204),(x,-.871),
                                          (x,.871),(x-.254,1.204),(1.118,1.204)]]
        p.extrusion(section(z,end),section(Z,E),color,m)
    box(4.136,0,1.491,.18,1.526,.663,black,2)
    for i in range(-4,5):box(4.239,i*.162,1.488,.073,.054,.612,iron,2)
    for y in [-.91,0,.91]:tube((4.006,y,2.05),(3.611,y,2.823),.055,olive)
    box(4.231,0,.968,.37,2.63,.357,dark,2)
    box(4.395,0,.793,.129,1.767,.177,ink,2)
    tube((2.112,0,3.122),(2.112,0,3.286),.477,black,2,22)
    tube((2.112,0,3.283),(2.112,0,3.342),.514,dark,2,22)
    for y in [-.73,0,.73]:
        box(3.229,y,3.025,.416,.531,.128,iron)
        box(3.432,y,3.049,.074,.369,.13,led,3)
    # Transport cell, flat anti-mine floor, sliding side access.
    box(-1.593,0,1.227,5.096,2.438,.211,alloy,2)
    box(-1.593,0,3.361,5.143,2.542,.143,olive)
    box(-4.072,0,2.263,.132,2.406,2.144,dark)
    box(.897,0,2.263,.132,2.406,2.144,olive)
    box(-1.515,-1.17,2.263,4.954,.16,2.144,olive)
    box(-1.597,-.93,1.61,4.39,.496,.254,iron)
    for i in range(5):
        x=-3.34+i*.854
        box(x,-.989,2.081,.781,.109,.791,ink)
        box(x,-.971,2.631,.435,.194,.251,ink)
        box(x,-.916,1.762,.722,.53,.105,dark)
        box(x,-.786,2.247,.116,.17,.354,'3e4641')
        tube((x-.394,-.661,1.768),(x-.394,-.661,2.028),.036,alloy)
    box(-1.46,0,3.24,3.81,.312,.077,led,3)
    for x,w in [(-3.132,1.784),(-.356,2.481)]:
        box(x,1.157,2.306,w,.152,2.002,olive)
        box(x,1.242,2.191,w,.039,.249,rescue)
        box(x,1.252,2.032,w,.041,.045,ivory)
    for x in [-3.21,-.901,.208]:
        box(x,1.246,2.71,1.052,.096,.61,black)
        box(x,1.303,2.71,.953,.039,.477,glass,1)
        for i in (-1,0,1):
            box(x+i*.287,1.332,2.71,.032,.024,.467,iron)
    for x in [-2.267,-1.587]:
        tube((x,1.282,1.443),(x,1.282,.394),.033,iron)
    for i in range(4):box(-1.921,1.31,1.201-.24*i,.846,.296,.074,alloy,2)
    for x in [-3.931,.773]:
        tube((x,1.284,1.437),(x,1.284,3.266),.039,iron)
    for s in (-1,1):
        for x in (-3.743,-2.14,-.673,.741):
            box(x,1.047*s,3.54,.166,.133,.468,iron)
        for z in [3.418,3.704]:tube((-3.9,1.12*s,z),(.868,1.12*s,z),.053,ink)
        for x in [-2.42,-.668]:
            box(x,s*.48,3.613,1.623,.797,.369,dark)
            for i in (-.43,.43):box(x+i,s*.48,3.613,.086,.847,.399,black)
        box(-4.131,.59*s,2.25,.092,1.162,1.931,olive)
        box(-4.183,.61*s,2.512,.084,.832,.521,glass,1)
        box(-4.186,.592*s,1.799,.089,1.053,.241,rescue)
        box(-4.232,s*.913,1.057,.128,.344,.182,red)
        box(-4.238,s*1.178,1.06,.139,.168,.188,led,3)
        for x in (-3.07,-1.5,2.72):
            box(x,s*1.043,1.226,1.493,.528,.116,ink,2)
        for x in (-3.714,-.777,2.016,3.426):
            box(x,s*1.049,.878,.064,.412,.693,ink,2)
        box(.197,s*1.027,.864,1.638,.42,.576,dark)
        for x in [-.421,.8]:box(x,s*1.25,.863,.059,.067,.626,iron)
        box(2.42,1.209*s,1.599,1.751,.079,.62,dark)
        box(2.44,1.239*s,1.834,1.816,.099,.121,rescue)
        box(1.909,1.301*s,1.883,.291,.051,.056,ink)
        for x in [1.435,1.981,3.341]:
            box(x,1.216*s,2.42,.106,.083,.891,dark)
        tube((3.489,s*1.19,2.056),(3.573,s*1.414,2.38),.044,iron)
        box(3.564,s*1.431,2.449,.191,.132,.376,ink)
        box(3.434,s*1.437,2.449,.069,.151,.323,alloy,1)
        box(4.222,s*1.058,1.421,.301,.411,.343,ink)
        tube((4.36,s*1.051,1.45),(4.442,s*1.051,1.45),.123,led,3,14)
        tube((4.353,s*1.161,1.719),(4.418,s*1.161,1.719),.084,orange,0,10)
        tube((4.372,s*.871,1.882),(4.448,s*1.22,1.471),.037,dark)
        tube((4.447,s*1.22,1.471),(4.411,s*1.225,1.016),.037,dark)
        tube((1.179,s*1.131,2.97),(1.235,s*1.139,4.37),.02,black)
        for i in range(20):
            x=rng.choice([rng.uniform(-3.79,-2.44),rng.uniform(-1.18,.73)])
            box(x,1.246*s,1.411+rng.random()**2*.47,.019+rng.random()*.092,.014,.024,
                rng.choice(['a59e83','464438','4d3e2f']),2)
        for i in range(5):box(1.237,s*1.259,1.366+i*.096,.319,.035,.038,black)
        for i in range(3):box(1.64,s*1.26,.52+i*.269,.792,.319,.094,dark,2)
        tube((2.739,s*.816,2.96),(2.739,s*.816,3.23),.157,iron)
        tube((2.739,s*.816,3.21),(2.739,s*.816,3.372),.132,orange,3)
    return p.build()

def van_door():
    p=Part('Porte')
    p.box(-1.918,1.378,2.289,.846,.109,1.97,dark)
    p.box(-1.917,1.442,2.683,.587,.052,.553,black)
    p.box(-1.917,1.47,2.683,.448,.025,.423,glass,1)
    p.box(-1.918,1.443,2.191,.85,.047,.235,rescue)
    p.box(-1.918,1.443,2.012,.85,.047,.047,ivory)
    p.box(-1.711,1.471,1.765,.181,.113,.052,black)
    return p.build()

def wheel():
    p=Part('Pneu')
    for radius,y,tint in [(.583,.193,'1f2729'),(.48,.214,black),(.359,.223,iron),(.284,.243,olive),(.127,.261,dark)]:
        p.tube((0,-y,0),(0,y,0),radius,tint,2,24)
    for i in range(22):
        a=tau*i/22
        def coord(x,y,z):
            return (x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a))
        p.extrusion(*[[coord(x,y,z) for x,y in [(-.04,-.209),(.067,-.209),(.04,.209),(-.067,.209)]]
                      for z in (.561,.601)],'2e3130',2)
    for i in range(8):
        x=.211*cos(tau*i/8);z=.211*sin(tau*i/8)
        p.tube((x,-.253,z),(x,.253,z),.029,alloy,2,6)
    return p.build()

plane,prop=aircraft()
truck=convoy()
door=van_door()
hub=wheel()

target=root/'src/art/evac.glb'
bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_texcoords=False,export_vertex_color='ACTIVE')
print('GLB',target.stat().st_size)
if '--source' in sys.argv:
    plane.location.y=3.721
    prop.location.y=3.721
    plane.location.x=-3.6
    prop.location.x+=plane.location.x
    plane.location.z=.344
    prop.location.z+=plane.location.z
    truck.location=(3.47,-2.843,0)
    door.location=(4.408,-2.843,0)
    for i,x in enumerate((-2.96,-1.47,2.69)):
        for y in (-1.048,1.048):
            if i==0 and y<0:w=hub
            else:
                w=hub.copy()
                bpy.context.collection.objects.link(w)
            w.location=truck.location+Vector((x,y,.601))
    for position,power,size in [((2,-5,9),2200,13),((-7,5,6),900,8),((11,-4,2),450,5)]:
        bpy.ops.object.light_add(type='AREA',location=position)
        light=bpy.context.object
        light.data.energy=power
        light.data.shape='DISK'
        light.data.size=size
        light.rotation_euler=(Vector((0,0,1))-light.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,0))
    mat=bpy.data.materials.new('Sol du studio')
    mat.diffuse_color=(.03,.045,.053,1)
    bpy.context.object.data.materials.append(mat)
    bpy.ops.object.camera_add(location=(21,-25,11))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(Vector((.274,0,1.512))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.lens=48
    scene.world=bpy.data.worlds.new('Atelier')
    scene.world.color=(.15,.18,.23)
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=False
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(root.parent/'Massilia-Evacuation.jpg')
    bpy.ops.wm.save_as_mainfile(filepath=str(root.parent/'Massilia-Evacuation.blend'),compress=True)
    bpy.ops.render.render(write_still=True)
