/* Orange edge only when entries can actually be made: an open meet, upcoming, status open, and an entry link or entry pack set. */
/* A card with one destination is a link as a whole: this anchor's ::after is stretched over the
   nearest positioned ancestor (the card), so a tap anywhere on it follows the link. On phones the
   label gives way to an arrow badge (see .tap-card in site.css). */
/* iOS Safari only applies :active (the tap-card press state) once the page listens for touches */
document.addEventListener("touchstart",()=>{},{passive:true});
const cardLink=(attrs,label)=>`<a class="card-link" ${attrs}><span class="cl-label">${label}</span></a>`;
const meetHasEntry=m=>m.type!=="teamMeet"&&!meetDone(m)&&m.status==="open"&&!!(m.entryUrl||m.entryPackUrl);
/* The results archive runs back to 2024 and only grows, so showing every completed gala as a
   card leaves a wall of them between the reader and the one they came for. Only the latest gala
   WE hosted stays on show as a card (its results are what people come looking for); everything
   else, this year included, folds into one expandable bar per year. */
function completedByYear(completed,card){
  if(!completed.length)return `<p style="color:var(--muted)">No completed galas yet.</p>`;
  /* completed is already newest-first */
  const latest=completed.find(m=>m.type==="meet");
  const years=new Map();
  completed.forEach(m=>{if(m===latest)return;const y=m.start.slice(0,4);(years.get(y)||years.set(y,[]).get(y)).push(m);});
  return (latest?card(latest):"")+[...years].map(([year,meets])=>
    `<details class="year-group"><summary>${year}<span class="year-count">${meets.length}${latest&&latest.start.startsWith(year)?" more":""} gala${meets.length===1?"":"s"}</span></summary>
      <div class="year-body">${meets.map(m=>card(m)).join("")}</div></details>`).join("");
}
/* The Club Calendar links a gala as open-meets#meet-<id>. The cards are drawn after the browser
   has already looked for that anchor, so scroll to it here -- once, opening its season if it's
   folded away under an older year. */
