"""Build the Winter Games arena. Run with Blender 4.5's bpy. No third-party assets.
Use --blend <path> for an editable master. The packed JS is also usable via file://.
Coordinates are metres. Blender X/Y/Z become X/-Z/Y on the WebGL rink.
"""
import bpy, math, sys, random, json, base64, struct
from pathlib import Path
from mathutils import Vector
from math import cos,sin,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
rng=random.Random(2026)
N=144
TAU=pi*2
materials=[]
def mat(label,html,brightness=0):
    m=bpy.data.materials.new(label)
    rgb=[int(html[i:i+2],16) for i in (0,2,4)]
    m.diffuse_color=tuple((u/255.)**2.2 for u in rgb)+(1.,)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    if brightness:
        bs.inputs['Emission Color'].default_value=m.diffuse_color
        bs.inputs['Emission Strength'].default_value=brightness
    materials.append((m,rgb,brightness))
    return len(materials)-1
midnight=mat("Ink",'07132b'); rail=mat("Brushed aluminium",'6685ac')
slate=mat("Risers",'193760'); steel=mat("Truss",'2d5082')
navy=mat("Rail fascia",'0b2151');seat=mat('Seat backs','194377')
ice=mat('Ice blue','b8ebff',1.6);gold=mat('Lantern','ffe699',3);snow=mat('Powder snow','b8dafa')
azure=mat('Track lights','2cc6ff',2);pine=mat('Spruce','095660');jade=mat('Juniper','098585')
teal=mat('Ribbon','156ea0');brass=mat('Brass','da9945');white=mat('Daylight','fffdf3',4)
dark=mat('Roof','081631'); amber=mat('Sodium','ffab58',3)
bins=[]
class Part:
    def __init__(self,label):
        self.label=label;self.v=[];self.f=[];self.m=[]; bins.append(self)
    def face(self,m,*corners):
        self.f.append(tuple(range(len(self.v),len(self.v)+len(corners))))
        self.v.extend(corners);self.m.append(m)
    def band(self,r,z,R,Z,m,n=N):
        for i in range(n):
            a=i*TAU/n;b=(i+1)*TAU/n
            self.face(m,P(r,a,z),P(r,b,z),P(R,b,Z),P(R,a,Z))
    def beam(self,p,q,w,m,k=4):
        x,y=Vector(p),Vector(q);v=(y-x).normalized()
        u=v.orthogonal().normalized()*w;d=v.cross(u)
        pts=[(x+u*cos(i*TAU/k)+d*sin(i*TAU/k)) for i in range(k)]
        for a,b in zip(pts,pts[1:]+pts[:1]): self.face(m,a,b,b+y-x,a+y-x)
    def mesh(self):
        geom=bpy.data.meshes.new(self.label)
        geom.from_pydata(self.v,[],self.f);geom.update()
        ob=bpy.data.objects.new(self.label,geom)
        scene.collection.objects.link(ob)
        for m,_,_ in materials:geom.materials.append(m)
        for p,id in zip(geom.polygons,self.m):p.material_index=id
        return ob
def P(r,a,h):
    return r*cos(a),-r*sin(a),h
track=Part("01   Ice circuit    ·    84 m")
track.band(0.001,-.014,22,-.014,seat)
for r,w,c in [(10.7,.068,ice),(10.88,.026,ice),(13.4,.024,ice),(15.98,.026,ice),(16.1,.068,ice)]:
    track.band(r,0,r+w,0,c)
b=Part("02   Padded boards   ·    LED reveals")
for low,high,r,c in [(0,.1,20.86,azure),(.1,.23,20.88,navy),(.23,1.24,20.94,teal),(1.24,1.29,20.85,ice),(1.29,1.42,20.91,navy),(1.42,1.47,20.87,gold)]:
    b.band(r,low,r,high,c)
