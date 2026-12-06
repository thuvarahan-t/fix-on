import {$,esc,icon,btn,selectOptions,money,dateKey,dayLimit,toMs,timeKey,refNo,activeStatus,photo,pageHead,empty,field,input,textarea,select,row,sectionHead,endpoint,createPortal} from "./portal-core.js";

const model={all:false,catalogQuery:"",filter:{category:"electrician",area:"",date:"",max:"",sort:"recommended",q:""},providers:[],draft:null,slots:[],bookings:[],bookingFilter:"all",applications:[],feed:[],feedFilter:"all",lastBooking:null};
const popular=["electrician","plumber","ac","cleaner","carpenter","painter","mason","doctor"];
const routes=[["home","home","home"],["discover","services","search"],["bookings","bookings","jobs"],["messages","messages","chat"],["feed","feed","news"],["applications","apply","user"]];
const groups={en:["","Healthcare","Building & structure","Repair & finishing","Home services","Garden & outdoor","Materials & professionals"],ta:["","சுகாதாரம்","கட்டுமானம்","பழுதுபார்த்தல்","வீட்டுச் சேவைகள்","தோட்ட வேலை","பொருட்கள் & நிபுணர்கள்"],si:["","සෞඛ්‍ය","ඉදිකිරීම්","අලුත්වැඩියා","ගෘහ සේවා","එළිමහන් සේවා","ද්‍රව්‍ය හා වෘත්තිකයන්"]};
function grid(ctx){
 const q=model.catalogQuery.trim().toLowerCase();
 let list=ctx.state.services.filter(c=>!q||[c.id,c.en,c.ta,c.si,ctx.label(c.id)].some(v=>String(v).toLowerCase().includes(q)));
 if(!q&&!model.all)list=popular.map(id=>ctx.state.services.find(c=>c.id===id)).filter(Boolean);
 const tile=c=>`<button type="button" class="service-tile" data-action="category" data-category="${esc(c.id)}">${photo(c.id)}<span class="service-label">${esc(ctx.label(c.id))}${icon("right")}</span></button>`;
 if(!list.length)return empty(ctx.t("noResults"),"search");
 if(!q&&!model.all)return `<div class="catalog-grid">${list.map(tile).join("")}</div>`;
 return [1,2,3,4,5,6].map(g=>{const rows=list.filter(x=>x.group===g);return rows.length?`<section style="margin-top:18px"><h3 style="margin-bottom:10px">${esc(groups[ctx.state.lang][g])}</h3><div class="catalog-grid">${rows.map(tile).join("")}</div></section>`:""}).join("");
}
function searchForm(ctx,compact=false){
 const f=model.filter,t=ctx.t;
 const base=field(t("chooseService"),select("category",ctx.categoryOpts(f.category),"required"),compact?"wide":"")+field(t("area"),select("area",ctx.areaOpts(f.area,true)))+field(t("date"),input("date",f.date,"date",`min="${dateKey()}" max="${dayLimit()}"`));
 return compact?`<form class="home-search" data-form="search"><div><div class="eyebrow">FIX-ON / BATTICALOA</div><h1>${esc(t("customerGreeting"))}</h1></div><div class="form-grid">${base}<button class="btn primary wide" type="submit">${icon("search")}${esc(t("search"))}</button></div></form>`:`<form data-form="search" class="panel filters">${base}${field(t("searchProviders"),input("q",f.q,"search",`placeholder="${esc(t("searchProviders"))}"`))}${field(t("priceMax"),input("max",f.max,"number",'min="1" max="10000000" step="1"'))}${field(t("sort"),select("sort",selectOptions(["recommended","lowest","topRated"],f.sort,x=>x,t)))}<button class="btn primary" type="submit">${icon("search")}${esc(t("search"))}</button>${btn(t("clear"),{action:"clear-filters"},"outline")}</form>`;
}
function renderHome(ctx){
 const t=ctx.t;return `<div class="home-lead">${searchForm(ctx,true)}<section id="catalogSection" class="section">${sectionHead(t(model.all?"all":"popular"),btn(t(model.all?"viewLess":"viewAll"),{action:"toggle-catalog"},"outline small"),t("servicesCount"))}<div class="filters" style="margin-bottom:12px">${field(t("searchServices"),input("catalogSearch",model.catalogQuery,"search",`id="catalogSearch" placeholder="${esc(t("searchServices"))}"`))}</div><div id="catalogGrid">${grid(ctx)}</div></section><section class="home-banner"><div><span class="eyebrow">${esc(t("heroKicker"))}</span><h2>${esc(t("heroTitle"))}</h2><p>${esc(t("heroText"))}</p>${btn(t("heroAction"),{action:"catalog-scroll"},"outline","right")}</div><img src="assets/photos/landscaping.webp" width="550" height="306" alt=""></section></div>
 <section class="section">${sectionHead(t("howTitle"))}<div class="how-grid">${["stepOne","stepTwo","stepThree"].map((k,i)=>`<div class="how-item"><span class="step-number">${i+1}</span><span>${esc(t(k))}</span></div>`).join("")}</div></section>
 <section class="section panel"><div class="section-head"><div><h2>${esc(t("apply"))}</h2><p>${esc(t("workerDesc"))}</p></div>${btn(t("apply"),{go:"applications"},"primary","right")}</div><div class="actions"><a href="worker.html" class="btn outline">${icon("tool")}${esc(t("openWorker"))}</a><a href="portals.html" class="btn outline">${esc(t("switchPortal"))}</a></div></section>`;
}
async function loadProviders(ctx){
 const f=model.filter,q=new URLSearchParams({category:f.category});if(f.area)q.set("area",f.area);
 let list=await ctx.api("/api/providers?"+q,undefined,null);
 if(f.date){list=await Promise.all(list.map(async p=>({...p,slots:await ctx.api(endpoint("providers",p.id,"availability")+"?date="+encodeURIComponent(f.date),undefined,null)})));list=list.filter(p=>p.slots.length)}
 const s=f.q.trim().toLowerCase();
 if(s)list=list.filter(p=>[p.display_name,ctx.label(p.category),p.area,ctx.area(p.area),...p.rates.flatMap(r=>[r.name,ctx.localized(r.name)])].some(x=>String(x).toLowerCase().includes(s)));
 if(f.max)list=list.filter(p=>p.rate<=Number(f.max));
 list.sort(f.sort==="lowest"?(a,b)=>a.rate-b.rate:f.sort==="topRated"?(a,b)=>(b.rating||0)-(a.rating||0)||b.jobs-a.jobs:(a,b)=>b.online-a.online||(b.rating||0)-(a.rating||0)||b.jobs-a.jobs||a.rate-b.rate);
 model.providers=list;
}
function renderDiscover(ctx){
 const t=ctx.t;return `${pageHead(t("results"),t("demoProviderData"),btn(t("home"),{go:"home"},"outline","left"))}${searchForm(ctx)}${sectionHead(ctx.label(model.filter.category),`<span class="small-text muted">${model.providers.length} ${esc(t("directory"))}</span>`)}
 <div class="providers-grid">${model.providers.map(p=>`<article class="provider-card"><div class="provider-identity">${photo(p.category,"provider-thumb")}<div><h3>${esc(p.display_name)}</h3><div class="job-meta" style="margin-top:5px">${icon("pin")}${esc(ctx.area(p.area))}</div></div></div><div class="actions">${ctx.status(p.online?"available":"offline")}${p.slots?`<span class="small-text muted">${esc(t("slots"))}: ${p.slots.length}</span>`:""}</div><div class="provider-stats"><div><b>${p.rating?Number(p.rating).toFixed(1)+" / 5":"—"}</b><span>${esc(t("rating"))}</span></div><div><b>${p.jobs}</b><span>${esc(t("jobs"))}</span></div></div><details class="provider-prices"><summary>${esc(t("viewPrices"))} <span class="small-text muted">(${p.rates.length})</span></summary><div class="price-list">${p.rates.map(r=>`<div><span>${esc(ctx.localized(r.name))}<br><small>${esc(ctx.unit(r.unit))}</small></span><b>${money(r.price)}</b></div>`).join("")}</div></details><div class="kv-row"><span>${esc(t("from"))}</span><b>${money(p.rate)}</b></div><div class="actions">${btn(t("pick"),{action:"choose",id:p.id},"primary","right")}${btn(t("chat"),{action:"chat",provider:p.id},"outline","chat")}</div></article>`).join("")||empty(t("noResults"),"search")}</div>
 <div class="section panel"><h3>${esc(t("openRequest"))}</h3><p class="muted" style="margin:8px 0 14px">${esc(t("openRequestHint"))}</p>${btn(t("openRequest"),{action:"choose",id:""},"outline","right")}</div>`;
}
async function choose(ctx,id){
 const p=model.providers.find(x=>x.id===id)||null;
 model.draft={provider:p,category:model.filter.category,area:p?.area||model.filter.area||ctx.state.areas[0],date:model.filter.date||dateKey(Date.now()+86400000),slot:null,manual:!p,time:"",scope:[],address:"",problem:"",start_ms:null,request_key:crypto.randomUUID()};
 await ctx.go("booking");
}
async function loadSlots(ctx){
 const d=model.draft;
 if(!d)return;
 model.slots=d.provider?await ctx.api(endpoint("providers",d.provider.id,"availability")+"?date="+encodeURIComponent(d.date),undefined,null):[];
 if(d.slot&&!model.slots.some(s=>s.start_ms===d.slot))d.slot=null;
}
function syncDraft(form){
 const d=model.draft;if(!d||!form)return;const f=new FormData(form);
 d.area=String(f.get("area")||d.area);d.date=String(f.get("date")||d.date);d.scope=f.getAll("scope").map(String);
 d.address=String(f.get("address")||"");d.problem=String(f.get("problem")||"");d.manual=!d.provider||f.get("mode")==="manual";
 d.time=f.has("time")?String(f.get("time")||""):d.time||"";d.slot=f.get("slot")?Number(f.get("slot")):null;
}
const selectedRates=()=>model.draft?.provider?.rates.filter(r=>model.draft.scope.includes(r.id))||[];
const estimate=()=>selectedRates().reduce((s,r)=>s+r.price,0);
function summary(ctx){
 const d=model.draft,t=ctx.t;
 return `<aside class="panel booking-summary">${photo(d.category)}<div><h2>${esc(ctx.label(d.category))}</h2><p class="muted">${esc(d.provider?.display_name||t("openRequest"))}</p></div>${row(t("area"),ctx.area(d.area))}${row(t("date"),d.date)}<details class="booking-cost-breakdown" ${matchMedia("(min-width:801px)").matches?"open":""}><summary>${esc(t("reviewScope"))}</summary><div id="selectedSummary" class="price-list">${selectedRates().map(r=>row(ctx.localized(r.name),money(r.price))).join("")||`<p class="muted small-text">${esc(t("noScope"))}</p>`}</div></details><div class="summary-total"><span>${esc(t("estimate"))}</span><b id="estimateTotal">${money(estimate())}</b></div><p class="small-text muted">${esc(t("estimateNote"))}</p></aside>`;
}
function renderBooking(ctx){
 const t=ctx.t,d=model.draft;
 if(!d)return empty(t("noItems"));
 return `${pageHead(t("details"),t("noPrivateData"),btn(t("back"),{go:"discover"},"outline","left"))}<div class="steps" aria-label="${esc(t("details"))}"><span class="done"></span><span></span><span></span></div><div class="booking-shell"><div class="panel"><form id="bookingForm" data-form="booking" class="stack"><div class="form-grid">${field(t("area"),select("area",ctx.areaOpts(d.area),d.provider?"disabled":"required"))}${field(t("date"),input("date",d.date,"date",`id="bookingDate" min="${dateKey()}" max="${dayLimit()}" required`))}</div><section><h3>${esc(t("time"))}</h3><p class="small-text muted">${esc(t("localTime"))}</p>${d.provider?`<div class="actions" style="margin:9px 0"><label class="check"><input name="mode" type="radio" value="slot"${!d.manual?" checked":""}>${esc(t("slots"))}</label><label class="check"><input name="mode" type="radio" value="manual"${d.manual?" checked":""}>${esc(t("manualTime"))}</label></div>`:""}${d.manual?field(t("time"),input("time",d.time,"time","required step=\"1800\""))+`<p class="small-text muted">${esc(t("manualHint"))}</p>`:`<div class="slots">${model.slots.map(s=>`<label class="slot"><input type="radio" name="slot" value="${s.start_ms}"${d.slot===s.start_ms?" checked":""} required>${esc(timeKey(s.start_ms))}–${esc(timeKey(s.end_ms))}</label>`).join("")||`<p class="notice" style="grid-column:1/-1">${esc(t("noSlots"))}</p>`}</div>`}</section>
 ${d.provider?`<section><h3 style="margin-bottom:10px">${esc(t("scope"))}</h3><div class="scope-list">${d.provider.rates.map(r=>`<label class="scope-item"><input type="checkbox" name="scope" value="${esc(r.id)}"${d.scope.includes(r.id)?" checked":""}><span>${esc(ctx.localized(r.name))}<small>${esc(ctx.unit(r.unit))}</small></span><b>${money(r.price)}</b></label>`).join("")}</div></section>`:""}
 ${field(t("address"),input("address",d.address,"text",'required minlength="4" maxlength="300" autocomplete="off"'))}${field(t("problem"),textarea("problem",d.problem,'required minlength="6" maxlength="1000"'))}<button class="btn primary block" type="submit">${esc(t("review"))}${icon("right")}</button></form></div>${summary(ctx)}</div>`;
}
function renderReview(ctx){
 const d=model.draft,t=ctx.t;if(!d)return empty(t("noItems"));
 return `<div class="compact">${pageHead(t("review"),t("reviewNote"),btn(t("back"),{go:"booking"},"outline","left"))}<div class="steps"><span class="done"></span><span class="done"></span><span></span></div><div class="panel stack">${photo(d.category)}<div><h2>${esc(ctx.label(d.category))}</h2><p class="muted">${esc(d.provider?.display_name||t("openRequest"))}</p></div><div class="review-grid">${row(t("area"),ctx.area(d.area))}${row(t("time"),ctx.fmt(d.start_ms))}${row(t("address"),d.address)}${row(t("problem"),d.problem)}</div><h3>${esc(t("reviewScope"))}</h3>${selectedRates().map(r=>row(`${ctx.localized(r.name)} · ${ctx.unit(r.unit)}`,money(r.price))).join("")||`<p class="muted">${esc(t("noScope"))}</p>`}<div class="summary-total"><span>${esc(t("estimate"))}</span><b>${money(estimate())}</b></div><p class="small-text muted">${esc(t("estimateNote"))}</p><p class="notice">${esc(t("reviewNote"))}</p>${btn(t("confirm"),{action:"confirm-booking"},"primary block","check")}</div></div>`;
}
function filterTabs(ctx,keys,current,action,labelMap={}){
 return `<div class="filter-tabs" role="group">${keys.map(k=>`<button type="button" data-action="${action}" data-value="${esc(k)}" aria-pressed="${current===k}">${esc(ctx.t(labelMap[k]||k))}</button>`).join("")}</div>`;
}
function customerControls(ctx,b){
 const t=ctx.t;
 let controls="";
 if(["pending","accepted"].includes(b.status))controls+=btn(t("cancel"),{action:"cancel-booking",id:b.id},"danger small");
 if(b.provider_id)controls+=btn(t("chat"),{action:"chat",provider:b.provider_id},"outline small","chat");
 if(b.status==="completed"&&!b.rating)controls+=`<form data-form="rating" data-id="${esc(b.id)}" class="actions">${field(t("rating"),select("stars",selectOptions([5,4,3,2,1],5,x=>x,x=>`${x}/5`)))}<button class="btn primary small" type="submit">${esc(t("rate"))}</button></form>`;
 if(b.status==="completed"&&!b.dispute&&Date.now()-b.updated_ms<=48*3600000)controls+=btn(t("dispute"),{action:"dispute",id:b.id},"outline small","flag");
 return controls;
}
function renderBookings(ctx){
 const t=ctx.t,filtered=model.bookings.filter(b=>model.bookingFilter==="all"||model.bookingFilter==="active"&&activeStatus(b.status)||b.status===model.bookingFilter);
 return `${pageHead(t("bookings"),t("bookingsNote"),btn(t("refreshData"),{action:"refresh"},"outline","refresh")+btn(t("search"),{go:"discover"},"primary","plus"))}${model.lastBooking?`<div class="notice green" style="margin-bottom:14px">${esc(t("sent"))} · ${esc(refNo(model.lastBooking))}</div>`:""}${filterTabs(ctx,["all","pending","active","completed","cancelled"],model.bookingFilter,"booking-filter",{all:"allStatuses",active:"activeJobs"})}<div class="cols-2">${filtered.map(b=>ctx.bookingCard(b,customerControls(ctx,b))).join("")||empty(t("noBookings"),"jobs",btn(t("search"),{go:"discover"},"primary","search"))}</div>`;
}
function renderApplications(ctx){
 const t=ctx.t;
 return `${pageHead(t("application"),t("applicationText"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<div class="cols-2"><section class="panel"><h2>${esc(t("apply"))}</h2><p class="muted" style="margin:8px 0 16px">${esc(t("noPrivateData"))}</p><form data-form="application" class="stack">${field(t("chooseService"),select("category",ctx.categoryOpts("electrician")))}${field(t("area"),select("area",ctx.areaOpts(ctx.state.areas[0])))}<button class="btn primary" type="submit">${esc(t("submit"))}</button></form></section><section class="stack"><h2>${esc(t("myApplications"))}</h2>${model.applications.map(a=>`<article class="panel stack"><div class="booking-top"><div><h3>${esc(ctx.label(a.category))}</h3><p class="muted">${esc(ctx.area(a.area))}</p></div>${ctx.status(a.status)}</div><p class="small-text muted">${esc(ctx.fmt(a.created_ms))}</p>${a.review_reason?`<p class="notice">${esc(t("decision"))}: ${esc(a.review_reason)}</p>`:""}${a.provider_id?`<div class="notice green">${esc(t("providerAccount"))}: <b>${esc(a.provider_id)}</b></div><a href="worker.html?account=${encodeURIComponent(a.provider_id)}" class="btn primary">${esc(t("openWorker"))}${icon("right")}</a>`:""}</article>`).join("")||empty(t("noItems"),"file")}</section></div>`;
}
function renderFeed(ctx){
 const t=ctx.t,list=model.feed.filter(p=>model.feedFilter==="all"||p.kind===model.feedFilter);
 return `${pageHead(t("feed"),t("demoNotice"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}${filterTabs(ctx,["all","tip","offer","news"],model.feedFilter,"feed-filter",{all:"allTypes"})}<div class="cols-2">${list.map(p=>`<article class="feed-card"><div class="section-head"><span class="feed-tag">${esc(t(p.kind))}</span><span class="small-text muted">${esc(ctx.fmtDay(p.created_ms))}</span></div><h2>${esc(ctx.localized(p.title))}</h2><p>${esc(ctx.localized(p.body))}</p><div class="actions">${btn(t("reportPost"),{action:"report",id:p.id},"outline small","flag")}</div></article>`).join("")||empty(t("noItems"),"news")}</div>`;
}
async function load(ctx,view){
 if(view==="discover")await loadProviders(ctx);
 if(view==="booking")await loadSlots(ctx);
 if(view==="bookings")model.bookings=await ctx.api("/api/bookings");
 if(view==="applications")model.applications=await ctx.api("/api/customer/applications");
 if(view==="feed")model.feed=await ctx.api("/api/feed",undefined,null);
}
function render(ctx,view){
 return ({home:renderHome,discover:renderDiscover,booking:renderBooking,review:renderReview,bookings:renderBookings,applications:renderApplications,feed:renderFeed}[view]||renderHome)(ctx);
}
async function action(ctx,d){
 const t=ctx.t;
 if(d.action==="category"){model.filter={category:d.category,area:model.filter.area,date:"",max:"",sort:"recommended",q:""};await ctx.go("discover");return}
 if(d.action==="catalog-scroll"){$("#catalogSection")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return}
 if(d.action==="toggle-catalog"){model.all=!model.all;model.catalogQuery="";ctx.render();return}
 if(d.action==="clear-filters"){model.filter={category:model.filter.category,area:"",date:"",max:"",sort:"recommended",q:""};await ctx.go("discover");return}
 if(d.action==="choose"){await choose(ctx,d.id);return}
 if(d.action==="confirm-booking"){
   const a=model.draft;if(!a||!ctx.isSigned)return;
   let b;
   try{b=await ctx.api("/api/bookings",{provider_id:a.provider?.id||null,category:a.category,area:a.area,start_ms:a.start_ms,address:a.address,problem:a.problem,scope_ids:a.scope,expected_estimate:estimate(),expected_scope:selectedRates().map(r=>({id:r.id,name:r.name,unit:r.unit,price:r.price})),request_key:a.request_key})}
   catch(error){
     if(error.message==="price_changed"&&a.provider){const q=new URLSearchParams({category:a.category,area:a.area});const providers=await ctx.api("/api/providers?"+q,undefined,null);const current=providers.find(p=>p.id===a.provider.id);if(current){a.provider=current;a.scope=a.scope.filter(id=>current.rates.some(r=>r.id===id));a.request_key=crypto.randomUUID();await ctx.go("booking");ctx.notify(t("priceChangedAgain"),true);return}}
     if(["slot_taken","slot_unavailable","invalid_booking_time"].includes(error.message)){a.slot=null;await ctx.go("booking");ctx.notify(t("slotTaken"),true);return}
     throw error
   }
   model.draft=null;model.lastBooking=b.id;model.bookingFilter="all";await ctx.go("bookings");ctx.notify(t("sent"));return;
 }
 if(d.action==="booking-filter"){model.bookingFilter=d.value;ctx.render();return}
 if(d.action==="cancel-booking"){const reason=await ctx.ask(t("cancel"),t("cancelReason"),{label:t("cancelReason"),danger:true,confirm:t("cancel")});if(!reason)return;await ctx.api(endpoint("bookings",d.id,"cancel"),{reason});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="dispute"){const reason=await ctx.ask(t("dispute"),"",{label:t("reason"),min:6,max:1000,confirm:t("send")});if(!reason)return;await ctx.api(endpoint("bookings",d.id,"dispute"),{reason});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="feed-filter"){model.feedFilter=d.value;ctx.render();return}
 if(d.action==="report"){if(!ctx.isSigned){await ctx.account();ctx.notify(t("signInPrompt"),true);return}const reason=await ctx.ask(t("reportPost"),"",{label:t("reportReason"),confirm:t("send")});if(!reason)return;await ctx.api(endpoint("feed",d.id,"report"),{reason});ctx.notify(t("reportSent"))}
}
async function submit(ctx,kind,form,data){
 const t=ctx.t;
 if(kind==="search"){model.filter={category:String(data.get("category")),area:String(data.get("area")||""),date:String(data.get("date")||""),max:String(data.get("max")||""),sort:String(data.get("sort")||"recommended"),q:String(data.get("q")||"")};await ctx.go("discover");return}
 if(kind==="booking"){
   syncDraft(form);const d=model.draft;d.start_ms=d.manual?toMs(d.date,d.time):d.slot;
   if(!Number.isFinite(d.start_ms)||d.start_ms<Date.now()+3600000){ctx.notify(t("invalidTime"),true);return}
   if(d.address.trim().length<4||d.problem.trim().length<6){ctx.notify(t("error"),true);return}
   await ctx.go("review");return
 }
 if(kind==="rating"){await ctx.api(endpoint("bookings",form.dataset.id,"rating"),{stars:Number(data.get("stars"))});await ctx.refresh();ctx.notify(t("success"));return}
 if(kind==="application"){await ctx.api("/api/applications",{category:String(data.get("category")),area:String(data.get("area"))});await ctx.refresh();ctx.notify(t("success"))}
}
function updateEstimate(ctx){
 const value=$("#estimateTotal");if(value)value.textContent=money(estimate());
 const summary=$("#selectedSummary");if(summary)summary.innerHTML=selectedRates().map(r=>row(ctx.localized(r.name),money(r.price))).join("")||`<p class="muted small-text">${esc(ctx.t("noScope"))}</p>`;
}
function change(ctx,e){
 const form=e.target.closest("#bookingForm");if(!form)return;
 syncDraft(form);
 if(e.target.name==="date"){model.draft.slot=null;ctx.act(async()=>{await loadSlots(ctx);ctx.render()})}
 else if(e.target.name==="mode"){ctx.render()}
 else updateEstimate(ctx);
}
function inputHandler(ctx,e){
 if(e.target.id==="catalogSearch"){model.catalogQuery=e.target.value;$("#catalogGrid").innerHTML=grid(ctx);return}
 if(e.target.closest("#bookingForm"))syncDraft($("#bookingForm"));
}
const app=createPortal("customer",{home:"home",routes,mobile:["home","discover","bookings","messages","feed"],hidden:["booking","review"],public:["home","discover","feed"],activeRoute:v=>["booking","review"].includes(v)?"discover":v,
 guard:(ctx,v)=>["booking","review"].includes(v)&&!model.draft?"discover":v==="review"&&!model.draft.start_ms?"booking":v,
 load,render,action,submit,change,input:inputHandler,beforeLanguage:()=>syncDraft($("#bookingForm")),afterRender:ctx=>{if(ctx.state.view==="booking")updateEstimate(ctx)},getBooking:(ctx,id)=>model.bookings.find(b=>b.id===id),
 reset:()=>{model.draft=null;model.slots=[];model.bookings=[];model.applications=[];model.lastBooking=null;model.bookingFilter="all"}});
app.start();