let meetHashJumped=false;
function jumpToMeetFromHash(){
  /* the section headings too (#sec-team etc.): the cards drawn above them push them down after
     the browser's own jump, so a shared link to a section needs the same second look */
  const section=/^#(sec-|completed-galas$)/.test(location.hash);
  if(meetHashJumped||!(section||/^#meet-/.test(location.hash)))return;
  const el=document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if(!el)return;
  meetHashJumped=true;
  const yr=el.closest("details");
  if(yr)yr.open=true;
  el.scrollIntoView({block:section?"start":"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}
function renderMeets(){
  const all=DB.feed.filter(isMeet).sort((a,b)=>a.start<b.start?-1:1);
  const upcoming=all.filter(m=>!meetDone(m)),completed=all.filter(meetDone).reverse();
  /* BPSC-hosted galas get their own section, first, on Open Meets -- meets we're just entering
     stay in date order below rather than interleaved, so an urgent external closing date is
     still easy to spot without our own galas getting lost among them. */
  /* Masters galas -- ours, other clubs', or a Masters league -- all go in their own section instead */
  const upcomingMasters=upcoming.filter(m=>isMastersMeet(m)&&!meetTooFarAhead(m));
  const upcomingOpen=upcoming.filter(m=>!isMastersMeet(m)&&m.type!=="teamMeet"&&!meetTooFarAhead(m)),upcomingTeam=upcoming.filter(m=>!isMastersMeet(m)&&m.type==="teamMeet");
  /* our galas split in two: the ones you can enter right now lead the page, the rest are "coming up" */
  const oursAll=upcomingOpen.filter(m=>m.type==="meet"),upcomingOthers=upcomingOpen.filter(m=>m.type==="externalMeet");
  const openOurs=oursAll.filter(meetHasEntry),upcomingOurs=oursAll.filter(m=>!meetHasEntry(m));
  const extLink=(url,label,cls="big ghost")=>`<a class="btn ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;
  /* Live results are published by the poolside laptop to a separate host, so this is always an external link. */
  const liveLink=url=>`<a class="btn big live" href="${esc(url)}" target="_blank" rel="noopener"><span class="live-dot"></span>Live results</a>`;
  /* The live video stream (YouTube, Facebook etc.) is external too, and sits beside live results. */
  const streamLink=url=>`<a class="btn big ghost stream" href="${esc(url)}" target="_blank" rel="noopener"><span class="stream-play" aria-hidden="true">▶</span>Watch live stream</a>`;
  const meetCard=m=>{
    const done=meetDone(m),team=m.type==="teamMeet",ours=m.type==="meet";
    const dp=dateParts(m.start);
    const pills=[
      meetLive(m)||meetStreaming(m)?'<span class="pill live"><span class="live-dot"></span>Live now</span>':"",
      /* "open" with no entry pack yet can't actually be entered, so it doesn't claim to be */
      done?'<span class="pill closed">Completed</span>':team?"":m.status==="open"?(m.entryUrl||m.entryPackUrl?'<span class="pill open">Entries open</span>':'<span class="pill closed">Entry pack soon</span>'):'<span class="pill closed">Entries closed</span>',
      isMastersMeet(m)?'<span class="pill masters">Masters</span>':"",
      team?`<span class="pill results">${esc(m.league||"Team meet")}</span>`:ours?'<span class="pill hosted">BPSC hosted</span>':"",
      m.level&&!team?`<span class="pill level">${esc(m.level)}</span>`:""
    ].join("");
    let actions;
    if(done)actions=m.resultsUrl?extLink(m.resultsUrl,"Results","big"):`<span class="btn big disabled" aria-disabled="true">Results coming soon</span>`;
    else if(team)actions=m.leagueUrl?extLink(m.leagueUrl,"League info"):"";
    else actions=(meetHasEntry(m)&&m.entryUrl?extLink(m.entryUrl,"Enter here","big enter")
        :(m.entryUrl||m.entryPackUrl)&&m.status!=="open"?`<span class="btn big entries-closed" aria-disabled="true">Entries CLOSED</span>`:"")
      +(m.entryPackUrl?extLink(m.entryPackUrl,"Entry pack"):"")
      +(m.officialsUrl?extLink(m.officialsUrl,"Officials sign-up"):"")
      +(m.volunteerUrl?extLink(m.volunteerUrl,"Volunteer here"):"");
    /* A gala in progress leads with its live-results button, whatever else the card offers. */
    if(meetStreaming(m))actions=streamLink(m.streamUrl)+actions;
    if(meetLive(m))actions=liveLink(m.liveUrl)+actions;
    const dates=m.end?`${fmtDate(m.start)} – ${fmtDate(m.end)}`:fmtDate(m.start);
    /* Each line reads "Name: link text", or just the link when it has no name. */
    const extraLinks=(m.docLinks||[]).filter(l=>l&&l.url).map(l=>{
      const a=`<a href="${esc(l.url)}">${esc(l.text||(l.label?"Open":l.url))}</a>`;
      const hl=LINK_HIGHLIGHTS.some(([k])=>k&&k===l.hl)?` hl-${l.hl}`:"";
      return `<div class="link-line${hl}">${l.label?`${esc(l.label)}: `:""}${a}</div>`;
    }).join("");
    /* the gala's news article (migrations 029/033), which links back here */
    const story=DB.feed.find(x=>x.type==="news"&&x.sourceMeetId===m.id);
    const r=resolveNewsImage(m.img);
    const thumb=r?`<div class="news-thumb ${r.cls}" style="${r.style}">${r.icon?`<span class="news-thumb-icon">${r.icon}</span>`:""}</div>`:"";
    return `<article class="card meet${meetLive(m)||meetStreaming(m)?" live":""}${done?" done":""}${meetHasEntry(m)?" entries-open":""}${ours?" ours":""}${location.hash===`#meet-${m.id}`?" flash":""}" id="meet-${esc(m.id)}">
      ${thumb}
      <div class="datebox"><div class="d">${dp.d}</div><div class="m">${dp.m}</div></div>
      <div class="meet-main">
        ${pills?`<div class="row">${pills}</div>`:""}
        <h3>${esc(m.title)}</h3>
        ${m.type==="externalMeet"&&m.host?`<div class="host">Hosted by ${esc(m.host)}</div>`:""}
        <div class="venue">${esc(m.venue||"Venue TBC")}${m.poolType?` · ${esc(m.poolType)}`:""} · ${dates}</div>
        ${m.license?`<div style="font-size:.82rem;color:var(--muted);margin-top:2px">Licence ${esc(m.license)}</div>`:""}
        ${m.notes&&!done?`<p style="margin-top:10px;font-size:.94rem;color:var(--body2)">${esc(m.notes)}</p>`:""}
        ${m.closing&&m.status==="open"&&!done?(()=>{const s=meetEntryState(m);const left=s&&s.kind==="soon"?(s.days===0?"today — last day to enter":s.days===1?"tomorrow":`in ${s.days} days`):"";
          return `<div class="closing">Entries close <strong>${fmtDate(m.closing)}</strong>${left?` <span class="closing-soon">· ${left}</span>`:""}</div>`;})():""}
        ${story?`<a class="meet-story" href="article?id=${esc(story.id)}">📰 ${esc(story.title)} — read the news story</a>`:""}
        ${extraLinks?`<details class="info" style="margin-top:12px"><summary>Meet documents &amp; links</summary><div class="body">${extraLinks}</div></details>`:""}
      </div>
      ${actions?`<div class="meet-actions">${actions}</div>`:""}</article>`;
  };
  if($("#meetsList")){
    if($("#openMeetsList"))$("#openMeetsList").innerHTML=openOurs.length?openOurs.map(meetCard).join(""):`<p style="color:var(--muted)">None of our galas are taking entries right now — see what's coming up below.</p>`;
    $("#meetsList").innerHTML=upcomingOurs.length?upcomingOurs.map(meetCard).join(""):`<p style="color:var(--muted)">No other Basildon-hosted galas confirmed yet — check back soon.</p>`;
    $("#otherMeetsList").innerHTML=upcomingOthers.length?upcomingOthers.map(meetCard).join(""):`<p style="color:var(--muted)">No other open meets listed yet.</p>`;
    $("#teamMeetsList").innerHTML=upcomingTeam.length?upcomingTeam.map(meetCard).join(""):`<p style="color:var(--muted)">No team meets scheduled yet.</p>`;
    if($("#mastersMeetsList"))$("#mastersMeetsList").innerHTML=upcomingMasters.length?upcomingMasters.map(meetCard).join(""):`<p style="color:var(--muted)">No Masters galas listed yet.</p>`;
    $("#completedMeetsList").innerHTML=completedByYear(completed,meetCard);
    /* "3 upcoming" beside each section heading, so the sections read as separate at a glance */
    [["#openMeetsCount",openOurs,"open"],["#meetsCount",upcomingOurs,"upcoming"],["#otherMeetsCount",upcomingOthers,"upcoming"],["#teamMeetsCount",upcomingTeam,"upcoming"],["#mastersMeetsCount",upcomingMasters,"upcoming"]].forEach(([sel,list,word])=>{
      const el=$(sel);if(!el)return;
      el.textContent=`${list.length} ${word}`;el.hidden=!list.length;
    });
    /* the quick-jump bar: a count on each button, plus a green "N open" on other clubs' meets so a
       championship taking entries isn't missed now that our own galas come first */
    const otherOpen=upcomingOthers.filter(meetHasEntry).length;
    const counts={open:openOurs.length,ours:upcomingOurs.length,other:upcomingOthers.length,team:upcomingTeam.length,otherOpen,
      masters:upcomingMasters.length,mastersOpen:upcomingMasters.filter(meetHasEntry).length};
    document.querySelectorAll("#meetsJump [data-count]").forEach(el=>{
      const n=counts[el.dataset.count];
      el.textContent=/Open$/.test(el.dataset.count)?`${n} open`:n?String(n):"";
      el.hidden=!n;
    });
    jumpToMeetFromHash();
  }
  if(!$("#nextMeetCard"))return;
  const isHome=isHomeVenue;
  const clubUpcoming=upcoming.filter(m=>m.type==="meet");
  const next=clubUpcoming.find(isHome)||clubUpcoming[0]||upcomingOpen[0];
  /* the closing date only while entries are still open -- not "entries close 21 Nov" on race day */
  const nextState=next?meetEntryState(next):null,nextOpen=!!nextState&&(nextState.kind==="open"||nextState.kind==="soon");
  $("#nextMeetCard").classList.toggle("tap-card",!!next);
  $("#nextMeetCard").innerHTML=next?`
    <p class="eyebrow">Next ${isHome(next)?"Basildon ":""}meet</p>
    <h3>${esc(next.title)}</h3>
    <div class="meta"><div class="nm-venue">${esc(next.venue)}</div><div>${fmtDate(next.start)}${nextOpen&&next.closing?`<span class="nm-closing"> · entries close ${fmtDate(next.closing)}</span>`:""}</div></div>
    <div class="nm-cta">${cardLink(`href="open-meets#meet-${esc(next.id)}"`,`<span class="btn small">${nextOpen?'Details<span class="nm-long"> &amp; entry pack</span>':"Gala details"}</span>`)}</div>`
    :`<p class="eyebrow">Next Basildon meet</p><h3>Dates coming soon</h3>
    <div class="meta"><div>The next season's meets will be published here once confirmed.</div></div>`;
}
/* The Academy coaches get their own block under the squad coaches; coaches.html holds the
   heading, which stays hidden while nobody carries the "Academy Coach" role. */
function coachCard(c){
  const ini=c.name.split(" ").map(w=>w[0]).slice(0,2).join("");
  const squads=(c.squads||[]).map(s=>`<span class="tag">${esc(s)}</span>`).join("");
  const photoStyle=c.photo?`background-image:url('${esc(cdnPhoto(c.photo,photoWidth(400)))}')`:"";
  const bio=(c.bio||"").trim();
  return `<article class="card coach${bio?" has-bio":""}">
    <div class="coach-main">
      <div class="coach-photo" style="${photoStyle}">${c.photo?"":`<span class="avatar">${esc(ini)}</span>`}</div>
      <h3>${esc(c.name)}</h3><div class="role">${esc(c.role)}</div>
      ${c.quals?`<div class="quals">${esc(c.quals)}</div>`:""}
      <div class="squads">${squads}</div>
    </div>
    ${bio?`<div class="coach-bio"><p>${esc(bio)}</p></div>`:""}</article>`;
}
function renderCoaches(){
  if(!$("#coachesList"))return;
  const academy=DB.coaches.filter(c=>c.role==="Academy Coach");
  const squad=DB.coaches.filter(c=>c.role!=="Academy Coach");
  $("#coachesList").innerHTML=squad.map(coachCard).join("");
  if($("#academyCoachesList")){
    $("#academyCoachesList").innerHTML=academy.map(coachCard).join("");
    $("#academyCoachesHead").hidden=!academy.length;
  }
}
/* Coaches & Squads has two tabs; "coaches#squads" opens straight on the squads. */
const coachTabs=$("#coachTabs");
function showCoachTab(tab){
  coachTabs.querySelectorAll("[data-ctab]").forEach(b=>{
    const on=b.dataset.ctab===tab;
    b.classList.toggle("active",on);b.setAttribute("aria-selected",String(on));
  });
  document.querySelectorAll("[data-ctab-panel]").forEach(p=>{p.hidden=p.dataset.ctabPanel!==tab;});
}
if(coachTabs){
  const fromHash=()=>location.hash==="#squads"?"squads":"coaches";
  coachTabs.addEventListener("click",e=>{
    const b=e.target.closest("[data-ctab]");
    if(!b)return;
    history.replaceState(null,"",b.dataset.ctab==="squads"?"#squads":location.pathname+location.search);
    showCoachTab(b.dataset.ctab);
  });
  addEventListener("hashchange",()=>showCoachTab(fromHash()));
  showCoachTab(fromHash());
}
function roleCard(r){
  return `<article class="card role-card" data-cat="${esc(r.category)}"><h3>${esc(r.title)}</h3>
      <div class="meta">
        <span><strong>Commitment</strong>${esc(r.commitment)}</span>
        <span><strong>Training</strong>${esc(r.training)}</span>
      </div>
      <p>${esc(r.blurb)}</p></article>`;
}
/* The tab cards above filter which of these stay visible -- see the #roleCatTabs wiring
   further down, which also fills in each tab's role count once this has run. */
function renderRoles(){
  if(!$("#rolesList"))return;
  $("#rolesList").innerHTML=DB.roles.map(roleCard).join("");
  applyRoleCatFilter();
}
function applyRoleCatFilter(){
  const tabs=$("#roleCatTabs");
  if(!tabs)return;
  const active=tabs.querySelector(".path-card.sel");
  const cat=active?active.dataset.cat:null;
  document.querySelectorAll("#rolesList [data-cat]").forEach(el=>{el.hidden=cat!==null&&el.dataset.cat!==cat;});
  tabs.querySelectorAll("[data-count]").forEach(el=>{
    const n=DB.roles.filter(r=>r.category===el.dataset.count).length;
    el.textContent=`${n} role${n===1?"":"s"}`;
  });
  /* Mobile collapses the tab cards to a title-only row (see .role-cat-tabs in site.css) and
     shows the rest of the active card's copy here instead -- kept in sync on every filter
     change so it never lags behind which tab is actually selected. */
  const descPanel=$("#roleCatDesc");
  if(descPanel&&active){
    descPanel.innerHTML=`${active.querySelector(".eyebrow")?.outerHTML||""}${active.querySelector(".path-desc")?.outerHTML||""}${active.querySelector(".role-cat-count")?.outerHTML||""}`;
  }
}
function renderWelfare(){
  if(!$("#welfareBody"))return;
  $("#welfareBody").innerHTML=sanitizeArticleHtml(DB.welfare[0]?.body||WELFARE_DEFAULT_BODY);
}

/* ================= CLUB COMMITTEE =================
   A scrollable role list on the left drives a detail panel on the right, rather than one
   long page of cards -- there are ~19 posts, most with several bullets each, so showing them
   all at once buried the page. The selection is kept across a re-render (e.g. after the
   admin's own edits) by id, falling back to the first role if that id has since been deleted. */
let committeeSelectedId=null;
/* Initials fallback for a role with no photo -- "Vacant"/blank gets a plain dash rather than
   a "V" that would misleadingly read as someone's actual initial. */
function committeeInitials(person){
  if(!person||person.trim().toLowerCase()==="vacant")return "–";
  return person.split(" ").map(w=>w[0]).filter(Boolean).slice(0,2).join("").toUpperCase();
}
function committeeAvatar(r,cls){
  return r.photo
    ?`<div class="${cls}" style="background-image:url('${esc(cdnPhoto(r.photo,photoWidth(200)))}')"></div>`
    :`<div class="${cls} initials"><span>${esc(committeeInitials(r.person))}</span></div>`;
}
function committeeListItem(r){
  return `<button type="button" class="committee-item${r.id===committeeSelectedId?" active":""}" data-id="${r.id}">
    ${committeeAvatar(r,"committee-item-photo")}
    <span class="tp">
      <span class="t">${esc(r.title)}</span>
      <span class="p">${esc(r.person||"Vacant")}</span>
    </span>
  </button>`;
}
function committeeBullets(label,items){
  return items&&items.length?`<h4>${label}</h4><ul>${items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
}
function committeeDetail(r){
  if(!r)return `<p style="color:var(--muted)">No committee roles yet.</p>`;
  return `<article class="card committee-card">
    <div class="committee-card-head">
      ${committeeAvatar(r,"committee-detail-photo")}
      <div>
        <h3 class="display">${esc(r.title)}</h3>
        <p class="committee-person">${r.person?esc(r.person):"Vacant"}${r.email?` · <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`:""}</p>
      </div>
    </div>
    ${r.commitment?`<p class="committee-commitment"><strong>Time commitment:</strong> ${esc(r.commitment)}</p>`:""}
    ${r.summary?`<p>${esc(r.summary)}</p>`:""}
    ${committeeBullets("Skills & experience",r.skills)}
    ${committeeBullets("Main duties",r.duties)}
  </article>`;
}
function renderCommittee(){
  if(!$("#committeeList"))return;
  const list=DB.committee;
  const exec=list.filter(r=>r.tier==="executive"),rest=list.filter(r=>r.tier!=="executive");
  const group=(label,items)=>items.length?`<div class="committee-group-label">${label}</div>${items.map(committeeListItem).join("")}`:"";
  $("#committeeList").innerHTML=list.length?group("Executive Committee",exec)+group("Committee",rest):`<p style="color:var(--muted)">No committee roles yet.</p>`;
  if(!list.some(r=>r.id===committeeSelectedId))committeeSelectedId=list[0]?.id??null;
  $("#committeeDetail").innerHTML=committeeDetail(list.find(r=>r.id===committeeSelectedId));
}
if($("#committeeList")){
  $("#committeeList").addEventListener("click",e=>{
    const b=e.target.closest("[data-id]");
    if(!b)return;
    committeeSelectedId=+b.dataset.id;
    renderCommittee();
  });
}

/* ================= SQUAD TIMETABLES =================
   Two views: one squad's week (AM/PM grid on desktop, day list on phones), or every squad on one day.
   AM/PM is derived from each session's start time so it can never disagree with the time. */
const ttMinutes=t=>{const [h,m]=t.split(":").map(Number);return h*60+m;};
const ttTodayKey=()=>TT_DAYS[(new Date().getDay()+6)%7];
const ttLandTag=s=>s.type==="land"?'<span class="tt-tag">Land</span>':"";
let ttView="squad",ttDay=ttTodayKey(),ttSquadId=null;
try{ttSquadId=+localStorage.getItem("bpsc_tt_squad")||null;}catch(e){}
/* "timetables?squad=<id>" (from the squad pathway map) opens straight on that squad. */
{const q=+new URLSearchParams(location.search).get("squad");if(q)ttSquadId=q;}

/* Every squad's sessions on one weekday ("Mon".."Sun"), split AM / PM -- "" when nobody trains.
   Shared by the timetable's "By day" view and the Club Calendar's day panel. */
function ttClubDay(day){
  const rows=DB.squads.flatMap(sq=>(sq.sessions||[]).filter(s=>s.day===day).map(s=>({...s,squad:sq.name})))
    .sort((a,b)=>a.start.localeCompare(b.start)||a.squad.localeCompare(b.squad));
  return ["AM","PM"].map(p=>{
    const list=rows.filter(s=>ttPeriod(s)===p);
    return list.length?`<div class="tt-group">${p}</div>`+list.map(s=>`<div class="tt-row club">
      <strong>${esc(s.start)}–${esc(s.end)}</strong><span><strong>${esc(s.squad)}</strong>${ttLandTag(s)}</span><span class="muted">${esc(s.loc)}</span></div>`).join(""):"";
  }).join("");
}
function renderTimetable(){
  const body=$("#ttBody"),chips=$("#ttChips"),today=ttTodayKey();
  if(!body)return;
  document.querySelectorAll("#ttViews button").forEach(b=>b.classList.toggle("active",b.dataset.view===ttView));
  if(!DB.squads.length){chips.innerHTML="";body.innerHTML=`<p style="color:var(--muted)">Squad timetables coming soon.</p>`;return;}

  if(ttView==="day"){
    chips.innerHTML=TT_DAYS.map(d=>`<button type="button" class="tt-chip${d===ttDay?" active":""}" data-day="${d}" aria-pressed="${d===ttDay}">${TT_DAY_NAMES[d]}</button>`).join("");
    const groups=ttClubDay(ttDay);
    body.innerHTML=`<div class="card"><div class="tt-head"><div><h3 class="display">${TT_DAY_NAMES[ttDay]}</h3>
      <div class="tt-lead">All squads${ttDay===today?" · today":""}</div></div></div>
      ${groups||`<p style="color:var(--muted)">No training on ${TT_DAY_NAMES[ttDay]}.</p>`}</div>`;
    return;
  }

  const sq=DB.squads.find(x=>x.id===ttSquadId)||DB.squads[0];
  ttSquadId=sq.id;
  chips.innerHTML=`<label class="tt-select">Choose a squad
    <select id="ttSquadSelect">${DB.squads.map(x=>`<option value="${x.id}" ${x.id===sq.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select></label>`;
  const sessions=[...(sq.sessions||[])].sort(ttSort);
  const pool=sessions.filter(s=>s.type!=="land"),landCount=sessions.length-pool.length;
  const hrs=pool.reduce((t,s)=>t+ttMinutes(s.end)-ttMinutes(s.start),0)/60;
  const stats=sessions.length?[`${pool.length} pool session${pool.length===1?"":"s"}`,`${+hrs.toFixed(2)} hrs in the water`,landCount?`${landCount} land`:""].filter(Boolean).join(" · "):"";
  const sessHtml=s=>`<div class="tt-sess${s.type==="land"?" land":""}"><div class="time">${esc(s.start)}–${esc(s.end)}${ttLandTag(s)}</div><div class="loc">${esc(s.loc)}</div></div>`;
  const grid=`<div class="tt-grid"><div></div>${TT_DAYS.map(d=>`<div class="tt-dow${d===today?" today":""}">${d}</div>`).join("")}
    ${["AM","PM"].map(p=>`<div class="tt-period">${p}</div>`+TT_DAYS.map(d=>`<div class="tt-cell${d===today?" today":""}">${sessions.filter(s=>s.day===d&&ttPeriod(s)===p).map(sessHtml).join("")}</div>`).join("")).join("")}</div>`;
  const list=`<div class="tt-list">${TT_DAYS.filter(d=>sessions.some(s=>s.day===d)).map(d=>`<div class="tt-day">
    <h4>${TT_DAY_NAMES[d]}${d===today?'<span class="tt-tag">Today</span>':""}</h4>
    ${sessions.filter(s=>s.day===d).map(s=>`<div class="tt-row"><span class="tt-ampm">${ttPeriod(s)}</span><strong>${esc(s.start)}–${esc(s.end)}</strong><span>${esc(s.loc)}${ttLandTag(s)}</span></div>`).join("")}
  </div>`).join("")}</div>`;
  body.innerHTML=`<div class="card"><div class="tt-head"><div><h3 class="display">${esc(sq.name)}</h3>
    <div class="tt-lead">Lead squad coach: <strong>${esc(sq.lead||"TBC")}</strong></div></div>
    <div class="tt-stats">${stats}</div></div>
    ${sessions.length?grid+list:`<p style="color:var(--muted)">No sessions listed for this squad yet.</p>`}</div>`;
}
if($("#page-info-timetable")){
  $("#page-info-timetable").addEventListener("click",e=>{
    const v=e.target.closest("[data-view]"),d=e.target.closest("[data-day]");
    if(v)ttView=v.dataset.view;
    else if(d)ttDay=d.dataset.day;
    else return;
    renderTimetable();
  });
  $("#page-info-timetable").addEventListener("change",e=>{
    if(e.target.id!=="ttSquadSelect")return;
    ttSquadId=+e.target.value;
    try{localStorage.setItem("bpsc_tt_squad",ttSquadId);}catch(err){}
    renderTimetable();
    $("#ttSquadSelect").focus();
  });
}

/* Club Calendar: a gala ticked as Masters is a "Masters gala", whoever runs it -- a Masters league
   included; otherwise team meets (and legacy "Team event" level meets) are "League Galas" and all
   other meets are "Competitions". */
function isLeagueGala(m){return !isMastersMeet(m)&&(m.type==="teamMeet"||m.level==="Team event");}
function calCatInfo(it){
  if(it.type==="training")return{cls:"training",label:"Training change"};
  if(it.type==="social")return{cls:"social",label:"Social"};
  if(isMastersMeet(it))return{cls:"masters",label:"Masters gala"};
  return isLeagueGala(it)?{cls:"league",label:"League gala"}:{cls:"comp",label:"Competition"};
}
/* Where a calendar entry leads: socials and training changes with something to read open their own
   page; a gala jumps to its card on Open Meets, unless it's too far ahead to be listed there yet.
   "" means nowhere -- the day list under the calendar is then the whole story. */
function calItemHref(it){
  if(isMeet(it))return meetTooFarAhead(it)?"":`open-meets#meet-${it.id}`;
  if(it.type==="social"||(it.type==="training"&&trainingHasDetails(it)))return `article?id=${it.id}`;
  return "";
}
/* The month on show and the picked day live in the address (?d=2026-11-14, or ?m=2026-11), so
   coming Back from an event lands on the same month with the same day open. */
const calParams=new URLSearchParams(location.search);
let calSelected=/^\d{4}-\d{2}-\d{2}$/.test(calParams.get("d")||"")?calParams.get("d"):"";
let calViewDate=(()=>{
  const q=(calSelected||calParams.get("m")||"").match(/^(\d{4})-(\d{2})/);
  if(q)return new Date(+q[1],+q[2]-1,1);
  const n=new Date();return new Date(n.getFullYear(),n.getMonth(),1);
})();
function calRemember(){
  const ym=`${calViewDate.getFullYear()}-${String(calViewDate.getMonth()+1).padStart(2,"0")}`;
  try{history.replaceState(history.state,"",location.pathname+(calSelected?`?d=${calSelected}`:`?m=${ym}`));}catch(e){}
}
const calItems=()=>DB.feed.filter(it=>(isMeet(it)||it.type==="social"||it.type==="training")&&it.start);
const calOnDay=(items,iso)=>items.filter(it=>it.start===iso||(it.end&&it.start<=iso&&iso<=it.end));
function renderCalendarGrid(){
  const y=calViewDate.getFullYear(),m=calViewDate.getMonth();
  $("#calMonthLabel").textContent=calViewDate.toLocaleDateString("en-GB",{month:"long",year:"numeric"});
  const startOffset=(new Date(y,m,1).getDay()+6)%7; // Monday-first
  const daysInMonth=new Date(y,m+1,0).getDate();
  const totalCells=Math.ceil((startOffset+daysInMonth)/7)*7;
  const items=calItems();
  const now=new Date(),todayIso=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  let html="";
  for(let i=0;i<totalCells;i++){
    const dayNum=i-startOffset+1;
    const inMonth=dayNum>=1&&dayNum<=daysInMonth;
    let iso="",dayItems=[];
    if(inMonth){
      iso=`${y}-${String(m+1).padStart(2,"0")}-${String(dayNum).padStart(2,"0")}`;
      dayItems=calOnDay(items,iso);
    }
    const chips=dayItems.map(it=>{
      const c=calCatInfo(it),href=calItemHref(it),tip=`${esc(c.label)}: ${esc(it.title)}`;
      return href?`<a class="cal-chip ${c.cls}" href="${href}" title="${tip}"><span class="cal-chip-label">${esc(it.title)}</span></a>`
        :`<div class="cal-chip ${c.cls}" title="${tip}"><span class="cal-chip-label">${esc(it.title)}</span></div>`;
    }).join("");
    const label=iso?new Date(iso+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}):"";
    /* every day opens: a quiet one shows the normal training timetable for that weekday */
    const num=!inMonth?"":`<button type="button" class="cal-daynum" data-day="${iso}" aria-label="${label}: ${dayItems.length?`${dayItems.length} event${dayItems.length===1?"":"s"}`:"normal training"}" aria-expanded="${iso===calSelected}" aria-controls="calDayList">${dayNum}</button>`;
    html+=`<div class="cal-day${inMonth?"":" out"}${iso&&iso===todayIso?" today":""}${dayItems.length?" has-items":""}${iso&&iso===calSelected?" selected":""}"${inMonth?` data-day="${iso}"`:""}>${num}${chips}</div>`;
  }
  $("#calGrid").innerHTML=html;
  renderCalDayList(items);
}
/* Tapping a day opens its events in a short list under the calendar -- on a phone the chips are
   only coloured bars, so this is the way in there; on a computer the chips link straight through. */
function renderCalDayList(items){
  const box=$("#calDayList");
  if(!box)return;
  if(!calSelected){box.hidden=true;box.innerHTML="";return;}
  const its=calOnDay(items||calItems(),calSelected);
  /* the same cards as the Socials / Competitions / League galas rows below, so a day reads like the rest of the page */
  box.innerHTML=`<div class="cal-daylist-head"><h4>${esc(new Date(calSelected+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}))}</h4>
    <button type="button" class="cal-daylist-close" aria-label="Close">×</button></div>
    ${its.length?`<div class="cal-daylist-cards">${its.map(it=>isMeet(it)?meetRowCard(it,calItemHref(it))
      :it.type==="social"?socialCard(it):newsCard(it,false,true)).join("")}</div>`:""}
    ${calTrainingBlock(calSelected,its)}`;
  box.hidden=false;
}
/* Under the day's events: what the squad timetable says for that weekday. With no training change
   posted for the day it's "Normal training"; with one, it's the usual timetable and the change
   above is what counts. */
function calTrainingBlock(iso,its){
  if(!DB.squads.length)return "";
  const day=TT_DAYS[(new Date(iso+"T12:00:00").getDay()+6)%7];
  const changed=its.some(it=>it.type==="training");
  const groups=ttClubDay(day);
  return `<div class="card cal-training${changed?" changed":""}"><div class="tt-head"><div>
      <h3 class="display">${changed?"Usual timetable":"Normal training"}</h3>
      <div class="tt-lead">${changed?"A training change applies on this day — check it above first.":`All squads, as on any ${TT_DAY_NAMES[day]}.`}</div></div>
      <a class="btn small ghost" href="timetables">Squad timetables →</a></div>
    ${groups||`<p style="color:var(--muted);margin:0">No training on ${TT_DAY_NAMES[day]}s.</p>`}</div>`;
}
function calSelectDay(iso){
  calSelected=calSelected===iso?"":iso;
  calRemember();
  renderCalendarGrid();
  const box=$("#calDayList");
  if(calSelected&&box&&!box.hidden)box.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}
/* Compact calendar card: date + title share the top line; open entries get a pulsing orange edge instead of a pill.
   href: where "Full details" goes -- the day list sends it to the gala's own card; "" (too far ahead) drops the button. */
function meetRowCard(m,href="open-meets"){
  const dp=dateParts(m.start),open=m.status==="open",ours=m.type==="meet";
  const r=resolveNewsImage(m.img);
  return `<article class="card comp-card tap-card${meetHasEntry(m)?" entries-open":""}${ours?" ours":""}">
    ${r?`<div class="news-thumb ${r.cls}" style="${r.style}">${r.icon?`<span class="news-thumb-icon">${r.icon}</span>`:""}</div>`:""}
    <div class="comp-top">
      <div class="comp-date"><span class="d">${dp.d}</span><span class="m">${dp.m}</span></div>
      <h3>${esc(m.title)}</h3>
    </div>
    ${ours||isMastersMeet(m)?`<div>${isMastersMeet(m)?'<span class="pill masters">Masters</span> ':""}${ours?'<span class="pill hosted">BPSC hosted</span>':""}</div>`:""}
    <div class="comp-meta">${esc(m.venue||"Venue TBC")}${m.poolType?` · ${esc(m.poolType)}`:""}</div>
    <div class="comp-foot">
      <span class="comp-status">${m.type==="teamMeet"?esc(m.league||"Team meet"):meetHasEntry(m)?"":open?"Entry pack soon":"Entries closed"}</span>
      ${href?cardLink(`href="${href}"`,"Full details →"):""}
    </div></article>`;
}
function socialCard(it){
  const r=resolveNewsImage(it.img);
  /* the darkening keeps the title legible: over a photo it rides on the .photo layer (--shade),
     over a default gradient or the chosen card colour it's just another background layer */
  const shade="linear-gradient(160deg,rgba(16,16,20,.15),rgba(16,16,20,.65))";
  const artStyle=!r?`background:${it.color}`:r.bg?`background:${shade},${r.bg}`:`${r.style};--shade:${shade}`;
  return `
    <article class="card social-card tap-card">
      <div class="art ${r?r.cls:""}" style="${artStyle}">${esc(it.title)}</div>
      <div class="body"><div class="when">${esc(fmtDate(it.start))}</div><p>${esc(it.blurb)}</p>
      ${it.link?`<div class="card-extra"><a class="btn small" href="${esc(it.link)}">Details / tickets</a></div>`:""}
      <div>${cardLink(`href="article?id=${it.id}"`,'<span class="btn small ghost">Read more →</span>')}</div></div>
    </article>`;
}
function renderSocials(){
  if(!$("#calGrid"))return;
  renderCalendarGrid();
  const socials=DB.feed.filter(it=>it.type==="social").sort((a,b)=>a.start<b.start?-1:1);
  $("#socialsList").innerHTML=socials.length?socials.map(socialCard).join(""):`<p style="color:var(--muted)">No socials scheduled yet.</p>`;

  const meets=DB.feed.filter(it=>isMeet(it)&&!meetDone(it)).sort((a,b)=>a.start<b.start?-1:1);
  const masters=meets.filter(isMastersMeet);
  const comps=meets.filter(m=>!isMastersMeet(m)&&!isLeagueGala(m));
  const leagues=meets.filter(isLeagueGala);
  $("#compList").innerHTML=comps.length?comps.map(meetRowCard).join(""):`<p style="color:var(--muted)">No competitions scheduled yet.</p>`;
  $("#leagueList").innerHTML=leagues.length?leagues.map(meetRowCard).join(""):`<p style="color:var(--muted)">No league galas scheduled yet.</p>`;
  if($("#mastersList"))$("#mastersList").innerHTML=masters.length?masters.map(meetRowCard).join(""):`<p style="color:var(--muted)">No Masters galas scheduled yet.</p>`;
  ["socialsList","compList","leagueList","mastersList"].forEach(updateCatArrows);
}
if($("#calGrid")){
  const calMonth=step=>{calViewDate.setMonth(calViewDate.getMonth()+step);calSelected="";calRemember();renderCalendarGrid();};
  $("#calPrev").addEventListener("click",()=>calMonth(-1));
  $("#calNext").addEventListener("click",()=>calMonth(1));
  /* a chip that links goes where it links; anywhere else on a day with events opens that day */
  $("#calGrid").addEventListener("click",e=>{
    if(e.target.closest("a[href]"))return;
    const day=e.target.closest(".cal-day[data-day]");
    if(day)calSelectDay(day.dataset.day);
  });
  $("#calDayList").addEventListener("click",e=>{
    if(!e.target.closest(".cal-daylist-close"))return;
    const iso=calSelected;
    calSelectDay(iso);
    const btn=$(`.cal-daynum[data-day="${iso}"]`);
    if(btn)btn.focus();
  });
}

/* Swipeable category rows: translucent prev/next arrows scroll the row by ~one card-width's worth,
   disabling themselves at either end instead of showing a visible scrollbar. */
function updateCatArrows(rowId){
  const row=document.getElementById(rowId);
  if(!row)return;
  const wrap=row.parentElement;
  const prev=wrap.querySelector(".cat-arrow.prev"),next=wrap.querySelector(".cat-arrow.next");
  prev.disabled=row.scrollLeft<=2;
  next.disabled=row.scrollLeft>=row.scrollWidth-row.clientWidth-2;
}
document.querySelectorAll(".cat-arrow").forEach(btn=>{
  const rowId=btn.dataset.row, row=document.getElementById(rowId);
  btn.addEventListener("click",()=>{
    row.scrollBy({left:btn.classList.contains("prev")?-row.clientWidth*0.85:row.clientWidth*0.85,behavior:"smooth"});
  });
  row.addEventListener("scroll",()=>updateCatArrows(rowId));
});
window.addEventListener("resize",()=>["socialsList","compList","leagueList","igList"].forEach(updateCatArrows));

/* ================= INSTAGRAM ROW (News page) =================
   The club's latest Instagram posts, drawn as our own cards rather than a foreign widget.
   The feed ID and which posts to show are set in the members' area (see core.js). Until a feed
   is set and at least one post is ticked -- or if Behold can't be reached -- the whole row
   stays hidden, so the page never shows a broken or empty section. */
function igCard(p){
  const img=igPostImage(p),caption=igPostCaption(p),badge=igPostBadge(p);
  const day=(p.timestamp||"").slice(0,10);
  return `<article class="card social-card ig-card">
    <a class="ig-photo" href="${esc(p.permalink)}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">
      ${img?`<img src="${esc(img)}" alt="" loading="lazy">`:""}${badge?`<span class="ig-badge">${badge}</span>`:""}</a>
    <div class="body">${day?`<div class="when"><time datetime="${esc(day)}">${esc(fmtDate(day))}</time></div>`:""}
      <p class="ig-caption">${esc(caption)}</p>
      <div><a class="btn small ghost" href="${esc(p.permalink)}" target="_blank" rel="noopener">View on Instagram →</a></div></div>
  </article>`;
}
async function renderInstagram(){
  const wrap=$("#igWrap");
  if(!wrap)return;
  try{
    const settings=await loadInstagramSettings();
    if(!settings.feedId||(settings.optIn&&!settings.shown.length))return;
    const posts=igVisiblePosts(await fetchBeholdPosts(settings.feedId),settings).slice(0,IG_MAX_POSTS);
    if(!posts.length)return;
    $("#igList").innerHTML=posts.map(igCard).join("");
    wrap.hidden=false;
    updateCatArrows("igList");
  }catch(e){console.warn("Instagram feed unavailable",e);}
}
renderInstagram();
const HERO_SLIDE_BG=[
  "linear-gradient(160deg,rgba(16,16,20,.5),rgba(16,16,20,.1) 65%),repeating-linear-gradient(120deg,rgba(255,255,255,.05) 0 3px,transparent 3px 6px),linear-gradient(135deg,#3a5570,#1c2c3d)",
  "linear-gradient(160deg,rgba(16,16,20,.5),rgba(16,16,20,.1) 65%),repeating-linear-gradient(120deg,rgba(255,255,255,.05) 0 3px,transparent 3px 6px),linear-gradient(135deg,#4a5a3a,#1c2c22)",
  "linear-gradient(160deg,rgba(16,16,20,.5),rgba(16,16,20,.1) 65%),repeating-linear-gradient(120deg,rgba(255,255,255,.05) 0 3px,transparent 3px 6px),linear-gradient(135deg,#5a4a3a,#2c1c1c)"
];
let heroIndex=0;
const HERO_AUTO_MS=10000;
let heroAutoTimer=null,heroHeld=false;
/* The News page's filter: null (everything), NEWS_MINE, or one tag's reference ("t:3" / "s:5"). */
let newsTagFilter=null;
const NEWS_MINE="mine";

/* ================= FOLLOWING TAGS =================
   No accounts: a visitor ticks the tags they care about on the News page -- squads, and the club's
   own tags like Trips (see NEWS TAGS in core.js) -- and it's remembered in this browser only
   (localStorage), never sent anywhere. Stories with one of those tags get a "For you" label, and
   the ones they haven't opened yet put a count on the Club News link on every page. It lasts
   until the browser's site data is cleared (Safari on an iPhone also clears it after about a week
   without a visit, unless the site is installed to the home screen); a different device or
   browser starts afresh.
   "Unread" only counts stories posted since they started following -- less a week, so following
   a tag shows its latest news straight away rather than an empty count. */
const FOLLOW_KEY="bpsc_follow_v2",FOLLOW_LOOKBACK_MS=7*86400000;
const FOLLOW_EMPTY=()=>({tags:[],since:null,seen:[]});
function loadFollow(){
  try{
    const f=JSON.parse(localStorage.getItem(FOLLOW_KEY)||"null");
    if(f&&Array.isArray(f.tags))return {tags:f.tags,since:f.since||null,seen:Array.isArray(f.seen)?f.seen:[]};
  }catch(e){}
  return FOLLOW_EMPTY();
}
let follow=loadFollow();
function saveFollow(){try{localStorage.setItem(FOLLOW_KEY,JSON.stringify(follow));}catch(e){}}
const followedStory=n=>(n.type==="news"||n.type==="social")&&(n.topics||[]).some(r=>follow.tags.includes(r));
const unreadStory=n=>followedStory(n)&&!follow.seen.includes(n.id)
  &&!!follow.since&&Date.parse(n.createdAt||0)>Date.parse(follow.since);
const followUnread=()=>DB.feed.filter(unreadStory);
function toggleFollow(ref){
  const on=!follow.tags.includes(ref);
  follow.tags=on?follow.tags.concat(ref):follow.tags.filter(r=>r!==ref);
  if(on&&!follow.since)follow.since=new Date(Date.now()-FOLLOW_LOOKBACK_MS).toISOString();
  if(!follow.tags.length)follow=FOLLOW_EMPTY();
  saveFollow();
}
function markStoriesSeen(list){
  const ids=list.map(n=>n.id).filter(id=>!follow.seen.includes(id));
  if(!ids.length)return;
  follow.seen=follow.seen.concat(ids);
  saveFollow();
}
/* Once content is loaded: drop follows of tags the club has since deleted, and "seen" ids of
   stories since deleted (so neither list grows for ever), then put the unread count on every
   Club News link and a dot on the phone menu button, since on a phone the link itself is hidden
   in the menu. */
function renderFollowBadge(){
  const refs=newsTagList().map(t=>t.ref);
  const tags=follow.tags.filter(r=>refs.includes(r));
  const seen=follow.seen.filter(id=>DB.feed.some(n=>n.id===id));
  if(tags.length!==follow.tags.length||seen.length!==follow.seen.length){
    follow=tags.length?{...follow,tags,seen}:FOLLOW_EMPTY();
    saveFollow();
  }
  const n=followUnread().length;
  const label=`${n} new ${n===1?"story":"stories"} for you`;
  document.querySelectorAll('nav.main a[href="news"]').forEach(a=>{
    let b=a.querySelector(".nav-badge");
    if(!n){if(b)b.remove();return;}
    if(!b){b=document.createElement("span");b.className="nav-badge";a.appendChild(b);}
    b.textContent=n>9?"9+":n;
    b.setAttribute("aria-label",label);
  });
  const burger=$("#burger");
  if(burger){
    burger.classList.toggle("has-unread",n>0);
    burger.setAttribute("aria-label",n?`Open menu (${label})`:"Open menu");
  }
}
/* The News page's follow panel: folded away to one line so it doesn't push the news down on a
   phone. Squads and the club's own tags are listed as two groups. */
let followPanelOpen=false;
/* The iPhone warning only matters in Safari itself -- the Home Screen app keeps its data. */
const FOLLOW_IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const FOLLOW_INSTALLED=matchMedia("(display-mode: standalone)").matches||!!navigator.standalone;
function renderFollowPanel(){
  const el=$("#followPanel");
  if(!el)return;
  const all=newsTagList();
  el.hidden=!all.length;
  if(!all.length)return;
  const unread=followUnread().length;
  const followed=all.filter(t=>follow.tags.includes(t.ref));
  const summary=followed.length
    ?`<span class="follow-sum-label">Following</span> <span class="follow-sum-names">${esc(followed.map(t=>t.name).join(", "))}</span>`
    :`<span class="follow-sum-label">Follow what matters to you</span> <span class="follow-sum-names">Your squads, trips and more</span>`;
  const group=(label,list)=>list.length?`<p class="follow-group">${label}</p><div class="follow-chips">${list.map(t=>{const on=follow.tags.includes(t.ref);
    return `<button type="button" class="news-tag-chip follow-chip${on?" active":""}" data-follow="${esc(t.ref)}" aria-pressed="${on}">${on?"✓ ":""}${esc(t.name)}</button>`;}).join("")}</div>`:"";
  el.innerHTML=`<details class="follow-panel"${followPanelOpen?" open":""}>
    <summary><span class="follow-bell" aria-hidden="true">🔔</span><span class="follow-sum">${summary}</span>${unread?`<span class="follow-new">${unread} new</span>`:""}</summary>
    <div class="follow-body">
      <p class="follow-note">Tap anything you want to follow. Those stories get a <b>For you</b> label, and new ones show a count on Club News. No sign-up, and nothing is sent to us.</p>
      ${group("Squads",all.filter(t=>t.squad))}
      ${group("Topics",all.filter(t=>!t.squad))}
      ${unread?`<button type="button" class="btn small ghost follow-read" id="followMarkRead">Mark ${unread} as read</button>`:""}
      <div class="follow-warn">
        <p class="follow-warn-head">⚠️ Saved on this device only</p>
        <ul>
          <li><b>Other phones, tablets or computers</b> won't know what you follow &mdash; set it up on each one.</li>
          <li><b>Clearing your browsing data</b> (history, cookies or site data) wipes it, and so does a <b>private / incognito</b> window.</li>
          <li><b>A different browser</b> on this device (say Chrome instead of Safari) starts from scratch too.</li>
          ${FOLLOW_IOS&&!FOLLOW_INSTALLED?`<li><b>On iPhone and iPad</b>, Safari forgets it if you don't visit for about a week. Add this site to your Home Screen (Share → <i>Add to Home Screen</i>) and open it from there to keep it.</li>`:""}
        </ul>
        <p class="follow-warn-foot">If your tags ever disappear, just tick them again here.</p>
      </div>
    </div>
  </details>`;
  el.querySelector("details").addEventListener("toggle",e=>{followPanelOpen=e.target.open;});
}
document.addEventListener("click",e=>{
  const chip=e.target.closest("[data-follow]");
  if(chip){
    toggleFollow(chip.dataset.follow);
    renderFollowPanel();renderNews();renderFollowBadge();
    return;
  }
  if(e.target.closest("#followMarkRead")){
    markStoriesSeen(followUnread());
    renderFollowPanel();renderNews();renderFollowBadge();
    toast("All caught up");
  }
});

/* ================= NEWS TIMELINE =================
   Club News reads as one scroller running backwards through time: whatever landed in the last
   week sits at the top, the rest of the current month under it, then a deliberate full-width
   break ("Previous history") before the month-by-month archive. The break matters -- without it
   a reader scrolling past this week's two stories has no way to tell that what follows is old
   news rather than more of the same. The sticky bar above the timeline is the way back and
   forth through it: Newer/Older step between periods, and the chips jump straight to one.

   Stories and training changes are placed by publish date (publishedOn, core.js), so something
   announced today about a date weeks away still lands under "This week". Eras are assigned by
   decreasing recency and rendered in that order, so the page is always strictly newest-first
   even when a month boundary falls mid-week. */
const NEWS_MS_DAY=86400000;
function newsEraFor(iso,today){
  const d=new Date(iso+"T12:00:00");
  const days=Math.round((today-d)/NEWS_MS_DAY);
  if(days<0)return {key:"ahead",label:"Coming up",chip:"Coming up",recent:true};
  if(days<7)return {key:"week",label:"This week",chip:"This week",recent:true};
  if(d.getFullYear()===today.getFullYear()&&d.getMonth()===today.getMonth())
    return {key:"month",label:"Earlier this month",chip:"This month",recent:true};
  const sameYear=d.getFullYear()===today.getFullYear();
  return {key:iso.slice(0,7),label:d.toLocaleDateString("en-GB",{month:"long",year:"numeric"}),
    chip:d.toLocaleDateString("en-GB",sameYear?{month:"short"}:{month:"short",year:"2-digit"}),recent:false};
}
/* onCal: drawn in the Club Calendar's day list, where a "Club calendar →" button would just lead back to itself */
function newsCard(n,featured,onCal){
  const r=resolveNewsImage(n.img);
  const thumb=r?`<div class="news-thumb ${r.cls}" style="${r.style}">${r.icon?`<span class="news-thumb-icon">${r.icon}</span>`:""}</div>`:"";
  const posted=publishedOn(n);
  /* A training change: when it applies and a short summary; the full details have their own page
     (TRAINING CHANGES in core.js). */
  if(n.type==="training"){
    const summary=trainingSummary(n),more=trainingHasDetails(n);
    return `<article class="card news-card tap-card${featured?" is-latest":""}">${thumb}<p class="eyebrow">Training change</p>
    <h3 style="font-size:1.05rem;margin-top:6px">${esc(n.title)}</h3>
    <p class="news-date"><time datetime="${esc(posted)}">${fmtDate(posted)}</time> · Applies ${esc(trainingWhen(n))}</p>
    ${summary?`<p class="training-summary">${esc(summary)}</p>`:""}
    ${onCal&&!more?"":`<div style="margin-top:14px">${cardLink(trainingLink(n),`<span class="btn small ghost">${more?"Read the details →":"Club calendar →"}</span>`)}</div>`}</article>`;
  }
  const forWho=storySquadLabel(n);
  const about=n.start>posted?` · About ${fmtDate(n.start)}`:"";
  const pin=heroPinned(n)?`<span class="news-mark pin">📌 Pinned</span>`:"";
  const mine=followedStory(n)?`<span class="news-mark mine">For you</span>${unreadStory(n)?`<span class="news-mark new">New</span>`:""}`:"";
  const entry=storyEntryMarkHtml(n,"news-mark");
  const marks=pin||mine||entry?`<p class="news-marks">${entry}${pin}${mine}</p>`:"";
  return `<article class="card news-card tap-card${featured?" is-latest":""}${followedStory(n)?" is-mine":""}">${thumb}${marks}<p class="eyebrow">${esc(storyTopicLabel(n))}</p>
    <h3 style="font-size:1.05rem;margin-top:6px">${esc(n.title)}</h3>
    <p class="news-date"><time datetime="${esc(posted)}">${fmtDate(posted)}</time>${about}${forWho?` · For ${esc(forWho)}`:""}</p>
    <p style="color:var(--muted);font-size:.9rem;margin-top:8px">${esc(n.blurb)}</p>
    <div style="margin-top:14px">${cardLink(`href="article?id=${n.id}"`,'<span class="btn small ghost">Read more →</span>')}</div></article>`;
}
function renderNews(){
  if(!$("#newsList"))return;
  /* Training changes are club news too, so they run in the same timeline, and so do social
     events that have been given tags. */
  const all=DB.feed.filter(it=>inClubNews(it)&&it.start).sort(newestFirst);
  /* A chip for every tag at least one story has -- the club's topics first, then squads. */
  const tags=newsTagList().filter(t=>all.some(n=>(n.topics||[]).includes(t.ref)));
  const mine=follow.tags.length>0;
  if(newsTagFilter===NEWS_MINE?!mine:newsTagFilter&&!tags.some(t=>t.ref===newsTagFilter))newsTagFilter=null;
  if($("#newsTagChips")){
    $("#newsTagChips").innerHTML=[`<button type="button" class="news-tag-chip${newsTagFilter?"":" active"}" data-tag="">All</button>`]
      .concat(mine?[`<button type="button" class="news-tag-chip chip-mine${newsTagFilter===NEWS_MINE?" active":""}" data-tag="${NEWS_MINE}">Following</button>`]:[])
      .concat(tags.map(t=>`<button type="button" class="news-tag-chip${t.ref===newsTagFilter?" active":""}" data-tag="${esc(t.ref)}">${esc(t.name)}</button>`)).join("");
  }
  const list=newsTagFilter===NEWS_MINE?all.filter(followedStory):newsTagFilter?all.filter(n=>(n.topics||[]).includes(newsTagFilter)):all;
  if(!list.length){
    const tagName=newsTagFilter&&(tags.find(t=>t.ref===newsTagFilter)||{}).name;
    $("#newsList").innerHTML=`<p style="color:var(--muted)">${newsTagFilter===NEWS_MINE?"No stories for what you follow yet — they'll show here when there are."
      :newsTagFilter?`No news articles tagged "${esc(tagName)}" yet.`:"No news articles yet."}</p>`;
    renderNewsJump([]);
    return;
  }
  const today=new Date(isoToday()+"T12:00:00");
  /* A pinned story sits above everything while its pin is in date, then drops back to its date. */
  const pinned=list.filter(heroPinned);
  const eras=pinned.length?[{key:"pinned",label:"Pinned",chip:"📌 Pinned",recent:true,items:pinned}]:[];
  list.filter(n=>!pinned.includes(n)).forEach(n=>{
    const era=newsEraFor(publishedOn(n),today);
    const last=eras[eras.length-1];
    if(last&&last.key===era.key)last.items.push(n);
    else eras.push(Object.assign({items:[n]},era));
  });
  const recent=eras.filter(e=>e.recent),archive=eras.filter(e=>!e.recent);
  const block=(e,featured)=>`<section class="news-era" id="news-era-${esc(e.key)}" aria-labelledby="news-era-${esc(e.key)}-h">
      <div class="news-era-head"><h3 id="news-era-${esc(e.key)}-h">${esc(e.label)}</h3>
        <span class="news-era-count">${e.items.length} ${e.items.length===1?"story":"stories"}</span></div>
      <div class="grid cols-3">${e.items.map(n=>newsCard(n,featured)).join("")}</div>
    </section>`;
  /* The break divides two halves of one list, so it only earns its space when there is
     something on both sides of it. With no recent news at all the archive simply opens the
     page, under a line saying why. */
  let html=recent.map((e,i)=>block(e,i===0)).join("");
  if(archive.length){
    html+=recent.length
      ? `<div class="news-break"><span class="news-break-label">Previous history</span>
           <p class="news-break-note">Everything below is older news, most recent first.</p></div>`
      : `<p class="news-break-note news-break-note-solo">Nothing new in the past month — here is what came before.</p>`;
    html+=archive.map(e=>block(e,false)).join("");
  }
  $("#newsList").innerHTML=html;
  renderNewsJump(eras);
}

/* ---- the sticky period bar ---- */
let newsEraKeys=[];
function renderNewsJump(eras){
  const bar=$("#newsJump"),chips=$("#newsJumpChips");
  if(!bar||!chips)return;
  newsEraKeys=eras.map(e=>e.key);
  /* One period is the whole page -- nothing to jump between. */
  bar.hidden=eras.length<2;
  setHeaderVar();
  chips.innerHTML=eras.map((e,i)=>`<button type="button" class="news-jump-chip${i===0?" active":""}" data-era="${esc(e.key)}">${esc(e.chip)}</button>`).join("");
  newsJumpSpy();
}
/* The header is sticky and its height changes with the logo at each breakpoint, so the CSS
   cannot hard-code where the period bar should stick. Publish the measured height instead. */
function setHeaderVar(){
  const h=document.querySelector("header.site");
  if(h)document.documentElement.style.setProperty("--hdr-h",h.offsetHeight+"px");
}
window.addEventListener("resize",setHeaderVar);
window.addEventListener("load",setHeaderVar);
const newsEraEl=key=>document.getElementById("news-era-"+key);
function newsScrollToEra(key){
  const el=newsEraEl(key);
  if(el)el.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}
/* The "current" period is the last heading to have passed under the sticky bar -- the one the
   reader is actually inside. An IntersectionObserver would instead fire on whichever heading
   happened to cross the viewport first, which on a fast flick lights up the wrong chip. */
let newsSpyQueued=false;
function newsJumpSpy(){
  const bar=$("#newsJump");
  if(!bar||bar.hidden||!newsEraKeys.length)return;
  const line=(document.querySelector("header.site")?.offsetHeight||0)+bar.offsetHeight+14;
  let current=newsEraKeys[0];
  newsEraKeys.forEach(k=>{const el=newsEraEl(k);if(el&&el.getBoundingClientRect().top<=line)current=k;});
  document.querySelectorAll("#newsJumpChips .news-jump-chip").forEach(c=>c.classList.toggle("active",c.dataset.era===current));
  const i=newsEraKeys.indexOf(current);
  const newer=bar.querySelector('.news-jump-arrow[data-dir="newer"]'),older=bar.querySelector('.news-jump-arrow[data-dir="older"]');
  if(newer)newer.disabled=i<=0;
  if(older)older.disabled=i>=newsEraKeys.length-1;
  /* Slide the chip strip sideways to show the active chip. Only the strip: scrollIntoView would
     also scroll the page to the bar, which on phones dragged readers back up to it on every
     scroll (e.g. while the follow panel was open). */
  const active=$("#newsJumpChips .news-jump-chip.active"),strip=$("#newsJumpChips");
  if(active&&strip){
    const s=strip.getBoundingClientRect(),a=active.getBoundingClientRect();
    if(a.left<s.left)strip.scrollLeft-=s.left-a.left;
    else if(a.right>s.right)strip.scrollLeft+=a.right-s.right;
  }
}
window.addEventListener("scroll",()=>{
  if(newsSpyQueued)return;
  newsSpyQueued=true;
  requestAnimationFrame(()=>{newsSpyQueued=false;newsJumpSpy();});
},{passive:true});
window.addEventListener("resize",newsJumpSpy);
document.addEventListener("click",e=>{
  const chip=e.target.closest("#newsTagChips .news-tag-chip");
  if(chip){
    newsTagFilter=chip.dataset.tag||null;
    renderNews();
    /* Filtering can shorten the page under a reader who is deep in the archive, leaving them
       below everything that is left. Put them back at the top of the list they just asked for. */
    setHeaderVar();
    const anchor=$("#newsTagChips");
    if(anchor)window.scrollTo({top:Math.max(0,anchor.getBoundingClientRect().top+window.scrollY-((document.querySelector("header.site")?.offsetHeight||0)+14)),behavior:"auto"});
    return;
  }
  const jump=e.target.closest("#newsJumpChips .news-jump-chip");
  if(jump){newsScrollToEra(jump.dataset.era);return;}
  const arrow=e.target.closest(".news-jump-arrow");
  if(!arrow||!newsEraKeys.length)return;
  const active=$("#newsJumpChips .news-jump-chip.active");
  const i=newsEraKeys.indexOf(active?active.dataset.era:newsEraKeys[0]);
  const next=i+(arrow.dataset.dir==="older"?1:-1);
  if(next>=0&&next<newsEraKeys.length)newsScrollToEra(newsEraKeys[next]);
});

/* An empty slideshow says so in a slide rather than showing nothing. */
const HERO_EMPTY={tag:"Club News",title:"No news yet",blurb:"Stories will show here as soon as they're posted.",linkAttrs:'href="news"',more:"Club News →"};
function renderHeroFeed(){
  if(!$("#heroSlides"))return;
  const items=heroFeedItems(DB.feed);
  const empty=!items.length&&HERO_EMPTY;
  if(empty){
    $("#heroSlides").innerHTML=`<div class="hero-slide" style="background:${HERO_SLIDE_BG[0]}">
      <div class="hero-news-card tap-card"><p class="eyebrow">${esc(empty.tag)}</p><h3>${esc(empty.title)}</h3>
        <p>${esc(empty.blurb)}</p>${cardLink(empty.linkAttrs,empty.more)}</div></div>`;
    $("#heroDots").innerHTML="";
    heroIndex=0;updateHeroSlide();restartHeroAuto();
    return;
  }
  $("#heroSlides").innerHTML=items.map((it,i)=>{
    const c=heroFeedContent(it);
    /* An article with a gallery shows all of it here, cross-fading (see cycleHeroPhotos);
       anything else shows its single picture, or a club gradient if it has none. Either screen
       can have its own pictures instead (feed.hero_photos) -- then both sets are drawn and CSS
       shows the one for the screen size. */
    const base=(it.photos||[]).length?it.photos:[c.img];
    const layersOf=list=>list.map(src=>resolveNewsImage(src,"hero")).filter(Boolean);
    const mediaOf=(layers,cls)=>layers.length?`<div class="hero-slide-media${cls}">${layers.map((r,j)=>
      `<div class="hero-slide-photo${j===0?" show":""} ${r.cls}" style="${r.style}"></div>`).join("")}</div>`:"";
    const own=it.heroPhotos||{};
    const wide=layersOf(own.hd?.length?own.hd:base),narrow=layersOf(own.hp?.length?own.hp:base);
    const media=own.hd?.length||own.hp?.length?mediaOf(wide," only-wide")+mediaOf(narrow," only-narrow"):mediaOf(wide,"");
    return `
    <div class="hero-slide" style="background:${wide.length||narrow.length?"#101014":HERO_SLIDE_BG[i%HERO_SLIDE_BG.length]}">
      ${media}
      <div class="hero-news-card tap-card${heroCardClasses(it.heroCard)}">
        <p class="eyebrow">${esc(c.tag)}${storyEntryMarkHtml(it,"hero-entry")}</p>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.blurb)}</p>
        ${cardLink(c.linkAttrs,"Read more →")}
      </div>
    </div>`;
  }).join("");
  $("#heroDots").innerHTML=items.map((_,i)=>`<button class="hero-dot" data-i="${i}" aria-label="Story ${i+1} of ${items.length}"></button>`).join("");
  heroIndex=0;
  updateHeroSlide();
  restartHeroAuto();
}
function updateHeroSlide(){
  const n=$("#heroSlides").children.length;
  if(!n)return;
  heroIndex=Math.max(0,Math.min(heroIndex,n-1));
  const strip=$("#heroPhotoStrip");
  const track=$("#heroSlides");
  const slideEl=track.children[heroIndex];
  if(slideEl){
    const stripW=strip.getBoundingClientRect().width;
    const slideW=slideEl.getBoundingClientRect().width;
    const inset=(stripW-slideW)/2;
    const maxOffset=Math.max(track.scrollWidth-stripW,0);
    const offset=Math.min(slideEl.offsetLeft-inset,maxOffset);
    track.style.transform=`translateX(${-offset}px)`;
    $("#heroPrev").style.left=`${Math.max(inset+10,10)}px`;
    $("#heroNext").style.right=`${Math.max(inset+10,10)}px`;
  }
  document.querySelectorAll(".hero-slide").forEach((s,i)=>s.classList.toggle("active",i===heroIndex));
  document.querySelectorAll(".hero-dot").forEach((d,i)=>d.classList.toggle("active",i===heroIndex));
  $("#heroPrev").disabled=heroIndex===0;
  $("#heroNext").disabled=heroIndex===n-1;
}
/* Only the slide in front cycles -- the ones either side are blurred out anyway. Each set of
   pictures in it (computer and phone, when they differ) steps on independently. */
const HERO_PHOTO_MS=7000;
function cycleHeroPhotos(){
  if(document.hidden)return;
  document.querySelectorAll(".hero-slide.active .hero-slide-media").forEach(media=>{
    const photos=[...media.querySelectorAll(".hero-slide-photo")];
    if(photos.length<2)return;
    const cur=photos.findIndex(el=>el.classList.contains("show"));
    const old=photos[cur],next=photos[(cur+1)%photos.length];
    /* keep the old one fully shown beneath until the new one has finished fading in over it */
    if(old){old.classList.add("was");old.classList.remove("show");setTimeout(()=>old.classList.remove("was"),1700);}
    showPhoto(next);
    next.classList.add("show");
    /* and fetch the one after now, so it's there before it fades in (see LAZY PHOTOS in core.js) */
    showPhoto(photos[(cur+2)%photos.length]);
  });
}
/* The stories themselves step on every HERO_AUTO_MS, wrapping from the last back to the first.
   It holds while the pointer or keyboard focus is on the strip (someone's reading or about to
   click), and any manual move restarts the count so the next story doesn't jump in straight after. */
function restartHeroAuto(){
  clearInterval(heroAutoTimer);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  heroAutoTimer=setInterval(()=>{
    const n=$("#heroSlides").children.length;
    if(document.hidden||heroHeld||n<2)return;
    heroIndex=(heroIndex+1)%n;
    updateHeroSlide();
  },HERO_AUTO_MS);
}
if($("#heroPhotoStrip")){
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)setInterval(cycleHeroPhotos,HERO_PHOTO_MS);
  $("#heroPrev").addEventListener("click",()=>{heroIndex--;updateHeroSlide();restartHeroAuto();});
  $("#heroNext").addEventListener("click",()=>{heroIndex++;updateHeroSlide();restartHeroAuto();});
  $("#heroDots").addEventListener("click",e=>{const b=e.target.closest(".hero-dot");if(b){heroIndex=+b.dataset.i;updateHeroSlide();restartHeroAuto();}});
  const strip=$("#heroPhotoStrip");
  /* mouse only: a tap on a phone fires an enter with no leave, which would stall it for good */
  strip.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")heroHeld=true;});
  strip.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"){heroHeld=false;restartHeroAuto();}});
  /* keyboard focus only (:focus-visible) -- a tapped arrow keeps focus too, and shouldn't stop it */
  strip.addEventListener("focusin",e=>{if(e.target.matches(":focus-visible"))heroHeld=true;});
  strip.addEventListener("focusout",e=>{if(!strip.contains(e.relatedTarget)){heroHeld=false;restartHeroAuto();}});
  let heroResizeTimer;
  window.addEventListener("resize",()=>{clearTimeout(heroResizeTimer);heroResizeTimer=setTimeout(updateHeroSlide,100);});
}
(function(){
  const strip=$("#heroPhotoStrip");
  if(!strip)return;
  let startX=0,deltaX=0,dragging=false;
  strip.addEventListener("touchstart",e=>{startX=e.touches[0].clientX;dragging=true;},{passive:true});
  strip.addEventListener("touchmove",e=>{if(!dragging)return;deltaX=e.touches[0].clientX-startX;},{passive:true});
  strip.addEventListener("touchend",()=>{if(!dragging)return;dragging=false;
    if(deltaX<-40)heroIndex++;else if(deltaX>40)heroIndex--;
    deltaX=0;updateHeroSlide();restartHeroAuto();});
})();
(function(){
  const title=$("#heroTitle");
  if(!title)return;
  let showingAlt=false,autoTimer=null;
  function swap(){
    showingAlt=!showingAlt;
    title.innerHTML=showingAlt?title.dataset.textB:title.dataset.textA;
    title.classList.toggle("alt-text",showingAlt);
  }
  function resetAutoSwap(){
    clearInterval(autoTimer);
    autoTimer=setInterval(swap,30000);
  }
  title.addEventListener("click",()=>{swap();resetAutoSwap();});
  title.addEventListener("keydown",e=>{
    if(e.key==="Enter"||e.key===" "){e.preventDefault();swap();resetAutoSwap();}
  });
  resetAutoSwap();
})();
/* Single article page (article.html?id=…): news & socials only — meets have their own detail
   page (Open Meets) and don't go through here. */
function renderArticle(){
  const view=$("#articleView");
  if(!view)return;
  const id=+(new URLSearchParams(location.search).get("id"));
  const it=DB.feed.find(x=>x.id===id&&(x.type==="news"||x.type==="social"||x.type==="training"));
  if(!it){
    view.innerHTML=`<div class="page-head">
      <p class="eyebrow">Not found</p>
      <h2 class="display">Article not found</h2>
      <p style="color:var(--muted);margin-top:10px">It may have been removed, or the link is out of date.</p>
      <div style="margin-top:18px"><a class="btn small" href="news">Back to Club News</a></div>
    </div>`;
    return;
  }
  document.title=`${it.title} — Basildon & Phoenix Swimming Club`;
  if(followedStory(it))markStoriesSeen([it]);
  const fromCal=(()=>{try{const r=new URL(document.referrer);return r.origin===location.origin&&/\/club-calendar(\.html)?$/.test(r.pathname);}catch(e){return false;}})();
  const back=fromCal||it.type==="social"?{href:"club-calendar",label:"← Back to Club Calendar"}:{href:"news",label:"← Back to Club News"};
  view.innerHTML=articleContentHtml(it)
    +(it.link?`<div style="margin-top:18px"><a class="btn small" href="${esc(it.link)}" target="_blank" rel="noopener">Details / tickets →</a></div>`:"")
    +(it.type==="training"?`<div style="margin-top:18px"><a class="btn small" href="timetables">Usual squad timetables →</a></div>`:"")
    +`<div style="margin-top:28px"><a class="btn small ghost" id="articleBack" href="${back.href}">${back.label}</a></div>`;
  /* history.back() rather than the plain link, so the calendar comes back on the month and day they left */
  if(fromCal)$("#articleBack").addEventListener("click",e=>{e.preventDefault();history.back();});
  wireArticleGallery((it.photos||[]).length);
}
/* ================= PROUD PARTNERS =================
   The strip under the header. Every page's HTML carries a copy of the list, so the strip is
   never empty while the database loads (or if the partners table hasn't been set up); once the
   real list arrives it replaces that copy. The last list seen is kept in this browser and drawn
   straight away on the next page, so a changed partner doesn't flash up as the old one first.
   Two copies of the list are drawn: phones scroll them end to end as a ticker (see site.css). */
const PARTNERS_KEY="bpsc_partners_v1";
function renderPartners(list){
  const strip=document.querySelector(".partners"),track=strip&&strip.querySelector(".logos-track");
  if(!track||!list)return;
  strip.hidden=!list.length;
  const copy=hidden=>`<div class="logos"${hidden?' aria-hidden="true"':""}>${list.map(p=>{
    const href=partnerUrl(p.url);
    return href?`<a href="${esc(href)}"${hidden?' tabindex="-1"':""} target="_blank" rel="noopener">${esc(p.name)}</a>`:`<a>${esc(p.name)}</a>`;
  }).join("")}</div>`;
  track.innerHTML=copy(false)+copy(true);
}
try{renderPartners(JSON.parse(localStorage.getItem(PARTNERS_KEY)));}catch(e){}
function renderPartnersFromDb(){
  if(!DB.partners)return;
  renderPartners(DB.partners);
  try{localStorage.setItem(PARTNERS_KEY,JSON.stringify(DB.partners.map(({name,url})=>({name,url}))));}catch(e){}
}

/* ================= SEASONAL THEMES =================
   Which theme shows today is worked out by activeTheme (core.js). Like the partners strip, the
   last list seen is kept in this browser and applied straight away, so a page doesn't flash up
   plain first. ?theme=<id> previews any theme whatever its dates (the members' area links to it);
   ?theme=off shows the site plain. Closing the message ribbon only hides it on this page; it's
   back on the next one. */
const THEMES_KEY="bpsc_themes_v1";
/* the page is themed twice (from this browser's copy, then from the database), so remember a
   close here or the second pass would bring the ribbon straight back */
let seasonRibbonClosed=false;
function seasonFor(list){
  const want=new URLSearchParams(location.search).get("theme");
  if(want==="off")return null;
  return (want&&(list||[]).find(t=>String(t.id)===want))||activeTheme(list);
}
function applySeason(list){
  const t=seasonFor(list),look=t&&THEME_LOOKS[t.look],body=document.body;
  [...body.classList].filter(c=>c.startsWith("season")).forEach(c=>body.classList.remove(c));
  document.querySelectorAll(".season-ribbon,.season-badge").forEach(el=>el.remove());
  if(!look)return stopSnow();
  body.classList.add("season","season-"+t.look);
  if(look.snow)body.classList.add("season-snow");
  /* decoration only: whatever a phone makes of the snow, it mustn't stop the theme, or anything
     drawn after it (news, articles), from showing */
  try{look.snow?startSnow():stopSnow();}catch(e){console.error("Snow couldn't start",e);}
  const header=document.querySelector("header.site"),brand=header&&header.querySelector(".brand");
  if(brand)brand.insertAdjacentHTML("beforeend",`<span class="season-badge" aria-hidden="true">${look.icon}</span>`);
  if(!header||!t.message||seasonRibbonClosed)return;
  const href=themeLink(t.link),external=/^https?:/.test(href);
  const text=href?`<a href="${esc(href)}"${external?' target="_blank" rel="noopener"':""}>${esc(t.message)}</a>`:esc(t.message);
  header.insertAdjacentHTML("afterend",`<div class="season-ribbon" role="note"><div class="season-ribbon-wrap">
    <span class="season-ribbon-icon" aria-hidden="true">${look.icon}</span><span class="season-ribbon-text">${text}</span>
    <button type="button" class="season-ribbon-close" aria-label="Hide this message">✕</button></div></div>`);
  document.querySelector(".season-ribbon-close").addEventListener("click",()=>{
    seasonRibbonClosed=true;
    document.querySelector(".season-ribbon").remove();
  });
}
/* ================= SNOWFALL =================
   Looks with snow:true (Christmas, icy) snow on every big orange block: the homepage's orange band,
   the bar under the photos and the orange feature card. One small canvas behind each block's words
   (.season-snowfall in site.css). Flakes come in sizes, the bigger ones nearer and quicker, and each
   floats side to side on its own sway, all pushed about by one slow breeze. Nothing is drawn while
   a block is off screen, the browser pauses it in a background tab, and anyone who has asked for
   reduced motion gets a still scatter. Started once: the second themeing pass leaves it running. */
const SNOW_BOXES=".hero,.hero-bottom-bar,.pointed-card.feature";
const snow={on:false,fields:[],raf:0,last:0,io:null,ro:null};
function startSnow(){
  if(snow.on)return;
  snow.on=true;
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  snow.io=!still&&"IntersectionObserver" in window?new IntersectionObserver(es=>es.forEach(e=>{
    const f=snow.fields.find(f=>f.box===e.target);if(f)f.seen=e.isIntersecting;
  })):null;
  snow.ro="ResizeObserver" in window?new ResizeObserver(es=>es.forEach(e=>{
    const f=snow.fields.find(f=>f.box===e.target);if(f){sizeSnow(f);if(still)drawSnow(f);}
  })):null;
  document.querySelectorAll(SNOW_BOXES).forEach(box=>{
    const cv=document.createElement("canvas");
    cv.className="season-snowfall";cv.setAttribute("aria-hidden","true");
    /* placed here as well as in site.css: with an out-of-date stylesheet the canvas sat in the
       page's flow, grew its box, was resized to match, grew it again... until the tab crashed */
    cv.style.cssText="position:absolute;top:0;z-index:-1;pointer-events:none";
    box.appendChild(cv);
    /* a phone short of graphics memory can refuse a canvas: that box just goes without snow */
    const f={box,cv,ctx:cv.getContext("2d"),flakes:[],seen:true};
    try{if(!f.ctx)throw new Error("no 2d context");sizeSnow(f);}catch(e){cv.remove();return;}
    snow.fields.push(f);
    if(snow.io)snow.io.observe(box);
    if(snow.ro)snow.ro.observe(box);
    if(still)drawSnow(f);
  });
  if(!still&&snow.fields.length){snow.last=0;snow.raf=requestAnimationFrame(snowTick);}
}
function stopSnow(){
  if(!snow.on)return;
  snow.on=false;
  cancelAnimationFrame(snow.raf);
  if(snow.io)snow.io.disconnect();
  if(snow.ro)snow.ro.disconnect();
  snow.fields.forEach(f=>f.cv.remove());
  snow.fields=[];
}
function newFlake(f,anywhere){
  const r=.7+Math.pow(Math.random(),1.8)*2.1;   /* mostly small, the odd big one */
  return {x:Math.random()*f.w,y:anywhere?Math.random()*f.h:-r-Math.random()*20,r,
    vy:22+r*12+Math.random()*8,                    /* about 30-55px a second */
    sway:6+Math.random()*16,spin:.5+Math.random()*1.4,phase:Math.random()*6.3,
    a:.55+Math.random()*.4};
}
/* fit the canvas to its block. A slanted card's orange is a skewed ::before that leans past the
   box at the corners, so the canvas widens to cover it and the snow is clipped to the same slant */
function sizeSnow(f){
  const w=f.box.offsetWidth,h=f.box.offsetHeight,dpr=Math.min(window.devicePixelRatio||1,1.5);
  const m=getComputedStyle(f.box,"::before").transform;
  const skew=f.box.matches(".pointed-card")&&m&&m!=="none"?parseFloat(m.split(",")[2])||0:0;
  const lean=-skew*h/2,pad=Math.abs(lean),W=w+2*pad;
  Object.assign(f.cv.style,{left:-pad+"px",width:W+"px",height:h+"px"});
  f.cv.width=Math.round(W*dpr);f.cv.height=Math.round(h*dpr);
  f.ctx.setTransform(dpr,0,0,dpr,0,0);
  f.w=W;f.h=h;
  f.clip=pad?[[pad+lean,0],[pad+lean+w,0],[pad-lean+w,h],[pad-lean,h]]:null;
  const want=Math.max(8,Math.min(220,Math.round(W*h/3000)));
  while(f.flakes.length<want)f.flakes.push(newFlake(f,true));
  f.flakes.length=want;
}
function drawSnow(f){
  const c=f.ctx;
  c.clearRect(0,0,f.w,f.h);
  c.save();
  if(f.clip){c.beginPath();f.clip.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();}
  f.flakes.forEach(k=>{
    c.globalAlpha=k.a;c.fillStyle="#fff";
    c.beginPath();c.arc(k.x,k.y,k.r,0,6.283);c.fill();
  });
  c.restore();
}
function snowTick(now){
  snow.raf=requestAnimationFrame(snowTick);
  const dt=snow.last?Math.min((now-snow.last)/1000,.1):0,t=now/1000;
  snow.last=now;
  const breeze=7*Math.sin(t*.13)+4*Math.sin(t*.37+1);
  snow.fields.forEach(f=>{
    if(!f.seen)return;
    f.flakes.forEach((k,i)=>{
      k.y+=k.vy*dt;
      k.x+=(breeze*(.6+k.r*.25)+k.sway*Math.sin(t*k.spin+k.phase))*dt;
      if(k.x<-4)k.x+=f.w+8;else if(k.x>f.w+4)k.x-=f.w+8;
      if(k.y>f.h+k.r)f.flakes[i]=newFlake(f,false);
    });
    drawSnow(f);
  });
}

try{applySeason(JSON.parse(localStorage.getItem(THEMES_KEY)));}catch(e){}

/* ================= POOL CLOSURE RIBBON =================
   A training change ticked as a pool closure (migration 040) puts a red warning under the header on
   every page, from the day before until it's over (closureWarning, core.js) -- above any seasonal
   ribbon. It goes by itself when its "until" time passes, even on a page left open. ✕ hides it on
   this page only, like the seasonal ribbon, so nothing is stored. */
const closureRibbonsClosed=new Set();
let closureTimer=0;
function renderClosureRibbon(){
  document.querySelectorAll(".closure-ribbon").forEach(el=>el.remove());
  clearTimeout(closureTimer);
  const header=document.querySelector("header.site");
  if(!header||!DB.feed)return;
  const list=DB.feed.filter(it=>closureWarning(it)&&!closureRibbonsClosed.has(it.id)).sort(byStart);
  /* look again when the next one ends (or the day turns, for tomorrow's to start) */
  const next=Math.min(...DB.feed.filter(closurePinned).map(trainingEndsAt),new Date(isoShift(isoToday(),1)+"T00:00:00").getTime());
  closureTimer=setTimeout(renderClosureRibbon,Math.min(Math.max(next-Date.now(),1000)+500,6*3600000));
  if(!list.length)return;
  header.insertAdjacentHTML("afterend",list.map(it=>`<div class="closure-ribbon" role="note"><div class="closure-ribbon-wrap">
    <span class="closure-ribbon-icon" aria-hidden="true">⚠</span>
    <span class="closure-ribbon-text"><a ${trainingLink(it)}>${esc(it.title)}<span class="closure-ribbon-more">Details →</span></a></span>
    <button type="button" class="closure-ribbon-close" data-closure-close="${it.id}" aria-label="Hide this warning">✕</button></div></div>`).join(""));
  document.querySelectorAll("[data-closure-close]").forEach(b=>b.addEventListener("click",()=>{
    closureRibbonsClosed.add(+b.dataset.closureClose);
    b.closest(".closure-ribbon").remove();
  }));
}
function renderThemesFromDb(){
  /* no table yet (migration 032 not run) means no theme, not the last one this browser saw */
  const list=DB.themes||[];
  applySeason(list);
  try{localStorage.setItem(THEMES_KEY,JSON.stringify(list));}catch(e){}
}

/* ================= MEMBER GUIDES =================
   Each guide is a tab over one panel area. The page's HTML carries a copy of the guides, so the
   page is never empty while the database loads (or before migration 020 is run); once the real
   list arrives it's redrawn from that, and the last list seen is kept in this browser like the
   partners strip. The hash picks the tab (member-guides#gala-entry), so a link or bookmark can
   land on any guide; switching rewrites it with replaceState rather than a jump. Links between
   guides are plain #hash links, picked up by hashchange, which brings the tab bar into view. */
const GUIDES_KEY="bpsc_guides_v1";
const guideBar=$("#guideTabs");
const guideTabs=()=>[...guideBar.querySelectorAll("[data-tab]")];
function showGuide(name,{focus=false,setHash=true}={}){
  const tabs=guideTabs();
  if(!tabs.some(t=>t.dataset.tab===name))name=tabs.length?tabs[0].dataset.tab:"";
  tabs.forEach(t=>{
    const on=t.dataset.tab===name,panel=document.getElementById("panel-"+t.dataset.tab);
    t.classList.toggle("active",on);
    t.setAttribute("aria-selected",on?"true":"false");
    t.tabIndex=on?0:-1;
    if(panel)panel.hidden=!on;
    if(on&&focus)t.focus();
  });
  if(setHash&&name)history.replaceState(null,"","#"+name);
}
const guideFromHash=()=>decodeURIComponent(location.hash.slice(1));
const hashIsGuide=()=>guideTabs().some(t=>t.dataset.tab===guideFromHash());
function renderGuides(list){
  const wrap=$("#guidePanels");
  /* no sanitizer, no guides: keep the page's own copy rather than blanking it */
  if(!guideBar||!wrap||!list||!window.DOMPurify)return;
  /* the address can name a guide the old tabs didn't have (one just added), so check the new list */
  const open=guideBar.querySelector('[aria-selected="true"]'),want=guideFromHash();
  const hashed=list.some(g=>g.slug===want),keep=hashed?want:open&&open.dataset.tab;
  guideBar.innerHTML=list.map(g=>`<button type="button" role="tab" data-tab="${esc(g.slug)}" id="tab-${esc(g.slug)}" aria-controls="panel-${esc(g.slug)}">${esc(g.title)}</button>`).join("");
  guideBar.hidden=!list.length;
  wrap.innerHTML=list.length?list.map(g=>`<div class="card guide-panel" id="panel-${esc(g.slug)}" role="tabpanel" aria-labelledby="tab-${esc(g.slug)}" tabindex="0" hidden>
      <h3 class="display">${esc(guideHeading(g.title))}</h3>
      <div class="guide-doc">${sanitizeGuideHtml(g.body)}</div>
    </div>`).join(""):`<p style="color:var(--muted)">No guides have been published yet.</p>`;
  showGuide(keep,{setHash:hashed});
}
if(guideBar){
  try{renderGuides(JSON.parse(localStorage.getItem(GUIDES_KEY)));}catch(e){}
  guideBar.addEventListener("click",e=>{const t=e.target.closest("[data-tab]");if(t)showGuide(t.dataset.tab);});
  guideBar.addEventListener("keydown",e=>{
    if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
    e.preventDefault();
    const tabs=guideTabs(),i=tabs.indexOf(document.activeElement);
    showGuide(tabs[(i+(e.key==="ArrowRight"?1:tabs.length-1))%tabs.length].dataset.tab,{focus:true});
  });
  window.addEventListener("hashchange",()=>{
    if(!hashIsGuide())return;
    showGuide(guideFromHash());
    guideBar.scrollIntoView({behavior:"smooth",block:"start"});
  });
  if(hashIsGuide())showGuide(guideFromHash());
}
function renderGuidesFromDb(){
  if(!DB.guides)return;
  renderGuides(DB.guides);
  try{localStorage.setItem(GUIDES_KEY,JSON.stringify(DB.guides.map(({slug,title,body})=>({slug,title,body}))));}catch(e){}
}

function renderAllPublic(){safely(renderThemesFromDb);renderClosureRibbon();renderPartnersFromDb();renderGuidesFromDb();renderMeets();renderCoaches();renderTimetable();renderRoles();renderSocials();renderNews();renderHeroFeed();renderArticle();renderWelfare();renderCommittee();renderFollowPanel();renderFollowBadge();if(typeof renderPathway==="function")renderPathway();}

/* ================= NAV ================= */
const infoDropdown=$("#infoDropdown"), infoToggle=$("#infoToggle");
function closeInfoMenu(){infoDropdown.classList.remove("open");infoToggle.setAttribute("aria-expanded","false");}
infoToggle.addEventListener("click",e=>{
  e.stopPropagation();
  const open=infoDropdown.classList.toggle("open");
  infoToggle.setAttribute("aria-expanded",String(open));
});
document.addEventListener("click",e=>{
  if(infoDropdown.classList.contains("open") && !infoDropdown.contains(e.target)) closeInfoMenu();
});
const quickLinks=$("#quickLinks"), quickLinksToggle=$("#quickLinksToggle");
if(quickLinks&&quickLinksToggle){
  const closeQuickLinks=()=>{quickLinks.classList.remove("open");quickLinksToggle.setAttribute("aria-expanded","false");};
  quickLinksToggle.addEventListener("click",e=>{
    e.stopPropagation();
    const open=quickLinks.classList.toggle("open");
    quickLinksToggle.setAttribute("aria-expanded",String(open));
  });
  quickLinks.querySelectorAll("#quickLinksMenu a, #quickLinksMenu button").forEach(el=>el.addEventListener("click",closeQuickLinks));
  document.addEventListener("click",e=>{
    if(quickLinks.classList.contains("open") && !quickLinks.contains(e.target)) closeQuickLinks();
  });
}
/* The drawer hangs off a sticky header that may sit below the prototype banner, so how much
   room it actually has is only knowable at open time -- a pure-CSS cap has to assume the header
   is already pinned to the top, which on a short phone pushes "Join Us" off the bottom. */
const mainNav=$("#mainNav");
function sizeDrawer(){
  if(!mainNav.classList.contains("open"))return;
  const top=mainNav.getBoundingClientRect().top;
  mainNav.style.setProperty("--drawer-max",Math.max(200,window.innerHeight-top-10)+"px");
}
$("#burger").addEventListener("click",()=>{
  mainNav.classList.toggle("open");
  $("#burger").setAttribute("aria-expanded",mainNav.classList.contains("open"));
  sizeDrawer();
});
window.addEventListener("resize",sizeDrawer);
window.addEventListener("scroll",sizeDrawer,{passive:true});

/* ================= JOIN FORM → EMAIL + RECORD =================
   Each form posts to send-enquiry.php, which emails the membership team, then a back-up copy
   is saved to the enquiries table (members' area → Trial Enquiries, Membership/Webmaster only)
   noting whether the email went. Nothing is kept in the browser (the forms carry children's
   names and dates of birth). If the email can't be sent, the visitor's own email app opens
   with the enquiry already written. */
async function recordEnquiry(f,path,emailed){
  const v=k=>{const x=f.get(k);return x==null?null:String(x)};
  try{
    const {error}=await sb.rpc("submit_enquiry",{p_pathway:path,p_email:v("email"),p_swimmer:v("swimmer"),
      p_parent:v("parent"),p_dob:v("dob"),p_stage:v("stage"),p_se_no:v("seNo"),p_level:v("level"),
      p_notes:v("notes"),p_emailed:emailed});
    return !error;
  }catch(e){return false;}
}
const ENQUIRY_TO="info@phoenixbasildonsc.org";
function enquiryStatus(html,bad){
  const s=$("#joinStatus");
  s.innerHTML=html;s.hidden=false;s.classList.toggle("bad",!!bad);
  s.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function enquiryMailto(form,type){
  const lines=[`Join Us enquiry: ${type}`,""];
  form.querySelectorAll("input:not([name=website]),select,textarea").forEach(el=>{
    const label=el.closest("label")?.firstChild?.textContent.trim()||el.name;
    if(el.value.trim())lines.push(`${label}: ${el.value.trim()}`);
  });
  return `mailto:${ENQUIRY_TO}?subject=${encodeURIComponent("Join Us enquiry: "+type)}&body=${encodeURIComponent(lines.join("\n"))}`;
}
async function submitEnquiry(e,path,type){
  e.preventDefault();
  const form=e.target,btn=form.querySelector('button[type="submit"]'),label=btn.textContent;
  const f=new FormData(form);f.set("path",path);
  btn.disabled=true;btn.textContent="Sending…";
  let res=null,data={};
  try{
    res=await fetch("send-enquiry.php",{method:"POST",body:f,headers:{Accept:"application/json"}});
    data=await res.json().catch(()=>({}));
  }catch(err){}
  const emailed=!!(res&&res.ok&&data.ok===true);
  /* a form the mailer rejected (bad field, spam box filled) isn't a real enquiry: don't record it */
  if(!(res&&res.status===400)&&!(emailed&&data.skipped))await recordEnquiry(f,path,emailed);
  btn.disabled=false;btn.textContent=label;
  if(emailed){
    form.reset();
    enquiryStatus(`<strong>Thanks — your enquiry has been sent.</strong> The membership team will reply to you by email.`);
    toast("Enquiry sent");
    return;
  }
  if(res&&res.status===400&&data.error){enquiryStatus(esc(data.error),true);return;}
  /* Mailer down or unreachable: hand the enquiry to the visitor's email app instead */
  enquiryStatus(`We couldn't send that automatically, so your email app should now open with your enquiry filled in — just press <strong>Send</strong>. If nothing opens, please email <a href="mailto:${ENQUIRY_TO}" style="display:inline;padding:0">${ENQUIRY_TO}</a>.`,true);
  location.href=enquiryMailto(form,type);
}
if($("#joinLessons")){
  document.querySelectorAll(".path-card").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll(".path-card").forEach(x=>x.classList.toggle("sel",x===b));
    const p=b.dataset.path;
    $("#joinLessons").hidden = p!=="lessons";
    $("#joinCompetitive").hidden = p!=="competitive";
    $("#joinMasters").hidden = p!=="masters";
  }));
  /* default pathway so a form is always visible and swaps in place */
  document.querySelector('.path-card[data-path="lessons"]').classList.add("sel");
  $("#joinLessons").hidden=false;
  $("#joinLessons").addEventListener("submit",e=>submitEnquiry(e,"lessons","Academy (swim lesson stage)"));
  $("#joinCompetitive").addEventListener("submit",e=>submitEnquiry(e,"competitive","Competitive swimmer (squad trial)"));
  $("#joinMasters").addEventListener("submit",e=>submitEnquiry(e,"masters","Masters"));
}

