"use strict";
// Neckar Nexus Urban Twin — supplementary prototype (2026) by Hediyeh Khoramshahi.
// Renderer adapted from the Augustenstraße Urban Twin; data: LGL LoD2 (DL-DE BY 2.0) and OpenStreetMap (ODbL).
const $=id=>document.getElementById(id);
const GEO=window.STREET_DATA,LOD=window.BUILDING_DATA;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=v=>Math.round(v);
const CATS=[
 {k:"food",t:"Food and drink",c:"#c8553d"},
 {k:"community",t:"Community and culture",c:"#6d5a96"},
 {k:"education",t:"Education and childcare",c:"#2f4a3a"},
 {k:"play",t:"Play and sport",c:"#5a8f4e"},
 {k:"shop",t:"Shops",c:"#7d8693"},
 {k:"transit",t:"Public transport stops",c:"#3f6ea6"}];
const CAT=Object.fromEntries(CATS.map(c=>[c.k,c]));
// Phase content transcribed from the studio boards (Neckar Nexus, 2025).
const PHASES=[null,
 {n:"Phase I",d:"2–3 years",obj:["Identify key locations","Observe community behaviour","Gather local insights","Understand shared needs"],ms:["Identify locations","Recognise community needs","Map existing events"],act:"Mapping hotspots · observing public life · strollology · dot voting and human spectrogram · storytelling and interviews · desktop research · site and event visits",
  cats:["food","shop","transit"],green:false,look:"Everyday places where people already spend time and pass by: the kinds of hotspots this phase sets out to map and observe."},
 {n:"Phase II",d:"5 years",obj:["Encourage social connections","Promote cultural exchange","Activate public spaces","Foster inclusive engagement"],ms:["Create means of attraction","Raise nature awareness","Build an intercultural network","Explore funding options"],act:"Online platform · World Café and strategic questioning · skill-sharing groups · Neckar Urban Lab · testing locations · Photo Voice · food festival · music sharing · cultural celebrations · funding plans",
  cats:["community","play"],green:true,look:"Public open spaces and community places close to the river: the kinds of settings where this phase tests locations, events and an intercultural network."},
 {n:"Phase III",d:"5+ years",obj:["Support long-term initiatives","Build community ownership","Maintain communication","Deepen nature connection"],ms:["Provide safe spaces","Maintain communication","Foster nature connectedness"],act:"Multi-seasonal events · pool building restoration · outdoor park · help centre · multicultural journal · mediator app · community garden · nature activities · kids urban daycare",
  cats:["community","education","play"],green:true,look:"Green spaces, community places and childcare near the river: the kinds of settings for a community garden, an outdoor park, a help centre and a kids urban daycare."}];
const LAYERS=[["Spatial","Riverbank programming: accessible meeting points, shaded gathering, bilingual signage",["Continuous riverbank promenade","Three meeting nodes: cultural, everyday, quiet","Universal-design crossings between bank and neighbourhood"]],
 ["Programmatic","Cultural and language infrastructure: events, partnerships, everyday encounters",["Bilingual cultural events programme","Partnership with Arab community organisations","Regular intercultural markets and workshops"]],
 ["Governance","A cross-office arrangement anchored in existing democratic vehicles",["Bezirksbeirat as the primary entry point","Coordination through the Integrationsausschuss","A funded community partner role"]]];
