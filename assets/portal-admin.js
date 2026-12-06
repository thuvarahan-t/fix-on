import {esc,icon,btn,selectOptions,money,dateKey,refNo,activeStatus,pageHead,empty,field,input,textarea,select,row,metric,sectionHead,table,endpoint,createPortal} from "./portal-core.js";

const model={data:{applications:[],disputes:[],audit:[],providers:[],bookings:[],posts:[],customers:[]},filters:{applications:"pending",providers:"all",providerQuery:"",category:"",bookings:"all",bookingQuery:"",bookingDate:"",bookingCustomer:"",disputes:"open",posts:"all",customerQuery:"",auditQuery:""}};
const pages={};
function pageRows(ctx,key,rows,limit=12){const count=rows.length,last=Math.max(0,Math.ceil(count/limit)-1);const page=pages[key]=Math.min(pages[key]||0,last);const start=page*limit;const controls=count>limit?`<div class="pagination"><span>${esc(ctx.t("showing"))} ${start+1}–${Math.min(start+limit,count)} / ${count}</span><div class="actions"><button type="button" class="btn outline small" data-action="paginate" data-key="${esc(key)}" data-page="${page-1}" ${page===0?"disabled":""}>${icon("left")}${esc(ctx.t("previousPage"))}</button><button type="button" class="btn outline small" data-action="paginate" data-key="${esc(key)}" data-page="${page+1}" ${page===last?"disabled":""}>${esc(ctx.t("nextPage"))}${icon("right")}</button></div></div>`:"";return {items:rows.slice(start,start+limit),controls}}
const routes=[["overview","overview","grid"],["applications","applications","file"],["directory","directory","users"],["bookings","allBookings","jobs"],["disputes","disputes","flag"],["moderation","moderation","news"],["customers","customers","user"],["audit","audit","shield"]];
const pending=()=>model.data.applications.filter(a=>a.status==="pending"),openDisputes=()=>model.data.disputes.filter(d=>d.status==="open"),active=()=>model.data.bookings.filter(b=>activeStatus(b.status)),reported=()=>model.data.posts.filter(p=>p.reports>0&&p.status==="published");
const customerName=id=>model.data.customers.find(c=>c.id===id)?.display_name||id||"—";
const booking=id=>model.data.bookings.find(b=>b.id===id);
const match=(q,...xs)=>!q||xs.some(x=>String(x??"").toLowerCase().includes(q.trim().toLowerCase()));
function tabs(ctx,values,current,field,map={}){
 return `<div class="filter-tabs" role="group">${values.map(v=>`<button type="button" data-action="filter" data-field="${esc(field)}" data-value="${esc(v)}" aria-pressed="${v===current}">${esc(ctx.t(map[v]||v))}</button>`).join("")}</div>`;
}
function jobRow(ctx,b,actions=true){
 const t=ctx.t;return [`<b>${esc(refNo(b))}</b><br><span class="small-text muted">${esc(ctx.label(b.category))}</span>`,esc(b.customer_name||customerName(b.customer_id)),esc(b.provider_name||t("none")),`${esc(ctx.area(b.area))}<br><span class="small-text muted">${esc(ctx.fmt(b.start_ms))}</span>`,ctx.status(b.status),b.amount?esc(money(b.amount)):b.estimate?esc(money(b.estimate)):"—",`<div class="actions">${btn(t("detailsView"),{action:"details",id:b.id},"outline small","eye")}${actions&&["pending","accepted"].includes(b.status)?btn(t("cancel"),{action:"cancel",id:b.id},"danger small"):""}</div>`]
}
function jobTable(ctx,rows,actions=true){
 const t=ctx.t;return rows.length?table([t("reference"),t("customerName"),t("workerName"),t("date"),t("status"),t("amount"),t("manage")],rows.map(b=>jobRow(ctx,b,actions))):empty(t("noItems"),"jobs");
}
function queueCard(ctx,kind,items,view,description){
 const t=ctx.t;
 return `<section class="panel stack"><div class="section-head"><div><h2>${esc(t(kind))}</h2><p>${esc(description)}</p></div><b style="font-size:27px">${items.length}</b></div>${items.slice(0,3).map(x=>`<div class="kv-row"><span>${esc(x.category?ctx.label(x.category):x.reason||x.title)}</span><b>${esc(ctx.fmtDay(x.created_ms))}</b></div>`).join("")||`<p class="small-text muted">${esc(t("noItems"))}</p>`}${btn(t("manage"),{go:view},"outline","right")}</section>`;
}
function renderOverview(ctx){
 const t=ctx.t,d=model.data,completed=d.bookings.filter(b=>b.status==="completed");
 const total=completed.reduce((s,b)=>s+Number(b.amount||0),0);
 const states=["pending","accepted","on_the_way","in_progress","completed","cancelled"];
 return `${pageHead(t("adminGreeting"),t("demoNotice"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"),t("adminPortal"))}
 <div class="metric-grid">${metric(t("reviewQueue"),pending().length,"file","applications")}${metric(t("activeJobs"),active().length,"jobs","bookings")}${metric(t("openDisputes"),openDisputes().length,"flag","disputes")}${metric(t("directory"),d.providers.filter(p=>p.status==="approved").length,"users","directory")}</div>
 <div class="cols-2">${queueCard(ctx,"reviewQueue",pending(),"applications",t("applicationText"))}${queueCard(ctx,"openDisputes",openDisputes(),"disputes",t("resolve"))}</div>
 <div class="cols-2 section"><section class="panel stack"><h2>${esc(t("allBookings"))}</h2>${states.map(s=>{const n=d.bookings.filter(b=>b.status===s).length;const pct=d.bookings.length?100*n/d.bookings.length:0;return `<div><div class="kv-row"><span>${esc(t(s))}</span><b>${n}</b></div><div style="height:6px;background:#eef0ec;border-radius:4px;margin-top:5px;overflow:hidden"><div style="height:100%;width:${pct}%;background:#d5ad20;border-radius:4px"></div></div></div>`}).join("")}</section><section class="panel stack"><h2>${esc(t("gross"))}</h2><strong style="font-size:32px;letter-spacing:-.035em">${money(total)}</strong><p class="small-text muted">${esc(t("notPayment"))}</p>${row(t("done"),completed.length)}${row(t("reportedPosts"),reported().length)}${btn(t("moderation"),{go:"moderation"},"outline","right")}</section></div>
 <section class="section">${sectionHead(t("allBookings"),btn(t("checkAll"),{go:"bookings"},"outline small"))}${jobTable(ctx,d.bookings.slice(0,5),false)}</section>`;
}
function applicationRow(ctx,a){
 const t=ctx.t;
 return `<article class="booking-card"><div class="booking-top"><div><div class="ref">${esc(a.id.slice(0,8).toUpperCase())}</div><h3>${esc(customerName(a.applicant_id))}</h3></div>${ctx.status(a.status)}</div><div class="job-meta">${icon("tool")}${esc(ctx.label(a.category))}${icon("pin")}${esc(ctx.area(a.area))}</div><p class="small-text muted">${esc(ctx.fmt(a.created_ms))}</p>${a.review_reason?`<p class="notice">${esc(t("decision"))}: ${esc(a.review_reason)}</p>`:""}${a.provider_id?row(t("providerAccount"),a.provider_id):""}${a.status==="pending"?`<div class="actions">${btn(t("approve"),{action:"review-app",id:a.id,decision:"approved"},"primary","check")}${btn(t("reject"),{action:"review-app",id:a.id,decision:"rejected"},"danger")}</div>`:""}</article>`;
}
function renderApplications(ctx){
 const t=ctx.t,rows=model.data.applications.filter(a=>model.filters.applications==="all"||a.status===model.filters.applications);
 return `${pageHead(t("applications"),t("applicationText"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}${tabs(ctx,["pending","approved","rejected","all"],model.filters.applications,"applications",{all:"allStatuses"})}<div class="cols-2">${rows.map(a=>applicationRow(ctx,a)).join("")||empty(t("noItems"),"file")}</div>`;
}
function renderDirectory(ctx){
 const t=ctx.t,f=model.filters,rows=model.data.providers.filter(p=>(f.providers==="all"||(f.providers==="enabled")=== (p.status==="approved"))&&(!f.category||p.category===f.category)&&match(f.providerQuery,p.display_name,p.id,ctx.label(p.category),p.area));
 const page=pageRows(ctx,"directory",rows);
 return `${pageHead(t("directory"),t("providerActionNote"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<form data-form="provider-filter" class="panel filters">${field(t("searchProviders"),input("q",f.providerQuery,"search"))}${field(t("service"),select("category",ctx.categoryOpts(f.category,true)))}${field(t("status"),select("status",selectOptions(["all","enabled","suspended"],f.providers,x=>x,x=>t(x==="all"?"allStatuses":x))))}<button type="submit" class="btn primary">${icon("search")}${esc(t("search"))}</button></form>
 ${rows.length?table([t("workerName"),t("service"),t("area"),t("status"),t("activeJobs"),t("manage")],page.items.map(p=>{const busy=model.data.bookings.filter(b=>b.provider_id===p.id&&["pending","accepted","on_the_way","in_progress"].includes(b.status)).length;return [`<b>${esc(p.display_name)}</b><br><span class="small-text muted">${esc(p.id)}</span>`,esc(ctx.label(p.category)),esc(ctx.area(p.area)),`${ctx.status(p.status==="approved"?"enabled":"suspended")}${p.status==="approved"?`<br><span class="small-text muted">${esc(t(p.online?"available":"offline"))}</span>`:""}`,esc(busy),btn(t(p.status==="approved"?"suspend":"enable"),{action:"provider-status",id:p.id,enabled:p.status==="approved"?"false":"true"},p.status==="approved"?"danger small":"outline small")]})):empty(t("noResults"),"users")}${page.controls}`;
}
function renderBookings(ctx){
 const t=ctx.t,f=model.filters,rows=model.data.bookings.filter(b=>(f.bookings==="all"||b.status===f.bookings)&&(!f.bookingDate||dateKey(b.start_ms)===f.bookingDate)&&(!f.bookingCustomer||b.customer_id===f.bookingCustomer)&&match(f.bookingQuery,b.id,refNo(b),b.customer_name,b.provider_name,ctx.label(b.category),b.area));
 const page=pageRows(ctx,"bookings",rows);
 return `${pageHead(t("allBookings"),t("bookingsNote"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<form data-form="booking-filter" class="panel filters">${field(t("reference"),input("q",f.bookingQuery,"search"))}${field(t("status"),select("status",selectOptions(["all","pending","accepted","on_the_way","in_progress","completed","cancelled"],f.bookings,x=>x,x=>t(x==="all"?"allStatuses":x))))}${field(t("date"),input("date",f.bookingDate,"date"))}${field(t("customerName"),select("customer",`<option value="">${esc(t("all"))}</option>`+selectOptions(model.data.customers,f.bookingCustomer,x=>x.id,x=>x.display_name)))}<button type="submit" class="btn primary">${icon("search")}${esc(t("search"))}</button></form>${jobTable(ctx,page.items)}${page.controls}`;
}
function renderDisputes(ctx){
 const t=ctx.t,rows=model.data.disputes.filter(d=>model.filters.disputes==="all"||d.status===model.filters.disputes);
 return `${pageHead(t("disputes"),t("openDisputes"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}${tabs(ctx,["open","resolved","all"],model.filters.disputes,"disputes",{all:"allStatuses"})}<div class="cols-2">${rows.map(d=>{const b=booking(d.booking_id);return `<article class="booking-card"><div class="booking-top"><div><div class="ref">${esc(refNo(d.booking_id))}</div><h3>${esc(b?ctx.label(b.category):t("dispute"))}</h3></div>${ctx.status(d.status)}</div><p>${esc(d.reason)}</p>${b?`<p class="small-text muted">${esc(b.customer_name)} · ${esc(b.provider_name||t("none"))}</p>`:""}<p class="small-text muted">${esc(ctx.fmt(d.created_ms))}</p>${d.decision?`<p class="notice green">${esc(t("decision"))}: ${esc(d.decision)}</p>`:""}<div class="actions">${b?btn(t("detailsView"),{action:"details",id:b.id},"outline small","eye"):""}${d.status==="open"?btn(t("resolve"),{action:"resolve",id:d.id},"primary","check"):""}</div></article>`}).join("")||empty(t("noItems"),"flag")}</div>`;
}
function renderModeration(ctx){
 const t=ctx.t,rows=model.data.posts.filter(p=>model.filters.posts==="all"||model.filters.posts==="reported"&&p.reports>0||p.status===model.filters.posts);
 return `${pageHead(t("moderation"),t("demoNotice"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}
 <div class="cols-2"><section class="panel"><form data-form="publish" class="stack"><h2>${esc(t("publish"))}</h2>${field(t("postKind"),select("kind",selectOptions(["tip","offer","news"],"tip",x=>x,t)))}${field(t("postTitle"),input("title","","text",'required minlength="3" maxlength="100"'))}${field(t("postBody"),textarea("body","",'required minlength="6" maxlength="800"'))}<button class="btn primary" type="submit">${icon("plus")}${esc(t("publish"))}</button></form></section><section class="panel stack"><h2>${esc(t("reportedPosts"))}</h2><strong style="font-size:34px">${reported().length}</strong><p class="muted">${esc(t("reports"))}: ${model.data.posts.reduce((n,p)=>n+p.reports,0)}</p>${btn(t("reportedPosts"),{action:"filter",field:"posts",value:"reported"},"outline","flag")}</section></div>
 <section class="section">${sectionHead(t("feed"))}${tabs(ctx,["all","published","hidden","reported"],model.filters.posts,"posts",{all:"allStatuses",reported:"reportedPosts"})}<div class="cols-2">${rows.map(p=>`<article class="feed-card"><div class="booking-top"><span class="feed-tag">${esc(t(p.kind))}</span>${ctx.status(p.status)}</div><h3>${esc(ctx.localized(p.title))}</h3><p>${esc(ctx.localized(p.body))}</p><div class="kv-row"><span>${esc(t("reports"))}</span><b>${p.reports}</b></div>${p.report_details?.length?`<details><summary>${esc(t("reports"))}</summary>${p.report_details.map(r=>`<p class="notice" style="margin-top:8px">${esc(r.reason)}<br><small>${esc(ctx.fmt(r.created_ms))}</small></p>`).join("")}</details>`:""}<div class="actions">${btn(t(p.status==="published"?"hide":"unhide"),{action:"post-status",id:p.id,status:p.status==="published"?"hidden":"published"},p.status==="published"?"danger small":"outline small")}</div></article>`).join("")||empty(t("noItems"),"news")}</div></section>`;
}
function renderCustomers(ctx){
 const t=ctx.t,rows=model.data.customers.filter(c=>match(model.filters.customerQuery,c.id,c.display_name));
 return `${pageHead(t("customers"),t("demoNotice"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<form data-form="customer-filter" class="panel filters">${field(t("name"),input("q",model.filters.customerQuery,"search"))}<button class="btn primary" type="submit">${icon("search")}${esc(t("search"))}</button></form>${rows.length?table([t("customerName"),t("reference"),t("allBookings"),t("done"),t("manage")],rows.map(c=>{const b=model.data.bookings.filter(b=>b.customer_id===c.id);return [`<b>${esc(c.display_name)}</b>`,esc(c.id),esc(b.length),esc(b.filter(x=>x.status==="completed").length),btn(t("allBookings"),{action:"customer-bookings",id:c.id},"outline small")]})):empty(t("noResults"),"users")}`;
}
function renderAudit(ctx){
 const t=ctx.t,rows=model.data.audit.filter(a=>match(model.filters.auditQuery,a.action,a.target_id,a.actor_id));
 const page=pageRows(ctx,"audit",rows);
 return `${pageHead(t("audit"),t("demoNotice"),btn(t("refreshData"),{action:"refresh"},"outline","refresh"))}<form data-form="audit-filter" class="panel filters">${field(t("auditTarget"),input("q",model.filters.auditQuery,"search"))}<button class="btn primary" type="submit">${icon("search")}${esc(t("search"))}</button></form>${rows.length?table([t("date"),t("name"),t("auditAction"),t("auditTarget")],page.items.map(a=>[esc(ctx.fmt(a.at_ms)),esc(a.actor_id),esc(t(a.action)),esc(a.target_id)])):empty(t("noItems"),"shield")}${page.controls}`;
}
async function load(ctx){model.data=await ctx.api("/api/admin/overview")}
function render(ctx,view){return ({overview:renderOverview,applications:renderApplications,directory:renderDirectory,bookings:renderBookings,disputes:renderDisputes,moderation:renderModeration,customers:renderCustomers,audit:renderAudit}[view]||renderOverview)(ctx)}
async function action(ctx,d){
 const t=ctx.t;
 if(d.action==="paginate"){if(["directory","bookings","audit"].includes(d.key)){pages[d.key]=Math.max(0,Number(d.page)||0);ctx.render();document.querySelector(".table-wrap")?.scrollIntoView({block:"start",behavior:"instant"})}return}
 if(d.action==="filter"){if(["applications","disputes","posts"].includes(d.field)){model.filters[d.field]=d.value;ctx.render()}return}
 if(d.action==="review-app"){
   const reject=d.decision==="rejected";
   const value=await ctx.ask(t(reject?"reject":"approve"),t("applicationText"),{...(reject?{label:t("reason"),min:3,max:300}:{}),danger:reject,confirm:t(reject?"reject":"approve")});if(!value)return;
   await ctx.api(endpoint("applications",d.id,"review"),{decision:d.decision,...(reject?{reason:value}:{})});await ctx.refresh();ctx.notify(t("saved"));return
 }
 if(d.action==="provider-status"){const enabled=d.enabled==="true",ok=await ctx.ask(t(enabled?"enable":"suspend"),t("providerActionNote"),{danger:!enabled,confirm:t(enabled?"enable":"suspend")});if(!ok)return;await ctx.api(endpoint("admin","providers",d.id,"status"),{enabled});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="cancel"){const reason=await ctx.ask(t("cancel"),"",{label:t("cancelReason"),danger:true,confirm:t("cancel")});if(!reason)return;await ctx.api(endpoint("bookings",d.id,"cancel"),{reason});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="resolve"){const decision=await ctx.ask(t("resolve"),"",{label:t("decision"),min:3,max:1000,confirm:t("resolve")});if(!decision)return;await ctx.api(endpoint("disputes",d.id,"resolve"),{decision});model.filters.disputes="all";await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="post-status"){const ok=await ctx.ask(t(d.status==="hidden"?"hide":"unhide"),"",{danger:d.status==="hidden",confirm:t(d.status==="hidden"?"hide":"unhide")});if(!ok)return;await ctx.api(endpoint("admin","feed",d.id,"status"),{status:d.status});await ctx.refresh();ctx.notify(t("saved"));return}
 if(d.action==="customer-bookings"){pages.bookings=0;const c=model.data.customers.find(x=>x.id===d.id);model.filters.bookingQuery="";model.filters.bookingCustomer=d.id;model.filters.bookings="all";model.filters.bookingDate="";await ctx.go("bookings")}
}
async function submit(ctx,kind,form,data){
 const t=ctx.t,f=model.filters;
 if(kind==="provider-filter"){pages.directory=0;f.providerQuery=String(data.get("q")||"");f.category=String(data.get("category")||"");f.providers=String(data.get("status")||"all");ctx.render();return}
 if(kind==="booking-filter"){pages.bookings=0;f.bookingQuery=String(data.get("q")||"");f.bookings=String(data.get("status")||"all");f.bookingDate=String(data.get("date")||"");f.bookingCustomer=String(data.get("customer")||"");ctx.render();return}
 if(kind==="customer-filter"){f.customerQuery=String(data.get("q")||"");ctx.render();return}
 if(kind==="audit-filter"){pages.audit=0;f.auditQuery=String(data.get("q")||"");ctx.render();return}
 if(kind==="publish"){await ctx.api("/api/admin/feed",{kind:String(data.get("kind")),title:String(data.get("title")),body:String(data.get("body"))});f.posts="all";await ctx.refresh();ctx.notify(t("saved"))}
}
const app=createPortal("admin",{home:"overview",routes,public:[],load,render,action,submit,getBooking:(ctx,id)=>booking(id),reset:()=>{model.data={applications:[],disputes:[],audit:[],providers:[],bookings:[],posts:[],customers:[]}}});
app.start();