if($("#roleCatTabs")){
  document.querySelectorAll("#roleCatTabs .path-card").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("#roleCatTabs .path-card").forEach(x=>{
      x.classList.toggle("sel",x===b);
      x.setAttribute("aria-pressed",x===b?"true":"false");
    });
    applyRoleCatFilter();
  }));
  /* Volunteering is the widest-appeal tab -- default open so a first-time visitor always
     sees roles straight away rather than an empty grid. */
  const defaultTab=document.querySelector('#roleCatTabs .path-card[data-cat="volunteering"]');
  defaultTab.classList.add("sel");
  defaultTab.setAttribute("aria-pressed","true");
}

/* ================= HOMEPAGE V2 (CLUB PULSE) =================
   The homepage that knows what's on at the club today. Its parts sit in index.html and site.css
   only shows them while the body has .home-v2, which index.html's <body> carries -- take that
   class off to bring back Classic (V1, the homepage as it was). The navigation and every other
   page are untouched either way. */
const HOME_CONTEXT_KEY="bpsc_home_context";
const homePref=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const setHomePref=(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}};
/* the old Classic | V2 switch kept its pick here; it's gone, so tidy it away */
try{localStorage.removeItem("bpsc_home_version");}catch(e){}
/* On a day something's on, V2 leads with it ("auto"); the visitor can put the ordinary homepage
   first instead ("normal"). Only the order of the homepage changes -- nothing is hidden for good. */
