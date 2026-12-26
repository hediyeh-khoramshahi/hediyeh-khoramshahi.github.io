import json, math, zipfile, re, collections
from pathlib import Path
from xml.etree import ElementTree as ET
from pyproj import Transformer
import sys
P=Path(sys.argv[1]).resolve()
OUT=Path(__file__).resolve().parents[1]/'dist'
tr=Transformer.from_crs(4326,25832,always_xy=True)
a=tr.transform(9.1589821,48.7692399); b=tr.transform(9.1680331,48.7720507)
length=math.dist(a,b); ux=(b[0]-a[0])/length;uy=(b[1]-a[1])/length
origin=((a[0]+b[0])/2,(a[1]+b[1])/2); limits=(-length/2-35,length/2+35,-182,177)
def local(x,y):
 dx,dy=x-origin[0],y-origin[1]
 return (dx*ux+dy*uy,dx*uy-dy*ux)
def xy(lon,lat):return local(*tr.transform(lon,lat))
def r(v):return round(v,2)
def pt(p):return [r(x) for x in p]
def inside(p,margin=0):return limits[0]-margin<=p[0]<=limits[1]+margin and limits[2]-margin<=p[1]<=limits[3]+margin
def box_intersects(ps):return ps and min(x[0] for x in ps)<=limits[1] and max(x[0] for x in ps)>=limits[0] and min(x[1] for x in ps)<=limits[3] and max(x[1] for x in ps)>=limits[2]
def mean(ps):return (sum(x[0] for x in ps)/len(ps),sum(x[1] for x in ps)/len(ps))
def strip(ps):return ps[:-1] if ps and ps[0]==ps[-1] else ps
# line clipping, avoiding drawing outside region
def clip_seg(p,q):
 x0,x1,y0,y1=limits; dx=q[0]-p[0];dy=q[1]-p[1];t0,t1=0,1
 for v,w in [(-dx,p[0]-x0),(dx,x1-p[0]),(-dy,p[1]-y0),(dy,y1-p[1])]:
  if abs(v)<1e-10:
   if w<0:return None
  else:
   k=w/v
   if v<0:t0=max(t0,k)
   else:t1=min(t1,k)
   if t0>t1:return None
 return [(p[0]+t0*dx,p[1]+t0*dy),(p[0]+t1*dx,p[1]+t1*dy)]
def clip_line(ps):
 chunks=[]
 for p,q in zip(ps,ps[1:]):
  c=clip_seg(p,q)
  if not c:continue
  if chunks and math.dist(chunks[-1][-1],c[0])<.001:chunks[-1].append(c[1])
  else:chunks.append(c)
 return [[pt(p) for p in ch] for ch in chunks if len(ch)>1]
data=json.load(open(P/'osm-full.json'))
roads=[];trees=[];greens=[];osm_footprints=[]
def width(t):
 try: return min(22,max(1.0,float(t.get('width',''))))
 except: return {'primary':13,'secondary':12,'tertiary':9,'residential':8.5,'living_street':6,'service':3.5,'footway':1.4,'path':1.2,'cycleway':1.8,'pedestrian':5,'steps':1.8,'unclassified':7}.get(t.get('highway'),4.5)
for e in data['elements']:
 t=e.get('tags',{})
 if e['type']=='node' and t.get('natural')=='tree':
  q=xy(e['lon'],e['lat'])
  if inside(q):
   try: h=float(t.get('height',8))
   except:h=8
   try: d=float(t.get('diameter_crown',5))
   except:d=5
   trees.append({'p':pt(q),'h':r(min(22,max(2,h))),'r':r(min(8,max(1,d/2))),'estimatedHeight':'height' not in t})
 elif e['type']=='way' and 'geometry' in e:
  ps=[xy(p['lon'],p['lat']) for p in e['geometry']]
  if 'highway' in t:
   chunks=clip_line(ps)
   for ch in chunks:
    roads.append({'p':ch,'name':t.get('name',''),'kind':t['highway'],'w':r(width(t)),'widthTagged':'width' in t,'oneway':t.get('oneway')=='yes','id':e['id']})
  elif ('leisure' in t or 'landuse' in t) and len(ps)>3 and box_intersects(ps) and inside(mean(ps),12):
   greens.append({'name':t.get('name',''),'p':[pt(p) for p in strip(ps)]})
  elif 'building' in t and len(ps)>3 and box_intersects(ps) and inside(mean(ps)):
   osm_footprints.append({'id':e['id'],'p':[pt(p) for p in strip(ps)]})
# Compute filter junction location from OSM shared nodes; official report identifies the four street names.
roadpoints={}
for e in data['elements']:
 if e.get('tags',{}).get('name')=='Augustenstraße' and 'highway' in e['tags']:
  roadpoints.update({n:xy(p['lon'],p['lat']) for n,p in zip(e['nodes'],e['geometry'])})
names=['Reuchlinstraße','Hasenbergstraße','Senefelderstraße','Hermannstraße']
filters=[]
for name in names:
 coords={}
 for e in data['elements']:
  if e.get('tags',{}).get('name')==name:
   for n in set(e.get('nodes',[]))&roadpoints.keys():coords[n]=roadpoints[n]
 filters.append({'name':name,'p':pt(mean(list(coords.values())))})
