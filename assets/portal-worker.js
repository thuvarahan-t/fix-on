import {$,esc,icon,btn,selectOptions,money,dateKey,dayLimit,minToTime,timeToMin,refNo,activeStatus,pageHead,empty,field,input,select,row,metric,sectionHead,table,endpoint,createPortal} from "./portal-core.js";

const model={profile:null,jobs:[],scheduleDraft:null,historyFilter:"all"};
const routes=[["overview","overview","grid"],["requests","requests","bell"],["active","activeJobs","jobs"],["history","history","check"],["schedule","schedule","calendar"],["rates","rates","tag"],["earnings","earnings","wallet"],["messages","messages","chat"],["profile","profile","user"]];
const incoming=()=>model.jobs.filter(b=>b.status==="pending");
const active=()=>model.jobs.filter(b=>activeStatus(b.status));
const done=()=>model.jobs.filter(b=>b.status==="completed");
const totals=()=>model.profile?.earnings.reduce((a,b)=>({gross:a.gross+b.amount,fee:a.fee+b.fee,net:a.net+b.net}),{gross:0,fee:0,net:0})||{gross:0,fee:0,net:0};
function availability(ctx){
 const t=ctx.t,p=model.profile;return `<section class="panel stack"><div class="section-head"><div><h2>${esc(t("online"))}</h2><p>${esc(t("availabilityNote"))}</p></div>${ctx.status(p.online?"available":"offline")}</div>${btn(t(p.online?"setUnavailable":"setAvailable"),{action:"online",enabled:p.online?"false":"true"},p.online?"outline":"primary","power")}</section>`;
}
function controls(ctx,b){
 const t=ctx.t;let h="";
 const next={pending:"accepted",accepted:"on_the_way",on_the_way:"in_progress",in_progress:"completed"}[b.status];
 if(next==="completed"){h+=`<form data-form="finish" data-id="${esc(b.id)}" class="stack" style="flex:1 1 100%">${field(t("amount"),input("amount",b.estimate||1500,"number",'required min="1" max="10000000" step="1"'))}<p class="small-text muted">${esc(t("notPayment"))}</p><button class="btn primary" type="submit">${icon("check")}${esc(t("finish"))}</button></form>`}
 else if(next)h+=btn(next==="accepted"?t("accept"):t(next),{action:"advance",id:b.id,status:next},"primary small",next==="accepted"?"check":"right");
 if(b.provider_id===ctx.state.actor.id&&["pending","accepted"].includes(b.status))h+=btn(t(b.status==="pending"?"decline":"cancel"),{action:"cancel-job",id:b.id},"danger small");
 if(b.customer_id)h+=btn(t("chat"),{action:"chat",customer:b.customer_id},"outline small","chat");
 return h;
}
function jobCards(ctx,jobs){
 return `<div class="cols-2">${jobs.map(b=>ctx.bookingCard(b,controls(ctx,b))).join("")||empty(ctx.t("noItems"),"jobs")}</div>`;
}
function renderOverview(ctx){
 const t=ctx.t,p=model.profile,x=totals(),today=dateKey();
 const upcoming=active().filter(b=>b.end_ms>=Date.now()).sort((a,b)=>a.start_ms-b.start_ms).slice(0,4);
 return `${pageHead(t("workerGreeting"),`${ctx.label(p.category)} · ${ctx.area(p.area)}`,btn(t("refreshData"),{action:"refresh"},"outline","refresh"),t("workerPortal"))}
 <div class="metric-grid">${metric(t("requests"),incoming().length,"bell","requests")}${metric(t("activeJobs"),active().length,"jobs","active")}${metric(t("done"),done().length,"check","history")}${metric(t("net"),money(x.net),"wallet","earnings")}</div>
 <div class="cols-2">${availability(ctx)}<section class="panel stack"><div class="section-head"><div><h2>${esc(t("today"))}</h2><p>${esc(ctx.fmtDay(Date.now()))}</p></div>${icon("calendar")}</div><div class="kv-row"><span>${esc(t("activeJobs"))}</span><b>${active().filter(b=>dateKey(b.start_ms)===today).length}</b></div>${btn(t("schedule"),{go:"schedule"},"outline","calendar")}</section></div>
 <section class="section">${sectionHead(t("requests"),btn(t("checkAll"),{go:"requests"},"outline small"))}${jobCards(ctx,incoming().slice(0,2))}</section>
 <section class="section">${sectionHead(t("futureJobs"),btn(t("checkAll"),{go:"active"},"outline small"))}${jobCards(ctx,upcoming)}</section>`;
}
function renderRequests(ctx){
 const t=ctx.t;return `${pageHead(t("requests"),t("availabilityNote"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}${availability(ctx)}<section class="section">${sectionHead(t("requests"),`<span class="muted small-text">${incoming().length}</span>`)}${jobCards(ctx,incoming())}</section>`;
}
function renderActive(ctx){return `${pageHead(ctx.t("activeJobs"),"",btn(ctx.t("refreshData"),{action:"refresh"},"outline","refresh"))}${jobCards(ctx,active().sort((a,b)=>a.start_ms-b.start_ms))}`}
function renderHistory(ctx){
 const t=ctx.t,rows=model.jobs.filter(b=>["completed","cancelled"].includes(b.status)&&(model.historyFilter==="all"||b.status===model.historyFilter));
 return `${pageHead(t("history"),"",btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<div class="filter-tabs" role="group">${["all","completed","cancelled"].map(k=>`<button type="button" data-action="history-filter" data-value="${k}" aria-pressed="${k===model.historyFilter}">${esc(t(k==="all"?"allStatuses":k))}</button>`).join("")}</div>${jobCards(ctx,rows)}`;
}
function scheduleDraft(){return model.scheduleDraft||(model.scheduleDraft={hours:model.profile.hours.map(x=>({...x})),days_off:[...model.profile.days_off]})}
function syncSchedule(form){
 if(!form)return;
 const d=scheduleDraft(),f=new FormData(form);
 d.hours=Array.from({length:7},(_,i)=>{let closed=f.has("closed_"+i);return {weekday:i,start_min:closed?-1:timeToMin(String(f.get("start_"+i)||"")),end_min:closed?-1:timeToMin(String(f.get("end_"+i)||""))}});
}
function renderSchedule(ctx){
 const t=ctx.t,d=scheduleDraft();
 const rows=d.hours.map(h=>`<div class="schedule-row" data-weekday="${h.weekday}"><b>${esc(ctx.weekday(h.weekday))}</b><label class="check"><input type="checkbox" name="closed_${h.weekday}"${h.start_min<0?" checked":""}>${esc(t("closed"))}</label>${field(t("start"),input("start_"+h.weekday,minToTime(h.start_min),"time",`step="1800"${h.start_min<0?" disabled":" required"}`))}${field(t("end"),input("end_"+h.weekday,h.end_min<0?"17:00":minToTime(h.end_min),"time",`step="1800"${h.start_min<0?" disabled":" required"}`))}</div>`).join("");
 return `${pageHead(t("schedule"),t("dayOffNote"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<div class="cols-2"><section class="panel"><form data-form="schedule" id="scheduleForm" class="stack"><h2>${esc(t("weeklyHours"))}</h2><div class="schedule-grid">${rows}</div><h2>${esc(t("timeOff"))}</h2><p class="muted small-text">${esc(t("dayOffNote"))}</p><div class="actions">${field(t("selectDay"),input("newDay","","date",`min="${dateKey()}" max="${dayLimit()}"`))}${btn(t("add"),{action:"add-day"},"outline","plus")}</div><div class="day-list">${d.days_off.map(day=>`<div class="day-chip"><span>${esc(day)}</span><button type="button" data-action="remove-day" data-day="${esc(day)}" aria-label="${esc(t("remove")+" "+day)}">×</button></div>`).join("")||`<p class="muted small-text">${esc(t("none"))}</p>`}</div><button type="submit" class="btn primary block">${esc(t("save"))}${icon("check")}</button></form></section><section class="stack"><h2>${esc(t("futureJobs"))}</h2>${model.jobs.filter(b=>(b.status==="pending"&&b.provider_id||activeStatus(b.status))&&b.end_ms>=Date.now()).sort((a,b)=>a.start_ms-b.start_ms).map(b=>ctx.bookingCard(b)).join("")||empty(t("noItems"),"calendar")}</section></div>`;
}
function rateForm(ctx,r=null){
 const t=ctx.t;return `<form data-form="rate" data-id="${esc(r?.id||"")}" class="rate-form">${field(r&&ctx.localized(r.name)!==r.name?`${ctx.localized(r.name)} · ${t("editOriginal")}`:t("rateName"),input("name",r?.name||"","text",'required minlength="2" maxlength="80"'))}${field(t("unit"),select("unit",selectOptions(["fixed","hour","day","point"],r?.unit||"fixed",x=>x,ctx.unit)))}${field(t("price"),input("price",r?.price||"","number",'required min="1" max="10000000" step="1"'))}<button type="submit" class="btn ${r?"outline":"primary"}">${esc(t(r?"save":"add"))}</button></form>`;
}
function renderRates(ctx){
 const t=ctx.t;return `${pageHead(t("rates"),t("demoProviderData"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<section class="panel"><h2>${esc(t("rates"))}</h2><p class="muted" style="margin:7px 0 12px">${esc(t("priceChanged"))}</p>${model.profile.rates.map(r=>rateForm(ctx,r)).join("")}</section><section class="section panel"><h2>${esc(t("addRate"))}</h2>${rateForm(ctx)}</section>`;
}
function renderEarnings(ctx){
 const t=ctx.t,x=totals();return `${pageHead(t("earnings"),t("notPayment"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<div class="metric-grid">${metric(t("gross"),money(x.gross),"wallet")}${metric(t("fees"),money(x.fee),"tag")}${metric(t("net"),money(x.net),"wallet")}${metric(t("done"),done().length,"check")}</div><p class="notice">${esc(t("notPayment"))}</p><section class="section">${sectionHead(t("history"))}${model.profile.earnings.length?table([t("reference"),t("date"),t("gross"),t("fees"),t("net")],model.profile.earnings.map(r=>[esc(refNo(r.id)),esc(ctx.fmt(r.updated_ms)),esc(money(r.amount)),esc(money(r.fee)),`<b>${esc(money(r.net))}</b>`])):empty(t("noItems"),"wallet")}</section>`;
}
function renderProfile(ctx){
 const p=model.profile,t=ctx.t;return `${pageHead(t("profile"),t("accountOnly"))}<div class="cols-2"><section class="panel stack"><div class="login-icon">${icon("tool")}</div><h2>${esc(ctx.state.actor.display_name)}</h2>${row(t("providerAccount"),p.id)}${row(t("service"),ctx.label(p.category))}${row(t("area"),ctx.area(p.area))}${row(t("status"),t("approved"))}${btn(t("signOut"),{action:"logout"},"outline","logout")}</section>${availability(ctx)}</div>`;
}
async function load(ctx,view){
 const [p,jobs]=await Promise.all([ctx.api("/api/worker/profile"),ctx.api("/api/bookings")]);
 model.profile=p;model.jobs=jobs;if(view==="schedule")model.scheduleDraft=null;
}
function render(ctx,view){return ({overview:renderOverview,requests:renderRequests,active:renderActive,history:renderHistory,schedule:renderSchedule,rates:renderRates,earnings:renderEarnings,profile:renderProfile}[view]||renderOverview)(ctx)}
async function action(ctx,d){
 const t=ctx.t;
 if(d.action==="online"){await ctx.api("/api/provider/online",{online:d.enabled==="true"});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="advance"){await ctx.api(endpoint("bookings",d.id,"status"),{status:d.status});if(d.status==="accepted")await ctx.go("active");else await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="cancel-job"){const reason=await ctx.ask(t("cancel"),"",{label:t("cancelReason"),confirm:t("cancel"),danger:true});if(!reason)return;await ctx.api(endpoint("bookings",d.id,"cancel"),{reason});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="history-filter"){model.historyFilter=d.value;ctx.render();return}
 if(d.action==="add-day"){const f=$("#scheduleForm"),day=String(new FormData(f).get("newDay")||"");if(!day||day<dateKey()||day>dayLimit()){ctx.notify(t("dayOffNote"),true);return}syncSchedule(f);const days=scheduleDraft().days_off;if(!days.includes(day)){if(days.length>=60){ctx.notify(t("error"),true);return}days.push(day);days.sort()}ctx.render();return}
 if(d.action==="remove-day"){syncSchedule($("#scheduleForm"));scheduleDraft().days_off=scheduleDraft().days_off.filter(day=>day!==d.day);ctx.render()}
}
async function submit(ctx,kind,form,data){
 const t=ctx.t;
 if(kind==="finish"){const amount=Number(data.get("amount"));const ok=await ctx.ask(t("finish"),`${t("amount")}: ${money(amount)}. ${t("notPayment")}`,{confirm:t("finish")});if(!ok)return;await ctx.api(endpoint("bookings",form.dataset.id,"status"),{status:"completed",amount});await ctx.go("history");ctx.notify(t("saved"));return}
 if(kind==="schedule"){syncSchedule(form);model.profile=await ctx.api("/api/worker/schedule",scheduleDraft());model.scheduleDraft=null;await ctx.refresh();ctx.notify(t("saved"));return}
 if(kind==="rate"){await ctx.api("/api/worker/rate",{id:form.dataset.id||null,name:String(data.get("name")),unit:String(data.get("unit")),price:Number(data.get("price"))});await ctx.refresh();ctx.notify(t("saved"))}
}
function change(ctx,e){
 const el=e.target;if(el.closest("#scheduleForm")&&el.name.startsWith("closed_")){
   const n=el.name.slice(7),row=el.closest(".schedule-row");
   for(const i of row.querySelectorAll('input[type="time"]')){i.disabled=el.checked;i.required=!el.checked;if(!el.checked&&i.name==="end_"+n&&i.value==="08:00")i.value="17:00"}
 }
}
const app=createPortal("provider",{home:"overview",routes,public:[],load,render,action,submit,change,getBooking:(ctx,id)=>model.jobs.find(b=>b.id===id),beforeLanguage:()=>{if($("#scheduleForm"))syncSchedule($("#scheduleForm"))},reset:()=>{model.profile=null;model.jobs=[];model.scheduleDraft=null;model.historyFilter="all"}});
app.start();