const homeContext=()=>homePref(HOME_CONTEXT_KEY)==="normal"?"normal":"auto";
/* "loading" until the content arrives, then "ready" -- or "failed", when V2 just steps aside. */
let pulseState="loading",pulseDay=null;
/* One part of the homepage going wrong mustn't stop the rest from drawing. */
function safely(fn){try{fn();}catch(e){console.error(e);}}

function syncHomeVersion(){
  document.body.classList.toggle("home-demo",!!homeDemo());
  safely(renderClubPulse);
}

/* ---- Race Day demo ----
   For showing people what V2 does on a gala day, on any day. It lives in the address
   (?demo=race-day, or ?demo=home-meet for one with live results) -- there's no button for it on
   the page any more, so it's reached by link only -- not in the browser, so a demo
   link can be sent round, and nobody is left in demo mode by a refresh or a later visit. The sample
   gala is labelled as a sample; its outside links (live results, league, documents) don't go
   anywhere, and only Full meet details and the venue page are real. It changes nothing saved --
   not the Race Day / Club Home choice. */
const HOME_DEMOS={"race-day":"Team gala, no live results","home-meet":"Home meet, live results","two-galas":"Two galas in one day"};
const homeDemo=()=>{const d=new URLSearchParams(location.search).get("demo");return HOME_DEMOS[d]?d:null;};
function setHomeDemo(d){
  const u=new URL(location.href);
  if(d)u.searchParams.set("demo",d);else u.searchParams.delete("demo");
  history.replaceState(null,"",u.pathname+u.search+u.hash);
}
let demoCtx="auto";
/* The sample galas for a demo, most important first. */
function demoEvents(key){
  const today=isoToday();
  const arena=venue=>({id:"demo-arena",demo:true,type:"teamMeet",title:"Arena League — Round 1",league:"Arena League",start:today,
    venue,poolType:"25m Short Course",leagueUrl:"#demo",
    notes:"Warm-up 17:00 · Racing 18:00. Team sheets have been emailed — please arrive by 16:45 in club kit.",
    docLinks:[{label:"Team sheet",url:"#demo"}]});
  if(key==="home-meet")return [{id:"demo-meet",demo:true,type:"meet",title:"BPSC Autumn Meet",start:today,end:isoShift(today,1),
    venue:"Basildon Sporting Village",poolType:"25m Short Course",liveUrl:"#demo",streamUrl:"#demo",notes:"Spectator seating opens at 08:15.",
    docLinks:[{label:"Programme",url:"#demo"},{label:"Visitor information",url:"#demo"}]}];
  if(key==="two-galas")return [{id:"demo-800",demo:true,type:"meet",title:"BPSC 800m Gala",start:today,
    venue:"Basildon Sporting Village",poolType:"25m Short Course",liveUrl:"#demo",notes:"Warm-up 08:00 · First heat 09:00. Lap counters needed — please see the programme.",
    docLinks:[{label:"Programme",url:"#demo"}]},arena("London Aquatics Centre")];
  return [arena("Basildon Sporting Village")];
}

