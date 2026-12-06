import {translations,locale,areaNames,tamilShort,errorKeys,displaySeedText} from "./portal-i18n.js";

const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ICONS={home:"M3 11l9-8 9 8M5 10v11h14V10",grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",search:"M21 21l-4.3-4.3M19 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z",jobs:"M4 7h16v14H4zM9 7V3h6v4M4 12h16M10 12v2h4v-2",calendar:"M3 5h18v16H3zM3 10h18M7 3v4M17 3v4",chat:"M3 4h18v13h-8l-5 4v-4H3z",user:"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",users:"M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a7 7 0 0 1 14 0M16 5a3 3 0 0 1 0 6M17 14a6 6 0 0 1 5 6",shield:"M12 2l8 3v6c0 6-8 10-8 10S4 17 4 11V5zM9 12l2 2 4-4",clock:"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",check:"M4 12l5 5L20 6",wallet:"M3 5h17v15H3zM20 9h2v7h-6a3.5 3.5 0 0 1 0-7z",tag:"M3 3h9l9 9-9 9-9-9zM7 7h.01",file:"M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h8",flag:"M5 22V3M5 4h13l-2 4 2 4H5",news:"M4 3h13v18H4zM17 8h4v11a2 2 0 0 1-2 2M7 7h7M7 11h7M7 15h7",refresh:"M20 11a8 8 0 0 0-14-5L3 9M3 3v6h6M4 13a8 8 0 0 0 14 5l3-3M21 21v-6h-6",right:"M9 5l7 7-7 7",left:"M15 5l-7 7 7 7",pin:"M12 22s8-7 8-12a8 8 0 1 0-16 0c0 5 8 12 8 12zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",plus:"M12 4v16M4 12h16",close:"M6 6l12 12M18 6L6 18",logout:"M10 17l5-5-5-5M15 12H3M14 3h7v18h-7",tool:"M14 7a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z",star:"M12 3l2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.8-5.4 2.8 1-6-4.4-4.3 6.1-.9z",bell:"M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4",power:"M12 2v10M7 5a9 9 0 1 0 10 0",list:"M5 5h14M5 12h14M5 19h14",eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"};
const icon=k=>`<span class="icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${ICONS[k]||ICONS.grid}"/></svg></span>`;
const dataAttrs=obj=>Object.entries(obj||{}).map(([k,v])=>`data-${k.replace(/[A-Z]/g,m=>"-"+m.toLowerCase())}="${esc(v)}"`).join(" ");
const btn=(text,data={},kind="primary",i="")=>`<button type="button" class="btn ${esc(kind)}" ${dataAttrs(data)}>${i?icon(i):""}${esc(text)}</button>`;
const selectOptions=(items,current,value=x=>x,label=x=>x)=>items.map(x=>`<option value="${esc(value(x))}"${String(value(x))===String(current)?" selected":""}>${esc(label(x))}</option>`).join("");
const money=n=>"LKR "+Number(n||0).toLocaleString("en-LK");
const dateKey=(ms=Date.now())=>{const p=new Intl.DateTimeFormat("en",{timeZone:"Asia/Colombo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(ms);const o=Object.fromEntries(p.map(x=>[x.type,x.value]));return `${o.year}-${o.month}-${o.day}`};
const toMs=(day,time)=>Date.parse(`${day}T${time}:00+05:30`);
const timeKey=ms=>new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Colombo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(ms);
const dayLimit=()=>dateKey(Date.now()+180*86400000);
const minToTime=n=>n<0?"08:00":`${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;
const timeToMin=s=>/^\d\d:\d\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
const refNo=b=>"FX-"+String(typeof b==="string"?b:b.id).slice(0,8).toUpperCase();
const activeStatus=s=>["accepted","on_the_way","in_progress"].includes(s);
const photoIds=new Set(["electrician","plumber","ac","cleaner","carpenter","painter","landscaping","doctor","mason"]);
const photo=(id,cls="service-media")=>photoIds.has(id)?`<img class="${esc(cls)}" src="assets/photos/${esc(id)}.webp" alt="" width="550" height="306" loading="lazy">`:`<span class="${esc(cls)}" aria-hidden="true">${icon("tool")}</span>`;
const pageHead=(title,desc="",actions="",eyebrow="")=>`<div class="page-head"><div>${eyebrow?`<div class="eyebrow">${esc(eyebrow)}</div>`:""}<h1>${esc(title)}</h1>${desc?`<p>${esc(desc)}</p>`:""}</div>${actions?`<div class="page-actions">${actions}</div>`:""}</div>`;
const empty=(text,i="list",action="")=>`<div class="empty">${icon(i)}<p>${esc(text)}</p>${action}</div>`;
const field=(label,control,extra="")=>`<label class="field ${esc(extra)}">${esc(label)}${control}</label>`;
const input=(name,value="",type="text",attrs="")=>`<input class="input" name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" ${attrs}>`;
const textarea=(name,value="",attrs="")=>`<textarea class="input" name="${esc(name)}" ${attrs}>${esc(value)}</textarea>`;
const select=(name,opts,attrs="")=>`<select class="input" name="${esc(name)}" ${attrs}>${opts}</select>`;
const row=(label,value)=>`<div class="kv-row"><span>${esc(label)}</span><b>${esc(value??"—")}</b></div>`;
const metric=(label,value,i,go="")=>`<${go?"button type=\"button\"":"div"} class="metric"${go?` data-go="${esc(go)}"`:""}>${icon(i)}<strong>${esc(value)}</strong><span>${esc(label)}</span></${go?"button":"div"}>`;
const sectionHead=(title,action="",subtitle="")=>`<div class="section-head"><div><h2>${esc(title)}</h2>${subtitle?`<p>${esc(subtitle)}</p>`:""}</div>${action}</div>`;
const table=(headers,rows)=>`<div class="table-wrap"><table class="data-table" role="table"><thead role="rowgroup"><tr role="row">${headers.map(h=>`<th scope="col" role="columnheader">${esc(h)}</th>`).join("")}</tr></thead><tbody role="rowgroup">${rows.map(r=>`<tr role="row">${r.map((x,n)=>`<td role="cell"><span class="cell-label" aria-hidden="true">${esc(headers[n])}</span><div class="cell-value">${x}</div></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const endpoint=(...parts)=>"/api/"+parts.map(encodeURIComponent).join("/");
function loadLanguage(){try{const l=localStorage.getItem("fixon-portal-lang");return translations[l]?l:"en"}catch{return"en"}}
function persistLanguage(lang){try{localStorage.setItem("fixon-portal-lang",lang)}catch{}}
let brandIntroduced=false;
function logo(){const motion=brandIntroduced?"":" brand-intro";brandIntroduced=true;return `<a class="brand${motion}" href="portals.html" aria-label="FIX-ON"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none" focusable="false"><rect width="48" height="48" rx="12" fill="#FFD43B"/><path class="brand-stem" fill="#202222" d="M12 12h24l-5 7H20v5h9l-5 7h-4v5h-8z"/><path class="brand-connect" fill="none" stroke="#202222" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" d="m26 34 4.5 4.5L40 27"/></svg></span><span class="brand-copy"><b>FIX-ON</b><small>BATTICALOA</small></span></a>`}
function languages(lang){return `<div class="language" role="group" aria-label="Language">${[["en","EN"],["ta","தமிழ்"],["si","සිං"]].map(([l,name])=>`<button type="button" data-language="${l}" aria-label="${l==="en"?"English":l==="ta"?"Tamil":"Sinhala"}" aria-pressed="${l===lang}">${name}</button>`).join("")}</div>`}
const roleKey={customer:"customerPortal",provider:"workerPortal",admin:"adminPortal"};
function initHub(){
 let lang=loadLanguage();const t=k=>translations[lang][k]||translations.en[k]||k;
 function render(){document.documentElement.lang=lang;$("#portalHeader").innerHTML=`<div class="header-inner">${logo()}<div class="header-actions">${languages(lang)}</div></div>`;$("#demoNotice").textContent=t("demoNotice");$("#main").innerHTML=`<div class="hub-intro"><div class="eyebrow">FIX-ON / BATTICALOA</div><h1>${esc(t("portalHub"))}</h1><p>${esc(t("heroText"))}</p></div><div class="hub-grid">${[["customer","customerDesc","electrician","customer.html"],["provider","workerDesc","carpenter","worker.html"],["admin","adminDesc","","admin.html"]].map(([r,desc,img,url])=>`<a class="hub-card" href="${url}">${img?photo(img,"hub-image"):`<div class="hub-art">${icon("shield")}</div>`}<div class="hub-card-body"><h2>${esc(t(roleKey[r]))}</h2><p>${esc(t(desc))}</p><span class="btn primary">${esc(t("enter"))} ${icon("right")}</span></div></a>`).join("")}</div><p class="hub-note">${esc(t("noPrivateData"))} · <a href="index.html">${esc(t("offlinePreview"))}</a></p>`;$("#portalFooter").innerHTML=`<div class="footer-inner"><b>FIX-ON · Batticaloa</b><span>${esc(t("footer"))}</span></div>`}
 document.addEventListener("click",e=>{const b=e.target.closest("[data-language]");if(b&&translations[b.dataset.language]){lang=b.dataset.language;persistLanguage(lang);render()}});render();
}
function createPortal(role,config){
 const tokenKey=`fixon.portal.${role}.session`;
 const state={role,lang:loadLanguage(),actor:null,token:null,accounts:[],services:[],areas:[],view:config.home,gated:false,busy:false,ready:false,thread:null,threads:[],messages:[]};
 const t=k=>translations[state.lang][k]??translations.en[k]??String(k).replaceAll("_"," ");
 const label=id=>{const s=state.services.find(x=>x.id===id);return s?(state.lang==="ta"&&tamilShort[id]||s[state.lang]||s.en):String(id||"—")};
 const area=a=>areaNames[state.lang]?.[a]||a||"—";
 const fmt=ms=>Number.isFinite(Number(ms))&&ms!=null?new Intl.DateTimeFormat(locale[state.lang],{timeZone:"Asia/Colombo",dateStyle:"medium",timeStyle:"short"}).format(Number(ms)):"—";
 const fmtDay=ms=>new Intl.DateTimeFormat(locale[state.lang],{timeZone:"Asia/Colombo",dateStyle:"medium"}).format(Number(ms));
 const weekday=n=>new Intl.DateTimeFormat(locale[state.lang],{timeZone:"Asia/Colombo",weekday:"long"}).format(Date.UTC(2026,0,5+n,12));
 const unit=u=>t(u==="day"?"dayUnit":u);
 const localized=text=>displaySeedText(text,state.lang);
 const status=s=>`<span class="status" data-state="${esc(s)}">${esc(t(s))}</span>`;
 const categoryOpts=(value,all=false)=>(all?`<option value="">${esc(t("allTypes"))}</option>`:"")+selectOptions(state.services,value,x=>x.id,x=>label(x.id));
 const areaOpts=(value,all=false)=>(all?`<option value="">${esc(t("allAreas"))}</option>`:"")+selectOptions(state.areas,value,x=>x,area);
 const allRoutes=new Set([...config.routes.map(r=>r[0]),...(config.hidden||[])]);
 let toastTimer;
 const notify=(msg,error=false)=>{const el=$("#toast");clearTimeout(toastTimer);el.dataset.error=String(error);el.textContent=msg;el.hidden=false;toastTimer=setTimeout(()=>el.hidden=true,error?7000:4500)};
 function setToken(token){state.token=token;try{if(token)sessionStorage.setItem(tokenKey,token);else sessionStorage.removeItem(tokenKey)}catch{}}
 async function api(path,body,auth=state.token){
   const headers={Accept:"application/json"};if(auth)headers.Authorization="Bearer "+auth;
   if(body!==undefined)headers["Content-Type"]="application/json";
   const res=await fetch(path,{method:body===undefined?"GET":"POST",headers,cache:"no-store",...(body===undefined?{}:{body:JSON.stringify(body)})});
   let value;try{value=await res.json()}catch{value={error:"request_failed"}}
   if(!res.ok){const error=new Error(value.error||"request_failed");error.status=res.status;throw error}return value;
 }
 function resetPrivate(){state.thread=null;state.threads=[];state.messages=[];config.reset?.(ctx)}
 function expire(){setToken(null);state.actor=null;resetPrivate();state.gated=!config.public?.includes(state.view);render()}
 async function act(fn,element){
   if(state.busy||!state.ready)return;
   state.busy=true;$("#main").setAttribute("aria-busy","true");
   if(element?.tagName==="BUTTON")element.disabled=true;
   try{await fn()}catch(error){
     if(error.status===401&&state.token)expire();
     notify(t(errorKeys[error.message]||"networkProblem"),true);
   }finally{state.busy=false;$("#main").removeAttribute("aria-busy");if(element?.isConnected&&element.tagName==="BUTTON")element.disabled=false}
 }
 function name(a){return a?(a.role==="provider"?`${a.display_name} · ${label(a.category)} · ${area(a.area)}`:a.display_name):t("guest")}
 async function accounts(){state.accounts=await api(endpoint("portal",role,"accounts"),undefined,null)}
 function loginForm(){return `<form class="stack" data-form="login"><p class="muted">${esc(t("accountOnly"))}</p>${field(t("chooseAccount"),select("account_id",selectOptions(state.accounts,state.accounts.some(x=>x.id===new URLSearchParams(location.search).get("account"))?new URLSearchParams(location.search).get("account"):state.actor?.id||state.accounts[0]?.id,x=>x.id,name),"required"))}<p class="small-text muted">${esc(t("noPrivateData"))}</p><button type="submit" class="btn primary block"${state.accounts.length?"":" disabled"}>${esc(t("logIn"))}</button></form>`}
 function gate(){return `<div class="login-wrap panel"><div class="login-icon">${icon(role==="admin"?"shield":role==="provider"?"tool":"user")}</div><div class="eyebrow">FIX-ON / ${esc(t(roleKey[role]))}</div><h1>${esc(t("logIn"))}</h1><p class="muted" style="margin-top:8px">${esc(t("roleProtected"))}</p>${loginForm()}${role==="customer"?`<div style="margin-top:12px">${btn(t("home"),{go:"home"},"outline block")}</div>`:""}</div>`}
 function routeButton(r,style="side"){
   const [id,key,i]=r;
   const selected=state.view===id||(config.activeRoute?.(state.view)===id);
   return `<button type="button" data-go="${esc(id)}" aria-label="${esc(t(key))}" aria-current="${selected?"page":"false"}">${style==="header"?"":icon(i)}<span>${esc(t(style==="mobile"&&["bookings","activeJobs","allBookings","requests","applications","overview","messages","feed"].includes(key)?`${key}Nav`:key))}</span></button>`
 }
 function shell(){
   document.documentElement.lang=state.lang;const skip=$(".skip");if(skip)skip.textContent=t("skipContent");document.title=`FIX-ON · ${t(roleKey[role])}`;
   $("#portalHeader").innerHTML=`<div class="header-inner">${logo()}<span class="role-name">${esc(t(roleKey[role]))}</span>${role==="customer"?`<nav class="header-nav" aria-label="${esc(t("navMenu"))}">${config.routes.map(r=>routeButton(r,"header")).join("")}</nav>`:""}<div class="header-actions"><a class="hub-link" href="portals.html">${esc(t("switchPortal"))}</a>${languages(state.lang)}<button class="icon-button" type="button" data-action="account" aria-label="${esc(t("account"))}">${icon("user")}</button></div></div>`;
   $("#demoNotice").textContent=t("demoNotice");
   $("#portalNav").innerHTML=role==="customer"?"":`<div class="side-caption">${esc(t(roleKey[role]))}</div><nav class="side-nav">${config.routes.map(r=>routeButton(r)).join("")}</nav><div class="side-account"><small>${esc(t("signedAs"))}</small><b>${esc(name(state.accounts.find(a=>a.id===state.actor?.id)||state.actor))}</b>${state.actor?btn(t("signOut"),{action:"logout"},"outline small","logout"):btn(t("logIn"),{action:"account"},"primary small","user")}<a class="small-text muted" href="portals.html">${esc(t("switchPortal"))}</a></div>`;
   const mobilePrimary=role==="provider"?["overview","requests","active"]:["overview","applications","bookings"];
   const primary=config.routes.filter(r=>mobilePrimary.includes(r[0]));
   const moreRoutes=config.routes.filter(r=>!mobilePrimary.includes(r[0]));
   $("#mobileNav").innerHTML=role==="customer"?config.routes.filter(r=>!config.mobile||config.mobile.includes(r[0])).map(r=>routeButton(r,"mobile")).join(""):`${primary.map(r=>routeButton(r,"mobile")).join("")}<label class="mobile-more ${moreRoutes.some(r=>r[0]===state.view)?"current":""}">${icon("list")}<span>${esc(t("morePages"))}</span><select data-mobile-route aria-label="${esc(t("morePages"))}"><option value="">${esc(t("morePages"))}</option>${selectOptions(moreRoutes,state.view,r=>r[0],r=>t(r[1]))}</select></label>`;
   $("#portalFooter").innerHTML=`<div class="footer-inner"><b>FIX-ON · Batticaloa</b><span>${esc(t("footer"))}</span><a href="portals.html">${esc(t("switchPortal"))}</a></div>`;
 }
 function formsSnapshot(){return $$("form[data-form]",$("#main")).map(form=>({key:`${form.dataset.form}/${form.dataset.id||""}`,values:$$("input[name],textarea[name],select[name]",form).map(e=>({name:e.name,type:e.type,value:e.value,checked:e.checked}))}))}
 function restoreForms(snap){for(const form of $$("form[data-form]",$("#main"))){const v=snap.find(x=>x.key===`${form.dataset.form}/${form.dataset.id||""}`);if(!v)continue;const fields=$$("input[name],textarea[name],select[name]",form);fields.forEach((e,i)=>{const a=v.values[i];if(a?.name!==e.name||a.type!==e.type)return;if(["checkbox","radio"].includes(e.type))e.checked=a.checked;else if(e.tagName!=="SELECT"||Array.from(e.options).some(o=>o.value===a.value))e.value=a.value})}}
 function render(preserve=false){
   const snap=preserve?formsSnapshot():null;shell();
   $("#main").innerHTML=state.gated?gate():state.view==="messages"?renderChat():config.render(ctx,state.view);
   if(snap)restoreForms(snap);
   config.afterRender?.(ctx,state.view);
   const chat=$(".chat-messages");if(chat)chat.scrollTop=chat.scrollHeight;
 }
 async function go(view,{push=true,focus=true}={}){
   if(!allRoutes.has(view))view=config.home;
   view=config.guard?.(ctx,view)||view;
   if(!allRoutes.has(view))view=config.home;
   const gateNeeded=!state.actor&&!config.public?.includes(view);
   if(!gateNeeded){if(view==="messages")await loadChat();else await config.load?.(ctx,view)}
   state.view=view;state.gated=gateNeeded;
   if(push&&location.hash!==`#${view}`)history.pushState(null,"",`#${view}`);
   else if(!location.hash)history.replaceState(null,"",`#${view}`);
   render();if(focus){$("#main").focus({preventScroll:true});window.scrollTo({top:0,behavior:"instant"})}
 }
 async function refresh(){await go(state.view,{push:false,focus:false})}
 async function login(id){
   const session=await api(endpoint("portal",role,"login"),{account_id:id},null);
   if(session.account.role!==role)throw Error("wrong_portal");
   const had=!!state.actor,prev=state.token;
   if(prev)await api("/api/logout",{},prev).catch(()=>{});
   if(had)resetPrivate();state.actor=session.account;setToken(session.token);await accounts();
   closeModal();await go(had?config.home:state.view,{focus:true});notify(t("success"));
 }
 async function logout(){if(state.token)await api("/api/logout",{},state.token).catch(()=>{});setToken(null);state.actor=null;resetPrivate();closeModal();await go(config.home);notify(t("signOut"))}
 function closeModal(){const d=$("#modal");if(d.open)d.close()}
 function showModal(title,html){
   const d=$("#modal");if(d.open)d.close();
   d.innerHTML=`<div class="modal-head"><h2 id="modalTitle">${esc(title)}</h2><button type="button" data-close-modal aria-label="${esc(t("close"))}">${icon("close")}</button></div>${html}`;
   d.showModal();return d
 }
 async function account(){await accounts();showModal(t("account"),`${state.actor?`<p class="notice" style="margin-bottom:14px">${esc(t("signedAs"))}: ${esc(state.actor.display_name)}</p>`:""}${loginForm()}${state.actor?`<div style="margin-top:12px">${btn(t("signOut"),{action:"logout"},"outline block","logout")}</div>`:""}`)}
 function ask(title,message="",opts={}){
   return new Promise(resolve=>{
     const d=showModal(title,`<form id="confirmForm" class="stack"><p class="muted">${esc(message)}</p>${opts.label?field(opts.label,textarea("reason",opts.value||"",`required minlength="${opts.min||3}" maxlength="${opts.max||300}"`)):""}<div class="actions"><button type="submit" class="btn ${opts.danger?"danger":"primary"}">${esc(opts.confirm||t("confirm"))}</button><button type="button" class="btn outline" data-close-modal>${esc(t("close"))}</button></div></form>`);
     let result=null;
     const form=$("#confirmForm",d);
     form.addEventListener("submit",e=>{e.preventDefault();e.stopPropagation();result=opts.label?new FormData(form).get("reason").trim():true;d.close()});
     d.addEventListener("close",()=>resolve(result),{once:true});
   })
 }
 function bookingSummary(b){const position=["pending","accepted","on_the_way","in_progress","completed"].indexOf(b.status);
   return `<div class="booking-top"><div><div class="ref">${esc(refNo(b))}</div><h3>${esc(label(b.category))}</h3></div>${status(b.status)}</div><div class="job-meta">${icon("pin")}${esc(area(b.area))} ${icon("calendar")}${esc(fmt(b.start_ms))}</div>${b.provider_name&&role!=="provider"?`<p class="small-text muted">${esc(t("workerName"))}: ${esc(b.provider_name)}</p>`:""}${b.customer_name&&role!=="customer"?`<p class="small-text muted">${esc(t("customerName"))}: ${esc(b.customer_name)}</p>`:""}<p>${esc(b.problem)}</p>${position>=0?`<div class="progress" role="img" aria-label="${esc(t(b.status))}">${[0,1,2,3,4].map(i=>`<i class="${i<=position?"on":""}"></i>`).join("")}</div>`:""}${b.amount?`<div class="kv-row"><span>${esc(t("amount"))}</span><b>${money(b.amount)}</b></div>`:b.estimate?`<div class="kv-row"><span>${esc(t("estimate"))}</span><b>${money(b.estimate)}</b></div>`:""}${b.rating?`<p class="small-text strong">${icon("star")} ${b.rating} / 5</p>`:""}${b.dispute?`<div class="notice ${b.dispute.status==="resolved"?"green":""}">${esc(t("dispute"))}: ${esc(t(b.dispute.status))}${b.dispute.decision?`<p>${esc(b.dispute.decision)}</p>`:""}</div>`:""}${b.cancellation?`<div class="notice red">${esc(t("cancelReason"))}: ${esc(b.cancellation.reason)}</div>`:""}`;
 }
 function bookingCard(b,controls=""){return `<article class="booking-card" data-booking-card="${esc(b.id)}">${bookingSummary(b)}<div class="actions">${btn(t("detailsView"),{action:"details",id:b.id},"outline small","eye")}${controls}</div></article>`}
 function bookingDetails(b,extra=""){return `<div class="booking-detail">${bookingSummary(b)}${b.address?row(t("address"),b.address):""}${b.scope?.length?`<div class="stack"><h3>${esc(t("reviewScope"))}</h3>${b.scope.map(r=>row(`${localized(r.name)} · ${unit(r.unit)}`,money(r.price))).join("")}</div>`:""}${b.dispute?`<div class="panel"><h3>${esc(t("dispute"))}</h3><p style="margin-top:6px">${esc(b.dispute.reason)}</p>${b.dispute.decision?`<p class="muted" style="margin-top:8px">${esc(t("decision"))}: ${esc(b.dispute.decision)}</p>`:""}</div>`:""}<h3>${esc(t("timeline"))}</h3><div class="timeline">${(b.events||[]).map(e=>`<div class="timeline-row"><b>${esc(t(e.status))}</b><small>${esc(fmt(e.at_ms))}</small></div>`).join("")||empty(t("noItems"))}</div>${extra}</div>`}
 function details(id){const b=config.getBooking?.(ctx,id);if(b)showModal(t("detailsView"),bookingDetails(b))}
 async function loadChat(){if(!state.actor)return;state.threads=await api("/api/chat");if(state.thread){if(role==="customer")state.thread.customer=state.actor.id;else if(role==="provider")state.thread.provider=state.actor.id;state.messages=await api(endpoint("chat",state.thread.customer,state.thread.provider))}else state.messages=[]}
 async function openChat(customer,provider){
   if(role==="customer"){customer=state.actor?.id||null;if(!provider)return}
   if(role==="provider"){provider=state.actor?.id||null;if(!customer)return}
   state.thread={customer,provider};
   await go("messages");
 }
 function renderChat(){
   if(!state.actor)return gate();
   const list=state.threads.map(r=>`<button type="button" class="thread-button ${state.thread?.customer===r.customer_id&&state.thread?.provider===r.provider_id?"active":""}" data-action="thread" data-customer="${esc(r.customer_id)}" data-provider="${esc(r.provider_id)}">${esc(role==="provider"?r.customer_name:r.provider_name)}<small>${esc(fmt(r.last_ms))}</small></button>`).join("");
   const messages=state.messages.map(m=>`<div class="bubble ${m.sender_id===state.actor.id?"mine":""}">${esc(m.body)}<small>${esc(fmt(m.at_ms))}</small></div>`).join("");
   return `${pageHead(t("messages"),"",btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<div class="chat-layout"><div class="panel"><h3 style="margin-bottom:12px">${esc(t("messages"))}</h3><div class="thread-list">${list||empty(t("noMessages"),"chat")}</div></div><div class="panel">${state.thread?`<div class="chat-messages" role="log" aria-live="polite">${messages||empty(t("noMessages"),"chat")}</div><form class="chat-form" data-form="chat">${input("message","","text",`required maxlength="400" autocomplete="off" aria-label="${esc(t("message"))}" placeholder="${esc(t("message"))}"`)}<button class="btn primary" type="submit">${esc(t("send"))}</button></form>`:empty(t("noMessages"),"chat")}</div></div>`;
 }
 const ctx={state,t,label,localized,area,fmt,fmtDay,weekday,unit,status,categoryOpts,areaOpts,api,act,go,refresh,render,notify,ask,showModal,closeModal,account,bookingCard,bookingDetails,openChat,get isSigned(){return !!state.actor},requireSign(view){if(state.actor)return true;go(view);return false}};
 document.addEventListener("click",e=>{
   const el=e.target.closest("button,[data-close-modal]");if(!el)return;
   if(el.hasAttribute("data-close-modal")){closeModal();return}
   if(!state.ready)return;
   const d=el.dataset;
   if(d.language&&translations[d.language]){if(state.busy)return;config.beforeLanguage?.(ctx);state.lang=d.language;persistLanguage(state.lang);render(true);if($("#modal").open)closeModal();return}
   if(d.go){act(()=>go(d.go),el);return}
   if(!d.action)return;
   const action=d.action;
   if(action==="account"){act(account,el);return}
   if(action==="logout"){act(logout,el);return}
   if(action==="refresh"){act(refresh,el);return}
   if(action==="details"){details(d.id);return}
   if(action==="chat"){act(()=>openChat(d.customer,d.provider),el);return}
   if(action==="thread"){act(()=>openChat(d.customer,d.provider),el);return}
   act(()=>config.action?.(ctx,d,el),el);
 });
 document.addEventListener("submit",e=>{
   const f=e.target;if(!(f instanceof HTMLFormElement)||!f.dataset.form)return;e.preventDefault();
   const data=new FormData(f);const kind=f.dataset.form;
   act(async()=>{
      if(kind==="login"){await login(String(data.get("account_id")));return}
      if(kind==="chat"){
         if(!state.thread)return;
         state.messages=await api(endpoint("chat",state.thread.customer,state.thread.provider),{message:String(data.get("message")||"")});await loadChat();render();return
      }
      await config.submit?.(ctx,kind,f,data)
   },e.submitter);
 });
 document.addEventListener("change",e=>{
   if(!state.ready||state.busy)return;
   if(e.target.hasAttribute("data-mobile-route")){if(e.target.value)act(()=>go(e.target.value));return}
   if(config.change)config.change(ctx,e)
 });
 document.addEventListener("input",e=>{if(state.ready&&!state.busy)config.input?.(ctx,e)});
 window.addEventListener("popstate",()=>{if(state.ready)act(()=>go(location.hash.slice(1)||config.home,{push:false}))});
 async function start(){
   try{
     const [health,cat]=await Promise.all([api("/api/health",undefined,null),api("/api/catalog",undefined,null)]);
     if(!health.demo){$("#main").innerHTML=empty(t("demoDisabled"),"shield");shell();return}
     state.services=cat.services;state.areas=cat.areas;await accounts();
     try{const token=sessionStorage.getItem(tokenKey);if(token){const actor=await api("/api/me",undefined,token);if(actor.role===role){state.actor=actor;state.token=token}else setToken(null)}}catch{setToken(null)}
     state.ready=true;await go(location.hash.slice(1)||config.home,{push:false,focus:false})
   }catch(e){$("#main").innerHTML=empty(t(errorKeys[e.message]||"networkProblem"),"flag");shell()}
 }
 ctx.start=start;return ctx
}
if(document.body.dataset.role==="hub")initHub();

export { $, $$, esc, icon, btn, selectOptions, money, dateKey, dayLimit, toMs, timeKey, minToTime, timeToMin, refNo, activeStatus, photo, pageHead, empty, field, input, textarea, select, row, metric, sectionHead, table, endpoint, createPortal };