# corridor representation: sorted OSM centerline sample vertices. Not a parking survey.
center=[pt(p) for p in sorted(roadpoints.values(),key=lambda x:x[0]) if -length/2-1<=p[0]<=length/2+1]
# Include WGS84 center and north transform for geographic orientation.
street={'source':'© OpenStreetMap contributors, ODbL 1.0','timestamp':data['osm3s']['timestamp_osm_base'],'originUtm':pt(origin),'north':pt((uy,-ux)),'east':pt((ux,uy)),'epsg':25832,'bounds':[r(v) for v in limits],'corridorLength':r(length),'roads':roads,'treeFeatures':trees,'greens':greens,'filters':filters,'centerline':center,'centerWgs84':[48.7706453,9.1635076]}
(OUT/'streets-data.js').write_text('window.STREET_DATA='+json.dumps(street,separators=(',',':'),ensure_ascii=False)+';\n')
# CityGML. Crop using building roof/ground feature centroid; retain LoD2 geometry, with elevation shifted independently per building to flat base.
g='http://www.opengis.net/gml'; bns='http://www.opengis.net/citygml/building/1.0'; core='http://www.opengis.net/citygml/1.0'
tag=lambda n,s:f'{{{n}}}{s}'
surftypes={'GroundSurface':0,'WallSurface':1,'RoofSurface':2,'ClosureSurface':1,'OuterCeilingSurface':2,'OuterFloorSurface':0}
buildings=[]; seen=set(); surfaces_count=collections.Counter()
for fpath in sorted(P.glob('LoD2_32_511_*.zip')):
 with zipfile.ZipFile(fpath) as z:
  assert z.testzip() is None
  for fname in z.namelist():
   if not fname.endswith('.gml') or not re.search(r'_(5401|5402)_1_BW',fname):continue
   print('parsing',fname,flush=True)
   with z.open(fname) as f:
    for event,e in ET.iterparse(f,events=('end',)):
     if e.tag!=tag(core,'cityObjectMember'):continue
     bb=next(iter(e),None)
     if bb is None or bb.tag not in [tag(bns,'Building'),tag(bns,'BuildingPart')]:e.clear();continue
     bid=bb.get(tag(g,'id'),'')
     if not bid or bid in seen:e.clear();continue
     # fast envelope check from first polygon points, then fully parse surfaces
     first=bb.find('.//'+tag(g,'Polygon')+'//'+tag(g,'posList'))
     if first is None or not first.text:e.clear();continue
     v=list(map(float,first.text.split()));p0=local(v[0],v[1])
     if not inside(p0,110):e.clear();continue
     raw=[]; allxy=[]; groundz=[]
     for s in bb.iter():
      ty=surftypes.get(s.tag.rsplit('}',1)[-1])
      if ty is None:continue
      for polygon in s.iter(tag(g,'Polygon')):
       # Exterior ring; skip rare interior holes for lightweight display.
       txt=polygon.find('./'+tag(g,'exterior')+'//'+tag(g,'posList'))
       if txt is None or not txt.text:continue
       v=list(map(float,txt.text.split()))
       if len(v)%3 or len(v)<9:continue
       vv=strip([tuple(v[i:i+3]) for i in range(0,len(v),3)])
       if len(vv)<3:continue
       p3=[(*local(x,y),z) for x,y,z in vv]
       allxy+=p3
       if ty==0:groundz.extend(p[2] for p in p3)
       raw.append((ty,p3))
     if not raw or not allxy or not inside(mean(allxy)):e.clear();continue
     base=min(groundz or [p[2] for p in allxy]);height=max(p[2] for p in allxy)-base
     if height<.15 or height>130:e.clear();continue
     seen.add(bid)
     ground=[];faces=[]
     for ty,p3 in raw:
      local3=[[r(p[0]),r(p[1]),r(p[2]-base)] for p in p3]
      surfaces_count[ty]+=1
      if ty==0:ground.append(local3)
      else:faces.append([ty,local3])
     if not faces:e.clear();continue
     cen=mean(allxy)
     buildings.append({'id':bid,'center':pt(cen),'height':r(height),'elev':r(base),'ground':ground,'faces':faces})
     e.clear()
print('buildings',len(buildings),'surfaces',surfaces_count,'roads',len(roads),'trees',len(trees),'length',r(length),flush=True)
(OUT/'buildings-data.js').write_text('window.BUILDING_DATA='+json.dumps({'source':'© Landesamt für Geoinformation und Landentwicklung Baden-Württemberg (LGL), Datenlizenz Deutschland – Namensnennung 2.0','extracted':'2026-12-25','modelExtract':'2026-02-04 to 2026-02-06','footprintDate':'2025-04-01','tiles':['LoD2_32_511_5400_2_bw','LoD2_32_511_5402_2_bw'],'buildings':buildings,'surfaceCount':sum(surfaces_count.values()),'coordinateSystem':'ETRS89 / UTM 32N; elevations DHHN2016. Relative height shown over flattened ground.'},separators=(',',':'),ensure_ascii=False)+';\n')