/* Links in the panel come from what an editor typed; anything that isn't a plain link is dropped. */
const pulseHref=u=>{const s=String(u||"").trim();return s&&!/^(javascript|data|vbscript):/i.test(s)?s:"";};
const pulseLinkAttrs=it=>heroFeedContent(it).linkAttrs;
/* "Tomorrow", "Saturday" (this week), or "In 12 days" */
function pulseWhen(iso){
  const n=feedDaysBetween(isoToday(),iso);
  if(n===1)return "Tomorrow";
  if(n<7)return new Date(iso+"T12:00:00").toLocaleDateString("en-GB",{weekday:"long"});
  return `In ${n} days`;
}

/* The buttons an event gets, built only from what's actually filled in -- never an empty button,
   never a made-up link. Live results only while the gala is on AND has a live link (meetLive):
   a pulsing button that goes nowhere is worse than no button. The live stream follows the same rule. */
function pulseActions(it){
  const out=[];
  const add=(href,label,o={})=>{const h=pulseHref(href);if(h&&label)out.push({href:h,label,...o});};
  if(meetLive(it))add(it.liveUrl,"Live results",{live:true,ext:true});
  if(meetStreaming(it))add(it.streamUrl,"Watch live stream",{stream:true,ext:true});
  /* A gala on the day: only what's live, then one way to everything else -- its own card on Open
     Meets, which already has the documents, entries, tickets and getting there. One place to keep
     up to date, and every race day looks the same. */
  if(isMeet(it)){
    add(it.demo?"#demo":`open-meets#meet-${it.id}`,"Gala details");
    return out;
  }
  const docs=(it.docLinks||[]).filter(l=>l&&pulseHref(l.url));
  docs.slice(0,3).forEach(l=>add(l.url,l.label||l.text||"Meet document"));
  if(it.leagueUrl)add(it.leagueUrl,"League information",{ext:true});
  if(it.type==="social"){
    if(it.link)add(it.link,"Details / tickets");
    add(`article?id=${it.id}`,"Event details");
  }
  if(isMeet(it))add("open-meets",docs.length>3?"All meet documents":"Full meet details");
  if(isHomeVenue(it))add("venue","Venue & getting here");
  return out;
}
/* On a phone a well-filled gala could stack six or more buttons, so only the first PULSE_PHONE_BUTTONS
   show (they're in order of importance -- live first) and the rest sit behind a "+N more" button.
   Hiding just one isn't worth it (the "more" button takes the same room), so that only kicks in when
   two or more would go. Computers always show them all; the CSS does the hiding (site.css). A panel
   someone has opened stays open when the panel is redrawn. */