b.band(20.87,1.47,22,1.47,steel)
stands=Part("03   Grandstand   ·    dual terraces")
railings=Part("04   Guard rails and aisles")
for deck,(r,z,rows) in enumerate([(22,1.5,10),(30,6.7,9)]):
    for j in range(rows):
        x=r+j*.73; h=z+j*.405
        stands.band(x,h,x+.73,h,slate)
        stands.band(x+.73,h,x+.73,h+.405,midnight if j%2 else navy)
    for k in range(24):
        a=k*TAU/24
        for side in [-1,1]:
            railings.beam(P(r,a+.019*side,z+.35),P(r+rows*.73,a+.017*side,z+rows*.405+.35),.025,rail)
        for j in range(rows):
            x=r+.73*j; h=z+.405*j
            railings.face(gold if j%3==0 else ice,P(x,a-.012,h+.05),P(x,a+.012,h+.05),P(x+.06,a+.012,h+.05),P(x+.06,a-.012,h+.05))
    for offset,width,c in [(0,.16,steel),(.16,.055,gold),(.215,.57,navy),(.785,.05,azure),(.835,.37,slate)]:
        x=r+rows*.73;h=z+rows*.405
        stands.band(x,h+offset,x,h+offset+width,c)
canopy=Part("05   Radial roof and hanging light oculus")
for r,z,R,Z,id in [(36.5,10,37,15,dark),(37,15,19,20,midnight),(19,20,12,19,slate),(12,19,11,18,navy),(11,18,0.05,19,dark)]:
    canopy.band(r,z,R,Z,id)
for j in range(48):
    a=j*TAU/48
    canopy.beam(P(36.4,a,11.36),P(36.4,a,14.8),.18,steel)
    canopy.beam(P(36.4,a,14.8),P(11,a,17.85),.12,steel)
    if j%2==0:
        canopy.beam(P(35,a,14.74),P(21,a,16.44),.045,ice)
        canopy.beam(P(36.4,a,12),P(26,a,16),.118,steel)
for r,z,c,w in [(36,11.6,azure,.08),(34,14,gold,.11),(27,15.3,ice,.15),(26,15.6,azure,.11),(17,17,gold,.08),(11,17.7,white,.11),(10,17.6,gold,.12),(7,17.4,ice,.08)]:
    canopy.band(r,z,r+.24,z+w,c)
