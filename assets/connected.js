(function(){
"use strict";
const $=s=>document.querySelector(s), esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const locale={en:"en-LK",ta:"ta-LK",si:"si-LK"};
const translations={
en:{notice:"Connected demo · Shared test database. Use fictional details only.",footer:"Demonstration only — no real service requests or payments.",account:"Demo account",signIn:"Switch / sign in",signOut:"Sign out",guest:"Browse as guest",home:"Home",services:"Services",bookings:"My bookings",messages:"Messages",apply:"Join as provider",provider:"Provider workspace",admin:"Admin workspace",find:"What service do you need?",area:"Area",date:"Date",search:"Find a service",allAreas:"All areas",chooseService:"Choose service",popular:"Popular services",all:"All services",viewAll:"View all",viewLess:"Show popular",heroTitle:"Help is closer than you think.",heroText:"Repairs, home care and everyday services in Batticaloa.",heroKicker:"YOUR LOCAL SERVICE NETWORK",heroAction:"Browse services",available:"Available",offline:"Offline",from:"From",results:"Available providers",empty:"No matching providers.",pick:"Choose provider",openRequest:"Request any nearby provider",details:"Booking details",scope:"Select the work you need",estimate:"Estimated price",estimateNote:"Indicative price for one unit of each selected service. Confirm the final scope and cost with your provider.",address:"Demo address",problem:"Describe the work",time:"Select a time",noSlots:"No free slots on this date. Choose another date, or request a time at least 4 days ahead.",manualTime:"Request a different time",review:"Review booking",confirm:"Confirm booking",back:"Back",cancel:"Cancel booking",sent:"Booking saved to the shared database.",noBookings:"No bookings yet.",status:"Status",pending:"Awaiting acceptance",accepted:"Confirmed",on_the_way:"On the way",in_progress:"In progress",completed:"Completed",cancelled:"Cancelled",rating:"Rating",rate:"Submit rating",dispute:"Report an issue",reason:"Describe the issue",send:"Send",chat:"Chat",noMessages:"No conversations yet.",message:"Write a message",application:"Provider application",applicationText:"Send a fictional provider application for admin review.",submit:"Submit",name:"Account",loginRequired:"Select a demo customer account before booking.",signInPrompt:"Sign in with a fictional account to use this workspace.",incoming:"Requests",active:"Active jobs",done:"Completed jobs",accept:"Accept request",next:"Update status",finish:"Complete job",amount:"Final amount (LKR)",online:"Available for work",applications:"Applications",disputes:"Disputes",audit:"Audit history",approve:"Approve",reject:"Reject",resolve:"Resolve",decision:"Resolution details",success:"Saved successfully.",error:"Could not complete the action.",noItems:"Nothing to show yet.",accountPanel:"Choose a test role. Switching accounts signs out the current session.",slots:"Available times",jobs:"jobs",approved:"Approved",rejected:"Rejected",resolved:"Resolved",open:"Open",localTime:"Sri Lanka time",loading:"Loading…",reviewNote:"Check the details before confirming. No real request is sent.",demoDisabled:"Connected demo is disabled. Start the local server with --demo.",goHome:"Back to services",browse:"Browse",contact:"Customer",noScope:"No price items selected",total:"Total estimate",refresh:"Refresh",demoProvider:"Demo provider",demoCustomer:"Demo customer",demoAdmin:"Demo administrator",close:"Close"},
ta:{notice:"Connected demo · மாதிரி database. உண்மையான விபரங்களைப் பதிவிட வேண்டாம்.",footer:"மாதிரி மட்டுமே — உண்மையான சேவை பதிவோ பணப் பரிமாற்றமோ இல்லை.",account:"Demo கணக்கு",signIn:"கணக்கை மாற்று / Login",signOut:"வெளியேறு",guest:"விருந்தினர்",home:"முகப்பு",services:"சேவைகள்",bookings:"என் பதிவுகள்",messages:"செய்திகள்",apply:"சேவை வழங்க இணைக",provider:"சேவை வழங்குநர் பகுதி",admin:"நிர்வாகப் பகுதி",find:"உங்களுக்கு என்ன சேவை தேவை?",area:"பகுதி",date:"திகதி",search:"சேவையைத் தேடு",allAreas:"அனைத்துப் பகுதிகள்",chooseService:"சேவையைத் தேர்வு செய்",popular:"பிரபல சேவைகள்",all:"அனைத்து சேவைகள்",viewAll:"எல்லாம் பார்",viewLess:"பிரபலமானவை",heroTitle:"உங்கள் தேவைக்கு உதவி அருகிலேயே.",heroText:"மட்டக்களப்பில் வீட்டு வேலைகள், பழுதுபார்த்தல், பராமரிப்பு.",heroKicker:"உங்கள் அருகிலுள்ள சேவைகள்",heroAction:"சேவைகளைப் பாருங்கள்",available:"கிடைக்கும்",offline:"தற்போது இல்லை",from:"முதல்",results:"சேவை வழங்குநர்கள்",empty:"பொருத்தமான சேவை வழங்குநர் இல்லை.",pick:"தேர்வு செய்",openRequest:"அருகிலுள்ள ஒருவரைக் கோரவும்",details:"பதிவு விபரங்கள்",scope:"தேவையான வேலையைத் தேர்வு செய்",estimate:"உத்தேச விலை",estimateNote:"தேர்வு செய்த ஒவ்வொரு வேலைக்கும் ஒரு அலகுக்கான உத்தேச விலை. இறுதி விலையை சேவை வழங்குநருடன் உறுதி செய்யவும்.",address:"மாதிரி முகவரி",problem:"வேலை பற்றிய விபரம்",time:"நேரத்தைத் தேர்வு செய்",noSlots:"இந்தத் திகதியில் நேரம் இல்லை. வேறு திகதியைத் தேர்வு செய் அல்லது 4 நாட்களுக்குப் பின் நேரம் கோரு.",manualTime:"வேறு நேரம் கோரு",review:"பதிவை சரிபார்",confirm:"பதிவை உறுதிசெய்",back:"பின்செல்",cancel:"பதிவை ரத்து செய்",sent:"பதிவு database-இல் சேமிக்கப்பட்டது.",noBookings:"இன்னும் பதிவுகள் இல்லை.",status:"நிலை",pending:"ஏற்புக்காக காத்திருக்கிறது",accepted:"உறுதி செய்யப்பட்டது",on_the_way:"வழியில்",in_progress:"வேலை நடக்கிறது",completed:"முடிந்தது",cancelled:"ரத்து செய்யப்பட்டது",rating:"மதிப்பீடு",rate:"மதிப்பீடு செய்",dispute:"பிரச்சினையைத் தெரிவி",reason:"பிரச்சினை பற்றிய விபரம்",send:"அனுப்பு",chat:"உரையாடல்",noMessages:"இன்னும் செய்திகள் இல்லை.",message:"செய்தியை எழுதவும்",application:"சேவை வழங்குநர் விண்ணப்பம்",applicationText:"நிர்வாகப் பரிசீலனைக்கு மாதிரி விண்ணப்பம் அனுப்பு.",submit:"சமர்ப்பி",name:"கணக்கு",loginRequired:"பதிவு செய்ய demo வாடிக்கையாளர் கணக்கைத் தேர்வு செய்.",signInPrompt:"இந்தப் பகுதியைப் பயன்படுத்த demo கணக்கைத் தேர்வு செய்.",incoming:"கோரிக்கைகள்",active:"நடக்கும் வேலைகள்",done:"முடிந்த வேலைகள்",accept:"கோரிக்கையை ஏற்கவும்",next:"நிலையை மாற்று",finish:"வேலையை முடி",amount:"இறுதித் தொகை (LKR)",online:"வேலைக்குத் தயார்",applications:"விண்ணப்பங்கள்",disputes:"பிரச்சினைகள்",audit:"செயல் வரலாறு",approve:"அங்கீகரி",reject:"நிராகரி",resolve:"தீர்வு வழங்கு",decision:"தீர்வு விபரம்",success:"சேமிக்கப்பட்டது.",error:"செயலை முடிக்க முடியவில்லை.",noItems:"விபரங்கள் இல்லை.",accountPanel:"மாதிரி கணக்கைத் தேர்வு செய். கணக்கை மாற்றும்போது தற்போதைய Login முடியும்.",slots:"கிடைக்கும் நேரங்கள்",jobs:"வேலைகள்",approved:"அங்கீகரிக்கப்பட்டது",rejected:"நிராகரிக்கப்பட்டது",resolved:"தீர்க்கப்பட்டது",open:"திறந்துள்ளது",localTime:"இலங்கை நேரம்",loading:"ஏற்றப்படுகிறது…",reviewNote:"உறுதி செய்வதற்கு முன் விபரங்களைச் சரிபார். உண்மையான கோரிக்கை அனுப்பப்படாது.",demoDisabled:"Connected demo இயக்கப்படவில்லை. --demo மூலம் local server-ஐத் தொடங்கு.",goHome:"சேவைகளுக்குச் செல்",browse:"சேவைகள்",contact:"வாடிக்கையாளர்",noScope:"வேலை விலை தேர்வு செய்யப்படவில்லை",total:"மொத்த உத்தேச விலை",refresh:"புதுப்பி",demoProvider:"மாதிரி சேவை வழங்குநர்",demoCustomer:"மாதிரி வாடிக்கையாளர்",demoAdmin:"மாதிரி நிர்வாகி",close:"மூடு"},
si:{notice:"Connected demo · නියැදි දත්ත පමණි. සැබෑ තොරතුරු ඇතුළත් නොකරන්න.",footer:"නියැදියක් පමණි — සැබෑ ඉල්ලීම් හෝ ගෙවීම් නැත.",account:"Demo ගිණුම",signIn:"ගිණුම මාරු කරන්න",signOut:"ඉවත් වන්න",guest:"අමුත්තා",home:"මුල් පිටුව",services:"සේවා",bookings:"මගේ වෙන්කිරීම්",messages:"පණිවිඩ",apply:"සේවා සපයන්නෙකු වන්න",provider:"සේවා සපයන්නා",admin:"පරිපාලනය",find:"ඔබට අවශ්‍ය සේවාව කුමක්ද?",area:"ප්‍රදේශය",date:"දිනය",search:"සේවාව සොයන්න",allAreas:"සියලු ප්‍රදේශ",chooseService:"සේවාව තෝරන්න",popular:"ජනප්‍රිය සේවා",all:"සියලු සේවා",viewAll:"සියල්ල බලන්න",viewLess:"ජනප්‍රිය සේවා",heroTitle:"ඔබට අවශ්‍ය සහය, ඔබ ළඟම.",heroText:"මඩකලපුවේ නිවාස අලුත්වැඩියා සහ දෛනික සේවා.",heroKicker:"ඔබේ ප්‍රදේශයේ සේවා",heroAction:"සේවා බලන්න",available:"ලබාගත හැක",offline:"දැනට නොමැත",from:"සිට",results:"සේවා සපයන්නන්",empty:"ගැළපෙන සේවා සපයන්නෙකු නැත.",pick:"තෝරන්න",openRequest:"ළඟම සේවා සපයන්නෙකු ඉල්ලන්න",details:"වෙන්කිරීමේ විස්තර",scope:"අවශ්‍ය වැඩ තෝරන්න",estimate:"ඇස්තමේන්තු මිල",estimateNote:"තෝරාගත් එක් එක් වැඩ අයිතමයට ඒකක මිලකි. අවසන් මිල සපයන්නා සමඟ තහවුරු කරන්න.",address:"නියැදි ලිපිනය",problem:"වැඩේ විස්තරය",time:"වේලාව තෝරන්න",noSlots:"මෙම දිනයට හිස් වේලාවක් නැත. වෙනත් දිනයක් හෝ දින 4කට පසු වේලාවක් තෝරන්න.",manualTime:"වෙනත් වේලාවක් ඉල්ලන්න",review:"විස්තර පරීක්ෂා කරන්න",confirm:"තහවුරු කරන්න",back:"ආපසු",cancel:"අවලංගු කරන්න",sent:"වෙන්කිරීම දත්ත ගබඩාවට සුරකින ලදී.",noBookings:"වෙන්කිරීම් නැත.",status:"තත්ත්වය",pending:"පිළිගැනීම බලාපොරොත්තුවෙන්",accepted:"තහවුරු කර ඇත",on_the_way:"ගමන් කරමින්",in_progress:"වැඩ කරමින්",completed:"අවසන්",cancelled:"අවලංගුයි",rating:"ඇගයීම",rate:"ඇගයීම යවන්න",dispute:"ගැටලුවක් වාර්තා කරන්න",reason:"ගැටලුව විස්තර කරන්න",send:"යවන්න",chat:"කතාබහ",noMessages:"පණිවිඩ නැත.",message:"පණිවිඩය ලියන්න",application:"සේවා සපයන්නාගේ අයදුම්පත",applicationText:"පරිපාලන පරීක්ෂාවට නියැදි අයදුම්පතක් යවන්න.",submit:"ඉදිරිපත් කරන්න",name:"ගිණුම",loginRequired:"වෙන්කිරීමට නියැදි පාරිභෝගික ගිණුමක් තෝරන්න.",signInPrompt:"මෙම කොටසට නියැදි ගිණුමක් තෝරන්න.",incoming:"ඉල්ලීම්",active:"සක්‍රීය වැඩ",done:"අවසන් වැඩ",accept:"ඉල්ලීම පිළිගන්න",next:"තත්ත්වය වෙනස් කරන්න",finish:"වැඩය අවසන් කරන්න",amount:"අවසන් මුදල (LKR)",online:"වැඩට සූදානම්",applications:"අයදුම්පත්",disputes:"ගැටලු",audit:"ක්‍රියා සටහන්",approve:"අනුමත කරන්න",reject:"ප්‍රතික්ෂේප කරන්න",resolve:"විසඳන්න",decision:"විසඳුම",success:"සුරකින ලදී.",error:"ක්‍රියාව අවසන් කළ නොහැක.",noItems:"විස්තර නැත.",accountPanel:"නියැදි ගිණුමක් තෝරන්න. ගිණුම මාරු කළ විට පෙර සැසිය අවසන් වේ.",slots:"ලබාගත හැකි වේලාවන්",jobs:"වැඩ",approved:"අනුමතයි",rejected:"ප්‍රතික්ෂේපයි",resolved:"විසඳා ඇත",open:"විවෘතයි",localTime:"ශ්‍රී ලංකා වේලාව",loading:"පූරණය වෙමින්…",reviewNote:"තහවුරු කිරීමට පෙර විස්තර පරීක්ෂා කරන්න. සැබෑ ඉල්ලීමක් යවන්නේ නැත.",demoDisabled:"Connected demo අක්‍රීයයි. --demo සමඟ local server ආරම්භ කරන්න.",goHome:"සේවා වෙත",browse:"සේවා",contact:"පාරිභෝගිකයා",noScope:"මිල අයිතම තෝරා නැත",total:"මුළු ඇස්තමේන්තුව",refresh:"යාවත්කාලීන කරන්න",demoProvider:"නියැදි සේවා සපයන්නා",demoCustomer:"නියැදි පාරිභෝගිකයා",demoAdmin:"නියැදි පරිපාලක",close:"වසන්න"}
};
const photos=new Set(["electrician","plumber","ac","cleaner","carpenter","painter","landscaping","doctor","mason"]);
const popular=["electrician","plumber","ac","cleaner","carpenter","painter","mason","doctor"];
const areaLabels={ta:{"Batticaloa Town":"மட்டக்களப்பு நகரம்",Kallady:"கல்லடி",Kattankudy:"காத்தான்குடி",Eravur:"ஏறாவூர்",Arayampathy:"ஆரையம்பதி",Valaichchenai:"வாழைச்சேனை",Chenkalady:"செங்கலடி",Kaluwanchikudy:"களுவாஞ்சிக்குடி"},si:{"Batticaloa Town":"මඩකලපුව",Kallady:"කල්ලඩි",Kattankudy:"කාත්තන්කුඩි",Eravur:"එරාවූර්",Arayampathy:"ආරයම්පති",Valaichchenai:"වාලච්චේන",Chenkalady:"චෙන්කලඩි",Kaluwanchikudy:"කළුවංචිකුඩි"}};
const taShort={electrician:"மின் வேலை",plumber:"குழாய் வேலை",ac:"AC சேவை",cleaner:"வீடு சுத்தம்",carpenter:"தச்சு வேலை",painter:"பெயிண்ட்",mason:"மேசன் வேலை",doctor:"மருத்துவர்",landscaping:"தோட்ட வேலை","tile-layer":"டைல்ஸ் வேலை",welder:"வெல்டிங்"};
const state={lang:"en",services:[],areas:[],accounts:[],actor:null,token:null,view:"home",all:false,filter:{category:"electrician",area:"",date:""},providers:[],slots:[],draft:null,bookings:[],threads:[],thread:null,messages:[],admin:null,busy:false};
try{const l=localStorage.getItem("fixon-connected-lang");if(l&&translations[l])state.lang=l;}catch{}
const t=k=>translations[state.lang][k]||translations.en[k]||k;
const label=id=>{const s=state.services.find(x=>x.id===id);return s?(state.lang==="ta"&&taShort[id]||s[state.lang]||s.en):id};
const area=a=>areaLabels[state.lang]?.[a]||a;
const money=v=>"LKR "+Number(v||0).toLocaleString("en-LK");
const fmt=ms=>new Intl.DateTimeFormat(locale[state.lang],{timeZone:"Asia/Colombo",dateStyle:"medium",timeStyle:"short"}).format(ms);
const dateKey=(ms=Date.now())=>{const p=new Intl.DateTimeFormat("en",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(ms);const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return `${o.year}-${o.month}-${o.day}`;};
const timeKey=ms=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Colombo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(ms);
const toMs=(d,time)=>Date.parse(`${d}T${time}:00+05:30`);
const endpoint=(...p)=>"/api/"+p.map(encodeURIComponent).join("/");
const options=(items,current,fn=x=>x,display=x=>x)=>items.map(x=>`<option value="${esc(fn(x))}"${fn(x)===current?" selected":""}>${esc(display(x))}</option>`).join("");
const categoryOptions=id=>options(state.services,id,x=>x.id,x=>label(x.id));
const areaOptions=(value,includeAll=false)=>(includeAll?`<option value="">${esc(t("allAreas"))}</option>`:"")+options(state.areas,value,x=>x,area);
const photo=(id,cls="connected-photo")=>photos.has(id)?`<img class="${cls}" src="assets/photos/${id}.webp" alt="" loading="lazy" width="550" height="306">`:`<span class="${cls} service-symbol" aria-hidden="true" style="display:grid;place-items:center;background:var(--soft);font-size:32px">+</span>`;
const button=(key,attrs="",primary=false)=>`<button type="button" class="btn ${primary?"btn-main":"btn-line"}" ${attrs}>${esc(t(key))}</button>`;
const empty=k=>`<div class="empty">${esc(t(k))}</div>`;
const heading=(key,back="")=>`<div class="subbar">${back?button("back",`data-view="${back}"`):""}<h1>${esc(t(key))}</h1></div>`;
const status=b=>`<span class="status-text">${esc(t(b.status))}</span>`;
const roleHome=()=>state.actor?.role==="provider"?"provider":state.actor?.role==="admin"?"admin":"home";
async function api(path,body,token=state.token){
 const headers={Accept:"application/json"};
 if(token)headers.Authorization="Bearer "+token;
 if(body!==undefined)headers["Content-Type"]="application/json";
 const res=await fetch(path,{method:body===undefined?"GET":"POST",headers,...(body===undefined?{}:{body:JSON.stringify(body)}),cache:"no-store"});
 const result=await res.json();
 if(!res.ok){const e=new Error(result.error||"request_failed");e.status=res.status;throw e;}
 return result;
}
function alert(msg,error=false){const e=$("#alert");e.hidden=false;e.dataset.error=String(error);e.textContent=msg;}
function clearAlert(){$("#alert").hidden=true;}
function report(error){alert(`${t("error")} ${String(error.message||error).replaceAll("_"," ")}`,true);}
async function act(fn){if(state.busy)return;state.busy=true;const target=document.activeElement; if(target?.tagName==="BUTTON")target.disabled=true;clearAlert();try{await fn();}catch(e){report(e);}finally{state.busy=false;if(target?.isConnected&&target.tagName==="BUTTON")target.disabled=false;}}
function nav(){
 let tabs=state.actor?.role==="provider"?[["provider","provider"],["messages","messages"],["home","browse"]]:state.actor?.role==="admin"?[["admin","admin"],["home","browse"]]:[["home","home"],["providers","services"],["my","bookings"],["messages","messages"]];
 const icons={home:"M3 11l9-8 9 8M5 10v11h14V10",providers:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",my:"M5 4h14v17H5zM8 8h8M8 12h8M8 16h5",messages:"M3 4h18v13h-8l-5 4v-4H3z",provider:"M14 7a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z",admin:"M12 2l8 3v6c0 6-8 10-8 10S4 17 4 11V5z"};
 const make=(mobile)=>tabs.map(([v,k])=>`<button type="button" data-view="${v}" aria-current="${state.view===v?"page":"false"}">${mobile?`<span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[v]||icons.home}"/></svg></span>`:""}<span>${esc(t(k))}</span></button>`).join("");
 $("#desktopNav").innerHTML=make(false);$("#mobileNav").innerHTML=make(true);$("#mobileNav").style.gridTemplateColumns=`repeat(${tabs.length},minmax(0,1fr))`;
 $("#noticeText").textContent=t("notice");$("#footerText").textContent=t("footer");
 $("#accountToggle").setAttribute("aria-label",t("account"));
 $$languages();renderAccounts();
}
function $$languages(){document.documentElement.lang=state.lang;document.querySelectorAll("[data-language]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.language===state.lang)));}
function accountName(a){if(!a)return t("guest");if(a.role==="provider")return `${t("demoProvider")} · ${label(a.category)} · ${area(a.area)}`;if(a.role==="admin")return t("demoAdmin");return a.id==="customer-other"?`${t("demoCustomer")} 2`:`${t("demoCustomer")} 1`;}
function renderAccounts(){
 $("#accountPanel").innerHTML=`<div class="detail-row"><div><b>${esc(t("account"))}: ${esc(accountName(state.accounts.find(a=>a.id===state.actor?.id)))}</b><p class="note">${esc(t("accountPanel"))}</p></div>${button("close",'data-action="close-account"')}</div><form id="accountForm" class="role-controls" style="margin-top:10px"><label class="f">${esc(t("name"))}<select id="accountSelect" name="account" class="inp" required>${options(state.accounts,state.actor?.id||"customer-demo",a=>a.id,accountName)}</select></label><button class="btn btn-main" type="submit">${esc(t("signIn"))}</button>${state.actor?button("signOut",'data-action="logout"'):""}</form>`;
}
function renderHome(){
 const chosen=state.all?state.services:popular.map(id=>state.services.find(s=>s.id===id)).filter(Boolean);
 return `<div class="home-lead"><form id="searchForm" class="search"><h2>${esc(t("find"))}</h2><label class="field">${esc(t("chooseService"))}<select name="category" class="inp">${categoryOptions(state.filter.category)}</select></label><label class="field">${esc(t("area"))}<select name="area" class="inp">${areaOptions(state.filter.area,true)}</select></label><label class="field">${esc(t("date"))}<input name="date" class="inp" type="date" min="${dateKey()}" value="${esc(state.filter.date)}"></label><button class="btn btn-main" type="submit">${esc(t("search"))}</button></form><section class="banner"><div class="slides"><article class="slide s1"><div class="feature-copy"><p class="k">${esc(t("heroKicker"))}</p><h2>${esc(t("heroTitle"))}</h2><p>${esc(t("heroText"))}</p>${button("heroAction",'data-action="browse-services"',true)}</div><img class="hero-art" src="assets/photos/landscaping.webp" alt="" width="550" height="306"></article></div></section></div>
 <section class="sec" id="catalogSection"><div class="head"><h2>${esc(t(state.all?"all":"popular"))}</h2>${button(state.all?"viewLess":"viewAll",'data-action="toggle-all"')}</div><div class="tiles ${state.all?"":"popular"}">${chosen.map(c=>`<div class="tile"><button class="tile-main" type="button" data-category="${esc(c.id)}">${photo(c.id,"service-photo")}<span class="tname">${esc(label(c.id))}<span class="tile-arrow" aria-hidden="true">›</span></span></button></div>`).join("")}</div></section>
 <section class="sec"><div class="band"><h2>${esc(t("apply"))}</h2>${button("apply",'data-view="apply"',true)}</div></section>`;
}
async function loadProviders(){
 const q=new URLSearchParams({category:state.filter.category});
 if(state.filter.area)q.set("area",state.filter.area);
 const list=await api("/api/providers?"+q);
 if(state.filter.date){
 const dated=await Promise.all(list.map(async p=>({...p,slots:await api(endpoint("providers",p.id,"availability")+"?date="+encodeURIComponent(state.filter.date))})));
 state.providers=dated.filter(p=>p.slots.length);
 }else state.providers=list;
}
function renderProviders(){
 return `${heading("results","home")}<form class="formbox booking-fields" id="searchForm"><label class="f">${esc(t("chooseService"))}<select name="category" class="inp">${categoryOptions(state.filter.category)}</select></label><label class="f">${esc(t("area"))}<select name="area" class="inp">${areaOptions(state.filter.area,true)}</select></label><label class="f">${esc(t("date"))}<input name="date" class="inp" type="date" min="${dateKey()}" value="${esc(state.filter.date)}"></label><button type="submit" class="btn btn-main">${esc(t("search"))}</button></form><section class="sec"><div class="head"><h2>${esc(label(state.filter.category))}</h2></div><div class="card-grid">${state.providers.map(p=>`<article class="provider">${photo(p.category)}<h3>${esc(t("demoProvider"))} · ${esc(label(p.category))}</h3><div class="detail-row"><span class="meta2">${esc(area(p.area))}</span><span class="status-text">${esc(t(p.online?"available":"offline"))}</span></div><div class="stats"><div><b>${p.rating?Number(p.rating).toFixed(1):"—"}</b><span>${esc(t("rating"))}</span></div><div><b>${p.jobs}</b><span>${esc(t("jobs"))}</span></div></div><p>${esc(t("from"))} <b>${money(p.rate)}</b></p>${p.slots?`<p class="note">${esc(t("slots"))}: ${p.slots.length}</p>`:""}<div class="row-buttons">${button("pick",`data-pick="${esc(p.id)}"`,true)}${button("chat",`data-chat-provider="${esc(p.id)}"`)}</div></article>`).join("")||empty("empty")}</div><div class="formbox" style="margin-top:16px">${button("openRequest",'data-pick=""')}</div></section>`;
}
function customerRequired(){if(state.actor?.role==="customer")return true;$("#accountPanel").hidden=false;$("#accountToggle").setAttribute("aria-expanded","true");alert(t("loginRequired"),true);return false;}
async function chooseProvider(id){
 if(!customerRequired())return;
 const p=state.providers.find(x=>x.id===id)||null;
 state.draft={provider:p,category:state.filter.category,area:p?.area||state.filter.area||state.areas[0],date:state.filter.date||dateKey(Date.now()+86400000),time:"",slot:null,manual:!p,scope:[],address:"",problem:"",request_key:crypto.randomUUID(),start_ms:null};
 await loadSlots();state.view="booking";render();
}
async function loadSlots(){state.slots=state.draft.provider?await api(endpoint("providers",state.draft.provider.id,"availability")+"?date="+encodeURIComponent(state.draft.date)):[];}
function storeDraft(form){
 const d=state.draft;if(!d||!form)return;
 const f=new FormData(form);d.area=String(f.get("area")||d.area);d.date=String(f.get("date")||d.date);
 d.scope=f.getAll("scope").map(String);d.address=String(f.get("address")||"");d.problem=String(f.get("problem")||"");
 d.manual=!d.provider||f.get("mode")==="manual";d.time=String(f.get("time")||d.time||"");d.slot=f.get("slot")?Number(f.get("slot")):null;
}
function selectedRates(){return(state.draft?.provider?.rates||[]).filter(r=>state.draft.scope.includes(r.id));}
function estimate(){return selectedRates().reduce((s,r)=>s+r.price,0);}
function renderBooking(){
 const d=state.draft;if(!d)return empty("noItems");
 const slotHtml=state.slots.map(s=>`<label><input type="radio" name="slot" value="${s.start_ms}"${d.slot===s.start_ms?" checked":""}>${esc(timeKey(s.start_ms))} – ${esc(timeKey(s.end_ms))}</label>`).join("");
 return `<div class="compact">${heading("details","providers")}<div class="chosen">${photo(d.category,"chosen-photo")}<div><b>${esc(label(d.category))}</b><p class="meta2">${esc(d.provider?t("demoProvider")+" · "+area(d.area):t("openRequest"))}</p></div></div><form id="bookingForm" class="formbox booking-fields" style="margin-top:14px">
 <label class="f">${esc(t("area"))}<select name="area" class="inp" ${d.provider?"disabled":""}>${areaOptions(d.area)}</select></label>
 <label class="f">${esc(t("date"))}<input name="date" id="bookingDate" class="inp" type="date" required min="${dateKey()}" value="${esc(d.date)}"></label>
 <div class="full"><h3>${esc(t("time"))}</h3><p class="note">${esc(t("localTime"))}</p>${d.provider?`<div class="role-controls" style="margin:8px 0"><label><input name="mode" type="radio" value="slot"${!d.manual?" checked":""}> ${esc(t("slots"))}</label><label><input name="mode" type="radio" value="manual"${d.manual?" checked":""}> ${esc(t("manualTime"))}</label></div>`:""}${d.manual?`<input name="time" type="time" class="inp" value="${esc(d.time)}" required>`:`<div class="slot-group">${slotHtml||`<p class="note">${esc(t("noSlots"))}</p>`}</div>`}</div>
 ${d.provider?`<div class="full"><h3>${esc(t("scope"))}</h3><div style="margin-top:10px">${d.provider.rates.map(r=>`<label class="scope-option"><input name="scope" type="checkbox" value="${esc(r.id)}"${d.scope.includes(r.id)?" checked":""}><span>${esc(r.name)}<br><small>${esc(r.unit)}</small></span><b>${money(r.price)}</b></label>`).join("")}</div><div class="detail-row"><b>${esc(t("estimate"))}</b><b id="estimateTotal">${money(estimate())}</b></div><p class="note">${esc(t("estimateNote"))}</p></div>`:""}
 <label class="f full">${esc(t("address"))}<input name="address" class="inp" required minlength="4" maxlength="300" value="${esc(d.address)}" autocomplete="off"></label>
 <label class="f full">${esc(t("problem"))}<textarea name="problem" class="inp" required minlength="6" maxlength="1000">${esc(d.problem)}</textarea></label>
 <button type="submit" class="btn btn-main full">${esc(t("review"))}</button></form></div>`;
}
function renderReview(){
 const d=state.draft;const kv=(k,v)=>`<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`;
 return `<div class="compact">${heading("review","booking")}<div class="formbox review-grid"><p>${esc(t("reviewNote"))}</p><dl class="kv">${kv("chooseService",label(d.category))}${kv("area",area(d.area))}${kv("time",fmt(d.start_ms))}${kv("address",d.address)}${kv("problem",d.problem)}${kv("estimate",money(estimate()))}</dl>${selectedRates().map(r=>`<div class="detail-row"><span>${esc(r.name)} · ${esc(r.unit)}</span><b>${money(r.price)}</b></div>`).join("")}<p class="note">${esc(t("estimateNote"))}</p>${button("confirm",'data-action="confirm-booking"',true)}</div></div>`;
}
async function loadBookings(){state.bookings=await api("/api/bookings");}
const nextMap={pending:"accepted",accepted:"on_the_way",on_the_way:"in_progress",in_progress:"completed"};
function bookingCard(b,providerMode=false){
 let controls="";
 if(providerMode&&nextMap[b.status]){
 const target=nextMap[b.status];
 controls+=`<form class="statusForm row-buttons" data-booking="${esc(b.id)}" data-target="${target}">${target==="completed"?`<label class="f">${esc(t("amount"))}<input class="inp" type="number" name="amount" min="1" max="10000000" value="${Math.max(b.estimate||1500,1)}" required></label>`:""}<button type="submit" class="btn btn-main">${esc(t(target==="accepted"?"accept":target==="completed"?"finish":"next"))}${target!=="accepted"&&target!=="completed"?` · ${esc(t(target))}`:""}</button></form>`;
 }else if(!providerMode){
 if(["pending","accepted"].includes(b.status))controls+=button("cancel",`data-cancel="${esc(b.id)}"`);
 if(b.status==="completed"&&!b.rating)controls+=`<form class="ratingForm row-buttons" data-booking="${esc(b.id)}"><label class="f">${esc(t("rating"))}<select name="stars" class="inp">${[5,4,3,2,1].map(n=>`<option value="${n}">${n} / 5</option>`).join("")}</select></label><button type="submit" class="btn btn-main">${esc(t("rate"))}</button></form>`;
 if(b.status==="completed")controls+=`<details><summary>${esc(t("dispute"))}</summary><form class="disputeForm" data-booking="${esc(b.id)}"><label class="f">${esc(t("reason"))}<textarea class="inp" name="reason" minlength="6" required maxlength="1000"></textarea></label><button class="btn btn-line" type="submit">${esc(t("send"))}</button></form></details>`;
 }
 if(b.provider_id&&!providerMode)controls+=button("chat",`data-chat-provider="${esc(b.provider_id)}"`);
 if(providerMode&&b.customer_id)controls+=button("chat",`data-chat-customer="${esc(b.customer_id)}"`);
 const stages=["pending","accepted","on_the_way","in_progress","completed"];const position=stages.indexOf(b.status);
 return `<article class="provider"><div><div class="detail-row"><span class="meta2">FX-${esc(b.id.slice(0,8).toUpperCase())}</span>${status(b)}</div><h3>${esc(label(b.category))}</h3><p class="meta2">${esc(area(b.area))} · ${esc(fmt(b.start_ms))}</p>${b.address?`<p>${esc(b.address)}</p>`:""}<p>${esc(b.problem)}</p>${b.scope?.length?`<p class="meta2">${b.scope.map(r=>esc(r.name)).join(" · ")}</p>`:""}${b.amount?`<p><b>${money(b.amount)}</b></p>`:b.estimate?`<p>${esc(t("estimate"))}: ${money(b.estimate)}</p>`:""}${position>=0?`<div class="bsteps" role="img" aria-label="${esc(t(b.status))}" style="margin:12px 0">${stages.map((s,i)=>`<i class="${i<=position?"on":""}"></i>`).join("")}</div>`:""}${b.rating?`<p>${esc(t("rating"))}: ${b.rating}/5</p>`:""}</div><div class="row-buttons">${controls}</div></article>`;
}
function renderMy(){return `${heading("bookings","home")}<div class="detail-row" style="margin-bottom:14px">${button("refresh",'data-action="refresh"')}</div><div class="card-grid">${state.bookings.map(b=>bookingCard(b)).join("")||empty("noBookings")}</div>`;}
function renderProvider(){
 const incoming=state.bookings.filter(b=>b.status==="pending"),active=state.bookings.filter(b=>["accepted","on_the_way","in_progress"].includes(b.status)),done=state.bookings.filter(b=>b.status==="completed");
 const me=state.accounts.find(a=>a.id===state.actor.id);
 return `${heading("provider")}<div class="formbox detail-row"><div><h3>${esc(accountName(me))}</h3><p class="note">${esc(t("online"))}</p></div><div class="row-buttons">${button("available",'data-online="true"',true)}${button("offline",'data-online="false"')}${button("refresh",'data-action="refresh"')}</div></div><div class="metrics">${[[incoming.length,"incoming"],[active.length,"active"],[done.length,"done"]].map(([n,k])=>`<div class="metric"><b>${n}</b><span>${esc(t(k))}</span></div>`).join("")}</div>${[[incoming,"incoming"],[active,"active"],[done,"done"]].map(([rows,k])=>`<h2 class="section-title">${esc(t(k))}</h2><div class="rolelist">${rows.map(b=>bookingCard(b,true)).join("")||empty("noItems")}</div>`).join("")}`;
}
async function loadThreads(){state.threads=await api("/api/chat");}
async function openChat(provider,customer){
 if(!state.actor||!["customer","provider"].includes(state.actor.role)){if(!customerRequired())return;}
 if(state.actor.role==="customer"){customer=state.actor.id;if(!provider)return;}
 else {provider=state.actor.id;if(!customer)return;}
 state.thread={customer,provider};
 state.messages=await api(endpoint("chat",customer,provider));state.view="messages";await loadThreads();render();
}
function renderMessages(){
 const list=state.threads.map(r=>`<button class="btn btn-line" type="button" data-thread-customer="${esc(r.customer_id)}" data-thread-provider="${esc(r.provider_id)}">${esc(state.actor.role==="provider"?r.customer_name:r.provider_name)}</button>`).join("");
 const messageList=state.messages.map(m=>`<div class="m ${m.sender_id===state.actor.id?"c":"p"}">${esc(m.body)}</div>`).join("");
 return `<div class="compact">${heading("messages",roleHome())}<div class="formbox"><div class="row-buttons">${list||empty("noMessages")}</div>${state.thread?`<div class="chatlog">${messageList||empty("noMessages")}</div><form id="chatForm" class="chatin"><input name="message" aria-label="${esc(t("message"))}" class="inp" required maxlength="400" placeholder="${esc(t("message"))}" autocomplete="off"><button class="btn btn-main" type="submit">${esc(t("send"))}</button></form>${button("refresh",'data-action="refresh-chat"')}`:""}</div></div>`;
}
function renderApply(){return `<div class="compact">${heading("application","home")}<div class="formbox"><p>${esc(t("applicationText"))}</p><form id="applyForm" class="booking-fields" style="margin-top:14px"><label class="f">${esc(t("chooseService"))}<select name="category" class="inp">${categoryOptions("electrician")}</select></label><label class="f">${esc(t("area"))}<select name="area" class="inp">${areaOptions(state.areas[0])}</select></label><button class="btn btn-main full" type="submit">${esc(t("submit"))}</button></form></div></div>`;}
function renderAdmin(){
 const a=state.admin||{applications:[],disputes:[],audit:[]};
 return `${heading("admin")}<div class="detail-row">${button("refresh",'data-action="refresh"')}</div><div class="metrics">${[[a.applications.length,"applications"],[a.disputes.length,"disputes"],[state.bookings.length,"bookings"]].map(([n,k])=>`<div class="metric"><b>${n}</b><span>${esc(t(k))}</span></div>`).join("")}</div><h2 class="section-title">${esc(t("applications"))}</h2><div class="rolelist">${a.applications.map(x=>`<article class="provider"><div><h3>${esc(label(x.category))} · ${esc(area(x.area))}</h3><p>${esc(t(x.status))}</p></div><div class="row-buttons">${x.status==="pending"?button("approve",`data-review-app="${esc(x.id)}" data-decision="approved"`,true)+button("reject",`data-review-app="${esc(x.id)}" data-decision="rejected"`):""}</div></article>`).join("")||empty("noItems")}</div><h2 class="section-title">${esc(t("disputes"))}</h2><div class="rolelist">${a.disputes.map(d=>`<article class="provider"><div><p>${esc(d.reason)}</p><p class="meta2">${esc(t(d.status))}</p>${d.decision?`<p>${esc(d.decision)}</p>`:""}</div>${d.status==="open"?`<form class="resolveForm" data-dispute="${esc(d.id)}"><label class="f">${esc(t("decision"))}<input name="decision" class="inp" minlength="3" maxlength="1000" required></label><button type="submit" class="btn btn-main">${esc(t("resolve"))}</button></form>`:""}</article>`).join("")||empty("noItems")}</div><h2 class="section-title">${esc(t("audit"))}</h2><div class="rolelist">${a.audit.map(x=>`<article class="provider"><b>${esc(x.action)}</b><p class="meta2">${esc(fmt(x.at_ms))}</p></article>`).join("")||empty("noItems")}</div>`;
}
function render(){
 nav();const views={home:renderHome,providers:renderProviders,booking:renderBooking,review:renderReview,my:renderMy,provider:renderProvider,messages:renderMessages,apply:renderApply,admin:renderAdmin};
 $("#screen").innerHTML=(views[state.view]||renderHome)();
}
async function go(view){
 if(["my","apply","booking","review"].includes(view)&&!customerRequired())return;
 if(view==="provider"&&state.actor?.role!=="provider"||view==="admin"&&state.actor?.role!=="admin"||view==="messages"&&!state.actor){$("#accountPanel").hidden=false;alert(t("signInPrompt"),true);return;}
 if(view==="messages"&&state.actor?.role==="admin")return;
 if(view==="providers")await loadProviders();
 if(view==="my"||view==="provider"||view==="admin")await loadBookings();
 if(view==="admin")state.admin=await api("/api/admin/overview");
 if(view==="messages"){await loadThreads();if(state.thread)state.messages=await api(endpoint("chat",state.thread.customer,state.thread.provider));}
 state.view=view;render();window.scrollTo({top:0,behavior:"instant"});
}
async function switchAccount(id){
 if(state.token)await api("/api/logout",{},state.token).catch(()=>{});
 state.token=null;state.actor=null;state.thread=null;state.messages=[];state.threads=[];state.bookings=[];state.draft=null;state.admin=null;
 const session=await api("/api/demo/login",{account_id:id},null);state.token=session.token;state.actor=session.account;
 state.accounts=await api("/api/demo/accounts");$("#accountPanel").hidden=true;$("#accountToggle").setAttribute("aria-expanded","false");await go(roleHome());
}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.id==="accountToggle"){$("#accountPanel").hidden=!$("#accountPanel").hidden;b.setAttribute("aria-expanded",String(!$("#accountPanel").hidden));return;}
 if(b.dataset.language){const form=$("#bookingForm");if(form)storeDraft(form);state.lang=b.dataset.language;try{localStorage.setItem("fixon-connected-lang",state.lang)}catch{}render();return;}
 if(b.dataset.view){act(()=>go(b.dataset.view));return;}
 if(b.dataset.category){state.filter.category=b.dataset.category;act(()=>go("providers"));return;}
 if(b.hasAttribute("data-pick")){act(()=>chooseProvider(b.dataset.pick));return;}
 if(b.hasAttribute("data-chat-provider")){act(()=>openChat(b.dataset.chatProvider,null));return;}
 if(b.hasAttribute("data-chat-customer")){act(()=>openChat(null,b.dataset.chatCustomer));return;}
 if(b.dataset.threadCustomer){act(()=>openChat(b.dataset.threadProvider,b.dataset.threadCustomer));return;}
 if(b.dataset.cancel){act(async()=>{await api(endpoint("bookings",b.dataset.cancel,"status"),{status:"cancelled"});await loadBookings();render();alert(t("success"));});return;}
 if(b.hasAttribute("data-online")){act(async()=>{await api("/api/provider/online",{online:b.dataset.online==="true"});alert(t("success"));});return;}
 if(b.dataset.reviewApp){act(async()=>{await api(endpoint("applications",b.dataset.reviewApp,"review"),{decision:b.dataset.decision});state.accounts=await api("/api/demo/accounts");await go("admin");alert(t("success"));});return;}
 if(b.dataset.action){
 switch(b.dataset.action){
 case "close-account":$("#accountPanel").hidden=true;$("#accountToggle").setAttribute("aria-expanded","false");break;
 case "logout":act(async()=>{if(state.token)await api("/api/logout",{});state.token=null;state.actor=null;state.thread=null;state.messages=[];state.threads=[];state.bookings=[];state.draft=null;state.admin=null;$("#accountPanel").hidden=true;$("#accountToggle").setAttribute("aria-expanded","false");await go("home");});break;
 case "browse-services":$("#catalogSection")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});break;
 case "toggle-all":state.all=!state.all;render();break;
 case "refresh":act(()=>go(state.view));break;
 case "refresh-chat":act(async()=>{state.messages=await api(endpoint("chat",state.thread.customer,state.thread.provider));await loadThreads();render();});break;
 case "confirm-booking":act(async()=>{const d=state.draft;if(!d||!customerRequired())return;await api("/api/bookings",{provider_id:d.provider?.id||null,category:d.category,area:d.area,start_ms:d.start_ms,address:d.address,problem:d.problem,scope_ids:d.scope,request_key:d.request_key});state.draft=null;await go("my");alert(t("sent"));});break;
 }
 }
});
document.addEventListener("change",e=>{
 const f=e.target.closest("#bookingForm");if(!f)return;
 storeDraft(f);const d=state.draft;
 if(e.target.name==="date"){d.slot=null;act(async()=>{await loadSlots();render();});}
 else if(e.target.name==="mode"){render();}
 else if(e.target.name==="scope"){const x=$("#estimateTotal");if(x)x.textContent=money(estimate());}
});
document.addEventListener("submit",e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement))return;e.preventDefault();
 act(async()=>{const data=new FormData(f);
 if(f.id==="accountForm"){await switchAccount(String(data.get("account")));return;}
 if(f.id==="searchForm"){state.filter={category:String(data.get("category")),area:String(data.get("area")),date:String(data.get("date")||"")};await go("providers");return;}
 if(f.id==="bookingForm"){storeDraft(f);const d=state.draft;d.start_ms=d.manual?toMs(d.date,d.time):d.slot;if(!Number.isFinite(d.start_ms)||d.start_ms<Date.now()+3600000){alert(t("noSlots"),true);return;}if(d.address.trim().length<4||d.problem.trim().length<6){alert(t("error"),true);return;}state.view="review";render();return;}
 if(f.id==="chatForm"){state.messages=await api(endpoint("chat",state.thread.customer,state.thread.provider),{message:String(data.get("message"))});await loadThreads();render();return;}
 if(f.id==="applyForm"){await api("/api/applications",{category:String(data.get("category")),area:String(data.get("area"))});await go("home");alert(t("success"));return;}
 if(f.classList.contains("statusForm")){const body={status:f.dataset.target};if(f.dataset.target==="completed")body.amount=Number(data.get("amount"));await api(endpoint("bookings",f.dataset.booking,"status"),body);await go("provider");alert(t("success"));return;}
 if(f.classList.contains("ratingForm")){await api(endpoint("bookings",f.dataset.booking,"rating"),{stars:Number(data.get("stars"))});await go("my");alert(t("success"));return;}
 if(f.classList.contains("disputeForm")){await api(endpoint("bookings",f.dataset.booking,"dispute"),{reason:String(data.get("reason"))});await go("my");alert(t("success"));return;}
 if(f.classList.contains("resolveForm")){await api(endpoint("disputes",f.dataset.dispute,"resolve"),{decision:String(data.get("decision"))});await go("admin");alert(t("success"));}
 });
});
(async()=>{try{
 const [health,cat]=await Promise.all([api("/api/health",undefined,null),api("/api/catalog",undefined,null)]);
 if(!health.demo){$("#screen").textContent=t("demoDisabled");return;}
 state.services=cat.services;state.areas=cat.areas;state.accounts=await api("/api/demo/accounts",undefined,null);
 render();
 }catch(e){$("#screen").textContent=t("error");report(e);}
})();
})();