const PULSE_PHONE_BUTTONS=3;
const pulseOpenActions=new Set();
function pulseButtons(list,key){
  const fold=list.length-PULSE_PHONE_BUTTONS>=2;
  const btns=list.map((a,i)=>`<a class="btn small${a.live?" live":i===0?"":" ghost"}${fold&&i>=PULSE_PHONE_BUTTONS?" pulse-extra":""}" href="${esc(a.href)}"${a.ext?' target="_blank" rel="noopener"':""}>${a.live?'<span class="live-dot" aria-hidden="true"></span>':a.stream?'<span class="stream-play" aria-hidden="true">▶</span>':""}${esc(a.label)}${a.ext?'<span class="sr-only"> (opens in a new tab)</span>':""}</a>`).join("");
  return fold?btns+`<button type="button" class="btn small ghost pulse-more" data-pulse-more="${esc(key)}" aria-expanded="false">+${list.length-PULSE_PHONE_BUTTONS} more</button>`:btns;
}

const PULSE_STYLES={race:"Race Day",home_meet:"Home Meet",championship:"Championships"};
/* The event panel: what's on, where, and the ways into it. Wording keeps who's hosting clear --
   a county championship says who runs it rather than implying it's ours. */
/* idx 0 is the lead panel; any further gala on the same day gets a slimmer one below it (n of them
   at most -- PULSE_MAX_PANELS), with its own buttons, live results included. */