lamps=Part("06   Competition floodlights")
for k in range(24):
    a=k*TAU/24
    lamps.beam(P(29,a,13.45),P(29,a,15.5),.1,rail)
    for i in range(-4,5):
        t=a+.017*i
        for j in [0,1]:
            x=28.8-j*.32; z=12.95+j*.45
            lamps.face(white if (k//3)%2 else ice,P(x,t-.0064,z),P(x,t+.0064,z),P(x-.27,t+.0064,z+.35),P(x-.27,t-.0064,z+.35))
decor=Part("07   Fir trees, snow caps, brass stars")
for j in range(12):
    a=j*TAU/12; x,y,_=P(24.7,a,0)
    H=5.3 if j%3==0 else 4.25
    for l in range(5):
        z=2.5+H*(.07+l*.174)
        w=1.28*(1-l*.141)
        for k in range(12):
            a1=k*TAU/12; a2=(k+1)*TAU/12
            def Q(b,r,v):return (x+r*cos(b), y+r*sin(b),v)
            decor.face(jade if k%2 else pine,Q(a1,w,z),Q(a2,w,z),Q(a2,.12,z+.35*H),Q(a1,.12,z+.35*H))
            decor.face(snow,Q(a1,w+.02,z+.02),Q(a2,w+.02,z+.02),Q(a2,.89*w,z+.15+.09*(k%2)),Q(a1,.89*w,z+.13+.07*(k%3)))
    for k in range(10):
        def S(i):
            rr=.45 if i%2==0 else .18;t=TAU*i/10
            return x+rr*cos(t)*sin(a),y+rr*cos(t)*cos(a),2.58+1.1*H+rr*sin(t)
        decor.face(gold,S(k),S(k+1),(x,y,2.58+1.1*H))
# Wayfinding beacons sit just inside the racing line.
pucks=Part('08   Edge markers')
for k in range(56):
    x,y,z=P(10.38,k*TAU/56,0)
    def cap(i,h,r):return x+r*cos(TAU*i/8),y+r*sin(TAU*i/8),h
    for j in range(8):
        pucks.face(navy,cap(j,0,.125),cap(j+1,0,.125),cap(j+1,.081,.084),cap(j,.081,.084))
        pucks.face(ice,cap(j,.081,.084),cap(j+1,.081,.084),(x,y,.095))
# Bake indexed geometry directly from Blender. The rink itself gets a live reflective shader.
V=[];ids={};faces=[];groups=[]
for part in bins:
    mesh=part.mesh().data
    if part==track: continue
    base=len(faces)
    mesh.calc_loop_triangles()
    for f in mesh.loop_triangles:
        for n in f.vertices:
            x,y,z=mesh.vertices[n].co
            key=(round(x*800),round(z*800),round(-y*800),mesh.polygons[f.polygon_index].material_index)
            if key not in ids: ids[key]=len(V);V.append(key)
            faces.append(ids[key])
    groups.append([part.label,base,len(faces)-base])
assert len(V)<65535 and max(max(abs(e) for e in q[:3])for q in V)<32768
pack=lambda data:base64.b64encode(data).decode('ascii')
payload={'materials':[rgb for m,rgb,w in materials],
         'positions':pack(b''.join(struct.pack('<hhhH',*v)for v in V)),
         'index':pack(struct.pack('<%dH'%len(faces),*faces))}
# Dolly on an orbit. Store its actual evaluated transforms in the runtime data.
cam=bpy.data.cameras.new("Aerial crane");ob=bpy.data.objects.new('09   Opening camera',cam);scene.collection.objects.link(ob);scene.camera=ob
scene.render.fps=60;scene.frame_start=1;scene.frame_end=340
cam.sensor_width=36;cam.lens=32;ob.rotation_mode='QUATERNION'
def soft(t):t=min(1,max(0,t));return t*t*(3-2*t)
keys=[]
for f in range(1,341):
    t=(f-1)/60
    a=t*.235;w=soft(t/4.65);pan=1.32*(1-w)-.12*sin(t*1.4)
    r=13.4;H=13.75*(1-w)+.99+.35*sin(t*2.05)*w
    d=15.7*(1-w)+5.4-.48*sin(t*1.42)*w
    x=r*cos(a)-d*sin(pan+a);z=r*sin(a)+d*cos(pan+a)
    target=(r*cos(a),r*sin(a),.73)
    ob.location=(x,-z,H);ob.rotation_quaternion=(Vector((target[0],-target[1],target[2]))-ob.location).to_track_quat('-Z','Y')
    if f%3==1 or f==340:
        ob.keyframe_insert('location',frame=f);ob.keyframe_insert('rotation_quaternion',frame=f)
    keys.append([round(v,5)for v in [a,x,H,z,pan]])
payload['crane']=keys
p=Path(__file__).resolve().parents[1]/'studio'/'vote'/'track'/'bowl.js'
p.write_text('/* Blender export. Regenerate with tools/blender-ice-bowl.py */\nwindow.iceBowl='+json.dumps(payload,separators=(',',':'))+';\n')
sun=bpy.data.lights.new('Moon key','SUN');sun.energy=3;ob=bpy.data.objects.new('10   Moon key',sun);scene.collection.objects.link(ob);ob.rotation_euler=(.42,.25,-.58)
scene.world=bpy.data.worlds.new("Midnight"); scene.world.color=(.035,.055,.18)
scene.frame_set(1)
print('Blender',bpy.app.version_string,len(V),'vertices',len(faces)//3,'triangles',p.stat().st_size,'bytes')
if '--blend' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(sys.argv[sys.argv.index('--blend')+1]).resolve()), compress=True)
