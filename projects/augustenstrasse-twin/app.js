"use strict";
const $=id=>document.getElementById(id);
const presets={
 interim:{trees:3,reclaim:20,filters:4,seating:4,soil:false,label:"Strategic interim"},
 pilot:{trees:9,reclaim:35,filters:4,seating:10,soil:false,label:"Pilot phase"},
 permanent:{trees:24,reclaim:80,filters:4,seating:14,soil:true,label:"Permanent redesign"}
};
const keys=["trees","reclaim","filters","seating","soil"];
let state={...presets.interim},scenario="interim";
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v)),round=v=>Math.round(v);
const scoreKeys=["Greening potential","Public-space potential","Modal-filter coverage","Maintenance practicality"];
let weights=[30,30,25,15];
function readStore(k,fallback){try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
function writeStore(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
let saved=readStore("st-twin-scenario-v1",null);
if(saved&&saved.state&&keys.every(k=>k in saved.state)){state={...state,...saved.state};for(const k of ["trees","reclaim","filters","seating"])state[k]=clamp(Number(state[k])||0,0,{trees:24,reclaim:100,filters:4,seating:16}[k]);state.soil=!!state.soil;scenario=presets[saved.scenario]?saved.scenario:"custom"}
function getScores(s){return [clamp(round(s.trees/24*85+(s.soil&&s.trees>0?15:0)),0,100),round((s.reclaim*.7)+(s.seating/16*30)),s.filters*25,clamp(round(100-s.trees*(s.soil?1.2:2.5)-s.seating*1.6-s.reclaim*.15-(s.soil?8:0)),0,100)]}
function currentName(){return scenario==="custom"?"Custom scenario":presets[scenario].label}
function delta(id,val,base,suffix=""){const el=$(id),d=val-base;el.textContent=d===0?"Baseline":(d>0?"+":"−")+Math.abs(d)+suffix+" vs interim";el.className="delta "+(d>0?"positive":d<0?"negative":"")}
function renderUI(){
  keys.forEach(k=>{const el=$(k);if(k==="soil")el.checked=state[k];else{el.value=state[k];$(k+"Val").textContent=state[k]+(k==="reclaim"?"%":"")}});
  document.querySelectorAll(".scenario").forEach(e=>{e.classList.toggle("selected",e.dataset.scenario===scenario);e.setAttribute("aria-pressed",e.dataset.scenario===scenario)});
  $("customMark").hidden=scenario!=="custom";$("modelScenario").textContent=currentName();
  const area=round(750*state.reclaim/100);
  $("metricTrees").textContent=state.trees;
  $("metricArea").innerHTML=area+' <em>m²</em>';
  $("metricPublic").innerHTML=state.reclaim+'<em>%</em>';
  $("metricFilters").innerHTML=state.filters+' <em>/ 4</em>';
  delta("deltaTrees",state.trees,3);delta("deltaArea",area,150," m²");delta("deltaPublic",state.reclaim,20," pp");delta("deltaFilters",state.filters,4);
  const summaries={interim:"Retain the core traffic-calming measures and selected furniture while permanent redesign is planned, in line with the December 2026 committee decision.",pilot:"Reintroduce temporary greenery and social-space modules to explore the pilot's spatial potential.",permanent:"Explore a soil-planted, permanently reconstructed corridor. This is a hypothetical design, not an approved municipal plan.",custom:"Your configured intervention combines spatial choices. Assess its potential and implementation constraints before comparing alternatives."};
  $("scenarioSummary").textContent=summaries[scenario];
  const colors=["greenbar","amberbar","tealbar","violetbar"];
  $("scores").innerHTML=getScores(state).map((score,i)=>'<div class="score-row"><div><span>'+scoreKeys[i]+'</span><b>'+score+'/100</b></div><div class="bar '+colors[i]+'"><i style="width:'+score+'%"></i></div></div>').join("");
  const tips=[];
  tips.push(state.soil?["Capital & authorisation","Soil planting and street reconstruction need funded designs and Council approval."]:["Operational care","Tree boxes and furniture need a reliable maintenance owner; volunteer care alone proved fragile."]);
  tips.push(state.reclaim>=50?["Access & trade-offs","Test displaced parking, deliveries, emergency access and neighbouring-street impacts."]:["Space allocation","Lower reallocation preserves more parking but limits space for public uses."]);
  tips.push(state.filters<4?["Traffic displacement","Fewer modal filters may permit through movement. Test neighbouring routes with traffic counts."]:["Traffic monitoring","Retaining four filters still requires traffic monitoring at the surrounding streets."]);
  tips.push(["Participation gap","A dedicated dialogue process could restore an arena for co-producing decisions."]);
  $("takeaways").innerHTML=tips.map(t=>'<div class="takeaway"><i>!</i><div><b>'+t[0]+'</b>'+t[1]+'</div></div>').join("");
  renderRanking();draw();
}
document.querySelectorAll(".scenario").forEach(b=>b.onclick=()=>{scenario=b.dataset.scenario;state={...presets[scenario]};$("mapDetail").hidden=true;renderUI()});
keys.forEach(k=>$(k).addEventListener("input",()=>{state[k]=k==="soil"?$(k).checked:Number($(k).value);scenario="custom";$("mapDetail").hidden=true;renderUI()}));
$("reset").onclick=()=>{scenario="interim";state={...presets.interim};$("mapDetail").hidden=true;renderUI()};
$("saveScenario").onclick=()=>{$("saveMsg").textContent=writeStore("st-twin-scenario-v1",{scenario,state,savedAt:new Date().toISOString()})?"Saved locally in this browser.":"Local save unavailable. Export instead."};
function navigate(id){document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));document.querySelectorAll(".tab").forEach(t=>{t.classList.toggle("active",t.dataset.tab===id);t.setAttribute("aria-selected",t.dataset.tab===id)});if(id==="lab")requestAnimationFrame(resize);else if(id==="governance")renderRanking();else if(id==="data"&&window.refreshUrbanData)window.refreshUrbanData(false);window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>navigate(b.dataset.tab));
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>navigate(b.dataset.go));
document.querySelector(".brand").onclick=e=>{e.preventDefault();navigate("lab")};
const categories=[
 {key:"maintained",title:"Maintained",sub:"Functionally defensible and relatively low-cost",items:["Four diagonal modal filters","One-way routing on Augustenstraße","Three retained Baumkübel units"],condition:"Measures retained while the political decision remained pending."},
 {key:"modified",title:"Modified",sub:"Useful, but adapted from the pilot",items:["One-way order on Knospstraße with cycling exemption","Furniture transitioned from rental to purchase","Communication narrowed to Gelbe Karte"],condition:"Operational adaptation rather than wholesale institutional transformation."},
 {key:"unresolved",title:"Unresolved",sub:"Political authorisation or major investment required",items:["Full Umgestaltungsmaßnahme: soil-planted trees and reconstructed street profiles","Council vote on permanence"],condition:"Permanent reconstruction requires a political and financial commitment."},
 {key:"discontinued",title:"Discontinued",sub:"Tied to temporary funding, contracts or care",items:["Four returned green furniture units and green walls","Info-Towers, letter box, street banners and dedicated project email","Four Round Tables"],condition:"Pilot-specific participation formats ended, revealing the gap between retained infrastructure and discontinued forums."}
];
$("fourGrid").innerHTML=categories.map((c,i)=>'<button class="four-item" data-cat="'+i+'"><b><i class="dot '+c.key+'"></i>'+c.title+'</b><span>'+c.sub+'</span></button>').join("");
function selectCategory(i){const c=categories[i];document.querySelectorAll(".four-item").forEach((el,j)=>el.classList.toggle("sel",i===j));$("governanceDetail").innerHTML='<b>'+c.title+' elements</b><ul>'+c.items.map(it=>'<li>'+it+'</li>').join("")+'</ul><p>'+c.condition+'</p><p class="small muted">Thesis, Figure 5.3 and Table 5.3, pp. 67–68 (September 2026 snapshot).</p>'}
document.querySelectorAll(".four-item").forEach((b,i)=>b.onclick=()=>selectCategory(i));selectCategory(0);
const actors=[["Planning & Housing Office","Lead administrative office; coordinates partners, prepares political proposals and synthesises evaluation outputs."],["Civil Engineering Office","Responsible for road construction and maintenance; an operational co-owner during the interim."],["Green Infrastructure Office","Garten-, Forst- und Friedhofsamt: plant care and green infrastructure maintenance after the pilot."],["City Council","Formal decision-making body for permanence, allocation of resources and major reconstruction."],["District Advisory Board West","Consultative local political arena and early supporter of the experiment."],["Quartierswerkstatt e.V.","Resident-led bottom-up initiator and civil society partner."],["BrennerPlan & ISME","Commissioned traffic engineering and participation evaluation respectively."],["URBANOME & ADNEP","Independent research evaluating health, well-being and climate adaptation potential."]];
$("actorList").innerHTML=actors.map((a,i)=>'<button data-actor="'+i+'">'+a[0]+'</button>').join("");
function selectActor(i){document.querySelectorAll("[data-actor]").forEach((b,j)=>b.classList.toggle("sel",i===j));$("actorDetail").innerHTML='<b>'+actors[i][0]+'</b><p>'+actors[i][1]+'</p><p class="small muted">Thesis, Table 4.1, p. 39.</p>'}
document.querySelectorAll("[data-actor]").forEach((b,i)=>b.onclick=()=>selectActor(i));selectActor(0);
$("priorityControls").innerHTML=scoreKeys.map((s,i)=>'<div class="control"><label for="weight'+i+'">'+s+'<strong id="wVal'+i+'">'+weights[i]+'</strong></label><input id="weight'+i+'" type="range" min="0" max="100" step="5" value="'+weights[i]+'"></div>').join("");
weights.forEach((v,i)=>$("weight"+i).oninput=()=>{weights[i]=Number($("weight"+i).value);$("wVal"+i).textContent=weights[i];renderRanking()});
function renderRanking(){if(!$("ranking"))return;const sum=weights.reduce((a,b)=>a+b,0);if(!sum){$("ranking").textContent="Choose at least one priority.";return}let list=Object.values(presets);if(scenario==="custom")list=[...list,{...state,label:"Custom"}];let rs=list.map(s=>({label:s.label,score:round(getScores(s).reduce((a,v,i)=>a+v*weights[i],0)/sum)})).sort((a,b)=>b.score-a.score);$("ranking").innerHTML='<p class="section-label">WEIGHTED HEURISTIC COMPARISON</p>'+rs.map(s=>'<div class="rank-item"><span>'+s.label+'</span><div class="bar"><i style="width:'+s.score+'%"></i></div><b>'+s.score+'</b></div>').join("")+'<p class="small muted">Higher means closer to your selected illustrative goals; not a policy recommendation.</p>'}
let comments=readStore("st-twin-feedback-v1",[]);if(!Array.isArray(comments))comments=[];
function renderFeedback(){const wrap=$("feedbackList");wrap.replaceChildren();if(!comments.length){const p=document.createElement("p");p.className="muted small";p.textContent="No feedback saved yet.";wrap.append(p)}comments.forEach((c,i)=>{const a=document.createElement("article");a.className="comment";const h=document.createElement("div");h.className="comment-head";const b=document.createElement("b");b.textContent=c.role;const remove=document.createElement("button");remove.textContent="Remove";remove.onclick=()=>{comments.splice(i,1);writeStore("st-twin-feedback-v1",comments);renderFeedback()};h.append(b,remove);const p=document.createElement("p");p.textContent=c.text;const small=document.createElement("small");small.textContent=c.scenario+" · "+new Date(c.date).toLocaleDateString();a.append(h,p,small);wrap.append(a)})}
$("feedbackForm").onsubmit=e=>{e.preventDefault();const content=$("comment").value.trim();if(!content)return;comments.unshift({role:$("role").value,text:content,scenario:currentName(),date:new Date().toISOString()});writeStore("st-twin-feedback-v1",comments);$("comment").value="";renderFeedback()};renderFeedback();
function exportScenario(){const data={project:"Augustenstraße Urban Twin",scenario:currentName(),inputs:Object.fromEntries(keys.map(k=>[k,state[k]])),indicators:{conceptualParkingAreaM2:750,reallocatedParkingM2:round(750*state.reclaim/100),reallocatedParkingSharePct:state.reclaim,goalScores:Object.fromEntries(scoreKeys.map((k,i)=>[k,getScores(state)[i]]))},priorities:Object.fromEntries(scoreKeys.map((k,i)=>[k,weights[i]])),source:"Hediyeh Khoramshahi, MSc IUSD, After the Experiment (18 September 2026), pp. 37–44, 67–70; Landeshauptstadt Stuttgart, report 0505/2026 BV; LoD2 © LGL BW (DL-DE BY 2.0); © OpenStreetMap contributors (ODbL 1.0)",assumptions:"LoD2 building geometry from LGL Baden-Württemberg and roads/trees from OpenStreetMap snapshot 25 Dec 2026. Flat-ground approximation. Separate scenario inventory of 60 conceptual parking positions × 12.5 m², not a parking survey. Counts of three retained Baumkübel and four modal filters documented; other scenario quantities are conceptual. Goal scores are heuristics, not validated predictions. Observed evaluation data are separate."};const a=document.createElement("a");const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=u;a.download="augustenstrasse-scenario.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("exportTop").onclick=$("downloadEvidence").onclick=exportScenario;
// Orthographic LoD2 building-surface viewer with real street-point geometry.
const canvas=$("city"),ctx=canvas.getContext("2d"), GEO=window.STREET_DATA, LOD=window.BUILDING_DATA;
let W=0,H=0,dpr=1,yaw=-.29,elev=.86,zoom=1,markers=[],faces=[],sprites=[],buildingHits=[],projectionScale=1,drag=null,mode="3d",panMode=false,panX=0,panY=0,framePending=false;
const [xmin,xmax,ymin,ymax]=GEO.bounds,extentX=xmax-xmin,extentY=ymax-ymin;
const roadPalette={primary:"#a2aea8",secondary:"#a8b2aa",tertiary:"#aeb7ad",residential:"#b7c1b6",living_street:"#c2cbbd",service:"#c9cfc5",footway:"#d8ded2",path:"#d8ded2",cycleway:"#c1d5ca",steps:"#cbd4c8",pedestrian:"#cbd8c9"};
const mainRoad=GEO.roads.filter(r=>r.name==="Augustenstraße");
function proj(x,y,z=0){const u=x*Math.cos(yaw)-y*Math.sin(yaw),v=x*Math.sin(yaw)+y*Math.cos(yaw);return [W/2+panX+u*projectionScale,H*.53+panY+(v*Math.sin(elev)-z*Math.cos(elev))*projectionScale,v*Math.cos(elev)+z*Math.sin(elev)]}
function path(points){ctx.beginPath();points.forEach((p,i)=>{const q=proj(...p);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])})}
function shape(points,fill,stroke=null,width=.6){if(points.length<3)return;path(points);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(points,color,width=1,dash=[]){if(points.length<2)return;path(points);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])}
function rect(x,y,w,d,fill,stroke=null,z=0){shape([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill,stroke)}
function addFace(points,color,stroke="#6f827347",bias=0,building=null){const q=points.map(p=>proj(...p));faces.push({q,color,stroke,building,depth:q.reduce((a,p)=>a+p[2],0)/q.length+bias})}
function box(x,y,z,w,d,h,colors){const a=[x,y,z],b=[x+w,y,z],c=[x+w,y+d,z],f=[x,y+d,z],A=[x,y,z+h],B=[x+w,y,z+h],C=[x+w,y+d,z+h],F=[x,y+d,z+h];addFace([a,b,B,A],colors[1]);addFace([b,c,C,B],colors[2]);addFace([c,f,F,C],colors[1]);addFace([f,a,A,F],colors[2]);addFace([A,B,C,F],colors[0]);}
function colorBuilding(points,roof,idx){const a=points[0],b=points[1],c=points[2];const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],l=Math.hypot(nx,ny,nz)||1;const directional=(nx*.4+ny*.6+nz*.7)/l;const shade=roof?clamp(.8+.13*Math.abs(directional),.8,.98):clamp(.92+.09*directional,.78,1.02);const base=roof?[[182,161,137],[175,166,150],[157,166,158],[196,180,158],[178,155,134]][idx%5]:[[232,225,209],[222,221,207],[212,221,210],[236,222,205],[225,216,203]][idx%5];return "rgb("+base.map(v=>round(v*shade)).join(",")+")"}
function tree(x,y,h,r,index,scenarioTree=false,soil=true){if(scenarioTree&&!soil)box(x-1.6,y-1.6,0,3.2,3.2,.65,["#aa9676","#867b62","#95866a"]);else if(scenarioTree)rect(x-2.1,y-2.1,4.2,4.2,"#a0b285");if(mode==="3d")box(x-.15,y-.15,.1,.3,.3,h*.75,["#6d795e","#857257","#74664f"]);const colors=scenarioTree?["#287b50","#3e9461","#489e64"]:["#789764","#68935e","#78a26b","#608c58","#82a96f"];const q=proj(x,y,h),s=projectionScale;const dep=q[2];sprites.push({depth:dep+.5,draw(){ctx.fillStyle=colors[index%colors.length];ctx.beginPath();ctx.ellipse(q[0],q[1],Math.max(1.3,r*s),Math.max(1,r*s*.75),0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#b3c58a70";ctx.beginPath();ctx.ellipse(q[0]-r*s*.25,q[1]-r*s*.23,r*s*.5,r*s*.36,0,0,Math.PI*2);ctx.fill()}})}
function marker(x,y,z,id,label,desc,color){const q=proj(x,y,z);markers.push({x:q[0],y:q[1],id,label,desc,color})}
// Candidate curb locations are generated along the actual corridor geometry, not surveyed parking/furniture points.
function centerY(x){const ps=GEO.centerline;if(x<=ps[0][0])return ps[0][1];for(let i=1;i<ps.length;i++)if(x<=ps[i][0]){let a=ps[i-1],b=ps[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]||1)}return ps.at(-1)[1]}
const slots=[];const half=GEO.corridorLength/2;
for(let i=0;i<30;i++){const f=(i+.5)/30;let x=-half+15+f*(2*half-30);if(GEO.filters.some(m=>Math.abs(x-m.p[0])<9))x+=12;for(const side of [-1,1])slots.push({x,y:centerY(x)+side*4.4,side})}
slots.sort((a,b)=>(((round(a.x*10)*17+a.side*7)%97+97)%97)-(((round(b.x*10)*17+b.side*7)%97+97)%97));
function calcSun(){const value=$("sunDate").value||"2026-06-21",hr=Number($("sunTime").value),parts=value.split("-").map(Number);const d=new Date(Date.UTC(parts[0],parts[1]-1,parts[2],12));const start=new Date(Date.UTC(parts[0],0,1));const n=(d-start)/86400000+1;const tz=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Berlin",timeZoneName:"shortOffset",hour:"2-digit"}).formatToParts(d).find(p=>p.type==="timeZoneName")?.value.replace("GMT",""))||1;const gamma=2*Math.PI/365*(n-1+(hr-12)/24);const eq=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));const dec=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);const lat=GEO.centerWgs84[0]*Math.PI/180,lon=GEO.centerWgs84[1];const ha=(hr*60+eq+4*lon-60*tz)/4*Math.PI/180-Math.PI;const alt=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(ha));const east=-Math.cos(dec)*Math.sin(ha),north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(ha);const norm=Math.hypot(east,north)||1,dist=Math.min(25,1/Math.max(.04,Math.tan(alt)));const sx=-(east*GEO.east[0]+north*GEO.north[0])/norm*dist,sy=-(east*GEO.east[1]+north*GEO.north[1])/norm*dist;return {alt,dx:sx,dy:sy}}
function shadeFace(p,sun){shape(p.map(([x,y,z])=>[x+z*sun.dx,y+z*sun.dy,0]),"#263e441f")}
function hull(points){const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lower=[],upper=[];for(const p of sorted){while(lower.length>=2&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p)}for(const p of sorted.reverse()){while(upper.length>=2&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p)}return lower.slice(0,-1).concat(upper.slice(0,-1))}
function insidePoly(x,y,p){let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}

function textAt(q,text,options={}){ctx.textAlign=options.align||"center";ctx.textBaseline="middle";ctx.font=(options.bold?"650 ":"500 ")+(options.size||11)+"px system-ui,sans-serif";ctx.lineWidth=3;ctx.strokeStyle=options.stroke||"#f2f4e9e6";ctx.strokeText(text,q[0],q[1]);ctx.fillStyle=options.color||"#436453";ctx.fillText(text,q[0],q[1])}
const trafficData=[
 ["Reuchlinstraße (N)",81,95,104,70,0,-29],
 ["Reuchlinstraße (S)",43,57,41,39,0,29],
 ["Hasenbergstraße (N)",143,95,84,71,1,-29],
 ["Hasenbergstraße (S)",138,89,75,49,1,29],
 ["Senefelderstraße",91,87,48,50,2,-27],
 ["Hermannstraße",95,74,36,44,3,-27]
];
function draw(){
 if(!W||!H)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const gradient=ctx.createLinearGradient(0,0,W,H);gradient.addColorStop(0,"#e8eee8");gradient.addColorStop(1,"#d4dfd5");ctx.fillStyle=gradient;ctx.fillRect(0,0,W,H);
 const ex=extentX*Math.abs(Math.cos(yaw))+extentY*Math.abs(Math.sin(yaw)),ey=(extentX*Math.abs(Math.sin(yaw))+extentY*Math.abs(Math.cos(yaw)))*Math.sin(elev)+34*Math.cos(elev);
 projectionScale=Math.min((W-38)/ex,(H-84)/ey)*zoom;faces=[];sprites=[];markers=[];buildingHits=[];
 // Draw the map plane, clipped to a defined study extent; all geometry uses a local projection of EPSG:25832.
 rect(xmin,ymin,extentX,extentY,"#c9d2c2","#acbba9");
 ctx.save();path([[xmin,ymin,0],[xmax,ymin,0],[xmax,ymax,0],[xmin,ymax,0]]);ctx.closePath();ctx.clip();
 // OSM green polygons and ground footprints under LoD2 roofs.
 GEO.greens.forEach(g=>shape(g.p,"#a7c39f","#94b28d",.6));
 LOD.buildings.forEach(b=>b.ground.forEach(p=>shape(p.map(([x,y])=>[x,y,0]),"#b7c0b1")));
 // Roads use attributable OSM centerlines projected to 2D with width-tag or class-based estimated styling.
 const roadOrder={footway:0,path:0,steps:0,cycleway:1,service:1,living_street:2,residential:3,tertiary:4,secondary:5,primary:6};
 for(const r of [...GEO.roads].sort((a,b)=>(roadOrder[a.kind]||0)-(roadOrder[b.kind]||0))){
  if(r.name==="Augustenstraße")continue;
  const w=Math.max(.65,r.w*projectionScale*Math.sin(elev));
  if(w>2)line(r.p,"#dfe4d8",w+2);
  line(r.p,roadPalette[r.kind]||"#c4cdc1",w);
 }
 mainRoad.forEach(r=>{const w=Math.max(2,r.w*projectionScale*Math.sin(elev));line(r.p,"#f1e4c4",w+3);line(r.p,"#8d9f9b",w);line(r.p,"#d8dfd7",.65,[3,4])});
 // Approximate solar projection using the geographic centroid and relative building heights.
 const sun=calcSun();const deg=round(sun.alt*180/Math.PI);$("sunInfo").textContent=deg<=0?"Sun below horizon at selected date/time":("Solar altitude "+deg+"° · flat-ground cast-shadow approximation");
 if($("shadows").checked&&sun.alt>0){
  LOD.buildings.forEach(b=>{const points=[];for(const [ty,p] of b.faces)if(ty===2){for(const [x,y,z] of p)points.push([x,y],[x+z*sun.dx,y+z*sun.dy])}if(points.length>2)shape(hull(points),"#263e4426")});
 }
 const removed=Math.round(slots.length*state.reclaim/100);
 slots.forEach((p,i)=>{if(i<removed)rect(p.x-2.5,p.y-1.5,5,3,"#dbb971","#b28c52");else rect(p.x-2.5,p.y-1.4,5,2.8,"#aab8ad","#e3e8dc")});
 const free=slots.slice(0,removed),treeSlots=free.concat(slots.slice(removed));
 GEO.treeFeatures.forEach((t,i)=>tree(...t.p,t.h,t.r,i,false));
 for(let i=0;i<state.trees;i++){let p=treeSlots[i%treeSlots.length],yy=centerY(p.x)+p.side*6.2;tree(p.x,yy,state.soil?7:4.7,state.soil?3:2.2,i,true,state.soil);if(i===0)marker(p.x,yy,state.soil?9:7,"T","Scenario planting","Candidate location and size are conceptual. "+(scenario==="interim"?"Three retained Baumkübel are documented; their precise coordinates are not verified.":"Selected tree count is a hypothetical design input."),"#377957")}
 for(let i=0;i<state.seating;i++){let pool=free.length?free:slots,p=pool[i%pool.length];const yy=p.y;box(p.x-1.4,yy-1,0,2.8,1.7,.65,["#bf9665","#8b785d","#a98b68"]);if(i===0)marker(p.x,yy,3.5,"S","Scenario seating","Conceptual module positions; not a surveyed furniture inventory.","#a47b40")}
 GEO.filters.forEach((m,i)=>{if(i>=state.filters)return;const [cx,cy]=m.p;for(let j=0;j<5;j++)box(cx-5+j*2.35,cy-4+j*1.95,.05,.8,.8,1,["#bd8063","#8f5f4b","#ae7058"]);line([[cx-5.3,cy-4.5,.4],[cx+5.3,cy+4.5,.4]],"#b86d54",1.3);marker(cx,cy,5,String(i+1),m.name+" filter","One of four documented diagonal filters in the official traffic evaluation. Junction is georeferenced from OSM; exact barrier dimensions and orientation are illustrative.","#ac6550")});
 // Draw actual wall and roof surfaces. Elevation is normalized per building to its base; terrain is not simulated.
 LOD.buildings.forEach((b,idx)=>{
  b.faces.forEach(([ty,p])=>{if(mode==="2d"&&ty!==2)return;addFace(p,colorBuilding(p,ty===2,idx),ty===2?"#7c867b65":"#8e998a42",0,b)});
 });
 const drawables=faces.map(p=>({depth:p.depth,draw(){ctx.beginPath();p.q.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=p.color;ctx.fill();if(p.stroke){ctx.strokeStyle=p.stroke;ctx.lineWidth=.48;ctx.stroke()}if(p.building)buildingHits.push({q:p.q,b:p.building})}})).concat(sprites).sort((a,b)=>a.depth-b.depth);drawables.forEach(d=>d.draw());
 ctx.restore();
 // Geographic labels at selected junctions, displayed in screen space.
 let q=proj(0,centerY(0),0),q2=proj(50,centerY(50),0);ctx.save();ctx.translate(q[0],q[1]);let a=Math.atan2(q2[1]-q[1],q2[0]-q[0]);if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;ctx.rotate(a);ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="650 10px sans-serif";ctx.strokeStyle="#546c60";ctx.lineWidth=3;ctx.strokeText("AUGUSTENSTRASSE",0,0);ctx.fillStyle="#f1f3eb";ctx.fillText("AUGUSTENSTRASSE",0,0);ctx.restore();
 if(mode==="2d"||zoom>1.3)GEO.filters.forEach(m=>{const p=proj(m.p[0],m.p[1]-38,0);textAt(p,m.name,{size:9,bold:true})});
 if($("trafficLayer").checked){
  trafficData.forEach(([n,a,b,c,d,i,offset])=>{const m=GEO.filters[i],change=round((c-a)/a*100);marker(m.p[0],m.p[1]+offset,4,(change>0?"+":"")+change+"%",n+" · morning traffic","Measured 07–08 h: "+a+" vehicles/h (2022), "+c+" vehicles/h (2025). Evening 17–18 h: "+b+" and "+d+". Table 6, BrennerPlan. Marker shows representative street location, not precise count point.",change>0?"#b47a3f":"#267d67")});
 }
 markers.forEach(m=>{const wide=m.id.length>2,ww=wide?36:20;ctx.beginPath();ctx.roundRect(m.x-ww/2,m.y-10,ww,20,10);ctx.fillStyle="#fff";ctx.shadowColor="#375b4044";ctx.shadowBlur=5;ctx.fill();ctx.shadowBlur=0;ctx.beginPath();ctx.roundRect(m.x-ww/2+1.6,m.y-8.4,ww-3.2,16.8,8);ctx.fillStyle=m.color;ctx.fill();ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="650 "+(wide?10:10)+"px sans-serif";ctx.fillText(m.id,m.x,m.y+.5)});
 const north=proj(GEO.north[0]*50,GEO.north[1]*50),origin=proj(0,0),angle=Math.atan2(north[0]-origin[0],origin[1]-north[1])*180/Math.PI;$("northArrow").style.transform="rotate("+angle+"deg)";
 const scaleLength=100*projectionScale;const sx=15,sy=H-36;ctx.strokeStyle="#3d5f51";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(sx,sy-4);ctx.lineTo(sx,sy);ctx.lineTo(sx+scaleLength,sy);ctx.lineTo(sx+scaleLength,sy-4);ctx.stroke();textAt([sx+scaleLength/2,sy-8],"100 m",{size:10});
 $("scaleLabel").textContent="LoD2 · OSM · ETRS89";
}
function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;W=r.width;H=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=W*dpr;canvas.height=H*dpr;draw()}
new ResizeObserver(resize).observe($("mapWrap"));
function scheduleDraw(){if(!framePending){framePending=true;requestAnimationFrame(()=>{framePending=false;draw()})}}
canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,yaw,elev,panX,panY,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener("pointermove",e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;if(drag.moved){if(panMode){panX=clamp(drag.panX+dx,-W*zoom,W*zoom);panY=clamp(drag.panY+dy,-H*zoom,H*zoom)}else{yaw=drag.yaw+dx*.008;elev=mode==="2d"?Math.PI/2:clamp(drag.elev-dy*.005,.42,1.23)}scheduleDraw()}});
canvas.addEventListener("pointerup",e=>{if(!drag)return;if(!drag.moved){const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,m=[...markers].reverse().find(a=>Math.abs(a.x-x)<(a.id.length>2?21:13)&&Math.abs(a.y-y)<13);if(m){$("featureDetail").innerHTML='<span class="tag">MODEL FEATURE</span><b>'+m.label+'</b><p>'+m.desc+'</p>';$("mapDetail").hidden=false}else{const hit=[...buildingHits].reverse().find(p=>insidePoly(x,y,p.q));if(hit){const b=hit.b;$("featureDetail").innerHTML='<span class="tag current">OFFICIAL LoD2 BUILDING</span><b>Building '+b.id+'</b><p>Model height: <strong>'+b.height.toFixed(1)+' m</strong><br>Ground elevation: '+b.elev.toFixed(1)+' m (DHHN2016). Rendered relative to a flat ground plane.</p><p class="small muted">Source: LGL BW · LoD2 2026 extraction.</p>';$("mapDetail").hidden=false}else $("mapDetail").hidden=true}}drag=null});
canvas.addEventListener("pointercancel",()=>drag=null);
function changeZoom(f){zoom=clamp(zoom*f,.75,3.5);draw()}
canvas.addEventListener("wheel",e=>{e.preventDefault();changeZoom(e.deltaY<0?1.10:1/1.10)},{passive:false});
function setPan(v){panMode=v;$("panView").setAttribute("aria-pressed",v);$("panView").classList.toggle("pan-active",v);$("mapInstructions").textContent=v?"Drag to pan · Scroll to zoom · Select a building":"Drag to rotate · Scroll to zoom · Select a building"}
$("panView").onclick=()=>setPan(!panMode);
$("zoomIn").onclick=()=>changeZoom(1.25);$("zoomOut").onclick=()=>changeZoom(1/1.25);$("rotate").onclick=()=>{yaw+=Math.PI/5;draw()};
function view(m){mode=m;elev=m==="2d"?Math.PI/2:.86;yaw=m==="2d"?0:-.29;zoom=1;panX=0;panY=0;setPan(m==="2d");$("view3d").classList.toggle("active",m==="3d");$("view2d").classList.toggle("active",m==="2d");draw()}
$("view3d").onclick=()=>view("3d");$("view2d").onclick=()=>view("2d");$("homeView").onclick=()=>view(mode);
$("closeDetail").onclick=()=>$("mapDetail").hidden=true;$("shadows").oninput=$("trafficLayer").oninput=draw;$("sunDate").oninput=draw;$("sunTime").oninput=()=>{let h=Number($("sunTime").value);$("timeVal").textContent=String(Math.floor(h)).padStart(2,"0")+":"+(h%1?"30":"00");draw()};
renderUI();resize();