const PULSE_MAX_PANELS=3;
function pulseEventPanel(it,alsoToday,idx=0){
  const meet=isMeet(it),live=meetLive(it)||meetStreaming(it);
  const champs=/champ/i.test(it.title||"")||/regional|national/i.test(it.level||"");
  /* the editor's pick (homepageMode) wins; otherwise worked out from the gala */
  const tag=PULSE_STYLES[it.homepageMode]||(!meet?"Club Event":it.type==="meet"&&isHomeVenue(it)?"Home Meet":it.type==="externalMeet"&&champs?"Championships":"Race Day");
  const who=it.type==="teamMeet"?(it.league||"Team gala")
    :it.type==="meet"?"Hosted by BPSC"
    :it.type==="externalMeet"?(it.host?`Hosted by ${it.host}`:"Open meet")
    :"Club Calendar";
  const day=eventDayLabel(it);
  const dayText=day==="Today"?(meet?"Racing today":"Today"):day==="Under way"?`Under way · ${fmtDate(it.start)} – ${fmtDate(it.end)}`:day;
  const where=[it.venue?`${dayText} at ${it.venue}`:dayText,it.poolType||""].filter(Boolean).join(" · ");
  /* a gala's notes are written for before the day ("entries now open…"), so on the day it has none */
  const note=meet?"":it.blurb;
  const actions=pulseActions(it);
  const also=alsoToday.length?`<p class="pulse-also"><span>Also today:</span> ${alsoToday.map(x=>`<a ${pulseLinkAttrs(x)}>${esc(x.title)}</a>`).join(", ")}</p>`:"";
  const tid="pulseEventTitle"+(idx||"");
  return `<article class="pulse-event${live?" is-live":""}${idx?" is-secondary":""}" aria-labelledby="${tid}">
    <div class="pulse-event-main">
      <p class="pulse-event-tags"><span class="pulse-tag">${esc(tag)}</span>${live?'<span class="pulse-live-flag"><span class="live-dot" aria-hidden="true"></span>Live now</span>':""}<span class="pulse-who">${esc(who)}</span></p>
      <h3 class="display pulse-event-title" id="${tid}">${esc(it.title)}</h3>
      <p class="pulse-where">${esc(where)}</p>
      ${note?`<p class="pulse-note">${esc(note)}</p>`:""}
      ${also}
    </div>
    ${actions.length?`<div class="pulse-actions${pulseOpenActions.has(String(it.id))?" show-all":""}">${pulseButtons(actions,it.id)}</div>`:""}
  </article>`;
}

/* A training change is the first thing a parent needs on the day -- visible, but not an alarm (a pool
   closure is the exception: red, with a ⚠). It's
   the first box of the strip (a double-width one with a flame edge) rather than a block of its own,
   so the whole "today" area stays one row. The summary line shows on computers only; on a phone the
   box is just the title and when, and a tap opens the details. */
function pulseTrainingCell(t){
  const clock=fmtClock(t.untilTime),last=!t.end||t.end===t.start;
  const when=!meetRunning(t)?(clock&&last?`Tomorrow · until ${clock}`:"Tomorrow")
    :!last?`Today · until ${fmtDate(t.end)}${clock?`, ${clock}`:""}`:clock?`Today · until ${clock}`:"Today";
  const sum=trainingSummary(t),closure=t.closure===true;
  return `<a class="pulse-cell is-notice${closure?" is-closure":""}" ${trainingLink(t)}>
      <span class="pulse-k">${closure?'<span class="pulse-warn" aria-hidden="true">⚠</span>Pool closure':"Session update"}</span><span class="pulse-v">${esc(t.title)}</span>
      ${sum?`<span class="pulse-sum">${esc(sum)}</span>`:""}
      <span class="pulse-s">${esc(when)}<span class="pulse-s-more"> · ${trainingHasDetails(t)?"Read the details →":"Club Calendar →"}</span></span></a>`;
}

/* Session update / Today / Next / Results / This week: only the cells that have something real to
   say. While the event panel leads, "Today" is already said by it; on Club Home it's the one line
   that keeps the event in view. */
function pulseStrip(p,lead){
  const cell=(k,v,s,attrs,ext)=>`<a class="pulse-cell" ${attrs}${ext?' target="_blank" rel="noopener"':""}>
      <span class="pulse-k">${k}</span><span class="pulse-v">${esc(v)}</span>${s?`<span class="pulse-s">${esc(s)}${ext?'<span class="sr-only"> (opens in a new tab)</span>':""}</span>`:""}</a>`;
  const cells=p.training.map(pulseTrainingCell);
  if(!lead&&p.focus){
    const f=p.focus;
    const more=p.today.slice(1);
    cells.push(cell(p.today.some(x=>meetLive(x)||meetStreaming(x))?'<span class="live-dot" aria-hidden="true"></span>Today · live':"Today",f.title,
      more.length?`Also ${more.map(x=>x.title).join(", ")}`
        :[eventDayLabel(f)==="Today"?"":eventDayLabel(f),f.venue].filter(Boolean).join(" · ")||"See details →",pulseLinkAttrs(f)));
  }else if(!p.focus&&!p.training.length){
    cells.push(cell("Today","No training changes posted","Squad timetables →",'href="timetables"'));
  }
  if(p.next)cells.push(cell("Next",p.next.title,`${pulseWhen(p.nextDay)} · ${fmtDate(p.nextDay)}`,pulseLinkAttrs(p.next)));
  if(p.results){const h=pulseHref(p.results.resultsUrl);if(h)cells.push(cell("Results",p.results.title,"Results are in →",`href="${esc(h)}"`,true));}
  if(p.weekNews)cells.push(cell("This week",`${p.weekNews} new club ${p.weekNews===1?"story":"stories"}`,"Club News →",'href="news"'));
  else if(p.weekEvents)cells.push(cell("This week",`${p.weekEvents} ${p.weekEvents===1?"event":"events"} coming up`,"Club Calendar →",'href="club-calendar"'));
  return cells.length?`<div class="pulse-strip-wrap">
      <div class="pulse-strip-frame"><nav class="pulse-strip" aria-label="Club at a glance">${cells.join("")}</nav></div>
      <div class="pulse-strip-dots" aria-hidden="true"></div>
    </div>`:"";
}