const ACTORS=[["Public",["Stuttgart municipality","Bad Cannstatt municipality"]],["Private and civic",["Social and youth services","Community and cultural groups","Local businesses and sponsors","Environmental and recreation stakeholders"]]];
function readStore(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function writeStore(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let state={band:300,cats:Object.fromEntries(CATS.map(c=>[c.k,true])),phase:0};
const places=GEO.places, totalByCat=Object.fromEntries(CATS.map(c=>[c.k,places.filter(p=>p.cat===c.k).length]));
const fmt=n=>n.toLocaleString("en-GB");

// ---------- UI
$("catList").innerHTML=CATS.map(c=>'<label class="cat-item"><input type="checkbox" data-cat="'+c.k+'" checked><i style="background:'+c.c+'"></i><b>'+c.t+'</b><small id="cnt_'+c.k+'"></small></label>').join("");
document.querySelectorAll("[data-cat]").forEach(i=>i.onchange=()=>{state.cats[i.dataset.cat]=i.checked;renderUI()});
$("band").oninput=()=>{state.band=Number($("band").value);renderUI()};
document.querySelectorAll("#phasePick button").forEach(b=>b.onclick=()=>{setPhase(Number(b.dataset.phase))});
function setPhase(p){state.phase=p;document.querySelectorAll("#phasePick button").forEach(b=>b.classList.toggle("selected",Number(b.dataset.phase)===p));$("mapDetail").hidden=true;renderUI()}
$("reset").onclick=()=>{state={band:300,cats:Object.fromEntries(CATS.map(c=>[c.k,true])),phase:0};$("band").value=300;document.querySelectorAll("[data-cat]").forEach(i=>i.checked=true);setPhase(0)};
$("nBuildings").textContent=fmt(LOD.buildings.length);$("nTrees").textContent=fmt(GEO.treeFeatures.length);$("nCross").textContent=GEO.crossings.length;
$("osmStamp").textContent=GEO.timestamp.slice(0,10);
function within(p){return p.d<=state.band}
function renderUI(){
 const b=state.band;$("bandVal").textContent=b+" m";$("bandNote").textContent="within "+b+" m of the river edge";
 const ph=PHASES[state.phase];$("modelPhase").textContent=ph?ph.n+" · "+ph.d:"River access · "+b+" m";
 CATS.forEach(c=>{$("cnt_"+c.k).textContent=places.filter(p=>p.cat===c.k&&within(p)).length+" / "+totalByCat[c.k]});
 const act=places.filter(p=>state.cats[p.cat]),inB=act.filter(within);
 $("mPlaces").textContent=inB.length;$("mPlacesSub").textContent=act.length?round(inB.length/act.length*100)+"% of "+act.length+" selected places":"no category selected";
 const ce=places.filter(p=>(p.cat==="community"||p.cat==="education")&&within(p)).length,ceT=totalByCat.community+totalByCat.education;
 $("mCommunity").textContent=ce;$("mCommunitySub").textContent="of "+ceT+" mapped in the model";
 const st=GEO.bandStats[String(b)];$("mGreen").innerHTML=round(st.greenM2/st.landM2*100)+"<em>%</em>";$("mGreenSub").textContent=fmt(round(st.greenM2/100)/100)+" ha of "+fmt(round(st.landM2/1000)/10)+" ha land";
 const bb=LOD.buildings.filter(x=>x.d<=b).length;$("mBuildings").textContent=fmt(bb);$("mBuildingsSub").textContent=round(bb/LOD.buildings.length*100)+"% of "+fmt(LOD.buildings.length);
 if(!ph){
  $("insightLabel").textContent="READING THE RIVERFRONT";$("insightTitle").textContent="Places by distance";
  $("insightText").textContent="Mapped everyday places within "+b+" m of the Neckar, by kind. Move the band to see how quickly the river becomes part of everyday life, or not.";
  $("catBars").innerHTML=CATS.map(c=>bar(c,places.filter(p=>p.cat===c.k&&within(p)).length,totalByCat[c.k])).join("");
  $("phaseListLabel").textContent="RIVER CROSSINGS IN VIEW";
  $("phaseList").innerHTML=GEO.crossings.map(x=>'<div class="takeaway"><i class="cross">⇋</i><div><b>'+(x.name==="Road bridge"||x.name==="Footbridge"?x.name+" (unnamed in OSM)":x.name)+'</b>'+(/foot|path|cycle/.test(x.kind)?"Walking and cycling":"Road with footways")+'</div></div>').join("");
 }else{
  $("insightLabel").textContent=ph.n.toUpperCase()+" · "+ph.d.toUpperCase();$("insightTitle").textContent=ph.obj[0];
  $("insightText").textContent=ph.look+(ph.green?" Green spaces are outlined on the map.":"");
  $("catBars").innerHTML=ph.cats.map(k=>bar(CAT[k],places.filter(p=>p.cat===k&&within(p)).length,totalByCat[k])).join("");
  $("phaseListLabel").textContent="MILESTONES";
  $("phaseList").innerHTML=ph.ms.map((m,i)=>'<div class="takeaway"><i>'+(i+1)+'</i><div><b>'+m+'</b></div></div>').join("")+'<p class="small muted">Studio plan, Neckar Nexus 2025. The plan does not fix exact sites; highlights show kinds of real places within '+b+' m.</p>';
 }
 draw();
}
function bar(c,n,t){const pct=t?round(n/t*100):0;return '<div class="score-row"><div><span><i class="dot" style="background:'+c.c+';margin-right:6px"></i>'+c.t+'</span><b>'+n+' / '+t+'</b></div><div class="bar"><i style="width:'+pct+'%;background:'+c.c+'"></i></div></div>'}
function navigate(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".tab").forEach(t=>{t.classList.toggle("active",t.dataset.tab===id);t.setAttribute("aria-selected",t.dataset.tab===id)});if(id==="lab")requestAnimationFrame(resize);window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>navigate(b.dataset.tab));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>navigate(b.dataset.go));
document.querySelector(".brand").onclick=e=>{e.preventDefault();navigate("lab")};
// strategy and governance tabs
$("layers").innerHTML=LAYERS.map(l=>'<div class="layer"><b>'+l[0]+'</b><p>'+l[1]+'</p><ul>'+l[2].map(x=>'<li>'+x+'</li>').join("")+'</ul></div>').join("");
$("phaseGrid").innerHTML=PHASES.slice(1).map((p,i)=>'<article class="card phase-card"><div class="phase-head"><h3>'+p.n+'</h3><span class="dur">'+p.d+'</span></div><p class="section-label">OBJECTIVES</p><ul>'+p.obj.map(x=>'<li>'+x+'</li>').join("")+'</ul><p class="section-label">MILESTONES</p><div class="chips">'+p.ms.map(x=>'<span>'+x+'</span>').join("")+'</div><p class="section-label">KEY ACTIONS</p><p class="actions">'+p.act+'</p><button class="secondary full show" data-show="'+(i+1)+'">Show on the river model</button></article>').join("");
document.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{setPhase(Number(b.dataset.show));navigate("lab")});
$("actorGroups").innerHTML=ACTORS.map(g=>'<div class="actor-group"><b>'+g[0]+'</b><div>'+g[1].map(a=>'<span>'+a+'</span>').join("")+'</div></div>').join("");
$("methods").innerHTML=PHASES.slice(1).map(p=>'<div><b>'+p.n+' · '+p.d+'</b><span>'+p.act+'</span></div>').join("");
let comments=readStore("neckar-twin-feedback-v1",[]);if(!Array.isArray(comments))comments=[];
function renderFeedback(){const w=$("feedbackList");w.replaceChildren();if(!comments.length){const p=document.createElement("p");p.className="muted small";p.textContent="No notes saved yet.";w.append(p)}comments.forEach((c,i)=>{const a=document.createElement("article");a.className="comment";const h=document.createElement("div");h.className="comment-head";const b=document.createElement("b");b.textContent=c.role;const rm=document.createElement("button");rm.textContent="Remove";rm.onclick=()=>{comments.splice(i,1);writeStore("neckar-twin-feedback-v1",comments);renderFeedback()};h.append(b,rm);const p=document.createElement("p");p.textContent=c.text;const s=document.createElement("small");s.textContent=new Date(c.date).toLocaleDateString();a.append(h,p,s);w.append(a)})}
$("feedbackForm").onsubmit=e=>{e.preventDefault();const t=$("comment").value.trim();if(!t)return;comments.unshift({role:$("role").value,text:t,date:new Date().toISOString()});writeStore("neckar-twin-feedback-v1",comments);$("comment").value="";renderFeedback()};renderFeedback();
function exportView(){const b=state.band,st=GEO.bandStats[String(b)];const data={project:"Neckar Nexus Urban Twin (supplementary prototype, 2026)",bandMetres:b,phase:state.phase?PHASES[state.phase].n:"none",placesWithinBand:Object.fromEntries(CATS.map(c=>[c.k,places.filter(p=>p.cat===c.k&&p.d<=b).length])),placesTotal:totalByCat,buildingsWithinBand:LOD.buildings.filter(x=>x.d<=b).length,buildingsTotal:LOD.buildings.length,greenShareOfLandPct:round(st.greenM2/st.landM2*100),riverCrossings:GEO.crossings.map(c=>c.name),
 sources:"LoD2 © LGL Baden-Württemberg (DL-DE BY 2.0), tiles "+LOD.tiles.join(", ")+"; © OpenStreetMap contributors (ODbL 1.0), snapshot "+GEO.timestamp+"; strategy and phases from the Neckar Nexus studio boards (M.Sc. IUSD, University of Stuttgart, 2025)",
 assumptions:"Straight-line distance from place or building centre to the mapped Neckar water area; bands over land only; flat terrain; OSM places are not a census; not a walking-network or social model. Supplementary prototype added in 2026, not part of the studio submission."};
 const a=document.createElement("a");const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=u;a.download="neckar-twin-view.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("exportTop").onclick=$("downloadEvidence").onclick=exportView;
// live conditions (model estimates)
(async function(){const [lat,lon]=GEO.centerWgs84;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),12000);try{const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&current=temperature_2m,wind_speed_10m,cloud_cover&models=icon_seamless&timezone=Europe%2FBerlin",{signal:ac.signal,cache:"no-store"});if(!r.ok)throw Error(r.status);const j=await r.json(),c=j.current;$("temperature").textContent=round(c.temperature_2m*10)/10+" °C";$("wind").textContent=round(c.wind_speed_10m)+" km/h";$("cloud").textContent=round(c.cloud_cover)+" %";$("weatherStatus").textContent="API ACTIVE";$("weatherTime").innerHTML="Model valid time "+String(c.time).replace("T"," ")+" · grid estimate, not a street sensor · <a href=\"https://open-meteo.com/\" target=\"_blank\" rel=\"noopener\">Open-Meteo</a> (DWD ICON)"}catch(e){$("weatherStatus").textContent="UNAVAILABLE";$("weatherTime").innerHTML="The weather service could not be reached. No values are shown rather than old ones · <a href=\"https://open-meteo.com/\" target=\"_blank\" rel=\"noopener\">Open-Meteo</a>"}finally{clearTimeout(t)}})();

