"use strict";
(()=>{
const by=id=>document.getElementById(id);
const observed=[
 ["Hermannstraße",95,74,36,44],["Senefelderstraße",91,87,48,50],
 ["Hasenbergstraße (N)",143,95,84,71],["Hasenbergstraße (S)",138,89,75,49],
 ["Reuchlinstraße (N)",81,95,104,70],["Reuchlinstraße (S)",43,57,41,39],
 ["Schwabstraße",718,812,631,621],["Silberburgstraße",344,374,443,449],
 ["Rotebühlstraße",1186,1257,1195,1272]
];
const parking=[["10:00",97,94],["15:00",88,90],["23:00",94,92]];
let period="AM";
function row(name,a,b,max,percent=false){
 const diff=percent?b-a:Math.round((b-a)/a*100);
 const d=(diff>0?"+":diff<0?"−":"")+Math.abs(diff)+(percent?" pp":"%");
 const label=percent?"%":"";
 return '<div class="data-bar-row"><b>'+name+'</b><div class="bar-pair"><div class="comparison-bar"><span style="background:#a4b0ab;width:'+(a/max*85)+'%"></span><b>'+a+label+'</b></div><div class="comparison-bar"><span style="background:#31806e;width:'+(b/max*85)+'%"></span><b>'+b+label+'</b></div></div><span class="data-change '+(diff>0?'up':'')+'">'+d+'</span></div>'
}
function charts(){
 by("trafficAM").classList.toggle("active",period==="AM");by("trafficPM").classList.toggle("active",period==="PM");
 const i=period==="AM"?1:2,j=period==="AM"?3:4;const rows=observed.map(a=>[a[0],a[i],a[j]]);
 // Focus internal roads in a comparable scale; context roads shown in separate table-like group.
 const internal=rows.slice(0,6),context=rows.slice(6);let max=Math.max(...internal.flatMap(r=>r.slice(1))),max2=Math.max(...context.flatMap(r=>r.slice(1)));
 by("trafficChart").innerHTML='<p class="section-label">INTERNAL STREETS · SAME SCALE</p>'+internal.map(r=>row(...r,max)).join("")+'<div class="divider"></div><p class="section-label">BOUNDARY STREETS · SEPARATE SCALE</p>'+context.map(r=>row(...r,max2)).join("");
 by("parkingChart").innerHTML=parking.map(r=>row(...r,100,true)).join("")
}
by("trafficAM").onclick=()=>{period="AM";charts()};by("trafficPM").onclick=()=>{period="PM";charts()};charts();
by("exportTraffic").onclick=()=>{
 const lines=["Street,2022 AM vehicles/h,2022 PM vehicles/h,2025 AM vehicles/h,2025 PM vehicles/h",...observed.map(r=>r.join(",")), "", "Source,Landeshauptstadt Stuttgart 0505/2026 BV; BrennerPlan Table 6 PDF page 70", "2022 survey date,2022-04-05","2025 survey date,2025-05-13"];
 const blob=new Blob(["\ufeff"+lines.join("\n")],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download="augustenstrasse-measured-traffic-2022-2025.csv";a.click();setTimeout(()=>URL.revokeObjectURL(u),800);
};
const snapshot=window.ENV_SNAPSHOT;
function put(id,v,unit,decimal=1){by(id).replaceChildren();if(v==null||!Number.isFinite(Number(v))){by(id).textContent="—";return}const number=document.createTextNode(Number(v).toFixed(decimal).replace(/\.0$/,"")+" ");const em=document.createElement("em");em.textContent=unit;by(id).append(number,em)}
function showWeather(o,status){const c=o?.current;if(!c)return;put("temperature",c.temperature_2m,"°C");put("humidity",c.relative_humidity_2m,"%",0);put("wind",c.wind_speed_10m,"km/h");put("cloud",c.cloud_cover,"%",0);by("weatherStatus").textContent=status;by("weatherStatus").classList.toggle("current",status==="API ACTIVE");by("weatherTime").textContent="Model valid time: "+c.time.replace("T"," ")+" Europe/Berlin · grid "+o.latitude.toFixed(3)+", "+o.longitude.toFixed(3)}
function showAir(o,status){const c=o?.current;if(!c)return;put("pm25",c.pm2_5,"µg/m³");put("pm10",c.pm10,"µg/m³");put("no2",c.nitrogen_dioxide,"µg/m³");put("ozone",c.ozone,"µg/m³");by("airStatus").textContent=status;by("airStatus").classList.toggle("current",status==="API ACTIVE");by("airTime").textContent="Model valid time: "+c.time.replace("T"," ")+" Europe/Berlin · grid "+o.latitude.toFixed(3)+", "+o.longitude.toFixed(3)}
if(snapshot){
 showWeather(snapshot.weather,"SNAPSHOT");showAir(snapshot.air,"SNAPSHOT");
 const st=snapshot.station;
 by("stationValues").innerHTML='<div><span>PM₂.₅</span><strong id="staPM25">—</strong></div><div><span>PM₁₀</span><strong id="staPM10">—</strong></div><div><span>NO₂</span><strong id="staNO2">—</strong></div>';
 put("staPM25",st.values["9"],"µg/m³");put("staPM10",st.values["1"],"µg/m³");put("staNO2",st.values["5"],"µg/m³");
 by("stationTime").textContent="Imported measurement snapshot: "+st.start+" to "+st.end+" CET · imported "+st.retrieved+" (not live; station API does not expose browser CORS).";
}
let lastFetch=0,pending=false;
async function get(url){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),12000);try{const r=await fetch(url,{signal:ac.signal,cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);const data=await r.json();if(!data.current)throw Error("No current data");return data}finally{clearTimeout(t)}}
window.refreshUrbanData=async(force=false)=>{
 if(pending||(!force&&Date.now()-lastFetch<300000))return;
 pending=true;by("refreshData").disabled=true;by("refreshData").textContent="Refreshing…";
 const lat=window.STREET_DATA.centerWgs84[0],lon=window.STREET_DATA.centerWgs84[1],loc="latitude="+lat+"&longitude="+lon+"&timezone=Europe%2FBerlin";
 const URLs=[
 "https://api.open-meteo.com/v1/forecast?"+loc+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m,cloud_cover&models=icon_seamless",
 "https://air-quality-api.open-meteo.com/v1/air-quality?"+loc+"&current=pm2_5,pm10,nitrogen_dioxide,ozone&domains=cams_europe"
 ];
 const result=await Promise.allSettled(URLs.map(get));
 if(result[0].status==="fulfilled")showWeather(result[0].value,"API ACTIVE");else{showWeather(snapshot.weather,"SNAPSHOT");by("weatherTime").textContent+=" · API unavailable; displaying imported values";}
 if(result[1].status==="fulfilled")showAir(result[1].value,"API ACTIVE");else{showAir(snapshot.air,"SNAPSHOT");by("airTime").textContent+=" · API unavailable; displaying imported values";}
 pending=false;lastFetch=Date.now();by("refreshData").disabled=false;by("refreshData").textContent="Refresh data";
};
by("refreshData").onclick=()=>window.refreshUrbanData(true);
// Refresh while the data view is open, rather than continuously requesting provider APIs.
setInterval(()=>{if(by("data").classList.contains("active"))window.refreshUrbanData(false)},300000);
})();