function renderClubPulse(){
  const el=$("#clubPulse");
  if(!el)return;
  const body=document.body;
  body.classList.remove("home-event","home-live");
  const demo=homeDemo();
  /* V1, still loading, or nothing loaded: no panel, and the ordinary homepage carries on below
     (a demo needs nothing loaded -- its gala is made up) */
  if(!body.classList.contains("home-v2")||(pulseState!=="ready"&&!demo)){el.hidden=true;el.innerHTML="";return;}
  const samples=demo?demoEvents(demo):[];
  const p=clubPulse(DB.feed.concat(samples));
  /* the samples lead whatever else is really on today */
  if(samples.length){p.today=samples.concat(p.today.filter(x=>!samples.includes(x)));p.focus=samples[0];}
  const ctx=demo?demoCtx:homeContext(),f=p.focus;
  const lead=!!f&&ctx==="auto";
  const panels=lead?p.today.slice(0,PULSE_MAX_PANELS):[];
  body.classList.toggle("home-event",lead);
  /* the banner's red pill points at the first gala that's live (renderMeets); it only steps aside
     when that gala's own panel is showing its live button, so no live link drops off the page */
  const pillGala=DB.feed.filter(isMeet).sort(byStart).find(meetLive);
  body.classList.toggle("home-live",!!pillGala&&panels.includes(pillGala));
  const label=f&&(isMeet(f)?"Race Day":"Club Event");
  const opt=(key,text)=>`<button type="button" class="pulse-ctx-btn" data-home-context="${key}" aria-pressed="${ctx===key}">${text}</button>`;
  const switcher=f?`<div class="pulse-ctx" role="group" aria-label="What the homepage shows first"><span class="pulse-ctx-label" aria-hidden="true">Viewing</span>${opt("auto",label)}${opt("normal","Club Home")}</div>`:"";
  const date=new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});
  const demoBar=demo?`<div class="pulse-demo" role="group" aria-label="Race Day demo">
      <p class="pulse-demo-note"><strong>Demo</strong> · sample galas, not real events</p>
      ${Object.entries(HOME_DEMOS).map(([k,l])=>`<button type="button" class="pulse-demo-btn" data-home-demo="${k}" aria-pressed="${k===demo}">${esc(l)}</button>`).join("")}
      <button type="button" class="pulse-demo-btn pulse-demo-exit" data-home-demo="">Exit demo</button>
    </div>`:"";
  el.innerHTML=`<div class="container">
    ${demoBar}
    <div class="pulse-head"><h2 class="pulse-title" id="pulseTitle">Today at BPSC <span class="pulse-date">${esc(date)}</span></h2>${switcher}</div>
    ${panels.map((it,i)=>pulseEventPanel(it,i===0?p.today.slice(panels.length):[],i)).join("")}
    ${pulseStrip(p,lead)}
  </div>`;
  el.hidden=false;
  pulseDay=isoToday();
  wirePulseStrip();
}

/* On a phone the strip is one row you swipe (site.css), so it has to say so: a fade with an arrow
   at whichever edge has more, and leaning bars underneath for where you are (tap one to jump).
   It also steps along by itself every PULSE_STRIP_MS, looping back to the start -- until the
   visitor touches it, from when they're in charge. It doesn't move while the tab is in the
   background, while it's off screen, or at all for anyone who has asked for reduced motion.
   Where everything fits (computers), there's nothing to scroll and none of this shows. */
const PULSE_STRIP_MS=5000;
let pulseStripTimer=null,pulseStripSync=null;
const reduceMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function wirePulseStrip(){
  clearInterval(pulseStripTimer);pulseStripTimer=null;pulseStripSync=null;
  const strip=$("#clubPulse .pulse-strip"),frame=strip&&strip.parentElement,dotsEl=$("#clubPulse .pulse-strip-dots");
  if(!strip||!dotsEl)return;
  /* where scroll-snap can actually stop: each box's start, until the row's end is reached */
  const stops=()=>{
    const max=strip.scrollWidth-strip.clientWidth;
    if(max<=2)return [];
    const first=strip.firstElementChild.offsetLeft;
    return [...strip.querySelectorAll(".pulse-cell")].map(c=>c.offsetLeft-first).filter(x=>x<max-2).concat(max);
  };
  const current=list=>list.reduce((best,x,i)=>Math.abs(x-strip.scrollLeft)<Math.abs(list[best]-strip.scrollLeft)?i:best,0);
  let dotCount=-1;
  const sync=()=>{
    const list=stops(),i=current(list);
    frame.classList.toggle("more-left",list.length>0&&strip.scrollLeft>2);
    frame.classList.toggle("more-right",list.length>0&&strip.scrollLeft<list[list.length-1]-2);
    if(list.length!==dotCount){
      dotCount=list.length;
      dotsEl.innerHTML=list.map((_,j)=>`<button type="button" class="pulse-strip-dot" data-stop="${j}" tabindex="-1"></button>`).join("");
    }
    dotsEl.querySelectorAll(".pulse-strip-dot").forEach((d,j)=>d.classList.toggle("active",j===i));
  };
  const go=i=>{const list=stops();if(list.length)strip.scrollTo({left:list[(i+list.length)%list.length],behavior:reduceMotion()?"auto":"smooth"});};
  const stop=()=>{clearInterval(pulseStripTimer);pulseStripTimer=null;};
  let queued=false;
  strip.addEventListener("scroll",()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});},{passive:true});
  ["pointerdown","touchstart","wheel","focusin"].forEach(ev=>strip.addEventListener(ev,stop,{passive:true}));
  dotsEl.addEventListener("click",e=>{const d=e.target.closest("[data-stop]");if(d){stop();go(+d.dataset.stop);}});
  pulseStripSync=sync;
  sync();
  if(reduceMotion()||!stops().length)return;
  pulseStripTimer=setInterval(()=>{
    if(document.hidden||!strip.isConnected)return;
    const r=strip.getBoundingClientRect();
    if(r.bottom<0||r.top>innerHeight)return;
    const list=stops();
    if(list.length)go(current(list)+1);
  },PULSE_STRIP_MS);
}
/* turning the phone round (or resizing) can change how many boxes fit */
let pulseStripResize;
window.addEventListener("resize",()=>{clearTimeout(pulseStripResize);pulseStripResize=setTimeout(()=>{if(pulseStripSync)pulseStripSync();},120);});

document.addEventListener("click",e=>{
  const d=e.target.closest("[data-home-demo]");
  if(d){
    if(d.getAttribute("aria-pressed")==="true")return;
    if(d.dataset.homeDemo)startHomeDemo(d.dataset.homeDemo);
    else{setHomeDemo(null);syncHomeVersion();toast("Demo ended");}
    return;
  }
  /* the sample gala's outside links have nowhere real to go */
  const fake=e.target.closest('a[href="#demo"]');
  if(fake){e.preventDefault();toast("Demo — on a real race day this opens the gala's own link");return;}
  const more=e.target.closest("[data-pulse-more]");
  if(more){
    const box=more.closest(".pulse-actions");
    pulseOpenActions.add(more.dataset.pulseMore);
    box.classList.add("show-all");
    /* the button is about to vanish: hand keyboard focus to the first link it revealed */
    const first=box.querySelector(".pulse-extra");
    if(first)first.focus();
    return;
  }
  const c=e.target.closest("[data-home-context]");
  if(c){
    if(c.getAttribute("aria-pressed")==="true")return;
    if(homeDemo())demoCtx=c.dataset.homeContext;   // a demo doesn't touch the visitor's real choice
    else setHomePref(HOME_CONTEXT_KEY,c.dataset.homeContext);
    safely(renderClubPulse);
    /* the buttons were redrawn: keep keyboard focus on the one just chosen */
    const again=document.querySelector(`[data-home-context="${c.dataset.homeContext}"]`);
    if(again)again.focus();
  }
});
function startHomeDemo(key){
  setHomeDemo(key);demoCtx="auto";
  syncHomeVersion();
}
/* A tab left open overnight (or a phone woken the next morning) shouldn't still show yesterday. */
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&pulseDay&&pulseDay!==isoToday())safely(renderClubPulse);});
/* The same goes for entries: when the date ticks over (checked each minute, and when the tab comes
   back), galas past their closing date close and everything showing entry status is redrawn --
   gala cards, gala stories and their cards -- so "Entries open" never outlives the deadline. */
let entriesDay=null;
function checkEntriesDay(){
  if(!entriesDay||document.hidden||entriesDay===isoToday())return;
  entriesDay=isoToday();
  DB.feed.forEach(it=>{if(isMeet(it))autoCloseEntries(it);});
  [renderMeets,renderNews,renderHeroFeed,renderArticle].forEach(f=>safely(f));
}
document.addEventListener("visibilitychange",checkEntriesDay);
setInterval(checkEntriesDay,60000);
if($("#clubPulse"))syncHomeVersion();

/* Venue map: Google Maps can set Google's cookies, so it only loads when the visitor presses
   "Show map". Until then the site sets no cookies at all (see privacy.html). */
document.querySelectorAll("[data-load-map]").forEach(btn=>btn.addEventListener("click",()=>{
  const map=document.createElement("iframe");
  map.title=btn.dataset.mapTitle||"Map";
  map.src=btn.dataset.loadMap;
  map.referrerPolicy="no-referrer-when-downgrade";
  map.allowFullscreen=true;
  map.style.cssText="border:0;width:100%;height:100%;min-height:280px;display:block";
  btn.closest(".map-consent").replaceWith(map);
  map.focus();
}));

/* ================= INIT ================= */
const CONTENT_SLOTS="#openMeetsList,#meetsList,#otherMeetsList,#teamMeetsList,#completedMeetsList,#coachesList,#academyCoachesList,#rolesList,#newsList,#ttBody,#socialsList,#compList,#leagueList,#committeeList,#committeeDetail";
document.querySelectorAll(CONTENT_SLOTS).forEach(el=>{el.innerHTML=`<p style="color:var(--muted)">Loading…</p>`;});
loadContent().then(()=>{
  /* Admins can hide a meet from the public site (without deleting it) by unticking "Show on
     the website" in the members' area; members.js keeps the full list, but nothing here should. */
  DB.feed=DB.feed.filter(it=>it.visible!==false).map(it=>isMeet(it)?autoCloseEntries(it):it);
  /* drawn on its own, so a slip anywhere else on the page can't take Club Pulse with it (or vice versa) */
  pulseState="ready";safely(renderClubPulse);
  entriesDay=isoToday();
}).then(renderAllPublic).catch(e=>{
  console.error("Could not load content",e);
  if(pulseState!=="ready"){pulseState="failed";document.body.classList.add("content-failed");safely(renderClubPulse);}
  document.querySelectorAll(CONTENT_SLOTS)
    .forEach(el=>{el.innerHTML=`<p style="color:var(--muted)">Content couldn't be loaded just now. Please refresh the page.</p>`;});
});

/* ================= KEEP UP TO DATE =================
   A phone keeps a tab (or the installed app) open for days, and going back to it doesn't load
   it again -- so after an update it carries on showing the old site. When the page comes back
   into view (at most every 5 minutes) it asks the server for a fresh copy of itself and compares
   the ?v= numbers on site.css and site.js, which every update already bumps. If they've moved on
   it reloads, once per new version, and never over a form someone has started filling in. */
const siteVersions=html=>(String(html).match(/site\.(?:css|js)\?v=\d+/g)||[]).sort().join(" ");
const myVersions=siteVersions(document.documentElement.outerHTML);
let versionCheckedAt=Date.now();
function formStarted(){
  return [...document.querySelectorAll("input,textarea,select")].some(el=>
    el.type==="checkbox"||el.type==="radio"?el.checked!==el.defaultChecked:
    el.tagName==="SELECT"?[...el.options].some(o=>o.selected!==o.defaultSelected):
    el.type!=="hidden"&&el.value!==el.defaultValue);
}
function checkForUpdate(force){
  if(!myVersions||(!force&&Date.now()-versionCheckedAt<5*60*1000))return;
  versionCheckedAt=Date.now();
  fetch(location.pathname,{cache:"no-store"}).then(r=>r.ok?r.text():"").then(html=>{
    const live=siteVersions(html);
    if(!live||live===myVersions||formStarted())return;
    try{if(sessionStorage.getItem("bpsc_reloaded_for")===live)return;sessionStorage.setItem("bpsc_reloaded_for",live);}catch(e){return;}
    location.reload();
  }).catch(()=>{});
}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")checkForUpdate(false);});
/* brought back from the browser's back/forward memory: always worth a look */
window.addEventListener("pageshow",e=>{if(e.persisted)checkForUpdate(true);});

/* ================= ?check PANEL =================
   For working out why one phone shows something different: add ?check to any page's address and
   a box lists the versions of the files this browser is actually running (the page's own
   ?v= numbers, the stylesheet's --css-version, this script's SITE_JS_VERSION, the offline
   helper's caches), the browser, and any errors. Shows nothing otherwise. */
const SITE_JS_VERSION="73";   /* keep equal to the site.js ?v= number */
const checkErrors=[];
window.addEventListener("error",e=>checkErrors.push(e.message||String(e.error)));
window.addEventListener("unhandledrejection",e=>checkErrors.push("promise: "+(e.reason&&e.reason.message||e.reason)));
if(new URLSearchParams(location.search).has("check"))window.addEventListener("load",()=>setTimeout(showCheckPanel,2500));
function showCheckPanel(){
  const css=getComputedStyle(document.documentElement).getPropertyValue("--css-version").trim().replace(/"/g,"")||"old (none)";
  const page=(document.documentElement.outerHTML.match(/site\.(?:css|js)\?v=\d+/g)||[]).join(", ");
  const sw=navigator.serviceWorker&&navigator.serviceWorker.controller?navigator.serviceWorker.controller.scriptURL.replace(location.origin,""):"none";
  const rows=[
    ["Page asks for",page],["Stylesheet running",css],["Script running",SITE_JS_VERSION],
    ["Offline helper",sw],["Body",document.body.className],
    ["Snow canvases",document.querySelectorAll(".season-snowfall").length],
    ["Reduced motion",matchMedia("(prefers-reduced-motion: reduce)").matches?"yes":"no"],
    ["Screen",`${innerWidth}×${innerHeight} @${devicePixelRatio}x, memory ${navigator.deviceMemory||"?"}GB`],
    ["Content loaded",DB.feed?`${DB.feed.length} items`:"no"],
    ["Browser",navigator.userAgent],
    ["Errors",checkErrors.length?checkErrors.slice(0,5).join(" | "):"none"]];
  const box=document.createElement("div");
  box.setAttribute("style","position:fixed;left:8px;right:8px;bottom:8px;z-index:9999;max-height:70vh;overflow:auto;background:#101014;color:#fff;border:2px solid #f5841f;border-radius:10px;padding:12px 14px;font:12px/1.45 monospace;box-shadow:0 8px 30px rgba(0,0,0,.5)");
  box.innerHTML=`<button type="button" style="float:right;background:#f5841f;border:0;border-radius:6px;padding:4px 10px;font-weight:700;cursor:pointer">Close</button>
    <b style="color:#ffc073">Site check</b>`+rows.map(([k,v])=>`<div><span style="color:#ffc073">${esc(k)}:</span> ${esc(String(v))}</div>`).join("");
  box.querySelector("button").addEventListener("click",()=>box.remove());
  document.body.appendChild(box);
  if(window.caches&&caches.keys)caches.keys().then(k=>box.insertAdjacentHTML("beforeend",`<div><span style="color:#ffc073">Saved caches:</span> ${esc(k.join(", ")||"none")}</div>`)).catch(()=>{});
}