// ---------- renderer (orthographic, painter's algorithm), adapted from the Augustenstraße twin
const canvas=$("city"),ctx=canvas.getContext("2d");
const YAW0=Math.atan2(-GEO.north[0],-GEO.north[1]);
let W=0,H=0,dpr=1,yaw=YAW0-.35,elev=.86,zoom=1,faces=[],sprites=[],hits=[],buildingHits=[],projectionScale=1,drag=null,mode="3d",panMode=false,panX=0,panY=0,framePending=false;
const [xmin,xmax,ymin,ymax]=GEO.bounds,extentX=xmax-xmin,extentY=ymax-ymin;
const roadPalette={trunk:"#a29f95",primary:"#a8aba2",secondary:"#adb1a6",tertiary:"#b3b8ad",residential:"#bec4b8",living_street:"#c6ccbf",service:"#cdd1c6",footway:"#d9dcd0",path:"#d9dcd0",cycleway:"#c9d6c9",steps:"#cfd4c8",pedestrian:"#d2d6c8",track:"#d4d2c4"};
function proj(x,y,z=0){const u=x*Math.cos(yaw)-y*Math.sin(yaw),v=x*Math.sin(yaw)+y*Math.cos(yaw);return [W/2+panX+u*projectionScale,H*.52+panY+(v*Math.sin(elev)-z*Math.cos(elev))*projectionScale,v*Math.cos(elev)+z*Math.sin(elev)]}
function path(pts){ctx.beginPath();pts.forEach((p,i)=>{const q=proj(p[0],p[1],p[2]||0);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])})}
function shape(pts,fill,stroke=null,w=.6){if(pts.length<3)return;path(pts);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function line(pts,color,w=1,dash=[]){if(pts.length<2)return;path(pts);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.lineJoin="round";ctx.lineCap="round";ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function addFace(pts,color,stroke,building){const q=pts.map(p=>proj(...p));faces.push({q,color,stroke,building,depth:q.reduce((a,p)=>a+p[2],0)/q.length})}
function box(x,y,z,w,d,h,c){const a=[x,y,z],b=[x+w,y,z],cc=[x+w,y+d,z],f=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],C=[x+w,y+d,z+h],F=[x,y+d,z+h];addFace([a,b,B,A],c[1]);addFace([b,cc,C,B],c[2]);addFace([cc,f,F,C],c[1]);addFace([f,a,A,F],c[2]);addFace([A,B,C,F],c[0])}
function colorBuilding(pts,roof,idx,near){const a=pts[0],b=pts[1],c=pts[2];const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],l=Math.hypot(nx,ny,nz)||1;const dir=(nx*.4+ny*.6+nz*.7)/l;const shade=roof?clamp(.8+.13*Math.abs(dir),.8,.98):clamp(.92+.09*dir,.78,1.02);const base=roof?(near?[[188,156,122],[181,160,138],[170,158,140],[196,170,140],[184,150,124]]:[[170,168,160],[164,166,158],[158,162,156],[176,172,162],[166,162,154]])[idx%5]:(near?[[236,224,204],[230,220,203],[224,218,204],[238,222,200],[231,214,197]]:[[226,224,216],[220,220,212],[214,218,210],[228,224,214],[222,218,210]])[idx%5];return "rgb("+base.map(v=>round(v*shade)).join(",")+")"}
function tree(x,y,h,r,i){if(mode==="3d")box(x-.15,y-.15,.1,.3,.3,h*.75,["#6d795e","#857257","#74664f"]);const cols=["#789764","#68935e","#78a26b","#608c58","#82a96f"];const q=proj(x,y,h),s=projectionScale;sprites.push({depth:q[2]+.5,draw(){ctx.fillStyle=cols[i%5];ctx.beginPath();ctx.ellipse(q[0],q[1],Math.max(1.2,r*s),Math.max(1,r*s*.75),0,0,Math.PI*2);ctx.fill()}})}
function calcSun(){const value=$("sunDate").value||"2026-06-21",hr=Number($("sunTime").value),parts=value.split("-").map(Number);const d=new Date(Date.UTC(parts[0],parts[1]-1,parts[2],12));const start=new Date(Date.UTC(parts[0],0,1));const n=(d-start)/86400000+1;const tz=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",timeZoneName:"shortOffset",hour:"2-digit"}).formatToParts(d).find(p=>p.type==="timeZoneName")?.value.replace("GMT",""))||1;const g=2*Math.PI/365*(n-1+(hr-12)/24);const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));const dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);const lat=GEO.centerWgs84[0]*Math.PI/180,lon=GEO.centerWgs84[1];const ha=(hr*60+eq+4*lon-60*tz)/4*Math.PI/180-Math.PI;const alt=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha));const east=-Math.cos(dec)*Math.sin(ha),north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(ha);const norm=Math.hypot(east,north)||1,dist=Math.min(25,1/Math.max(.04,Math.tan(alt)));return {alt,dx:-(east*GEO.east[0]+north*GEO.north[0])/norm*dist,dy:-(east*GEO.east[1]+north*GEO.north[1])/norm*dist}}
function hull(pts){const s=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const p of s){while(lo.length>=2&&cr(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p)}for(const p of s.reverse()){while(up.length>=2&&cr(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
function insidePoly(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function textAt(q,text,o={}){ctx.textAlign=o.align||"center";ctx.textBaseline="middle";ctx.font=(o.bold?"650 ":"500 ")+(o.size||11)+"px Archivo,system-ui,sans-serif";ctx.lineWidth=3;ctx.strokeStyle=o.stroke||"#f3efe6e6";ctx.strokeText(text,q[0],q[1]);ctx.fillStyle=o.color||"#2f4a3a";ctx.fillText(text,q[0],q[1])}
const riverCentre=(()=>{let best=null,a=0;GEO.water.forEach(r=>{let s=0,cx=0,cy=0;for(let i=0,j=r.length-1;i<r.length;j=i++){const f=r[j][0]*r[i][1]-r[i][0]*r[j][1];s+=f;cx+=(r[j][0]+r[i][0])*f;cy+=(r[j][1]+r[i][1])*f}s/=2;if(Math.abs(s)>a){a=Math.abs(s);best=[cx/(6*s),cy/(6*s)]}});return best||[0,0]})();
function draw(){
 if(!W||!H)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const gr=ctx.createLinearGradient(0,0,W,H);gr.addColorStop(0,"#efece3");gr.addColorStop(1,"#e1ddd0");ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);
 const ex=extentX*Math.abs(Math.cos(yaw))+extentY*Math.abs(Math.sin(yaw)),ey=(extentX*Math.abs(Math.sin(yaw))+extentY*Math.abs(Math.cos(yaw)))*Math.sin(elev)+40*Math.cos(elev);
 projectionScale=Math.min((W-30)/ex,(H-70)/ey)*zoom;faces=[];sprites=[];hits=[];buildingHits=[];
 shape([[xmin,ymin],[xmax,ymin],[xmax,ymax],[xmin,ymax]],"#d6d2c3","#bdb8a6");
 ctx.save();path([[xmin,ymin],[xmax,ymin],[xmax,ymax],[xmin,ymax]]);ctx.closePath();ctx.clip();
 const ph=PHASES[state.phase];
 GEO.greens.forEach(g=>shape(g.p,ph&&ph.green?"#9fc28f":"#b4c9a6",ph&&ph.green?"#4f7d45":"#a0b892",ph&&ph.green?1.4:.5));
 (GEO.bands[String(state.band)]||[]).forEach(r=>shape(r,"rgba(196,138,58,.16)","rgba(196,138,58,.75)",1.2));
 GEO.water.forEach(r=>shape(r,"#9dbccb","#7fa4b5",.8));
 const order={footway:0,path:0,steps:0,track:0,cycleway:1,service:1,living_street:2,residential:3,unclassified:3,tertiary:4,secondary:5,primary:6,trunk:7};
 for(const r of [...GEO.roads].sort((a,b)=>(order[a.kind]||0)-(order[b.kind]||0))){const w=Math.max(.6,r.w*projectionScale*Math.sin(elev));if(w>2)line(r.p,"#ebe7dc",w+1.6);line(r.p,roadPalette[r.kind]||"#c8ccc0",w)}
 GEO.crossings.forEach(c=>{const w=Math.max(2.4,(/foot|path|cycle/.test(c.kind)?3:9)*projectionScale*Math.sin(elev));line(c.p,"#fff",w+2.5);line(c.p,"#c48a3a",w)});
 const sun=calcSun(),deg=round(sun.alt*180/Math.PI);$("sunInfo").textContent=deg<=0?"Sun below horizon at selected date/time":"Solar altitude "+deg+"° · flat-ground cast-shadow approximation";
 if($("shadows").checked&&sun.alt>0)LOD.buildings.forEach(b=>{const pts=[];for(const [ty,p] of b.faces)if(ty===2)for(const [x,y,z] of p)pts.push([x,y],[x+z*sun.dx,y+z*sun.dy]);if(pts.length>2)shape(hull(pts),"#2b3a3426")});
 if($("treesLayer").checked)GEO.treeFeatures.forEach((t,i)=>tree(t.p[0],t.p[1],t.h,t.r,i));
 LOD.buildings.forEach((b,i)=>{const near=b.d<=state.band;b.faces.forEach(([ty,p])=>{if(mode==="2d"&&ty!==2)return;addFace(p,colorBuilding(p,ty===2,i,near),ty===2?"#77786d60":"#8e8a7c40",b)})});
 // places as pins above the ground
 places.forEach(p=>{if(!state.cats[p.cat])return;const hl=!ph||ph.cats.includes(p.cat),inB=p.d<=state.band;const q=proj(p.p[0],p.p[1],mode==="3d"?8:0);const c=CAT[p.cat].c;
  sprites.push({depth:q[2]+40,draw(){const rad=(hl?(inB?4.3:3):2.2)*(p.cat==="shop"?.8:1)*(zoom>1.6?1.3:1);ctx.globalAlpha=hl?(inB?1:.45):.22;ctx.beginPath();ctx.arc(q[0],q[1],rad+1.6,0,Math.PI*2);ctx.fillStyle="#fff";ctx.fill();ctx.beginPath();ctx.arc(q[0],q[1],rad,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();ctx.globalAlpha=1;hits.push({x:q[0],y:q[1],r:rad+3,p})}})});
 const dr=faces.map(f=>({depth:f.depth,draw(){ctx.beginPath();f.q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();if(f.stroke){ctx.strokeStyle=f.stroke;ctx.lineWidth=.45;ctx.stroke()}if(f.building)buildingHits.push({q:f.q,b:f.building})}})).concat(sprites).sort((a,b)=>a.depth-b.depth);dr.forEach(d=>d.draw());
 ctx.restore();
 textAt(proj(riverCentre[0],riverCentre[1],0),"NECKAR",{size:12,bold:true,color:"#f3f7f8",stroke:"#5d8597"});
 if(mode==="2d"||zoom>1.25)GEO.crossings.forEach(c=>{if(/Road bridge|Footbridge/.test(c.name))return;const m=c.p[Math.floor(c.p.length/2)];textAt(proj(m[0],m[1]+18,0),c.name,{size:10,bold:true,color:"#8a5a1e"})});
 const north=proj(GEO.north[0]*50,GEO.north[1]*50),o=proj(0,0),ang=Math.atan2(north[0]-o[0],o[1]-north[1])*180/Math.PI;$("northArrow").style.transform="rotate("+ang+"deg)";
 const sl=100*projectionScale,sx=15,sy=H-36;ctx.strokeStyle="#2f4a3a";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy-4);ctx.lineTo(sx,sy);ctx.lineTo(sx+sl,sy);ctx.lineTo(sx+sl,sy-4);ctx.stroke();textAt([sx+sl/2,sy-8],"100 m",{size:10});
}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;draw()}
new ResizeObserver(resize).observe($("mapWrap"));
function scheduleDraw(){if(!framePending){framePending=true;requestAnimationFrame(()=>{framePending=false;draw()})}}
canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,yaw,elev,panX,panY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;if(drag.moved){if(panMode){panX=clamp(drag.panX+dx,-W*zoom,W*zoom);panY=clamp(drag.panY+dy,-H*zoom,H*zoom)}else{yaw=drag.yaw+dx*.008;elev=mode==="2d"?Math.PI/2:clamp(drag.elev-dy*.005,.42,1.23)}scheduleDraw()}});
canvas.addEventListener("pointerup",e=>{if(!drag)return;if(!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;const h=[...hits].reverse().find(a=>Math.hypot(a.x-x,a.y-y)<a.r);
 if(h){const p=h.p;$("featureDetail").innerHTML='<span class="tag">OSM PLACE</span><b>'+(p.name?esc(p.name):"Unnamed "+esc(String(p.kind).replace(/_/g," ")))+'</b><p>'+CAT[p.cat].t+' · '+esc(String(p.kind).replace(/_/g," "))+'<br>About <strong>'+p.d+' m</strong> from the river edge (straight line).</p><p class="small muted">© OpenStreetMap contributors, ODbL.</p>';$("mapDetail").hidden=false}
 else{const bh=[...buildingHits].reverse().find(p=>insidePoly(x,y,p.q));if(bh){const b=bh.b;$("featureDetail").innerHTML='<span class="tag current">OFFICIAL LoD2 BUILDING</span><b>Building '+esc(b.id)+'</b><p>Model height: <strong>'+b.height.toFixed(1)+' m</strong><br>About '+b.d+' m from the river edge.<br>Ground elevation: '+b.elev.toFixed(1)+' m (DHHN2016), shown on flat ground.</p><p class="small muted">Source: LGL BW · LoD2 2026 release.</p>';$("mapDetail").hidden=false}else $("mapDetail").hidden=true}}drag=null});
canvas.addEventListener("pointercancel",()=>drag=null);
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function changeZoom(f){zoom=clamp(zoom*f,.75,4.5);draw()}
canvas.addEventListener("wheel",e=>{e.preventDefault();changeZoom(e.deltaY<0?1.1:1/1.1)},{passive:false});
function setPan(v){panMode=v;$("panView").setAttribute("aria-pressed",v);$("panView").classList.toggle("pan-active",v);$("mapInstructions").textContent=(v?"Drag to pan":"Drag to rotate")+" · Scroll to zoom · Select a building or place"}
$("panView").onclick=()=>setPan(!panMode);
$("zoomIn").onclick=()=>changeZoom(1.25);$("zoomOut").onclick=()=>changeZoom(1/1.25);$("rotate").onclick=()=>{yaw+=Math.PI/5;draw()};
function view(m){mode=m;elev=m==="2d"?Math.PI/2:.86;yaw=m==="2d"?YAW0:YAW0-.35;zoom=1;panX=0;panY=0;setPan(m==="2d");$("view3d").classList.toggle("active",m==="3d");$("view2d").classList.toggle("active",m==="2d");draw()}
$("view3d").onclick=()=>view("3d");$("view2d").onclick=()=>view("2d");$("homeView").onclick=()=>view(mode);
$("closeDetail").onclick=()=>$("mapDetail").hidden=true;$("shadows").oninput=$("treesLayer").oninput=draw;$("sunDate").oninput=draw;$("sunTime").oninput=()=>{const h=Number($("sunTime").value);$("timeVal").textContent=String(Math.floor(h)).padStart(2,"0")+":"+(h%1?"30":"00");draw()};
renderUI();resize();
