/* ================= ROLES & PERMISSIONS =================
   Club Poster and Webmaster are the two kinds of account the webmaster hands out (Posting
   access). The specialist roles below them still work for accounts that already have them, but
   aren't offered there. */
showPendingFeed=true;
const ALL_FEED_TYPES=["meet","externalMeet","teamMeet","social","news","training"];
const ROLES = {
  poster:     {label:"Club Poster",          desc:"Post news, socials, training changes & galas, and change calendar colours — another member approves before it goes live", sections:["feed","calendar","themes","guides"], feedTypes:ALL_FEED_TYPES},
  meets:      {label:"Open Meets Secretary", desc:"Add club, external & team meets, entry packs & results", sections:["feed","guides"], feedTypes:["meet","externalMeet","teamMeet"]},
  coaching:   {label:"Coaching Lead",        desc:"Edit coach profiles, squad timetables & squad details", sections:["coaches","squads","guides"]},
  volunteers: {label:"Volunteer Coordinator",desc:"Edit volunteer role explainers",   sections:["roles","guides"]},
  socials:    {label:"Socials Team",         desc:"Add events, links & graphics",     sections:["feed","instagram","themes","guides"], feedTypes:["social"]},
  comms:      {label:"Comms / Club News",    desc:"Post club news & announcements",   sections:["feed","topics","instagram","themes","guides"], feedTypes:["news"]},
  training:   {label:"Coaching / Training Changes", desc:"Post key training schedule changes", sections:["feed","guides"], feedTypes:["training"]},
  membership: {label:"Membership Team",      desc:"View trial & squad enquiries",     sections:["enquiries","guides"]},
  welfare:    {label:"Welfare Officer",      desc:"Edit the Welfare & Safeguarding page", sections:["welfare","guides"]},
  secretary:  {label:"Club Secretary",       desc:"Edit the Club Committee page",     sections:["committee","guides"]},
  webmaster:  {label:"Webmaster",            desc:"Full access to every section",     sections:["feed","access","topics","coaches","squads","roles","enquiries","newsDefaults","welfare","committee","partners","calendar","themes","instagram","images","guides"], feedTypes:ALL_FEED_TYPES}
};
const SECTION_META = {
  feed:{name:"Club Feed", empty:"Nothing published yet — add the first item."},
  access:{name:"Posting Access", empty:""},
  coaches:{name:"Coaches & Squads", empty:"No coaches listed yet."},
  squads:{name:"Squads", empty:"No squads yet — add the first one."},
  topics:{name:"News Tags", empty:"The club hasn't added any tags of its own yet. Squads are tags already — add others (Trips, Open Water, Officials…) here."},
  roles:{name:"Volunteer Roles", empty:"No roles yet."},
  enquiries:{name:"Trial Enquiries"},
  newsDefaults:{name:"Default News Pictures", empty:"No default picture categories yet."},
  welfare:{name:"Welfare & Safeguarding Page", empty:""},
  committee:{name:"Club Committee", empty:"No committee roles yet."},
  partners:{name:"Proud Partners", empty:"No partners listed — the Proud Partners strip is hidden on every page until one is added."},
  calendar:{name:"Calendar Colours", empty:""},
  themes:{name:"Seasonal Themes", empty:"No themes yet — add one for Christmas, a big meet, or anything else worth dressing the site up for."},
  guides:{name:"Member Guides", empty:"No guides yet — the Member Guides page has no tabs until one is added."},
  instagram:{name:"Instagram on the News Page", empty:""},
  images:{name:"Manage Images", empty:""}
};
/* One type per feed item; a role's feedTypes controls which of these it can add/see */
const FEED_TYPE_META = {
  meet:{label:"Open Meet — hosted by BPSC",short:"BPSC Open Meets"},
  externalMeet:{label:"Open Meet — other host (e.g. county champs)",short:"Other Open Meets"},
  teamMeet:{label:"Team Meet (e.g. Arena League, Essex League)",short:"Team Meets"},
  social:{label:"Social / Event",short:"Socials"},
  news:{label:"Club News",short:"Club News"},
  training:{label:"Key Training Change",short:"Training Changes"}
};


const NEW_DEFAULT_GRADIENTS=["linear-gradient(135deg,#d4551a,#101014)","linear-gradient(135deg,#f26b21,#ffb25e)","linear-gradient(135deg,#101014,#3c3c46)","linear-gradient(135deg,#1a6fd4,#5eb6ff)","linear-gradient(135deg,#7a1ad4,#c15eff)","linear-gradient(135deg,#3c3c46,#101014)"];
function slugify(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");}

/* The same tick box on all three gala forms (migration 036). Unticked unless it's been ticked. */
const MASTERS_FIELD={k:"masters",label:"Masters gala: for our adult Masters swimmers. It goes in the Masters galas section of Open Meets and has its own colour on the Club Calendar",type:"checkbox",dflt:false,late:"masters"};
/* Field schemas drive the mock edit forms. Feed items are keyed by their type ("meet"/"social"/"news"). */
const SCHEMAS = {
  meet:[
    {k:"title",label:"Meet name",type:"text",req:1},
    {k:"visible",label:"Show on the website (untick to hide without deleting)",type:"checkbox"},
    MASTERS_FIELD,
    {k:"level",label:"Level / type",type:"select",opts:["Level 1","Level 2","Level 3","Level 4","Club"]},
    {k:"license",label:"Licence number (optional)",type:"text"},
    {k:"poolType",label:"Pool / course (e.g. 25m Short Course)",type:"text"},
    {k:"start",label:"Start date",type:"date",req:1},
    {k:"end",label:"End date (optional)",type:"date"},
    {k:"homepageMode",label:"Homepage on the day",type:"homefeature"},
    {k:"venue",label:"Venue & pool",type:"text",req:1},
    {k:"closing",label:"Entries close",type:"date"},
    {k:"status",label:"Entry status (moves to Completed galas automatically after the last day)",type:"select",opts:["open","closed"]},
    {k:"entryUrl",label:"Entry link (URL of the online entry system — the green “Enter here” button)",type:"text"},
    {k:"entryPackUrl",label:"Entry pack (upload the PDF, or paste a link — its own “Entry pack” button)",type:"pdfurl",btn:"Upload entry pack PDF",folder:"meet-docs",late:"pack"},
    {k:"officialsUrl",label:"Officials sign-up link (URL — button hidden if blank)",type:"text"},
    {k:"volunteerUrl",label:"Volunteer here link (URL — leave blank to use the Volunteering page)",type:"text"},
    {k:"liveUrl",label:"Live results link (URL — red LIVE button shows only on the days of the gala)",type:"text"},
    {k:"streamUrl",label:"Live stream link (URL, e.g. YouTube — Watch live stream button shows only on the racing days)",type:"text",late:"stream"},
    {k:"resultsUrl",label:"Results (upload the PDF, or paste a link — shown once the gala is completed)",type:"pdfurl"},
    {k:"docLinks",label:"Meet documents & links",type:"links"},
    {k:"notes",label:"Notes for parents & swimmers",type:"textarea"},
    {k:"img",label:"Picture",type:"imagepicker"},
    {k:"article",label:"News article",type:"meetarticle"}
  ],
  coaches:[
    {k:"photo",label:"Coach photo",type:"imagepicker",swatches:false},
    {k:"name",label:"Name",type:"text",req:1},
    {k:"role",label:"Coaching role",type:"text",req:1},
    {k:"quals",label:"Qualifications & checks",type:"text"},
    {k:"squadsRaw",label:"Squads (comma-separated)",type:"text"},
    {k:"bio",label:"Bio (shown next to their card on the Coaches page)",type:"textarea"}
  ],
  roles:[
    {k:"title",label:"Role title",type:"text",req:1},
    {k:"category",label:"Section",type:"select",opts:[["volunteering","Volunteering"],["team_manager","Team Manager"],["officiating","Officiating"]],req:1},
    {k:"commitment",label:"Typical commitment",type:"text"},
    {k:"training",label:"Training provided",type:"text"},
    {k:"blurb",label:"What it involves",type:"textarea",req:1}
  ],
  committee:[
    {k:"title",label:"Role title",type:"text",req:1},
    {k:"tier",label:"Group",type:"select",opts:[["committee","Committee"],["executive","Executive Committee"]],req:1},
    {k:"person",label:"Who holds it (leave blank, or \"Vacant\", if nobody does)",type:"text"},
    {k:"photo",label:"Photo (optional)",type:"imagepicker",swatches:false},
    {k:"email",label:"Contact email",type:"text"},
    {k:"commitment",label:"Typical time commitment",type:"text"},
    {k:"summary",label:"One-line summary (optional — shown above the bullets)",type:"textarea"},
    {k:"skillsRaw",label:"Skills & experience (one per line)",type:"textarea"},
    {k:"dutiesRaw",label:"Main duties (one per line)",type:"textarea"}
  ],
  externalMeet:[
    {k:"title",label:"Meet name (e.g. Essex County Championships)",type:"text",req:1},
    {k:"visible",label:"Show on the website (untick to hide without deleting)",type:"checkbox"},
    MASTERS_FIELD,
    {k:"host",label:"Hosted by (e.g. Essex County ASA)",type:"text",req:1},
    {k:"level",label:"Level / type",type:"select",opts:["Level 1","Level 2","Level 3","Level 4","Regional","National","Other"]},
    {k:"license",label:"Licence number (optional)",type:"text"},
    {k:"poolType",label:"Pool / course (e.g. 50m Long Course)",type:"text"},
    {k:"start",label:"Start date",type:"date",req:1},
    {k:"end",label:"End date (optional)",type:"date"},
    {k:"homepageMode",label:"Homepage on the day",type:"homefeature"},
    {k:"venue",label:"Venue & pool",type:"text",req:1},
    {k:"closing",label:"Entries close",type:"date"},
    {k:"status",label:"Entry status (moves to Completed galas automatically after the last day)",type:"select",opts:["open","closed"]},
    {k:"entryUrl",label:"Entry link (URL of the online entry system — the green “Enter here” button)",type:"text"},
    {k:"entryPackUrl",label:"Entry pack (upload the PDF, or paste a link — its own “Entry pack” button)",type:"pdfurl",btn:"Upload entry pack PDF",folder:"meet-docs",late:"pack"},
    {k:"officialsUrl",label:"Officials sign-up link (URL — button hidden if blank)",type:"text"},
    {k:"volunteerUrl",label:"Volunteer link (URL — button hidden if blank)",type:"text"},
    {k:"liveUrl",label:"Live results link (URL — red LIVE button shows only on the days of the gala)",type:"text"},
    {k:"streamUrl",label:"Live stream link (URL, e.g. YouTube — Watch live stream button shows only on the racing days)",type:"text",late:"stream"},
    {k:"resultsUrl",label:"Results (upload the PDF, or paste a link — shown once the gala is completed)",type:"pdfurl"},
    {k:"docLinks",label:"Meet documents & links",type:"links"},
    {k:"notes",label:"Notes for parents & swimmers",type:"textarea"},
    {k:"img",label:"Picture",type:"imagepicker"},
    {k:"article",label:"News article",type:"meetarticle"}
  ],
  teamMeet:[
    {k:"title",label:"Meet name (e.g. Arena League — Round 1)",type:"text",req:1},
    {k:"visible",label:"Show on the website (untick to hide without deleting)",type:"checkbox"},
    MASTERS_FIELD,
    {k:"league",label:"League / competition (e.g. Arena League, Essex League)",type:"text",req:1},
    {k:"poolType",label:"Pool / course (e.g. 25m Short Course)",type:"text"},
    {k:"start",label:"Date",type:"date",req:1},
    {k:"end",label:"End date (optional)",type:"date"},
    {k:"homepageMode",label:"Homepage on the day",type:"homefeature"},
    {k:"venue",label:"Venue & pool",type:"text"},
    {k:"notes",label:"Info for parents & swimmers (team selection, arrival times…)",type:"textarea"},
    {k:"leagueUrl",label:"League info link (URL — optional)",type:"text"},
    {k:"liveUrl",label:"Live results link (URL — red LIVE button shows only on the days of the gala)",type:"text"},
    {k:"streamUrl",label:"Live stream link (URL, e.g. YouTube — Watch live stream button shows only on the racing days)",type:"text",late:"stream"},
    {k:"resultsUrl",label:"Results (upload the PDF, or paste a link — shown once the gala is completed)",type:"pdfurl"},
    {k:"docLinks",label:"Meet documents & links",type:"links"},
    {k:"img",label:"Picture",type:"imagepicker"},
    {k:"article",label:"News article",type:"meetarticle"}
  ],
  social:[
    {k:"topics",label:"Tags",type:"tagpicks"},
    {k:"title",label:"Event name",type:"text",req:1},
    {k:"start",label:"Date",type:"date",req:1},
    {k:"blurb",label:"Summary (shown on the card and homepage)",type:"textarea",req:1},
    {k:"link",label:"Tickets / sign-up link (URL)",type:"text"},
    {k:"color",label:"Card graphic",type:"select",opts:[
      ["linear-gradient(135deg,#f26b21,#ffb25e)","Phoenix orange"],
      ["linear-gradient(135deg,#101014,#3c3c46)","Club black"],
      ["linear-gradient(135deg,#d4551a,#101014)","Ember fade"]]},
    {k:"img",label:"Picture (optional, replaces card graphic)",type:"imagepicker"},
    {k:"photos",label:"Photo gallery (shown as a slideshow on the article page)",type:"gallery"},
    {k:"heroPhotos",label:"Homepage pictures",type:"heropics"},
    {k:"body",label:"Full write-up (shown on the article page)",type:"richtext"},
    {k:"docLinks",label:"Attachments (e.g. a brochure or letter as a PDF — shown as download buttons under the article)",type:"links",variant:"attach"}
  ],
  news:[
    {k:"topics",label:"Tags",type:"tagpicks"},
    {k:"title",label:"Headline",type:"text",req:1},
    {k:"start",label:"Date",type:"date",req:1},
    {k:"blurb",label:"Summary (shown in the news list and homepage)",type:"textarea",req:1},
    {k:"img",label:"Picture (thumbnail; used as the cover if there's no gallery yet)",type:"imagepicker"},
    {k:"photos",label:"Photo gallery (shown as a slideshow on the article page)",type:"gallery"},
    {k:"heroPhotos",label:"Homepage pictures",type:"heropics"},
    {k:"body",label:"Article content",type:"richtext"},
    {k:"docLinks",label:"Attachments (e.g. a brochure or letter as a PDF — shown as download buttons under the article)",type:"links",variant:"attach"}
  ],
  training:[
    {k:"title",label:"What's changing (a short headline, e.g. Changes for Essex Winter Champs weekend)",type:"text",req:1},
    {k:"start",label:"Date",type:"date",req:1},
    {k:"end",label:"End date (optional, for a range)",type:"date"},
    {k:"untilTime",label:"Until (time, optional) — when it's over on the last day, e.g. 16:00 if the pool opens at 4pm. Leave blank for the whole day",type:"time",late:"closure"},
    {k:"closure",label:"⚠ Pool closure — show a red warning across the site (from the day before) and keep this pinned to the top of the homepage slideshow until it's over",type:"checkbox",dflt:false,late:"closure"},
    {k:"blurb",label:"One-line summary (shown on the homepage and in Club News — leave blank to use the first line of the details)",type:"textarea"},
    {k:"img",label:"Picture",type:"imagepicker"},
    {k:"body",label:"Full details for parents & swimmers (shown on its own page) — tip: a heading for each session, e.g. Friday PM, then a bullet per squad",type:"richtext"},
    {k:"docLinks",label:"Attachments (e.g. a brochure or letter as a PDF — shown as download buttons under the article)",type:"links",variant:"attach"}
  ],
  partners:[
    {k:"name",label:"Partner name (the text shown in the strip)",type:"text",req:1},
    {k:"url",label:"Link — the partner's website (leave blank for no link)",type:"text"}
  ],
  themes:[
    {k:"label",label:"Name (only shown here, e.g. Christmas, Winter Nationals)",type:"text",req:1},
    {k:"look",label:"Look",type:"select",opts:Object.entries(THEME_LOOKS).map(([k,l])=>[k,`${l.icon} ${l.label}`])},
    {k:"mode",label:"When it shows",type:"select",opts:THEME_MODES},
    {k:"start",label:"From",type:"date"},
    {k:"end",label:"Until (the last day it shows)",type:"date"},
    {k:"message",label:"Message ribbon under the header (optional — leave blank for just the look), e.g. Good luck to our swimmers at Winter Nationals!",type:"text"},
    {k:"link",label:"Link for the message (optional — a page on this site, e.g. news or open-meets, or a full web address)",type:"text"}
  ],
  topics:[
    {k:"name",label:"Tag name (e.g. Trips, Open Water, Officials)",type:"text",req:1}
  ],
  guides:[
    {k:"title",label:"Tab name (e.g. Gala Entry) — the guide's heading adds “Guide” on the end",type:"text",req:1},
    {k:"body",label:"Guide",type:"richtext",variant:"guide"}
  ],
  newsDefaults:[
    {k:"label",label:"Category name",type:"text",req:1},
    {k:"icon",label:"Fallback icon (emoji, shown until a photo is set)",type:"text"},
    {k:"img",label:"Photo",type:"imagepicker",swatches:false}
  ]
};

/* ================= ADMIN ================= */
/* session holds the signed-in account's permissions: which sections they may edit, and
   for the shared feed, which kinds of item. The database enforces the same limits, so a
   tampered page still cannot write anything this account isn't allowed to. */
let session=null;
let adminSection=null, editingId=null;
/* Squads has two tabs: the timetables list, and the squad details shown on the Coaches & Squads page. */
let squadsTab="timetables";
/* Club Feed list filter: item type and (for Club News) category tag; "" means all. Kept across
   saves so the list doesn't jump back to everything after each edit. */
let feedFilter={type:"",tag:""};
/* The Club Feed's past items start folded away; once opened they stay open across saves. */
let pastOpen=false;

function renderLogin(message){
  $("#whoAmI").innerHTML="";
  $("#adminBody").innerHTML=`<div class="login-wrap"><div class="card">
    <p class="eyebrow" style="color:var(--ember)">Admin area</p>
    <h2 class="display" style="font-size:1.8rem;margin-top:6px">Sign in</h2>
    <p style="color:var(--muted);font-size:.92rem;margin-top:10px">Enter your club email address and we'll send you a sign-in link. There's no password to remember.</p>
    ${message?`<div class="admin-note" style="margin-top:16px">${esc(message)}</div>`:""}
    <form class="stack" id="loginForm" style="margin-top:18px">
      <label class="f">Club email address<input type="email" name="email" required autocomplete="email" placeholder="you@phoenixbasildonsc.org"></label>
      <label class="f" id="passwordField" hidden>Password<input type="password" name="password" autocomplete="current-password">
        <span class="hint">Forgotten it? Choose <strong>Email me a link instead</strong>, then use <strong>change password</strong> (top right) once you're in.</span></label>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" type="submit" id="loginSubmit">Email me a sign-in link</button>
        <button class="btn ghost" type="button" id="loginMode">Use a password instead</button>
      </div>
    </form>
  </div></div>`;
  let usePassword=false;
  $("#loginMode").addEventListener("click",()=>{
    usePassword=!usePassword;
    $("#passwordField").hidden=!usePassword;
    $("#passwordField").querySelector("input").required=usePassword;
    $("#loginSubmit").textContent=usePassword?"Sign in":"Email me a sign-in link";
    $("#loginMode").textContent=usePassword?"Email me a link instead":"Use a password instead";
    if(usePassword)$("#passwordField").querySelector("input").focus();
  });
  $("#loginForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(e.target),email=f.get("email").trim(),btn=$("#loginSubmit"),label=btn.textContent;
    btn.disabled=true;btn.textContent=usePassword?"Signing in…":"Sending…";
    const {error}=usePassword
      ? await sb.auth.signInWithPassword({email,password:f.get("password")})
      /* shouldCreateUser:false — this is a closed area. Accounts are created by the webmaster
         in the Supabase dashboard, so a stranger entering an address gets no link. */
      : await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:location.href.split("#")[0]}});
    btn.disabled=false;btn.textContent=label;
    if(error)return toast(loginErrorMessage(error));
    if(usePassword){idleMarked=0;markActive();return start();}
    renderCodeEntry(email);
  });
}
/* An email link always opens a new tab. supabase-js shares a sign-in with the browser's
   other tabs, so this waiting tab signs itself in too and the new one can be closed. The
   email only carries a code once custom SMTP lets the template include {{ .Token }}; the
   code box is ready for that, and also covers reading the email on another device. */
let awaitingSignIn=false;
sb.auth.onAuthStateChange(event=>{
  if(event==="SIGNED_IN"&&awaitingSignIn){awaitingSignIn=false;idleMarked=0;markActive();start();}
});
function renderCodeEntry(email){
  awaitingSignIn=true;
  $("#adminBody").querySelector(".card").innerHTML=`
    <p class="eyebrow" style="color:var(--ember)">Check your inbox</p>
    <h2 class="display" style="font-size:1.6rem;margin-top:6px">Sign-in link sent</h2>
    <p style="color:var(--muted);font-size:.92rem;margin-top:10px">We've emailed a link to <strong>${esc(email)}</strong>. Click it and this page signs you in too, so you can close the tab the link opens. It expires after an hour.</p>
    <form class="stack" id="codeForm" style="margin-top:18px">
      <label class="f">If your email shows a sign-in code, you can type it here instead<input name="code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" maxlength="12" placeholder="123456"></label>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" type="submit" id="codeSubmit">Sign in</button>
        <button class="btn ghost" type="button" id="codeBack">Use a different email</button>
      </div>
    </form>`;
  $("#codeBack").addEventListener("click",()=>{awaitingSignIn=false;renderLogin();});
  $("#codeForm").addEventListener("submit",async e=>{
    e.preventDefault();awaitingSignIn=false;
    const token=new FormData(e.target).get("code").replace(/\s/g,""),btn=$("#codeSubmit");
    btn.disabled=true;btn.textContent="Signing in…";
    const {error}=await sb.auth.verifyOtp({email,token,type:"email"});
    btn.disabled=false;btn.textContent="Sign in";
    if(error)awaitingSignIn=true;
    if(error)return toast(/expired|invalid/i.test(error.message||"")?"That code is wrong or has expired. Check the latest email, or go back and send a new one.":loginErrorMessage(error));
    idleMarked=0;markActive();start();
  });
}
/* Supabase's own wording is accurate but unhelpful to a volunteer who mistyped an address
   or asked for one link too many. */
function loginErrorMessage(error){
  const m=error.message||"";
  if(/signups not allowed/i.test(m))return "That address isn't set up as a club editor. Check the spelling, or ask the webmaster to add you.";
  const wait=m.match(/after (\d+) seconds?/i);
  if(wait)return `A link was sent to that address moments ago, so check your inbox first. You can ask for another in ${wait[1]} seconds.`;
  if(/rate limit|too many/i.test(m))return "Too many sign-in emails in a short time. Wait an hour, or sign in with your password instead.";
  if(/invalid login credentials/i.test(m))return "That email and password don't match. Try again, or email yourself a sign-in link.";
  return m;
}

function renderAdminShell(){
  const role=session.role;
  $("#whoAmI").innerHTML=`Signed in as <strong>${esc(role.label)}</strong> · <a href="#" id="changePw" style="color:var(--muted)">change password</a> · <a href="#" id="logout" style="color:var(--muted)">sign out</a>`;
  $("#changePw").addEventListener("click",e=>{e.preventDefault();adminSection=null;
    document.querySelectorAll(".admin-side button").forEach(b=>b.classList.remove("active"));showPasswordForm();});
  $("#logout").addEventListener("click",async e=>{e.preventDefault();await sb.auth.signOut();session=null;renderLogin("You've been signed out.");});
  $("#adminBody").innerHTML=`<div class="admin-shell">
    <div class="admin-side">${role.sections.map(s=>`<button data-sec="${s}" class="${s===adminSection?"active":""}">${SECTION_META[s].name}</button>`).join("")}</div>
    <div class="admin-main" id="adminMain"></div></div>`;
  $("#adminBody").querySelector(".admin-side").addEventListener("click",e=>{
    const b=e.target.closest("button[data-sec]");if(!b)return;
    adminSection=b.dataset.sec;editingId=null;renderAdminShell();
  });
  renderAdminSection();
}

function itemSummary(sec,it){
  if(sec==="feed"){
    const typeLabel=FEED_TYPE_META[it.type].label;
    if(isMeet(it)){
      /* Flag a gala that is running today so the Open Meets Secretary can see at a glance whether the live link is set. */
      const state=meetRacingToday(it)?(it.liveUrl?"● LIVE NOW — results linked":"● racing today — add live results link")+(it.streamUrl?" · stream linked":"")
        :meetRunning(it)?"on, but no racing today":meetDone(it)?(it.resultsUrl?"completed · results linked":"completed · add results link"):it.type==="teamMeet"?(it.league||"team meet"):"entries "+autoCloseEntries({...it}).status+(it.status==="open"&&entriesPastClosing(it)?" (closing date passed)":"");
      const who=it.type==="externalMeet"?` · host: ${it.host||"?"}`:"";
      const home=it.homepageMode==="off"?" · not on the homepage":"";
      const racing=meetRaceDays(it).length?` · ${meetRaceDays(it).length} racing days`:"";
      return {t:it.title,s:`${isMastersMeet(it)?"Masters · ":""}${typeLabel}${who} · ${fmtDate(it.start)} · ${it.venue||"Venue TBC"}${racing} · ${state}${home}`};
    }
    if(it.type==="social"){const tags=storyTags(it).map(t=>t.name).join(", ");
      return {t:it.title,s:`${typeLabel} · ${fmtDate(it.start)}${tags?" · "+tags+" · also in Club News":""}`};}
    if(it.type==="news"){const tags=storyTags(it).map(t=>t.name).join(", ");
      return {t:it.title,s:`${typeLabel}${tags?" · "+tags:" · whole club"}${it.start?" · "+fmtDate(it.start):""}`};}
    if(it.type==="training")return {t:it.title,s:`${typeLabel} · ${fmtDate(it.start)}${it.end?" – "+fmtDate(it.end):""}`};
  }
  switch(sec){
    case "coaches":return {t:it.name,s:it.role};
    case "topics":{const n=DB.feed.filter(x=>(x.type==="news"||x.type==="social")&&(x.topics||[]).includes("t:"+it.id)).length;
      return {t:it.name,s:`${n} ${n===1?"story or event":"stories & events"}`};}
    case "squads":{const n=(it.sessions||[]).length;return {t:it.name,s:`Lead squad coach: ${it.lead||"TBC"} · ${n} session${n===1?"":"s"} a week`};}
    case "roles":{const catLabel={officiating:"Officiating",team_manager:"Team Manager",volunteering:"Volunteering"}[it.category]||"Volunteering";
      return {t:it.title,s:`${catLabel}${it.commitment?" · "+it.commitment:""}`};}
    case "committee":return {t:it.title,s:`${it.tier==="executive"?"Executive · ":""}${it.person||"Vacant"}`};
    case "partners":return {t:it.name,s:it.url||"No link"};
    case "themes":{const look=THEME_LOOKS[it.look]||THEME_LOOKS.club;
      return {t:`${look.icon} ${it.label}`,s:[themeWhen(it),it.message?`“${it.message}”`:"No message — just the look"].join(" · ")};}
    case "guides":{const n=(it.body.match(/<h3[\s>]/gi)||[]).length;
      return {t:it.title,s:`${n} section${n===1?"":"s"} · web address: member-guides#${it.slug}`};}
    case "newsDefaults":return {t:it.label,s:it.img?"Custom photo set":`Gradient placeholder ${it.icon||""}`};
  }
}
function feedItemsForRole(role){return DB.feed.filter(it=>role.feedTypes.includes(it.type));}

/* Where a Club Feed item stands on the homepage slideshow today. Worked out with the same
   heroSlideOrder() the homepage runs (core.js), so these badges can't drift from what visitors
   actually see. Pinned items stay until unpinned; the rest are moved down by newer posts. */
const publicFeed=()=>DB.feed.filter(it=>it.visible!==false&&it.review!=="pending"&&!isDraft(it));
const homepageSlides=()=>heroFeedItems(publicFeed());
/* Peer review (migration 024): a non-webmaster's save waits until someone else approves it. */
const isWebmaster=()=>session.role.key==="webmaster";
const isPending=it=>it.review==="pending";
/* Drafts (migration 038): saved half-written, seen only in the members' area, until published. */
const isDraft=it=>it.review==="draft";
/* Set at sign-in. Until 038 has run, the database would publish a Webmaster's "draft" (and send
   anyone else's for approval), so there's no "Save as draft" button until it's there. */
let feedDraftsReady=false;
/* Templates (migration 039): ready-written posts ("Pool closed") to start a new one from. null
   until the table is there. Only posts, not galas, and never with dates: those are filled in
   each time. A template is never on the site and never goes for approval. */
const TEMPLATE_TYPES=["news","social","training"];
let feedTemplates=null;
/* The Club Feed's Templates group starts folded away, like Past items. */
let tplOpen=false;
const tplFromRow=r=>({id:r.id,name:r.name,type:r.type,data:r.data||{},updatedBy:r.updated_by||"",updatedAt:r.updated_at||""});
async function loadTemplates(){
  const {data,error}=await sb.from("feed_templates").select("*").order("name");
  feedTemplates=error?null:data.map(tplFromRow);
}
/* What a template keeps of a post: its form's fields, less the dates (and the type, kept apart). */
function templateData(type,data){
  const keep=[...SCHEMAS[type].map(f=>f.k).filter(k=>k!=="start"&&k!=="end"),"heroCard"];
  const out={};
  for(const k of keep){const v=data[k];if(v!==undefined&&v!==null&&v!==""&&!(Array.isArray(v)&&!v.length))out[k]=v;}
  return out;
}
const myTemplates=()=>(feedTemplates||[]).filter(t=>session.role.feedTypes.includes(t.type)&&TEMPLATE_TYPES.includes(t.type));
/* "[day, date]" and the like, left in from a template */
const leftoverBlanks=text=>[...new Set(String(text||"").match(/\[[^\]\n]{1,60}\]/g)||[])];
/* every row carries a review state once migration 024 has run */
const reviewReady=()=>DB.feed.some(it=>it.review);
const mySubmission=it=>(it.submittedBy||"").toLowerCase()===session.email.toLowerCase();
function reviewBadge(it){
  if(!isPending(it))return "";
  const who=it.submittedBy?` · from ${it.submittedBy}`:"";
  return `<div class="feed-badges"><span class="feed-badge pin">⏳ Awaiting approval${esc(who)}</span>${mySubmission(it)?`<span class="feed-badge note">Another member needs to approve this</span>`:""}</div>`;
}
async function approveItem(id){
  const {error}=await sb.rpc("approve_feed_item",{item_id:id});
  if(error)return toast(/function|schema cache/i.test(error.message||"")?"Approvals aren't set up yet: the webmaster needs to run supabase/migrations/024_peer_review.sql.":error.code==="P0001"||error.code==="42501"?error.message:saveErrorMessage(error));
  await loadContent();
  renderAdminShell();
  toast("Approved — now live on the public site");
}
function homeStatus(it,slides){
  const slot=slides.indexOf(it),pinned=heroPinned(it),auto=closurePinned(it);
  return {slot,pinned,auto,until:pinned?"pinned until someone unpins it":slot>=0?"until newer posts push it off":""};
}
function homeBadges(it,slides){
  if(isDraft(it))return `<div class="feed-badges"><span class="feed-badge draft">✏️ Draft — not on the site</span>${it.submittedBy?`<span class="feed-badge note">Last saved by ${esc(it.submittedBy)}</span>`:""}</div>`;
  if(isPending(it))return reviewBadge(it);
  if(it.visible===false)return `<span class="feed-badge off">Hidden from site</span>`;
  const h=homeStatus(it,slides),b=[];
  if(h.slot>=0)b.push(`<span class="feed-badge home">On homepage · slide ${h.slot+1} of ${slides.length}</span>`);
  if(h.auto)b.push(`<span class="feed-badge pin">⚠ Pool closure · pinned to the front until it's over</span>`);
  else if(h.pinned)b.push(`<span class="feed-badge pin">📌 Pinned to the front</span>`);
  if(it.offSlideshow)b.push(`<span class="feed-badge off">Taken off the homepage slideshow</span>`);
  if(h.pinned&&h.slot<0)b.push(`<span class="feed-badge off">Not showing — the slideshow is full of other pinned items</span>`);
  if(!h.pinned&&h.slot>=0)b.push(`<span class="feed-badge note">${esc(h.until)}</span>`);
  return b.length?`<div class="feed-badges">${b.join("")}</div>`:"";
}
/* A gala and its news story (migrations 029/033) say so in the list, so nobody edits the story
   to change something that lives on the gala. */
function galaLinkBadge(it){
  if(it.type==="news"&&it.sourceMeetId){
    const g=articleMeet(it);
    return g?`<div class="feed-badges"><span class="feed-badge gala">🏊 Gala story · ${session.role.feedTypes.includes(g.type)?"Edit opens":"entries, dates and notes are changed on"} the gala “${esc(g.title)}”</span></div>`:"";
  }
  if(isMeet(it)&&DB.feed.some(x=>x.sourceMeetId===it.id))
    return `<div class="feed-badges"><span class="feed-badge gala">📰 Has a news story · update it from this gala's Edit form</span></div>`;
  return "";
}
/* Open a Club Feed item's edit form from anywhere -- the list redrawn with no filter and Past
   opened, so its row is there to open in. */
const GALA_EDIT_TIP="This is the gala. Change its details here. To add an update to its story, tick “Update the article” near the bottom";
function openFeedEdit(itemId,tip){
  feedFilter={type:"",tag:""};pastOpen=true;editingId=null;
  renderAdminShell();
  if(!document.getElementById("editSlot-"+itemId))return toast("Couldn't find that in your list");
  showForm("feed",itemId);
  document.querySelector(`[data-item-block="${itemId}"]`)?.scrollIntoView({behavior:"smooth",block:"start"});
  if(tip)toast(tip);
}
/* The slideshow at the top of the Club Feed: the slides on the homepage now, in order, then the
   next few in line. Every new post goes to the top; 📌 keeps one at the front until it's unpinned;
   the arrows move one within its part of the list (pinned or not), so a post from further down
   can be brought onto the homepage. Arranging applies straight away (migration 027). Titles this
   role can edit link down to their row; the rest (another team's) are listed for context. */
const SLIDES_NEXT=6;
/* When a post went up -- or was last bumped to the top -- so editors can see how old a slide is. */
function slidePostedLabel(it){
  const at=it.bumpedAt||it.createdAt;
  return at?`${it.bumpedAt?"bumped":"posted"} ${fmtDate(isoDay(new Date(at)))}`:"";
}
function homepagePanelHtml(slides,role){
  const order=heroSlideOrder(publicFeed()),list=order.slice(0,HERO_SLOTS+SLIDES_NEXT);
  const head=`<h3 class="admin-sub">Homepage slideshow</h3>`;
  if(!list.length)return `<div class="home-panel">${head}<p style="color:var(--muted)">Nothing on the homepage slideshow at the moment.</p></div>`;
  const arrange=feedSlideColsReady&&role.feedTypes.length>0;
  const row=(it,i)=>{
    const h=homeStatus(it,slides),mine=role.feedTypes.includes(it.type);
    const group=order.filter(x=>heroPinned(x)===h.pinned),g=group.indexOf(it);
    const title=mine?`<button type="button" class="home-slide-link" data-jump="${it.id}">${esc(it.title)}</button>`:`<span class="home-slide-title">${esc(it.title)}</span>`;
    const acts=arrange?`<span class="home-slide-acts">
        ${h.auto?`<span class="home-slide-pin on" title="A pool closure stays pinned until it's over. To unpin it sooner, untick Pool closure on the post.">⚠ Closure</span>`
          :`<button type="button" class="home-slide-pin${h.pinned?" on":""}" data-slide-pin="${it.id}" aria-pressed="${h.pinned}" title="${h.pinned?"Unpin":"Keep at the front until unpinned"}">📌 ${h.pinned?"Unpin":"Pin"}</button>`}
        <span class="doclink-move">
          <button type="button" data-slide-move="${it.id}" data-dir="-1" ${g===0?"disabled":""} title="Move up" aria-label="Move ${esc(it.title)} up">↑</button>
          <button type="button" data-slide-move="${it.id}" data-dir="1" ${g===group.length-1?"disabled":""} title="Move down" aria-label="Move ${esc(it.title)} down">↓</button>
        </span>${feedSlideOffReady?`<button type="button" class="home-slide-off" data-slide-off="${it.id}" title="Take off the slideshow" aria-label="Take ${esc(it.title)} off the slideshow">✕</button>`:""}</span>`:"";
    const posted=slidePostedLabel(it);
    return `${i===HERO_SLOTS?`<li class="home-slides-break" aria-hidden="true">Next in line — move one up to put it on the homepage</li>`:""}
      <li class="${h.pinned?"is-pinned":""}${i>=HERO_SLOTS?" is-next":""}"><div class="home-slide-row"><div>${title}
      <span class="home-slide-meta">${esc(heroFeedContent(it).tag)}${posted?` · ${posted}`:""}${h.auto?" · ⚠ pool closure, pinned until it's over":h.pinned?" · 📌 pinned":""}</span></div>${acts}</div></li>`;
  };
  const hint=arrange?`<p class="home-slides-hint">The first ${HERO_SLOTS} are on the homepage. New posts go to the top. 📌 Pin keeps a post at the front until it's unpinned; the arrows change the order; ✕ takes a post off the slideshow (it stays in Club News). Galas, socials and training changes drop off once they're over.</p>`:"";
  return `<div class="home-panel">${head}${hint}<ol class="home-slides">${list.map(row).join("")}</ol>${arrange?slidesOffHtml():""}</div>`;
}
/* Posts taken off with the ✕ (migration 030), latest first, each with a button to put it back at
   the top. Ones that are over (a past social) aren't worth listing. */
function slidesOffHtml(){
  const off=publicFeed().filter(it=>it.offSlideshow&&!slideOver(it)).sort((a,b)=>slideTime(b)-slideTime(a)).slice(0,SLIDES_NEXT);
  if(!off.length)return "";
  return `<h4 class="home-slides-off-head">Taken off the slideshow</h4><ul class="home-slides home-slides-off">${off.map(it=>{
    const posted=slidePostedLabel(it);
    return `<li><div class="home-slide-row"><div><span class="home-slide-title">${esc(it.title)}</span>
      <span class="home-slide-meta">${esc(heroFeedContent(it).tag)}${posted?` · ${posted}`:""}</span></div>
      <span class="home-slide-acts"><button type="button" class="home-slide-pin" data-slide-back="${it.id}" title="Put back at the top of the slideshow">↩ Put back</button></span></div></li>`;
  }).join("")}</ul>`;
}
/* Arranging the slideshow is done by the database (migration 027), straight away and without
   approval, since it doesn't change what any post says. */
async function arrangeSlides(call,args,done){
  const {error}=await sb.rpc(call,args);
  if(error)return toast(error.code==="42501"?error.message:saveErrorMessage(error));
  await loadContent();
  renderAdminShell();
  toast(done);
}
function moveSlide(id,dir){
  const order=heroSlideOrder(publicFeed()),it=order.find(x=>x.id===id);
  if(!it)return;
  const group=order.filter(x=>heroPinned(x)===heroPinned(it)),i=group.indexOf(it),other=group[i+dir];
  if(!other)return;
  /* the pair in their new order, top first; the database gives them the two places they held */
  arrangeSlides("reorder_slides",{ids:dir<0?[it.id,other.id]:[other.id,it.id]},"Slideshow order saved");
}

/* Seasonal themes: when one shows, in words, and which is on the site today. */
const dayMonth=iso=>new Date(iso+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"});
function themeWhen(t){
  const today=isoToday(),showing=activeTheme(DB.themes)===t;
  const dates=t.mode==="yearly"&&t.start&&t.end?`every year, ${dayMonth(t.start)} – ${dayMonth(t.end)}`
    :t.start&&t.end?`${fmtDate(t.start)} – ${fmtDate(t.end)}`:"";
  if(showing)return t.mode==="on"?"● Showing now, until switched off":`● Showing now (${dates})`;
  if(t.mode==="off")return "Off";
  if(t.mode==="on"||themeShowsOn(t,today))return "Due now, but another theme is showing instead";
  if(t.mode==="dates"&&t.end<today)return `Finished (${dates}) — change the dates to use it again`;
  return dates?`Shows ${dates}`:"Off";
}
function themeTodayHtml(){
  const t=activeTheme(DB.themes),look=t&&THEME_LOOKS[t.look];
  return `<div class="home-panel"><h3 class="admin-sub">On the site today</h3>
    <p style="margin:6px 0 0">${t?`${look.icon} <strong>${esc(t.label)}</strong> — ${esc(themeWhen(t).replace(/^● /,""))}. <a href="./?theme=${t.id}" target="_blank" rel="noopener">See it →</a>`:`No theme — the site has its usual look.`}</p></div>`;
}

/* ================= CALENDAR COLOURS =================
   One colour per kind of event on the Club Calendar (migration 036), picked from swatches that all
   carry white text. The same second-person rule as posts: a webmaster's pick goes live, anyone
   else's waits (pending_colour) until a different club account approves it. The database enforces
   that -- a Club Poster's save can't touch the live colour however the page is tinkered with. */
async function showCalendarColoursSection(){
  const main=$("#adminMain");
  const head=`<h2>${SECTION_META.calendar.name}</h2>`;
  main.innerHTML=`${head}<p style="color:var(--muted)">Loading…</p>`;
  /* the whole rows (who asked for a change, who approved it) come from calendar_colours_admin(),
     which answers club accounts only (migration 037); before 037 the table itself still gives them */
  let {data,error}=await sb.rpc("calendar_colours_admin");
  if(error)({data,error}=await sb.from("calendar_colours").select("*").order("sort_order"));
  if(adminSection!=="calendar")return;
  if(error){
    main.innerHTML=`${head}<div class="admin-note">Calendar colours haven't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/036_masters_calendar_colours.sql</code> in the Supabase SQL Editor. Until then the calendar keeps its built-in colours.</div>`;
    return;
  }
  const rows=CAL_KINDS.map(k=>({...k,row:data.find(r=>r.kind===k.key)})).filter(k=>k.row);
  const me=session.email.toLowerCase();
  const chip=(c,text)=>okCalColour(c)?`<span class="cal-sample" style="--c:${c}">${esc(text)}</span>`:"";
  const rowHtml=k=>{
    const r=k.row,pending=okCalColour(r.pending_colour)?r.pending_colour:"";
    const mine=pending&&(r.submitted_by||"").toLowerCase()===me;
    /* a colour another kind has (or has asked for) is greyed out, so no two kinds look alike */
    const taken=new Map();
    rows.filter(o=>o!==k).forEach(o=>{
      if(okCalColour(o.row.colour))taken.set(o.row.colour,o.label);
      if(okCalColour(o.row.pending_colour)&&!taken.has(o.row.pending_colour))taken.set(o.row.pending_colour,`${o.label} (waiting for approval)`);
    });
    const swatches=CAL_SWATCHES.map(([hex,name])=>{
      const live=hex===r.colour,asked=hex===pending,usedBy=taken.get(hex);
      const tip=live?`${name}: the colour now`:asked?`${name}: waiting for approval`:usedBy?`${name}: already used for ${usedBy}`:name;
      return `<button type="button" class="cal-swatch${live?" live":""}${asked?" asked":""}" style="background:${hex}" data-cal-kind="${k.key}" data-cal-pick="${hex}"
        title="${esc(tip)}" aria-label="${esc(tip)}" aria-pressed="${live}"${live||asked||usedBy?" disabled":""}></button>`;
    }).join("");
    const changed=r.approved_by&&r.approved_at?` · last changed by ${r.approved_by}, ${fmtDate(isoDay(new Date(r.approved_at)))}`:"";
    const badge=pending?`<div class="feed-badges"><span class="feed-badge pin">⏳ Waiting for approval: ${esc(calSwatchName(pending))}${r.submitted_by?` · from ${esc(r.submitted_by)}`:""}</span>${mine?`<span class="feed-badge note">Another member needs to approve this</span>`:""}</div>`:"";
    const acts=pending?`${mine?"":`<button class="btn small" data-cal-approve="${k.key}">Approve</button>`}
      <button class="btn small ghost" data-cal-discard="${k.key}">${mine?"Withdraw":"Discard"}</button>`:"";
    return `<div class="item-row cal-colour-row"><div>
        <div class="t">${chip(r.colour,k.label)}${pending?` <span aria-hidden="true">→</span> ${chip(pending,k.label)}`:""}</div>
        <div class="s">${esc(k.what)} · now ${esc(calSwatchName(r.colour))}${esc(changed)}</div>
        ${badge}
        <div class="cal-swatches" role="group" aria-label="Colour for ${esc(k.label)}">${swatches}</div>
      </div>${acts?`<div class="acts">${acts}</div>`:""}</div>`;
  };
  main.innerHTML=`${head}
    <div class="admin-note">The colour of each kind of event on the <a href="club-calendar" target="_blank" rel="noopener">Club Calendar</a>: its bars on the calendar and its dot in the key. The Masters colour is also used for the Masters label on gala cards. Every colour here is readable with white writing, in light and dark mode, and one already used by another kind is greyed out so no two look the same.
    ${isWebmaster()?"Your changes go live straight away. Changes from other members wait here until someone other than the person who made them approves them.":"A colour you pick waits here until another club member approves it. The calendar keeps its current colour until then."}</div>
    <div class="cal-colours">${rows.map(rowHtml).join("")}</div>`;
  main.onclick=async e=>{
    const pick=e.target.closest("[data-cal-pick]"),ap=e.target.closest("[data-cal-approve]"),dis=e.target.closest("[data-cal-discard]");
    const btn=pick||ap||dis;
    if(!btn||btn.disabled)return;
    main.querySelectorAll(".cal-colours button").forEach(b=>b.disabled=true);
    let error,said;
    if(ap){
      ({error}=await sb.rpc("approve_calendar_colour",{colour_kind:ap.dataset.calApprove}));
      said="Approved — the calendar shows it now";
    }else{
      const kind=(pick||dis).dataset.calKind||dis.dataset.calDiscard;
      const change=pick?(isWebmaster()?{colour:pick.dataset.calPick,pending_colour:null}:{pending_colour:pick.dataset.calPick}):{pending_colour:null};
      const res=await sb.from("calendar_colours").update(change).eq("kind",kind).select("kind");
      error=res.error||(!res.data.length&&{code:"42501"});
      said=dis?"Change taken back":isWebmaster()?"Saved — the calendar shows it now":"Saved — it goes on the calendar once another member approves it";
    }
    if(error){
      toast(error.code==="P0001"||(ap&&error.code==="42501"&&error.message)?error.message:saveErrorMessage(error));
      return showCalendarColoursSection();
    }
    await loadCalColours();
    toast(said);
    showCalendarColoursSection();
  };
}

function renderAdminSection(){
  const main=$("#adminMain"),sec=adminSection,role=session.role;
  if(sec==="calendar"){
    showCalendarColoursSection();
    return;
  }
  if(sec==="enquiries"){
    showEnquiriesSection();
    return;
  }
  if(sec==="welfare"){
    showWelfareForm();
    return;
  }
  if(sec==="instagram"){
    showInstagramSection();
    return;
  }
  if(sec==="access"){
    showAccessSection();
    return;
  }
  if(sec==="images"){
    showImagesSection();
    return;
  }
  if(sec==="squads"&&squadsTab==="details"){
    showSquadDetailsSection();
    return;
  }
  if(sec==="partners"&&!DB.partners){
    main.innerHTML=`<h2>${SECTION_META.partners.name}</h2>
      <div class="admin-note">The partners list hasn't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/019_partners.sql</code> in the Supabase SQL Editor. Until then every page keeps showing the partners written into its HTML.</div>`;
    return;
  }
  if(sec==="themes"&&!DB.themes){
    main.innerHTML=`<h2>${SECTION_META.themes.name}</h2>
      <div class="admin-note">Seasonal themes haven't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/032_site_themes.sql</code> in the Supabase SQL Editor. Until then the site just shows its usual look.</div>`;
    return;
  }
  if(sec==="guides"&&!DB.guides){
    main.innerHTML=`<h2>${SECTION_META.guides.name}</h2>
      <div class="admin-note">The guides haven't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/020_member_guides.sql</code> in the Supabase SQL Editor. Until then the Member Guides page keeps showing the guides written into its HTML.</div>`;
    return;
  }
  const items=sec==="feed"?feedItemsForRole(role):DB[sec];
  const note=sec==="guides"
    ?"Each guide is a tab on the <a href=\"member-guides\" target=\"_blank\" rel=\"noopener\">Member Guides</a> page, in this order — use the arrows to move one. Open a guide to edit it: the editor shows it exactly as it will look. Changes show on the public site straight away."
    :sec==="partners"
    ?"The Proud Partners strip under the header on every page. Each partner's name links to the web address given (opening in a new tab); leave the link blank to show the name without one. Use the arrows to change the order. Changes show on the public site straight away."
    :sec==="themes"
    ?"A light touch of seasonal colour across the whole public site: the stripe under the header and above the footer, a little badge on the club logo, the striped dividers under page headings and, if you write one, a message ribbon under the header. Christmas and Icy blue also snow gently on the homepage. Only one theme shows at a time: one switched <strong>On now</strong> first, otherwise the one with the shortest dates — so Winter Nationals wins over a month of Christmas. <strong>Preview</strong> shows any theme on the site straight away, whatever its dates. Changes go live straight away."
    :sec==="squads"
    ?"Each squad's weekly sessions, shown on the <a href=\"timetables\" target=\"_blank\" rel=\"noopener\">Squad Timetables</a> page and in the squad details on the <a href=\"coaches#squads\" target=\"_blank\" rel=\"noopener\">Coaches &amp; Squads</a> page. Changes here publish straight to the public page."
    :sec==="topics"
    ?"These are the club's own tags for news stories. Every squad in Squads › Squad timetables is a tag automatically, so there's no need to add squads here. Visitors can follow any tag on the News page and get a count of new stories for it. Renaming a tag updates every story that has it; deleting one just takes it off those stories."
    :sec==="feed"&&!isWebmaster()
    ?"New posts, and edits to live ones, go on the public site once another club member approves them. Approve other people's posts from <strong>Waiting for approval</strong> below."
    :sec==="feed"
    ?"Your changes publish straight to the public page. Posts from other members wait under <strong>Waiting for approval</strong> until someone other than the author approves them."
    :"Changes here publish straight to the public page — no webmaster needed.";
  const slides=sec==="feed"?homepageSlides():[];
  const REORDERABLE=["coaches","partners","themes","guides"];
  const rowHtml=(it,i,arr)=>{const s=itemSummary(sec,it);
    const h=sec==="feed"?homeStatus(it,slides):null;
    const cls=h?(h.pinned&&h.slot>=0?" is-pinned":h.slot>=0?" on-home":""):"";
    const move=REORDERABLE.includes(sec)?`<span class="doclink-move">
      <button type="button" data-move-up="${it.id}" ${i===0?"disabled":""} title="Move up">↑</button>
      <button type="button" data-move-down="${it.id}" ${i===arr.length-1?"disabled":""} title="Move down">↓</button>
      </span>`:"";
    return `
      <div class="item-block" data-item-block="${it.id}">
      <div class="item-row${cls}"><div><div class="t">${esc(s.t)}</div><div class="s">${esc(s.s)}</div>${sec==="feed"?homeBadges(it,slides)+galaLinkBadge(it):""}</div>
      <div class="acts">${move}${sec==="themes"?`<a class="btn small ghost" href="./?theme=${it.id}" target="_blank" rel="noopener">Preview</a>`:""}${sec==="feed"&&isPending(it)&&!mySubmission(it)?`<button class="btn small" data-approve="${it.id}">Approve</button>`:""}<button class="btn small ghost" data-edit="${it.id}">Edit</button>
      <button class="btn small dangerous" data-del="${it.id}">Delete</button></div></div>
      <div class="edit-slot" id="editSlot-${it.id}"></div>
      </div>`;};
  /* Feed: filter chips for type (when the role has more than one) and Club News category, then
     upcoming in date order, anything whose last day has passed in its own section below (most recent first) */
  const feedListHtml=()=>{
    const galasOnly=role.feedTypes.every(t=>MEET_TYPES.includes(t));
    if(feedFilter.type&&!role.feedTypes.includes(feedFilter.type))feedFilter={type:"",tag:""};
    /* News stories and social events both carry tags */
    const taggable=t=>t==="news"||t==="social";
    const newsShown=role.feedTypes.some(taggable)&&(taggable(feedFilter.type)||role.feedTypes.length===1);
    const hasTag=(it,ref)=>taggable(it.type)&&(it.topics||[]).includes(ref);
    const tags=newsShown?newsTagList().filter(t=>items.some(it=>hasTag(it,t.ref))):[];
    if(!tags.some(t=>t.ref===feedFilter.tag))feedFilter.tag="";
    const chip=(attr,val,label,n,on)=>`<button type="button" class="news-tag-chip${on?" active":""}" ${attr}="${esc(val)}">${esc(label)} <span class="chip-n">${n}</span></button>`;
    const typeChips=role.feedTypes.length>1?`<div class="news-tag-chips admin-filter" id="feedTypeChips">
        ${chip("data-ftype","","All",items.length,!feedFilter.type)}
        ${role.feedTypes.map(t=>[t,items.filter(it=>it.type===t).length]).filter(([t,n])=>n||feedFilter.type===t)
          .map(([t,n])=>chip("data-ftype",t,FEED_TYPE_META[t].short,n,feedFilter.type===t)).join("")}</div>`:"";
    const newsItems=items.filter(it=>feedFilter.type?it.type===feedFilter.type:taggable(it.type));
    const tagChips=tags.length>1?`<div class="news-tag-chips admin-filter" id="feedTagChips"><span class="admin-filter-label">Tag</span>
        ${chip("data-ftag","","All",newsItems.length,!feedFilter.tag)}
        ${tags.map(t=>chip("data-ftag",t.ref,t.name,newsItems.filter(it=>hasTag(it,t.ref)).length,feedFilter.tag===t.ref)).join("")}</div>`:"";
    const shown=items.filter(it=>(!feedFilter.type||it.type===feedFilter.type)&&(!feedFilter.tag||hasTag(it,feedFilter.tag)));
    const byDate=[...shown].sort((a,b)=>(a.start||"").localeCompare(b.start||""));
    const drafts=byDate.filter(isDraft),pending=byDate.filter(isPending),live=byDate.filter(it=>!isPending(it)&&!isDraft(it));
    const upcoming=live.filter(it=>!it.start||!meetDone(it)),past=live.filter(it=>it.start&&meetDone(it)).reverse();
    const head=(cls,icon,label,n)=>`<h3 class="admin-group ${cls}"><span aria-hidden="true">${icon}</span>${label}<span class="admin-group-n">${n}</span></h3>`;
    const none=what=>`<p class="admin-group-empty">${what}${shown.length<items.length?" matching this filter":""}.</p>`;
    return `${typeChips}${tagChips}
      ${drafts.length?`${head("drafts","✏️","Drafts",drafts.length)}<p class="admin-group-note">Not on the site and not waiting for approval — open one to finish it, then Publish.</p>${drafts.map(rowHtml).join("")}`:""}
      ${pending.length?`${head("waiting","⏳","Waiting for approval",pending.length)}${pending.map(rowHtml).join("")}`:""}
      ${head("upcoming","📅",galasOnly?"Upcoming galas":"Upcoming",upcoming.length)}
      ${upcoming.length?upcoming.map(rowHtml).join(""):none("Nothing upcoming")}
      ${past.length?`<details class="admin-past" id="pastItems"${pastOpen?" open":""}>
        <summary>${head("past","🗂️",galasOnly?"Past galas":"Past items",past.length)}<span class="admin-past-hint">${pastOpen?"Hide":"Show"}</span></summary>
        ${past.map(rowHtml).join("")}</details>`:""}`;
  };
  let listHtml;
  if(!items.length)listHtml=`<p style="color:var(--muted)">${SECTION_META[sec].empty}</p>`;
  else if(sec==="feed")listHtml=feedListHtml();
  else listHtml=items.map(rowHtml).join("");
  main.innerHTML=`<h2>${SECTION_META[sec].name}</h2>
    ${sec==="squads"?squadsTabsHtml():""}
    <div class="admin-note">${note}</div>
    ${sec==="feed"?homepagePanelHtml(slides,role):""}
    ${sec==="themes"?themeTodayHtml():""}
    <div style="margin-bottom:18px"><button class="btn small" id="addNew">+ Add new</button></div>
    <div id="itemList">${listHtml}</div>
    <div id="formSlot"></div>
    ${sec==="feed"?`<div id="tplHolder">${templatesHtml()}</div>${recycleBinHtml()}`:""}`;
  $("#addNew").addEventListener("click",()=>{
    document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
    editingId=null;
    if(sec==="feed"&&(role.feedTypes.length>1||myTemplates().length))showFeedTypeChooser();
    else showForm(sec,null,sec==="feed"?role.feedTypes[0]:undefined);
  });
  main.addEventListener("click",e=>{
    /* The edit form opens inside this list, so its own buttons bubble up to here -- they must
       never be mistaken for the list's Edit/Delete buttons. */
    if(e.target.closest("#adminForm"))return;
    if(squadsTabClick(e))return;
    /* Filter chips redraw just the list, closing any edit form open inside it */
    const fchip=e.target.closest("[data-ftype],[data-ftag]");
    if(fchip){
      if(fchip.dataset.ftype!==undefined)feedFilter={type:fchip.dataset.ftype,tag:""};
      else feedFilter.tag=fchip.dataset.ftag;
      editingId=null;
      $("#itemList").innerHTML=feedListHtml();
      return;
    }
    /* "On the homepage now" titles jump to that item's row, clearing a filter that hides it */
    const jump=e.target.closest("[data-jump]");
    if(jump){
      const find=()=>document.querySelector(`[data-item-block="${jump.dataset.jump}"]`);
      if(!find()){feedFilter={type:"",tag:""};editingId=null;$("#itemList").innerHTML=feedListHtml();}
      const block=find();
      if(block){
        const fold=block.closest("details");
        if(fold&&!fold.open)fold.open=true;
        block.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
        block.classList.remove("flash");void block.offsetWidth;block.classList.add("flash");
      }
      return;
    }
    const sm=e.target.closest("[data-slide-move]");
    if(sm){if(!sm.disabled){sm.disabled=true;moveSlide(+sm.dataset.slideMove,+sm.dataset.dir);}return;}
    const sp=e.target.closest("[data-slide-pin]");
    if(sp){
      const pin=sp.getAttribute("aria-pressed")!=="true";
      sp.disabled=true;
      arrangeSlides("set_slide_pin",{item_id:+sp.dataset.slidePin,pin},pin?"Pinned to the front of the homepage":"Unpinned");
      return;
    }
    const so=e.target.closest("[data-slide-off],[data-slide-back]");
    if(so){
      const off=!!so.dataset.slideOff;
      so.disabled=true;
      arrangeSlides("set_slide_off",{item_id:+(so.dataset.slideOff||so.dataset.slideBack),off},off?"Taken off the homepage slideshow":"Put back at the top of the slideshow");
      return;
    }
    const up=e.target.closest("[data-move-up]"),down=e.target.closest("[data-move-down]");
    if(up&&!up.disabled){moveItem(sec,+up.dataset.moveUp,-1);return;}
    if(down&&!down.disabled){moveItem(sec,+down.dataset.moveDown,1);return;}
    /* Templates (migration 039) */
    const tu=e.target.closest("[data-tpl-use]");
    if(tu){useTemplate(+tu.dataset.tplUse);return;}
    const te=e.target.closest("[data-tpl-edit]");
    if(te){
      const tid=+te.dataset.tplEdit,wasOpen=!!document.getElementById("tplSlot-"+tid)?.innerHTML.trim();
      document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
      const t=(feedTemplates||[]).find(x=>x.id===tid);
      if(!wasOpen&&t)editTemplate(t);
      return;
    }
    const td=e.target.closest("[data-tpl-del]");
    if(td){deleteTemplate(+td.dataset.tplDel);return;}
    const tn=e.target.closest("[data-tpl-new],[data-tpl-new-type]");
    if(tn){
      const types=role.feedTypes.filter(t=>TEMPLATE_TYPES.includes(t));
      const type=tn.dataset.tplNewType||(types.length===1?types[0]:"");
      if(type)return editTemplate({name:"",type,data:{}});
      document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
      $("#tplNewSlot").innerHTML=`<div class="card" style="margin-top:10px"><div class="form-title">What kind of post is the template for?</div>
        <div class="role-pick" style="margin-top:12px">${types.map(t=>`<button type="button" data-tpl-new-type="${t}"><span>${FEED_TYPE_META[t].label}</span><span aria-hidden="true">→</span></button>`).join("")}</div></div>`;
      return;
    }
    const ap=e.target.closest("[data-approve]");
    if(ap){ap.disabled=true;approveItem(+ap.dataset.approve);return;}
    const rs=e.target.closest("[data-restore]");
    if(rs){rs.disabled=true;restoreItem(+rs.dataset.restore);return;}
    const pg=e.target.closest("[data-purge]");
    if(pg){purgeItem(+pg.dataset.purge);return;}
    const ed=e.target.closest("[data-edit]"),del=e.target.closest("[data-del]");
    if(ed){
      const clickedId=+ed.dataset.edit,wasOpen=editingId===clickedId;
      /* A gala's story: Edit goes to the gala, where its facts live and the story's updates are
         written. (The gala form has a button for fixing the story's own wording.) */
      const story=sec==="feed"&&!wasOpen?DB.feed.find(x=>x.id===clickedId&&x.type==="news"):null;
      const gala=story?articleMeet(story):null;
      if(gala&&role.feedTypes.includes(gala.type)){openFeedEdit(gala.id,GALA_EDIT_TIP);return;}
      document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
      $("#formSlot").innerHTML="";
      editingId=null;
      if(!wasOpen)showForm(sec,clickedId);
    }
    if(del)deleteItem(sec,+del.dataset.del);
  });
  /* "toggle" doesn't bubble, so listen on the way down */
  main.addEventListener("toggle",e=>{
    if(e.target.id==="tplItems")tplOpen=e.target.open;
    else if(e.target.id==="pastItems")pastOpen=e.target.open;
    else return;
    const hint=e.target.querySelector(".admin-past-hint");
    if(hint)hint.textContent=e.target.open?"Hide":"Show";
  },true);
}

/* Every write goes to the database, then the local copy is reloaded so the list on screen
   matches what was actually stored (ids, defaults, anything a policy refused). */
/* afterSave (optional) runs once the item is stored, with its id, before the reload -- e.g. to
   post a gala's article -- and returns the message to show instead of the usual one. */
/* review (feed only, once 024 has run): {draft} keeps it a draft (038); anything else asks to
   publish, and the database decides whether that's live or waiting for approval. It's sent on
   every feed save, so finishing a draft publishes it. */
async function publishItem(sec,id,data,afterSave,review){
  const s=SECTIONS[sec];
  const row=s.to(data);
  if(review)row.review=review.draft?"draft":"published";
  const wasDraft=!!(id&&sec==="feed"&&isDraft(DB.feed.find(x=>x.id===id)||{}));
  const insert=()=>{const q=sb.from(s.table).insert(row);return sec==="feed"?q.select("id").single():q;};
  const res=id?await sb.from(s.table).update(row).eq("id",id):await insert();
  if(res.error){
    /* the review check from 024 refuses "draft" until 038 has run */
    toast(review?.draft&&(res.error.code==="23514"||/feed_review_check/.test(res.error.message||""))
      ?"Drafts need a one-off database update first: the webmaster needs to run supabase/migrations/038_feed_drafts.sql"
      :saveErrorMessage(res.error));
    return false;
  }
  const said=afterSave?await afterSave(id||res.data.id):"";
  await loadContent();
  renderAdminShell();
  const held=sec==="feed"&&!isWebmaster()&&reviewReady();
  toast(review?.draft?`Draft saved — not on the site${review.articleAsked?". Its news article isn't saved with a draft: tick it again when you publish the gala":""}`
    :said||(held?"Saved — it goes live once another member approves it":id&&!wasDraft?"Saved — live on the public site":"Published to the public site"));
  return true;
}
/* Swaps an item with its neighbour and renumbers the whole list 0..n-1 in the new order, so
   a stray duplicate sort_order (e.g. two items both left at the column default) can't stick an
   item in place -- every move self-heals the full ordering, not just the two rows touched. */
async function moveItem(sec,id,dir){
  const items=[...DB[sec]];
  const idx=items.findIndex(it=>it.id===id),j=idx+dir;
  if(idx<0||j<0||j>=items.length)return;
  [items[idx],items[j]]=[items[j],items[idx]];
  const results=await Promise.all(items.map((it,i)=>sb.from(SECTIONS[sec].table).update({sort_order:i}).eq("id",it.id)));
  const failed=results.find(r=>r.error);
  if(failed)return toast(saveErrorMessage(failed.error));
  await loadContent();
  renderAdminShell();
}
/* Club Feed deletes go to the recycle bin (migration 025) for 7 days. Until that migration is
   run the RPC is missing, and the old permanent delete is used, behind a warning. */
const BIN_DAYS=7;
const binDaysLeft=it=>Math.max(0,BIN_DAYS-Math.floor((Date.now()-Date.parse(it.deletedAt))/86400000));
async function binItem(id){
  const {error}=await sb.rpc("bin_feed_item",{item_id:id});
  if(error&&/function|schema cache/i.test(error.message||"")){
    const it=DB.feed.find(x=>x.id===id);
    if(!confirm(`Delete "${it?it.title:"this item"}" permanently? The recycle bin isn't set up yet, so it can't be rescued afterwards.`))return;
    const {error:delError}=await sb.from("feed").delete().eq("id",id);
    if(delError)return toast(saveErrorMessage(delError));
    await loadContent();renderAdminShell();
    return toast("Deleted and unpublished");
  }
  if(error)return toast(error.code==="42501"?error.message:saveErrorMessage(error));
  await loadContent();
  renderAdminShell();
  toast(`Moved to the recycle bin — it can be restored for ${BIN_DAYS} days`);
}
async function restoreItem(id){
  const {error}=await sb.rpc("restore_feed_item",{item_id:id});
  if(error)return toast(error.code==="42501"?error.message:saveErrorMessage(error));
  await loadContent();
  renderAdminShell();
  toast(isWebmaster()?"Restored":"Restored — it goes live again once another member approves it");
}
async function purgeItem(id){
  const it=DB.bin.find(x=>x.id===id);
  if(!it)return;
  if(!confirm(`Are you sure you want to delete "${it.title}" permanently?\n\nIt can't be rescued after you press OK.`))return;
  const {data:gone,error}=await sb.from("feed").delete().eq("id",id).select("id");
  if(error)return toast(saveErrorMessage(error));
  if(!gone.length)return toast("Only a webmaster can delete permanently");
  await loadContent();
  renderAdminShell();
  toast("Deleted permanently");
}
/* The Club Feed's Templates group (migration 039): folded away under the list, like Past items.
   Returns what goes inside #tplHolder, so it can be redrawn without closing a post being written. */
function templatesHtml(){
  const types=session.role.feedTypes.filter(t=>TEMPLATE_TYPES.includes(t));
  if(!types.length)return "";
  const list=myTemplates();
  const head=`<h3 class="admin-group templates"><span aria-hidden="true">📋</span>Templates<span class="admin-group-n">${list.length}</span></h3>`;
  const inner=!feedTemplates
    ?`<div class="admin-note">Templates need a one-off database update first: the webmaster needs to run <code>supabase/migrations/039_feed_templates.sql</code> in the Supabase SQL Editor.</div>`
    :`<p class="admin-group-note">Ready-written posts for things that come up again and again, like a pool closure. <strong>Use</strong> one to start a new post with it already filled in — add the date, change anything in [square brackets], and publish as usual. Templates are never on the site. To make one from a post you're writing, press <strong>Save as template</strong> under it.</p>
      ${list.map(t=>`<div class="item-block" data-tpl-block="${t.id}">
        <div class="item-row"><div><div class="t">${esc(t.name)}</div>
          <div class="s">${esc(FEED_TYPE_META[t.type].label)}${t.updatedBy?` · last saved by ${esc(t.updatedBy)}`:""}${t.updatedAt?` on ${esc(fmtDate(isoDay(new Date(t.updatedAt))))}`:""}</div></div>
        <div class="acts"><button class="btn small" data-tpl-use="${t.id}">Use</button>
          <button class="btn small ghost" data-tpl-edit="${t.id}">Edit</button>
          <button class="btn small dangerous" data-tpl-del="${t.id}">Delete</button></div></div>
        <div class="edit-slot" id="tplSlot-${t.id}"></div></div>`).join("")||`<p class="admin-group-empty">No templates yet.</p>`}
      <div style="margin-top:12px"><button type="button" class="btn small ghost" data-tpl-new>+ New template</button></div>
      <div class="edit-slot" id="tplNewSlot"></div>`;
  return `<details class="admin-past" id="tplItems"${tplOpen?" open":""}>
    <summary>${head}<span class="admin-past-hint">${tplOpen?"Hide":"Show"}</span></summary>${inner}</details>`;
}
function redrawTemplates(){const h=$("#tplHolder");if(h)h.innerHTML=templatesHtml();}
function useTemplate(tid){
  const t=(feedTemplates||[]).find(x=>x.id===tid);
  if(!t)return;
  document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
  editingId=null;
  showForm("feed",null,t.type,{use:t});
}
function editTemplate(t){
  document.querySelectorAll(".edit-slot").forEach(s=>s.innerHTML="");
  $("#formSlot").innerHTML="";
  editingId=null;
  showForm("feed",null,t.type,{edit:t});
}
async function deleteTemplate(tid){
  const t=(feedTemplates||[]).find(x=>x.id===tid);
  if(!t||!confirm(`Delete the "${t.name}" template? Posts already made from it aren't affected. This can't be undone.`))return;
  const {error}=await sb.from("feed_templates").delete().eq("id",tid);
  if(error)return toast(saveErrorMessage(error));
  await loadTemplates();
  redrawTemplates();
  toast("Template deleted");
}
function recycleBinHtml(){
  const bin=[...(DB.bin||[])].sort((a,b)=>b.deletedAt.localeCompare(a.deletedAt));
  if(!bin.length)return "";
  return `<details class="ig-setup" style="margin-top:28px"><summary>Recycle bin (${bin.length})</summary>
    <p class="hint" style="margin:10px 0">Deleted items stay here for ${BIN_DAYS} days, off the public site, and are then removed for good.${isWebmaster()?"":" Only a webmaster can delete permanently."}</p>
    ${bin.map(it=>{const n=binDaysLeft(it);
      return `<div class="item-row"><div><div class="t">${esc(it.title)}</div>
        <div class="s">${esc(FEED_TYPE_META[it.type]?FEED_TYPE_META[it.type].short:"")} · deleted ${esc(fmtDate(isoDay(new Date(it.deletedAt))))}${it.deletedBy?` by ${esc(it.deletedBy)}`:""} · ${n===0?"removed today":n===1?"1 day left":`${n} days left`}</div></div>
        <div class="acts"><button class="btn small ghost" data-restore="${it.id}">Restore</button>
        ${isWebmaster()?`<button class="btn small dangerous" data-purge="${it.id}">Delete permanently</button>`:""}</div></div>`;}).join("")}
  </details>`;
}
async function deleteItem(sec,id){
  if(sec==="feed")return binItem(id);
  if(sec==="guides"){
    const g=DB.guides.find(x=>x.id===id);
    if(g&&!confirm(`Delete the whole "${g.title}" guide? Its tab disappears from the Member Guides page straight away, and this can't be undone.`))return;
  }
  const {error}=await sb.from(SECTIONS[sec].table).delete().eq("id",id);
  if(error)return toast(saveErrorMessage(error));
  await loadContent();
  renderAdminShell();
  toast("Deleted and unpublished");
}
/* Policy refusals come back as permission errors; say what that means in club terms. */
function saveErrorMessage(error){
  const permission=error.code==="42501"||/row-level security|permission/i.test(error.message||"");
  return permission?"Your account isn't allowed to change that. Ask the webmaster if this looks wrong.":`Couldn't save: ${error.message}`;
}

function showFeedTypeChooser(){
  const role=session.role;
  $("#formSlot").innerHTML=`<div class="card" style="margin-top:10px">
    <div class="form-title">What are you adding?</div>
    <div class="role-pick" id="feedTypePick" style="margin-top:12px">
      ${role.feedTypes.map(t=>`<button data-type="${t}"><span>${FEED_TYPE_META[t].label}</span><span aria-hidden="true">→</span></button>`).join("")}
    </div>
    ${myTemplates().length?`<div class="form-title" style="margin-top:22px">Or start from a template</div>
    <div class="role-pick" style="margin-top:12px">
      ${myTemplates().map(t=>`<button type="button" data-tpl-use="${t.id}"><span>📋 ${esc(t.name)} <span style="color:var(--muted);font-weight:500">· ${esc(FEED_TYPE_META[t.type].short)}</span></span><span aria-hidden="true">→</span></button>`).join("")}
    </div>`:""}</div>`;
  $("#formSlot").scrollIntoView({behavior:"smooth",block:"start"});
  $("#feedTypePick").addEventListener("click",e=>{
    const b=e.target.closest("button[data-type]");if(!b)return;
    showForm("feed",null,b.dataset.type);
  });
}

/* Squad timetable editor: squad details plus a repeatable row per weekly session. */
function sessRowHtml(s={}){
  const dayOpts=TT_DAYS.map(d=>`<option value="${d}" ${s.day===d?"selected":""}>${TT_DAY_NAMES[d]}</option>`).join("");
  return `<div class="sess-row" data-sess>
    <select data-k="day" aria-label="Day">${dayOpts}</select>
    <input type="time" data-k="start" value="${esc(s.start||"")}" aria-label="Start time" required>
    <input type="time" data-k="end" value="${esc(s.end||"")}" aria-label="End time" required>
    <span class="sess-ampm" aria-label="AM or PM">${s.start?ttPeriod(s):"–"}</span>
    <input type="text" data-k="loc" value="${esc(s.loc||"")}" list="ttLocList" placeholder="Location" aria-label="Location" required>
    <select data-k="type" aria-label="Session type"><option value="pool">Pool</option><option value="land" ${s.type==="land"?"selected":""}>Land</option></select>
    <button type="button" class="sess-del" data-sess-del aria-label="Remove session">×</button>
  </div>`;
}
function showSquadForm(id){
  const sq=id?DB.squads.find(x=>x.id===id):{name:"",lead:"",sessions:[]};
  const locs=[...new Set([...Object.values(TT_LOC),...DB.squads.flatMap(x=>(x.sessions||[]).map(s=>s.loc))].filter(Boolean))].sort();
  const formTarget=id?document.getElementById("editSlot-"+id):$("#formSlot");
  formTarget.innerHTML=`<form class="stack squad-form" id="adminForm" style="margin-top:10px">
    <div class="form-title">${id?"Edit squad":"Add new"} — Squad Timetable</div>
    <label class="f">Squad name<input type="text" name="name" value="${esc(sq.name)}" required></label>
    <label class="f">Lead squad coach<input type="text" name="lead" value="${esc(sq.lead||"")}" list="ttCoachList" placeholder="e.g. Doug C — leave blank to show TBC"></label>
    <datalist id="ttCoachList">${DB.coaches.map(c=>`<option value="${esc(c.name)}">`).join("")}</datalist>
    <datalist id="ttLocList">${locs.map(l=>`<option value="${esc(l)}">`).join("")}</datalist>
    <div>
      <div class="sess-title">Weekly sessions</div>
      <div class="sess-rows" id="sessRows">
        <div class="sess-row sess-head" aria-hidden="true"><span>Day</span><span>Start</span><span>End</span><span>AM/PM</span><span>Location</span><span>Type</span><span></span></div>
        ${[...(sq.sessions||[])].sort(ttSort).map(sessRowHtml).join("")}
      </div>
      <button type="button" class="btn small ghost" id="addSess">+ Add session</button>
      <p class="hint" style="margin-top:8px">AM/PM is set automatically from the start time. Sessions are sorted by day and time when you save.</p>
    </div>
    <div style="display:flex;gap:10px"><button class="btn" type="submit">${id?"Save & publish":"Publish"}</button>
    <button class="btn ghost" type="button" id="cancelForm">Cancel</button></div></form>`;
  formTarget.scrollIntoView({behavior:"smooth",block:"nearest"});
  const rows=$("#sessRows");
  rows.addEventListener("input",e=>{
    if(e.target.dataset.k!=="start")return;
    const v=e.target.value;
    e.target.closest("[data-sess]").querySelector(".sess-ampm").textContent=v?ttPeriod({start:v}):"–";
  });
  rows.addEventListener("click",e=>{const b=e.target.closest("[data-sess-del]");if(b)b.closest("[data-sess]").remove();});
  $("#addSess").addEventListener("click",()=>{
    const last=[...rows.querySelectorAll("[data-sess]")].pop();
    const prev=last?{day:last.querySelector('[data-k="day"]').value,loc:last.querySelector('[data-k="loc"]').value}:{};
    rows.insertAdjacentHTML("beforeend",sessRowHtml(prev));
    rows.lastElementChild.querySelector('[data-k="start"]').focus();
  });
  $("#cancelForm").addEventListener("click",()=>{formTarget.innerHTML="";editingId=null;});
  $("#adminForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const rowEls=[...rows.querySelectorAll("[data-sess]")];
    const sessions=rowEls.map(r=>{const o={};r.querySelectorAll("[data-k]").forEach(i=>o[i.dataset.k]=i.value.trim());return o;});
    const bad=sessions.findIndex(s=>s.end<=s.start);
    if(bad>-1){toast("Each session's end time must be after its start time");rowEls[bad].querySelector('[data-k="end"]').focus();return;}
    const f=new FormData(e.target);
    const submit=e.target.querySelector('button[type="submit"]');
    submit.disabled=true;
    await publishItem("squads",id,{name:f.get("name").trim(),lead:f.get("lead").trim(),sessions:sessions.sort(ttSort)});
    submit.disabled=false;
  });
}

/* Squads > Squad details: the words on the Squads tab of the Coaches & Squads page -- the intro,
   each squad's age guide, level and who-it's-for text, and the note under the diagram. The squads
   themselves (and their colours and places in the diagram) are fixed in PATHWAY (pathway.js);
   anything not saved here yet shows the wording written there. One Save publishes the lot. */
const squadsTabsHtml=()=>`<div class="tt-views" role="tablist" aria-label="Squads">
    ${[["timetables","Squad timetables"],["details","Squad details"]].map(([k,l])=>
      `<button type="button" role="tab" data-sqtab="${k}" class="${squadsTab===k?"active":""}" aria-selected="${squadsTab===k}">${l}</button>`).join("")}
  </div>`;
function squadsTabClick(e){
  const b=e.target.closest("[data-sqtab]");
  if(!b)return false;
  if(b.dataset.sqtab!==squadsTab){squadsTab=b.dataset.sqtab;editingId=null;renderAdminShell();}
  return true;
}
function showSquadDetailsSection(){
  const main=$("#adminMain"),name=SECTION_META.squads.name;
  if(!DB.squadDetails){
    main.innerHTML=`<h2>${name}</h2>${squadsTabsHtml()}
      <div class="admin-note">Squad details haven't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/028_squad_details.sql</code> in the Supabase SQL Editor. Until then the Coaches &amp; Squads page keeps its current wording.</div>`;
    main.addEventListener("click",squadsTabClick);
    return;
  }
  const squadHtml=p=>{const t=pwText(p),b=PW_BRANCHES[p.branch],k=esc(p.name);
    return `<fieldset class="sqd-squad" data-sqd="${k}" style="--c:${p.fill||b.color}">
      <legend>${k} <span>${esc(b.label)}</span></legend>
      <div class="sqd-row">
        <label class="f">Age guide<input type="text" data-k="age" value="${esc(t.ageLabel)}" required placeholder="e.g. 12–14"></label>
        <label class="f">Level<input type="text" data-k="level" value="${esc(t.level||"")}" placeholder="e.g. Working towards county times"></label>
      </div>
      <label class="f">Who it's for<textarea data-k="blurb" rows="3" required>${esc(t.blurb)}</textarea></label>
      <label class="f checkbox-f"><input type="checkbox" data-k="competitive"${t.competitive?" checked":""}> Highly competitive · minimum attendance</label>
    </fieldset>`;};
  const groups=["academy","jp",...PW_LANES,"masters"];
  main.innerHTML=`<h2>${name}</h2>${squadsTabsHtml()}
    <div class="admin-note">The words on the Squads tab of the <a href="coaches#squads" target="_blank" rel="noopener">Coaches &amp; Squads</a> page. Each squad's coaches and weekly training come in by themselves from the coach profiles and squad timetables, so only the wording is here. Changes publish straight to the public page when you save.</div>
    <form class="stack" id="squadDetailsForm" style="margin-top:10px">
      <label class="f">Introduction (above the squads diagram)<textarea name="intro" rows="4" required>${esc(pwIntro())}</textarea></label>
      ${groups.map(g=>`<h3 class="admin-sub">${esc(PW_BRANCHES[g].label)}</h3>${pwIn(g).map(squadHtml).join("")}`).join("")}
      <label class="f">Note (under the squads diagram)<textarea name="note" rows="3" required>${esc(pwNote())}</textarea></label>
      <p class="hint" style="margin-top:-8px">The note's first sentence shows in bold.</p>
      <div class="sqd-save"><button class="btn" type="submit">Save &amp; publish</button></div>
    </form>`;
  main.addEventListener("click",squadsTabClick);
  $("#squadDetailsForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const f=e.target,val=(el,k)=>el.querySelector(`[data-k="${k}"]`);
    const rows=[...f.querySelectorAll("[data-sqd]")].map(el=>({key:el.dataset.sqd,age:val(el,"age").value.trim(),
      level:val(el,"level").value.trim(),blurb:val(el,"blurb").value.trim(),competitive:val(el,"competitive").checked}));
    rows.push({key:"_intro",blurb:f.intro.value.trim()},{key:"_note",blurb:f.note.value.trim()});
    const btn=f.querySelector('button[type="submit"]');
    btn.disabled=true;
    const {error}=await sb.from("squad_details").upsert(rows.map(squadDetailToRow));
    if(error){btn.disabled=false;return toast(saveErrorMessage(error));}
    await loadContent();
    renderAdminShell();
    toast("Saved — live on the Coaches & Squads page");
  });
}

/* Meet documents & links editor: one row per link, in the order they show on the card. */
function docLinkRowHtml(l={},attach){
  /* An article's attachments are just a name and a file: no link text or highlight colour. */
  if(attach)return `<div class="doclink-row attach" data-doclink>
    <input type="text" data-k="label" value="${esc(l.label||"")}" placeholder="Name, e.g. Summer Camp brochure" aria-label="Name">
    <span class="doclink-url"><input type="text" data-k="url" value="${esc(l.url||"")}" placeholder="Upload the PDF →, or paste a link" aria-label="File link (URL)" inputmode="url"><label class="doclink-pdf" title="Upload a PDF for this line (replaces the link)">PDF<input type="file" accept="application/pdf,.pdf" data-doclink-pdf style="display:none"></label></span>
    <span class="doclink-move"><button type="button" data-doclink-up aria-label="Move up">↑</button><button type="button" data-doclink-down aria-label="Move down">↓</button></span>
    <button type="button" class="sess-del" data-doclink-del aria-label="Remove attachment">×</button>
  </div>`;
  const hlOpts=LINK_HIGHLIGHTS.map(([k,name])=>`<option value="${k}" ${(l.hl||"")===k?"selected":""}>${name}</option>`).join("");
  return `<div class="doclink-row${l.hl?" hl-"+esc(l.hl):""}" data-doclink>
    <input type="text" data-k="label" value="${esc(l.label||"")}" placeholder="Name, e.g. Meet conditions & details" aria-label="Name">
    <input type="text" data-k="text" value="${esc(l.text||"")}" placeholder="Link text, e.g. View conditions" aria-label="Link text">
    <span class="doclink-url"><input type="text" data-k="url" value="${esc(l.url||"")}" placeholder="Link (https://…), or upload →" aria-label="Link (URL)" inputmode="url"><label class="doclink-pdf" title="Upload a PDF for this line (replaces the link)">PDF<input type="file" accept="application/pdf,.pdf" data-doclink-pdf style="display:none"></label></span>
    <select data-k="hl" aria-label="Highlight colour">${hlOpts}</select>
    <span class="doclink-move"><button type="button" data-doclink-up aria-label="Move up">↑</button><button type="button" data-doclink-down aria-label="Move down">↓</button></span>
    <button type="button" class="sess-del" data-doclink-del aria-label="Remove link">×</button>
  </div>`;
}
/* What someone types into the editor's link box: an email address becomes a mailto: link and
   "www.…" a web address; anything else (a page here like "timetables", "#gala-entry") is kept. */
function rteLinkTarget(s){
  s=String(s||"").trim();
  if(/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(s))return "mailto:"+s;
  if(/^www\./i.test(s))return "https://"+s;
  return s;
}
/* A gala's dates as said in a sentence: "28 Nov 2026", "28–29 Nov 2026", "30 Nov – 1 Dec 2026". */
function meetDatesText(start,end){
  if(!start)return "";
  if(!end||end<=start)return fmtDate(start);
  const s=fmtDate(start).split(" "),e=fmtDate(end),[,em,ey]=e.split(" ");
  return s[2]!==ey?`${s.join(" ")} – ${e}`:s[1]!==em?`${s[0]} ${s[1]} – ${e}`:`${s[0]}–${e}`;
}
/* A gala's news article, drafted from what's on the gala form so far (g = its form values), e.g.
   "Entries are now open for X at Basildon Sporting Village on 28–29 Nov 2026. Entries close on 21 Nov 2026." */
function meetArticleDraft(g){
  const t=(g.title||"").trim()||"the gala",venue=(g.venue||"").trim();
  const where=(venue?` at ${venue}`:"")+(g.start?` on ${meetDatesText(g.start,g.end)}`:"");
  const last=g.end||g.start,past=!!last&&last<isoToday();
  const open=[g.entryUrl,g.entryPackUrl].some(u=>(u||"").trim())&&g.status!=="closed"&&!past;
  const T=t[0].toUpperCase()+t.slice(1);
  const blurb=open
    ?`Entries are now open for ${t}${where}.${g.closing?` Entries close on ${fmtDate(g.closing)}.`:""}`
    :where?`${T} ${past?"took":"takes"} place${where}.`:`${T}.`;
  const notes=(g.notes||"").trim();
  return {title:open?`Entries open: ${t}`:t,blurb,body:blurb+(notes?"\n\n"+notes:"")};
}
/* The write-up box is plain text: a blank line starts a paragraph, a single one is a line break. */
const meetArticleHtml=text=>String(text||"").split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean)
  .map(p=>`<p>${esc(p).replace(/\n/g,"<br>")}</p>`).join("");
const tagPickHtml=(t,on)=>`<label class="checkbox-f squad-pick"><input type="checkbox" data-tagpick value="${esc(t.ref)}" ${on?"checked":""}> ${esc(t.name)}</label>`;
/* tpl (feed only, migration 039): {use:template} starts a new post filled in from a template;
   {edit:template} edits the template itself (a new one has no id) -- the same form, less the
   dates, plus a name, saved to feed_templates instead of the feed. */
function showForm(sec,id,forcedType,tpl){
  editingId=id;
  if(sec==="squads")return showSquadForm(id);
  const isFeed=sec==="feed";
  const tplEdit=tpl?.edit||null,tplUse=tpl?.use||null;
  let it=id?(isFeed?DB.feed.find(x=>x.id===id):DB[sec].find(x=>x.id===id))
    :(isFeed?{...structuredClone((tplEdit||tplUse)?.data||{}),type:forcedType}:{});
  const type=isFeed?(it.type||forcedType):null;
  /* A training change from before the details editor kept its details as plain text ("note"):
     bring them into the details box, line breaks intact, ready to tidy into headings and bullets.
     Saving then keeps them there (note isn't on the form any more, so it's cleared). */
  if(isFeed&&type==="training"&&it.note&&!it.body)it={...it,body:plainTextHtml(it.note)};
  const schemaKey=isFeed?type:sec;
  const guideDoc=SCHEMAS[schemaKey].some(f=>f.variant==="guide");
  if(sec==="coaches"&&it.squads)it.squadsRaw=it.squads.join(", ");
  if(sec==="committee"){it.skillsRaw=(it.skills||[]).join("\n");it.dutiesRaw=(it.duties||[]).join("\n");}
  /* Coach and committee photos are drawn as plain square headshots, not through the framing
     helpers, so framing is only offered where it actually takes effect. */
  const canFrame=isFeed||sec==="newsDefaults";
  /* a template has no dates: they're filled in each time it's used */
  const fields=SCHEMAS[schemaKey].filter(f=>!(tplEdit&&(f.k==="start"||f.k==="end"))).map(f=>{
    const val=esc(it[f.k]??"");
    if(f.type==="textarea")return `<label class="f">${f.label}<textarea name="${f.k}" rows="3" ${f.req?"required":""}>${val}</textarea></label>`;
    if(f.type==="checkbox"){
      /* most tick boxes start ticked (Show on the website); one with dflt:false starts unticked */
      const on=f.dflt===false?it[f.k]===true:it[f.k]!==false;
      const notYet=f.late==="masters"?!feedMastersColReady:f.late==="closure"?!feedClosureColsReady:false;
      return `<label class="f checkbox-f"><input type="checkbox" name="${f.k}" ${on?"checked":""}${notYet?" disabled":""}> ${f.label}</label>
        ${notYet?`<p class="hint" style="margin:-6px 0 0;color:var(--warn)">Needs a one-off database update (migration ${f.late==="closure"?"040":"036"}) before it can be saved. Everything else on this form saves as normal.</p>`:""}`;
    }
    if(f.type==="tagpicks"){
      /* Squads (from Squad Timetables) and the club's own tags (News Tags). Stored as references,
         so a tag or squad deleted since is simply no longer offered. */
      const picked=it[f.k]||[];
      const all=newsTagList();
      const canAdd=session.role.sections.includes("topics")||session.role.key==="poster";
      return `<div class="f">${f.label}
        ${type==="social"
          ?`<p class="hint" style="margin:0">Tick whatever this event is about or who it's for, and it also shows in Club News, with a "For Gold 1" line for squads. People following a ticked tag get it marked for them and counted as new on the Club News link. Leave everything unticked to keep it on the Club Calendar only.</p>`
          :`<p class="hint" style="margin:0">Tick whatever this story is about or who it's for. The club's tags show on the card; squads show as "For Gold 1". People following a ticked tag get the story marked for them and a count of new stories on the Club News link. Leave everything unticked for whole-club news.</p>`}
        <p class="tag-group-label">Topics</p>
        <div class="squad-picks" id="topicPicks">${all.filter(t=>!t.squad).map(t=>tagPickHtml(t,picked.includes(t.ref))).join("")||`<span class="hint">None yet.</span>`}</div>
        ${canAdd?`<div class="tag-add"><input type="text" id="newTagName" placeholder="New tag, e.g. Trips" maxlength="40" aria-label="New tag name">
          <button type="button" class="btn small ghost" id="addTagBtn">+ Add tag</button></div>`:""}
        <p class="tag-group-label">Squads</p>
        <div class="squad-picks">${all.filter(t=>t.squad).map(t=>tagPickHtml(t,picked.includes(t.ref))).join("")||`<span class="hint">No squads set up yet — they come from Squads › Squad timetables.</span>`}</div>
      </div>`;
    }
    if(f.type==="select"){
      const opts=f.opts.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${it[f.k]===v?"selected":""}>${esc(l)}</option>`;}).join("");
      return `<label class="f">${f.label}<select name="${f.k}">${opts}</select></label>`;
    }
    if(f.type==="imagepicker"){
      const current=it[f.k]||"";
      const r=resolveNewsImage(current);
      const showSwatches=f.swatches!==false;
      const swatches=showSwatches?DB.newsDefaults.map(d=>{
        const swBg=d.img?`url('${esc(d.img)}') center/cover no-repeat`:d.bg;
        return `<button type="button" class="img-swatch${current===("default:"+d.key)?" selected":""}" data-default="${d.key}" style="background:${swBg}" title="${esc(d.label)}" aria-label="${esc(d.label)}">${d.img?"":d.icon}</button>`;
      }).join(""):"";
      return `<div class="f">${f.label}
        <div class="img-picker">
          <div class="img-preview${r?" "+r.cls:" empty"}" id="imgPreview" style="${r?r.style:""}">${r&&r.icon?`<span class="news-thumb-icon">${r.icon}</span>`:""}</div>
          ${showSwatches?`<div class="img-swatches">${swatches}</div>`:""}
          <div class="img-add-row">
            <label class="img-upload-btn">Upload your own photo<input type="file" accept="image/*" id="imgUploadInput" style="display:none"></label>
            <button type="button" class="img-upload-btn" id="imgLibraryBtn">Choose from library</button>
          </div>
          <button type="button" class="img-clear-btn" id="imgClearBtn">No picture</button>
        </div>
        <p class="hint" id="imgFromGallery" hidden style="margin:0">Using the first photo from the gallery below.</p>
        ${canFrame?`<button type="button" class="btn small ghost img-frame-btn" id="imgFrameBtn"${isUploadedPhoto(current)?"":" hidden"}>Adjust framing</button>`:""}
        <input type="hidden" name="${f.k}" id="imgHiddenInput" value="${val}">
      </div>`;
    }
    if(f.type==="heropics"){
      return `<div class="f">${f.label}
        <p class="hint" style="margin:0">Normally the homepage slideshow uses the gallery above. If you've made a version of a picture that suits the homepage better — a wide banner for the slanted computer slide, say, or a squarer one for phones — give that screen its own pictures.</p>
        <div class="hero-sets" id="heroSets">${["hd","hp"].map(k=>`<div class="hero-set" data-set="${k}"></div>`).join("")}</div>
      </div>`;
    }
    if(f.type==="gallery"){
      return `<div class="f">${f.label}
        <div class="gallery-picker">
          <div class="gallery-thumbs" id="galleryThumbs"></div>
          <div class="img-add-row">
            <label class="img-upload-btn">Add photos<input type="file" accept="image/*" multiple id="galleryAddInput" style="display:none"></label>
            <button type="button" class="img-upload-btn" id="galleryLibraryBtn">Choose from library</button>
          </div>
          <p class="hint" style="margin-top:2px">Photos are compressed automatically. The first photo doubles as the card thumbnail. Tap <b>Frame</b> to choose what stays in view when a page crops it; × removes one.</p>
        </div>
      </div>`;
    }
    if(f.type==="homefeature"){
      /* V2 homepage: how this gala is featured on the day, and which days are actually racing days
         (ticked in renderRaceDayPicks below, from the start and end dates). Both need migration 021. */
      const ready=feedLateColsReady;
      const opts=[["","Automatic — feature it while it's on"],["race","Feature it as Race Day"],["home_meet","Feature it as Home Meet"],
        ["championship","Feature it as Championships"],["off","Don't feature it on the homepage"]];
      return `<label class="f">${f.label}
        <select name="${f.k}"${ready?"":" disabled"}>${opts.map(([v,l])=>`<option value="${v}" ${(it[f.k]||"")===v?"selected":""}>${esc(l)}</option>`).join("")}</select></label>
      <div class="f">
        ${ready?"":`<p class="hint" style="margin:0;color:var(--warn)">This setting and the racing days below need a one-off database update (migration 021) before they can be saved. Everything else on this form saves as normal.</p>`}
        <p class="hint" style="margin:0">On the homepage, a gala that's on today gets a panel at the top with its venue, the live results and live stream buttons (while it's on), and one “Gala details” button to its card on Open Meets. Its notes aren't shown there. Automatic picks the style for you.</p>
        <p class="tag-group-label">Racing days</p>
        <div class="squad-picks" id="raceDayPicks" role="group" aria-label="Racing days"></div>
        <p class="hint" style="margin:0">Only needed when the dates above include days with no racing, like a championship over three weekends. Tick the racing days and the homepage panel and live results button show only on those days. Leave them all unticked if every day is a racing day.</p>
      </div>`;
    }
    if(f.type==="meetarticle"){
      /* One news article per gala (migration 029): it's the gala's post in Club News and on the
         homepage slideshow. Once posted it's an ordinary story, edited from Club News. */
      const story=id&&DB.feed.find(x=>x.sourceMeetId===id);
      /* With an article already: the gala form can update it and bump it back to the top
         (migration 033), so news about a change isn't lost down the list. */
      if(story)return `<div class="f meet-article"><p class="tag-group-label">${f.label}</p>
        <p class="hint" style="margin:0">This gala's article is <b>${esc(story.title)}</b> (${slidePostedLabel(story)}${isPending(story)?", waiting for approval":""}). It ends with a box showing this gala's details as they are now, linking to its card on Open Meets, and the card links back to it.</p>
        <label class="checkbox-f"><input type="checkbox" id="meetArticleUpd"> Update the article and move it back to the top of Club News and the homepage slideshow</label>
        <div class="stack" id="meetArticleFields" hidden>
          <label class="f">Headline<input type="text" id="meetArticleTitle" value="${esc(story.title)}"></label>
          <label class="f">Summary (shown in the news list and on the homepage)<textarea id="meetArticleBlurb" rows="2">${esc(story.blurb||"")}</textarea></label>
          <label class="f">What's changed (optional — added at the top of the article as "Update, ${fmtDate(isoToday())}: …")<textarea id="meetArticleNote" rows="3" placeholder="e.g. The warm-up times and programme are now out — see the meet documents."></textarea></label>
          <button type="button" class="btn small ghost" id="meetArticleRedraft" style="justify-self:start">Redraft the headline and summary from the gala</button>
          <p class="hint" style="margin:0">The rest of the article stays as it is.</p>
        </div>
        ${session.role.feedTypes.includes("news")?`<button type="button" class="btn small ghost" data-open-story="${story.id}" style="justify-self:start">Fix the story's own wording or photos instead</button>`:""}</div>`;
      /* Stories in Club News not yet tied to a gala, newest first, for "link an article". */
      const loose=DB.feed.filter(x=>x.type==="news"&&!x.sourceMeetId&&!isDraft(x)).sort((a,b)=>(b.bumpedAt||b.createdAt||"")<(a.bumpedAt||a.createdAt||"")?-1:1).slice(0,40);
      return `<div class="f meet-article"><p class="tag-group-label">${f.label}</p>
        <label class="checkbox-f"><input type="checkbox" id="meetArticleOn"> Also post a news article about this gala</label>
        <p class="hint" style="margin:0">The article is what goes in Club News and on the homepage slideshow — the gala doesn't get a slide of its own.</p>
        <div class="stack" id="meetArticleFields" hidden>
          <label class="f">Headline<input type="text" id="meetArticleTitle"></label>
          <label class="f">Summary (shown in the news list and on the homepage)<textarea id="meetArticleBlurb" rows="2"></textarea></label>
          <label class="f">Write-up (a blank line starts a new paragraph)<textarea id="meetArticleBody" rows="5"></textarea></label>
          <p class="hint" style="margin:0">Filled in from the gala above, and kept up to date as you change it until you edit these boxes yourself. The article ends with a box showing this gala's details, linking to its card on Open Meets — so there's no need to paste links in.</p>
        </div>
        ${loose.length?`<label class="f">Or, if it's already written in Club News, link that article to this gala
          <select id="meetArticleLink"><option value="">— No, not linked —</option>${loose.map(x=>`<option value="${x.id}">${esc(x.title)} (${slidePostedLabel(x)})</option>`).join("")}</select></label>`:""}
      </div>`;
    }
    if(f.type==="links"&&f.variant==="attach"){
      return `<div class="f">${f.label}
        <div class="doclink-rows" id="docLinkRows" data-attach>${(it[f.k]||[]).map(l=>docLinkRowHtml(l,true)).join("")}</div>
        <div class="img-add-row"><label class="img-upload-btn" id="addDocPdfBtn">+ Upload PDFs<input type="file" accept="application/pdf,.pdf" multiple id="addDocPdf" style="display:none"></label>
          <button type="button" class="btn small ghost" id="addDocLink">+ Add a link instead</button></div>
        <p class="hint" style="margin:0">Each one shows as a download button under the article, in this order, with the name you give it (filled in from the file name — change it if you like). A line's <b>PDF</b> button swaps in a new version of its file. Uploads are kept on this site (PDFs up to 25 MB).</p>
      </div>`;
    }
    if(f.type==="links"){
      return `<div class="f">${f.label}
        <div class="doclink-rows" id="docLinkRows">${(it[f.k]||[]).map(l=>docLinkRowHtml(l,false)).join("")}</div>
        <div class="img-add-row"><button type="button" class="btn small ghost" id="addDocLink">+ Add link</button>
          <label class="img-upload-btn" id="addDocPdfBtn">+ Upload PDFs<input type="file" accept="application/pdf,.pdf" multiple id="addDocPdf" style="display:none"></label></div>
        <p class="hint" style="margin:0">Shown in the card's "Meet documents &amp; links" panel, in this order, as <b>Name: link text</b> — e.g. conditions, entry file, results file, warm-up times. Link text is optional. Pick a highlight colour to make a line stand out. <b>Upload PDFs</b> adds a line for each file (named after it — change the name if you like); a line's <b>PDF</b> button swaps in a new version of its file. Uploads are kept on this site, so they don't need hosting anywhere else.</p>
      </div>`;
    }
    if(f.type==="richtext"&&f.variant==="guide"){
      /* A new guide starts from the shape every guide has, so there's something to type over. */
      const body=it[f.k]||`<p>A sentence or two on who this guide is for and what it covers.</p><h3>First heading</h3><ul><li>A point under that heading</li><li>Another point</li></ul>`;
      return `<div class="f">${f.label}
        <div class="rte-toolbar" id="rteToolbar">
          <button type="button" data-cmd="formatBlock" data-val="&lt;h3&gt;" title="Make this line a section heading">Heading</button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;p&gt;" title="Make this line plain text">Plain text</button>
          <button type="button" data-cmd="insertUnorderedList" title="Turn bullet points on or off">• Bullets</button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;blockquote&gt;" title="Put this line in an orange highlight box">Highlight box</button>
          <button type="button" data-cmd="bold" title="Bold"><b>B</b></button>
          <button type="button" data-cmd="createLink" title="Select some text first, then link it">🔗 Link</button>
          <button type="button" data-cmd="unlink" title="Take the link off the selected text">Remove link</button>
        </div>
        <div class="rte-editor guide-doc" id="rteEditor" contenteditable="true">${sanitizeGuideHtml(body)}</div>
        <p class="hint" style="margin-top:6px">This box shows the guide exactly as it will look. Click into a line and use the buttons: <b>Heading</b> starts a new section, <b>• Bullets</b> makes points under it, <b>Highlight box</b> makes an orange call-out (<b>Plain text</b> turns it back). To add a link, select the words first, then <b>🔗 Link</b> — you can give a web address, an email address, or a page on this site such as <code>timetables</code>, or <code>#gala-entry</code> for another guide.</p>
      </div>`;
    }
    if(f.type==="richtext"){
      return `<div class="f">${f.label}
        <div class="rte-toolbar" id="rteToolbar">
          <button type="button" data-cmd="bold" title="Bold"><b>B</b></button>
          <button type="button" data-cmd="italic" title="Italic"><i>I</i></button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;h3&gt;" title="Subheading">H3</button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;p&gt;" title="Paragraph">¶</button>
          <button type="button" data-cmd="insertUnorderedList" title="Bullet list">•⁠—</button>
          <button type="button" data-cmd="insertOrderedList" title="Numbered list">1.—</button>
          <button type="button" data-cmd="createLink" title="Insert link">🔗</button>
          <label class="rte-img-btn" title="Insert photo">🖼️ Photo<input type="file" accept="image/*" id="rteImgInput" style="display:none"></label>
          <button type="button" data-rte-library title="Insert a photo that's already been uploaded">🗂️ Library</button>
        </div>
        <div class="rte-editor article-body" id="rteEditor" contenteditable="true">${sanitizeArticleHtml(it[f.k])}</div>
        <p class="hint" style="margin-top:6px">This box shows exactly how the article text will look on the page.</p>
      </div>`;
    }
    if(f.late==="pack"&&!feedPackColReady)return `<label class="f">${f.label}<input type="text" name="${f.k}" value="${val}" disabled>
      <span class="hint" style="color:var(--warn)">Needs a one-off database update (migration 034) before it can be saved. Everything else on this form saves as normal.</span></label>`;
    if(f.type==="pdfurl")return `<div style="display:grid;gap:8px"><label class="f">${f.label}<input type="text" name="${f.k}" value="${val}"></label>
      <div class="img-add-row"><label class="img-upload-btn">${f.btn||"Upload results PDF"}<input type="file" accept="application/pdf,.pdf" data-pdf-for="${f.k}" data-pdf-folder="${f.folder||"results"}" style="display:none"></label>
        <a class="img-clear-btn" data-pdf-view="${f.k}" href="${val}" target="_blank" rel="noopener" ${val?"":"hidden"}>Open current file</a></div></div>`;
    /* a field whose column comes from a migration that may not have been run yet */
    if(f.late==="closure"&&!feedClosureColsReady)return `<label class="f">${f.label}<input type="${f.type}" name="${f.k}" value="${val}" disabled>
      <span class="hint" style="color:var(--warn)">Needs a one-off database update (migration 040) before it can be saved. Everything else on this form saves as normal.</span></label>`;
    if(f.late==="stream"&&!feedStreamColReady)return `<label class="f">${f.label}<input type="text" name="${f.k}" value="${val}" disabled>
      <span class="hint" style="color:var(--warn)">Needs a one-off database update (migration 023) before it can be saved. Everything else on this form saves as normal.</span></label>`;
    return `<label class="f">${f.label}<input type="${f.type}" name="${f.k}" value="${val}" ${f.req?"required":""}></label>`;
  }).join("");
  const titleLabel=isFeed?FEED_TYPE_META[type].label:SECTION_META[sec].name;
  const canPreview=isFeed&&(type==="news"||type==="social"||type==="training");
  /* Drafts (migration 038): a new post, or one that's still a draft. A live post can't go back to
     being a draft -- Delete takes it down. */
  const draftable=isFeed&&feedDraftsReady&&!tplEdit&&(!id||isDraft(it));
  /* "Save as template" on any post (not a gala) once migration 039 has run */
  const templatable=isFeed&&!tplEdit&&!!feedTemplates&&TEMPLATE_TYPES.includes(type);
  const formTarget=tplEdit?(tplEdit.id?document.getElementById("tplSlot-"+tplEdit.id):$("#tplNewSlot"))
    :id?document.getElementById("editSlot-"+id):$("#formSlot");
  const formTitle=tplEdit?`${tplEdit.id?"Edit template":"New template"} — ${titleLabel}`
    :tplUse?`Add new — ${titleLabel} <span style="color:var(--muted);font-weight:600">· from the “${esc(tplUse.name)}” template</span>`
    :`${id?"Edit item":"Add new"} — ${titleLabel}`;
  /* A gala's story (sourceMeetId): what's true about the gala -- entries, dates, notes, documents --
     lives on the gala and shows everywhere by itself (the box under the story, Open Meets, Today at
     BPSC). Editing the story changes none of that, so say so before anyone tries, and offer the way
     there. News about a change goes on as an update from the gala form (migration 033). */
  const storyGala=isFeed&&id&&type==="news"?articleMeet(it):null;
  const canEditGala=!!storyGala&&session.role.feedTypes.includes(storyGala.type);
  const galaNote=storyGala?`<div class="admin-note gala-story-note">
      <p><strong>🏊 This is the news story for the gala “${esc(storyGala.title)}”.</strong></p>
      <p>Entries open or closed, dates, venue, notes and meet documents all come from <b>the gala</b>. Change them there and they update everywhere by themselves: the gala box at the bottom of this story, the Open Meets card and “Today at BPSC” on the homepage. Changing this story doesn't touch any of them.</p>
      <p>To tell people what's changed (say, “entries have now closed”), edit the gala and tick <b>Update the article</b>. That adds a dated update to the top of this story and moves it back to the top.</p>
      <p>Only edit here to fix the story's own words or photos.</p>
      ${canEditGala?`<button type="button" class="btn small" id="editGalaInstead">Edit the gala instead</button>`
        :`<p class="hint" style="margin:0">Your account can't edit galas. Ask whoever looks after them, such as the Meets Secretary.</p>`}
    </div>`:"";
  formTarget.innerHTML=`<form class="stack" id="adminForm" style="margin-top:10px">
    <div class="form-title">${formTitle}</div>
    ${galaNote}
    ${tplEdit?`<label class="f">Template name (only seen in the members' area, e.g. Pool closed)<input type="text" name="tplName" value="${esc(tplEdit.name||"")}" maxlength="80" required></label>
      <p class="hint" style="margin:-6px 0 0">Write it the way the post usually goes. There are no dates here — they're filled in each time it's used. Put anything that changes each time in [square brackets], like [day, date] or [pool]: whoever uses it gets a reminder if any are left when they publish.</p>`:""}
    ${tplUse?`<p class="hint" style="margin:0;color:var(--text)">Fill in the date${leftoverBlanks(JSON.stringify(tplUse.data)).length?" and change anything in [square brackets]":""}, check the rest, then publish as usual. Changes here don't alter the template.</p>`:""}
    ${canPreview?`<button type="button" class="btn small ghost" id="previewBtn" style="justify-self:start">Preview as article page</button>`:""}
    ${fields}
    ${isFeed?`<input type="hidden" name="heroCard" id="heroCardInput" value="${esc(it.heroCard||"")}">`:""}
    <div class="form-actions">${tplEdit?`<button class="btn" type="submit">Save template</button>`
      :`<button class="btn" type="submit">${id&&!draftable?"Save & publish":"Publish"}</button>
    ${draftable?`<button class="btn ghost" type="submit" data-as-draft>${id?"Save draft":"Save as draft"}</button>`:""}`}
    ${templatable?`<button class="btn ghost" type="button" id="saveAsTplBtn" title="Keep a copy of this post (without its dates) to start future posts from">Save as template</button>`:""}
    <button class="btn ghost" type="button" id="cancelForm">Cancel</button></div>
    ${draftable?`<p class="hint" style="margin:0">A draft isn't on the site and doesn't go for approval — other club accounts can see it under Drafts. Publish when it's ready.</p>`:""}</form>`;
  /* a template can be saved half-written: only its name is a must */
  if(tplEdit)formTarget.querySelectorAll("#adminForm [required]").forEach(i=>{if(i.name!=="tplName")i.required=false;});
  formTarget.scrollIntoView({behavior:"smooth",block:"nearest"});
  /* Close the story and open its gala instead: redraw the list with no filter and Past opened,
     so the gala's row is there to open in. */
  $("#editGalaInstead")?.addEventListener("click",()=>openFeedEdit(storyGala.id,GALA_EDIT_TIP));
  /* and the other way: the gala form's "change the story's own wording" opens the story itself */
  formTarget.querySelector("[data-open-story]")?.addEventListener("click",e=>openFeedEdit(+e.currentTarget.dataset.openStory));
  const pickedTags=()=>[...formTarget.querySelectorAll("[data-tagpick]:checked")].map(i=>i.value);
  /* "+ Add tag" makes a new club tag on the spot and ticks it, so nobody has to leave a half-written
     story to go to News Tags first. It goes live straight away (it's only a name). */
  const addTag=async()=>{
    const input=$("#newTagName"),name=input.value.trim();
    if(!name)return input.focus();
    const clash=newsTagList().find(t=>t.name.toLowerCase()===name.toLowerCase());
    if(clash){
      const box=formTarget.querySelector(`[data-tagpick][value="${clash.ref}"]`);
      if(box)box.checked=true;
      input.value="";
      return toast(`"${clash.name}" is already a ${clash.squad?"squad":"tag"} — ticked it`);
    }
    $("#addTagBtn").disabled=true;
    const {data:row,error}=await sb.from("news_topics").insert({name}).select().single();
    $("#addTagBtn").disabled=false;
    if(error)return toast(saveErrorMessage(error));
    const t=topicFromRow(row);
    DB.topics.push(t);
    DB.topics.sort((a,b)=>a.name.localeCompare(b.name));
    const holder=$("#topicPicks");
    holder.querySelector(".hint")?.remove();
    holder.insertAdjacentHTML("beforeend",tagPickHtml({ref:"t:"+t.id,name:t.name},true));
    input.value="";
    toast(`Tag "${t.name}" added`);
  };
  $("#addTagBtn")?.addEventListener("click",addTag);
  $("#newTagName")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();addTag();}});
  /* Opens the framing editor on a set of photos (the gallery, one screen's own homepage pictures,
     or the one picture), starting at photo i, showing only the views those photos appear in. On
     a feed item it also carries the story's homepage card (its live text from this form, and
     where it sits), since that card covers part of every photo the homepage shows for the story.
     Returns the re-framed URLs, or null on cancel. */
  const frame=async(urls,i=0,views)=>{
    const cardInput=$("#heroCardInput");
    let card=null;
    if(cardInput){
      const live=Object.fromEntries(new FormData(formTarget.querySelector("#adminForm")).entries());
      card={...heroFeedContent({...live,type,topics:pickedTags()}),layout:cardInput.value};
    }
    const res=await openFramingEditor(urls,i,card,views);
    if(!res)return null;
    if(cardInput)cardInput.value=res.layout;
    return res.urls;
  };
  /* With a gallery, its first photo IS the picture (it overwrites "img" on save), so the picture
     field follows the gallery rather than offering choices that would be thrown away. */
  formTarget.querySelectorAll("[data-pdf-for]").forEach(input=>{
    const k=input.dataset.pdfFor,box=formTarget.querySelector(`[name="${k}"]`),view=formTarget.querySelector(`[data-pdf-view="${k}"]`);
    const syncView=()=>{view.href=box.value.trim();view.hidden=!box.value.trim();};
    box.addEventListener("input",syncView);
    input.addEventListener("change",async e=>{
      const file=e.target.files[0];
      if(!file)return;
      const labelText=e.target.closest(".img-upload-btn").firstChild,original=labelText.nodeValue;
      labelText.nodeValue="Uploading…";
      try{
        box.value=await uploadPdf(file,input.dataset.pdfFolder);
        syncView();
        toast("PDF uploaded — save the gala to publish it");
      }catch(err){
        toast(err.message||"Couldn't upload that PDF");
      }finally{
        labelText.nodeValue=original;
        e.target.value="";
      }
    });
  });
  const galleryField=SCHEMAS[schemaKey].find(f=>f.type==="gallery");
  let galleryPhotos=galleryField?[...(it.photos||[])]:null;
  /* A homepage screen ("hd" computer, "hp" phone) can have its own pictures instead of the
     gallery's. Switching back to "same as gallery" only sets them aside -- they come back if the
     admin changes their mind before saving. An own set left empty also falls back to the gallery. */
  const heroSetsField=SCHEMAS[schemaKey].find(f=>f.type==="heropics");
  const heroSets={hd:[...(it.heroPhotos?.hd||[])],hp:[...(it.heroPhotos?.hp||[])]};
  const heroOwn={hd:heroSets.hd.length>0,hp:heroSets.hp.length>0};
  const heroUsed=k=>heroOwn[k]&&heroSets[k].length>0;
  /* the views the gallery (or the single picture) actually shows up in */
  const galleryViews=()=>FRAME_VIEWS.map(v=>v.key).filter(k=>!heroUsed(k));
  let syncPicture=()=>{};
  let setGallery=()=>{};
  const imgHidden=$("#imgHiddenInput");
  if(imgHidden){
    const preview=$("#imgPreview");
    const setPreview=val=>{
      const r=resolveNewsImage(val);
      preview.className=`img-preview${r?" "+r.cls:" empty"}`;
      preview.style.cssText=r?r.style:"";
      preview.innerHTML=r&&r.icon?`<span class="news-thumb-icon">${r.icon}</span>`:"";
      preview.classList.toggle("empty",!r);
      if($("#imgFrameBtn"))$("#imgFrameBtn").hidden=!isUploadedPhoto(val);
    };
    syncPicture=()=>{
      const fromGallery=!!galleryPhotos?.length;
      formTarget.querySelectorAll(".img-swatches,.img-picker .img-add-row,#imgClearBtn").forEach(el=>el.hidden=fromGallery);
      $("#imgFromGallery").hidden=!fromGallery;
      if(!fromGallery)return;
      imgHidden.value=galleryPhotos[0];
      formTarget.querySelectorAll(".img-swatch").forEach(b=>b.classList.remove("selected"));
      setPreview(imgHidden.value);
    };
    $("#imgFrameBtn")?.addEventListener("click",async()=>{
      if(galleryPhotos?.length){
        const framed=await frame(galleryPhotos,0,galleryViews());
        if(framed)setGallery(framed);
        return;
      }
      const framed=await frame([imgHidden.value],0,galleryViews());
      if(framed){imgHidden.value=framed[0];setPreview(framed[0]);}
    });
    formTarget.querySelectorAll(".img-swatch").forEach(btn=>{
      btn.addEventListener("click",()=>{
        imgHidden.value="default:"+btn.dataset.default;
        formTarget.querySelectorAll(".img-swatch").forEach(b=>b.classList.toggle("selected",b===btn));
        setPreview(imgHidden.value);
      });
    });
    $("#imgUploadInput").addEventListener("change",async e=>{
      const file=e.target.files[0];
      if(!file)return;
      const label=e.target.closest(".img-upload-btn");
      const labelText=label.firstChild;
      const original=labelText.nodeValue;
      labelText.nodeValue="Uploading…";
      try{
        imgHidden.value=await uploadImage(file);
        formTarget.querySelectorAll(".img-swatch").forEach(b=>b.classList.remove("selected"));
        setPreview(imgHidden.value);
        toast("Photo uploaded");
      }catch(err){
        toast(err.message||"Couldn't upload that photo");
      }finally{
        labelText.nodeValue=original;
        e.target.value="";
      }
    });
    $("#imgLibraryBtn").addEventListener("click",async()=>{
      const urls=await pickLibraryImages({single:true});
      if(!urls)return;
      imgHidden.value=urls[0];
      formTarget.querySelectorAll(".img-swatch").forEach(b=>b.classList.remove("selected"));
      setPreview(imgHidden.value);
    });
    $("#imgClearBtn").addEventListener("click",()=>{
      imgHidden.value="";
      formTarget.querySelectorAll(".img-swatch").forEach(b=>b.classList.remove("selected"));
      setPreview("");
    });
  }
  if(galleryField){
    const renderGalleryThumbs=()=>{
      syncPicture();
      $("#galleryThumbs").innerHTML=galleryPhotos.length?galleryPhotos.map((url,i)=>
        `<div class="gallery-thumb"><img src="${esc(url)}" alt="" style="${photoImgStyle(url)}">
          <button type="button" class="gallery-thumb-del" data-photo-del="${i}" aria-label="Remove this photo">×</button>
          <button type="button" class="gallery-thumb-frame" data-photo-frame="${i}">Frame</button></div>`).join("")
        :`<p class="hint" style="margin:0">No photos yet.</p>`;
    };
    setGallery=urls=>{galleryPhotos=urls;renderGalleryThumbs();};
    renderGalleryThumbs();
    $("#galleryThumbs").addEventListener("click",async e=>{
      const del=e.target.closest("[data-photo-del]");
      if(del){galleryPhotos.splice(+del.dataset.photoDel,1);renderGalleryThumbs();return;}
      const frameBtn=e.target.closest("[data-photo-frame]");
      if(!frameBtn)return;
      const framed=await frame(galleryPhotos,+frameBtn.dataset.photoFrame,galleryViews());
      if(framed)setGallery(framed);
    });
    $("#galleryLibraryBtn").addEventListener("click",async()=>{
      const urls=await pickLibraryImages();
      if(urls){addNewPhotos(galleryPhotos,urls);renderGalleryThumbs();}
    });
    $("#galleryAddInput").addEventListener("change",async e=>{
      const files=[...e.target.files];
      if(!files.length)return;
      const label=e.target.closest("label"),original=label.firstChild.nodeValue;
      for(const file of files){
        label.firstChild.nodeValue="Uploading…";
        try{galleryPhotos.push(await uploadImage(file));renderGalleryThumbs();}
        catch(err){toast(err.message||"Couldn't upload that photo");}
      }
      label.firstChild.nodeValue=original;
      e.target.value="";
    });
  }
  if(heroSetsField){
    const SET_LABELS={hd:"On a computer — the wide, slanted slide",hp:"On a phone"};
    const renderHeroSet=k=>{
      const own=heroOwn[k],list=heroSets[k];
      formTarget.querySelector(`.hero-set[data-set="${k}"]`).innerHTML=`<div class="hero-set-head">
          <span class="hero-set-title">${SET_LABELS[k]}</span>
          <span class="frame-seg"><button type="button" data-set-mode="" class="${own?"":"on"}">Same as gallery</button><button type="button" data-set-mode="own" class="${own?"on":""}">Own pictures</button></span>
        </div>
        ${own?`<div class="gallery-thumbs">${list.length?list.map((url,i)=>
          `<div class="gallery-thumb"><img src="${esc(url)}" alt="" style="${photoImgStyle(withFraming(url,{...imgFraming(url),ad:imgFraming(url)[k]}))}">
            <button type="button" class="gallery-thumb-del" data-set-del="${i}" aria-label="Remove this photo">×</button>
            <button type="button" class="gallery-thumb-frame" data-set-frame="${i}">Frame</button></div>`).join("")
          :`<p class="hint" style="margin:0">No pictures yet — the gallery is used here until you add some.</p>`}</div>
        <div class="img-add-row">
          <label class="img-upload-btn">Add photos<input type="file" accept="image/*" multiple data-set-add style="display:none"></label>
          <button type="button" class="img-upload-btn" data-set-library>Choose from library</button>
        </div>`:""}`;
    };
    ["hd","hp"].forEach(renderHeroSet);
    $("#heroSets").addEventListener("click",async e=>{
      const box=e.target.closest(".hero-set");if(!box)return;
      const k=box.dataset.set;
      const mode=e.target.closest("[data-set-mode]");
      if(mode){heroOwn[k]=!!mode.dataset.setMode;return renderHeroSet(k);}
      if(e.target.closest("[data-set-library]")){
        const urls=await pickLibraryImages();
        if(urls){addNewPhotos(heroSets[k],urls);renderHeroSet(k);}
        return;
      }
      const del=e.target.closest("[data-set-del]");
      if(del){heroSets[k].splice(+del.dataset.setDel,1);return renderHeroSet(k);}
      const fb=e.target.closest("[data-set-frame]");
      if(fb){
        const framed=await frame(heroSets[k],+fb.dataset.setFrame,[k]);
        if(framed){heroSets[k]=framed;renderHeroSet(k);}
      }
    });
    $("#heroSets").addEventListener("change",async e=>{
      if(!e.target.matches("[data-set-add]"))return;
      const k=e.target.closest(".hero-set").dataset.set;
      const files=[...e.target.files];
      if(!files.length)return;
      const label=e.target.closest("label");
      label.firstChild.nodeValue="Uploading…";
      for(const file of files){
        try{heroSets[k].push(await uploadImage(file));}
        catch(err){toast(err.message||"Couldn't upload that photo");}
      }
      renderHeroSet(k);
    });
  }
  const docLinkRows=$("#docLinkRows");
  /* Racing days: one tick box per day from the start date to the end date, redrawn as those dates
     change. Ticks are kept by date, so shortening and re-lengthening the range doesn't lose them. */
  const raceDayPicks=$("#raceDayPicks");
  const raceDaysTicked=new Set(it.raceDays||[]);
  function renderRaceDayPicks(){
    if(!raceDayPicks)return;
    const start=formTarget.querySelector('[name="start"]').value,end=formTarget.querySelector('[name="end"]').value;
    const days=[];
    if(start&&end&&end>start)for(let d=start;d<=end&&days.length<62;d=isoShift(d,1))days.push(d);
    raceDayPicks.innerHTML=days.length?days.map(d=>`<label class="squad-pick"><input type="checkbox" data-raceday="${d}"${raceDaysTicked.has(d)?" checked":""}${feedLateColsReady?"":" disabled"}>
        ${esc(new Date(d+"T12:00:00").toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"}))}</label>`).join("")
      :`<span class="hint">Set an end date to pick racing days — a one-day gala doesn't need any.</span>`;
  }
  if(raceDayPicks){
    renderRaceDayPicks();
    formTarget.querySelectorAll('[name="start"],[name="end"]').forEach(i=>i.addEventListener("change",renderRaceDayPicks));
    raceDayPicks.addEventListener("change",e=>{const d=e.target.dataset.raceday;if(d){e.target.checked?raceDaysTicked.add(d):raceDaysTicked.delete(d);}});
  }
  /* The gala's news article: drafted from the gala's own fields, and redrafted as they change,
     until someone types in the article boxes -- from then on their words are kept. */
  const articleOn=$("#meetArticleOn");
  let articleTyped=false;
  const draftArticle=()=>{
    if(articleTyped||!articleOn.checked)return;
    const g=Object.fromEntries(new FormData(formTarget.querySelector("#adminForm")).entries());
    const d=meetArticleDraft(g);
    $("#meetArticleTitle").value=d.title;$("#meetArticleBlurb").value=d.blurb;$("#meetArticleBody").value=d.body;
  };
  if(articleOn){
    articleOn.addEventListener("change",()=>{$("#meetArticleFields").hidden=!articleOn.checked;draftArticle();});
    $("#meetArticleFields").addEventListener("input",()=>{articleTyped=true;});
    formTarget.querySelector("#adminForm").addEventListener("input",e=>{if(!e.target.closest("#meetArticleFields"))draftArticle();});
    formTarget.querySelector("#adminForm").addEventListener("change",e=>{if(!e.target.closest(".meet-article"))draftArticle();});
    /* linking an existing article and posting a new one are either/or */
    $("#meetArticleLink")?.addEventListener("change",e=>{
      articleOn.disabled=!!e.target.value;
      if(e.target.value){articleOn.checked=false;$("#meetArticleFields").hidden=true;}
    });
  }
  const articleUpd=$("#meetArticleUpd");
  /* The gala as it was when the form opened -- its fields and its documents -- so saving a change
     without ticking "Update the article" can ask whether the article should say so too. */
  const meetSnapshot=()=>JSON.stringify([[...new FormData(formTarget.querySelector("#adminForm")).entries()],
    [...(docLinkRows?.querySelectorAll("[data-doclink] [data-k]")||[])].map(i=>i.value.trim())]);
  const meetAsOpened=articleUpd?meetSnapshot():null;
  if(articleUpd){
    articleUpd.addEventListener("change",()=>{$("#meetArticleFields").hidden=!articleUpd.checked;});
    $("#meetArticleRedraft").addEventListener("click",()=>{
      const d=meetArticleDraft(Object.fromEntries(new FormData(formTarget.querySelector("#adminForm")).entries()));
      $("#meetArticleTitle").value=d.title;$("#meetArticleBlurb").value=d.blurb;
    });
  }
  if(docLinkRows){
    /* the same editor does a gala's documents and an article's attachments */
    const attach=docLinkRows.hasAttribute("data-attach"),pdfFolder=attach?"news-docs":"meet-docs";
    const saveWord=attach?"the post":"the gala";
    docLinkRows.addEventListener("change",e=>{
      if(e.target.dataset.k!=="hl")return;
      const row=e.target.closest("[data-doclink]");
      row.className="doclink-row"+(e.target.value?" hl-"+e.target.value:"");
    });
    docLinkRows.addEventListener("click",e=>{
      const row=e.target.closest("[data-doclink]");if(!row)return;
      if(e.target.closest("[data-doclink-del]"))row.remove();
      else if(e.target.closest("[data-doclink-up]")&&row.previousElementSibling)row.after(row.previousElementSibling);
      else if(e.target.closest("[data-doclink-down]")&&row.nextElementSibling)row.before(row.nextElementSibling);
    });
    $("#addDocLink").addEventListener("click",()=>{
      docLinkRows.insertAdjacentHTML("beforeend",docLinkRowHtml({},attach));
      docLinkRows.lastElementChild.querySelector('[data-k="label"]').focus();
    });
    /* PDFs go to the "documents" store (migration 031), like results files. A line's own PDF
       button replaces its link; "Upload PDFs" adds a line per file, named after the file. */
    docLinkRows.addEventListener("change",async e=>{
      if(!e.target.matches("[data-doclink-pdf]"))return;
      const file=e.target.files[0],btn=e.target.closest(".doclink-pdf"),row=e.target.closest("[data-doclink]");
      if(!file)return;
      btn.classList.add("busy");
      try{
        row.querySelector('[data-k="url"]').value=await uploadPdf(file,pdfFolder);
        const name=row.querySelector('[data-k="label"]');
        if(!name.value.trim())name.value=pdfTitle(file);
        const text=row.querySelector('[data-k="text"]');
        if(text&&!text.value.trim())text.value="View PDF";
        toast(`PDF uploaded — save ${saveWord} to publish it`);
      }catch(err){toast(err.message||"Couldn't upload that PDF");}
      finally{btn.classList.remove("busy");e.target.value="";}
    });
    $("#addDocPdf").addEventListener("change",async e=>{
      const files=[...e.target.files],btn=$("#addDocPdfBtn"),label=btn.firstChild,original=label.nodeValue;
      if(!files.length)return;
      let done=0;
      for(const file of files){
        label.nodeValue=`Uploading ${done+1} of ${files.length}…`;
        try{
          const url=await uploadPdf(file,pdfFolder);
          docLinkRows.insertAdjacentHTML("beforeend",docLinkRowHtml(attach?{label:pdfTitle(file),url}:{label:pdfTitle(file),text:"View PDF",url},attach));
          done++;
        }catch(err){toast(`${file.name}: ${err.message||"couldn't upload it"}`);}
      }
      label.nodeValue=original;
      e.target.value="";
      if(done)toast(`${done===1?"PDF":done+" PDFs"} uploaded — check the names, then save ${saveWord} to publish`);
    });
  }
  const rteEditor=$("#rteEditor");
  if(rteEditor){
    /* Enter should start a new paragraph -- Chrome's default <div> isn't kept when the text is saved */
    document.execCommand("defaultParagraphSeparator",false,"p");
    $("#rteToolbar").addEventListener("click",e=>{
      if(e.target.closest("[data-rte-library]"))return insertLibraryImages(rteEditor);
      const b=e.target.closest("[data-cmd]");if(!b)return;
      rteEditor.focus();
      if(b.dataset.cmd==="createLink"){
        const url=rteLinkTarget(prompt(guideDoc?"Link to — a web address, an email address, or a page on this site (e.g. timetables)":"Link URL (https://…)"));
        if(url)document.execCommand("createLink",false,url);
        return;
      }
      document.execCommand(b.dataset.cmd,false,b.dataset.val||null);
    });
    $("#rteImgInput")?.addEventListener("change",async e=>{
      const file=e.target.files[0];
      if(!file)return;
      try{
        const url=await uploadImage(file);
        rteEditor.focus();
        document.execCommand("insertHTML",false,`<img src="${url}" alt="">`);
      }catch(err){toast(err.message||"Couldn't upload that photo");}
      e.target.value="";
    });
    /* Pasting from Word/Docs/etc drags in fonts, colours and classes the sanitizer would strip
       anyway — inserting as plain text keeps the editor honest about what will actually publish. */
    rteEditor.addEventListener("paste",e=>{
      e.preventDefault();
      document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"));
    });
  }
  $("#previewBtn")?.addEventListener("click",()=>{
    const liveData=Object.fromEntries(new FormData(formTarget.querySelector("#adminForm")).entries());
    liveData.type=type;
    liveData.id=it.id;
    liveData.topics=pickedTags();
    if(galleryField)liveData.photos=galleryPhotos;
    if(rteEditor)liveData.body=sanitizeArticleHtml(rteEditor.innerHTML);
    if(docLinkRows)liveData.docLinks=[...docLinkRows.querySelectorAll("[data-doclink]")].map(r=>{const o={};r.querySelectorAll("[data-k]").forEach(i=>o[i.dataset.k]=i.value.trim());return o;}).filter(l=>l.url);
    showArticlePreview(liveData);
  });
  $("#cancelForm").addEventListener("click",()=>{formTarget.innerHTML="";editingId=null;});
  /* Which button sent the form: e.submitter, or (older browsers) the last one clicked */
  let draftClicked=false;
  formTarget.querySelectorAll('#adminForm button[type="submit"]').forEach(b=>b.addEventListener("click",()=>{draftClicked=b.hasAttribute("data-as-draft");}));
  /* Everything on the form, as the item's fields -- for publishing, and for Save as template.
     Returns null (having said why) if something needs fixing first. */
  const gather=()=>{
    const form=formTarget.querySelector("#adminForm");
    const data=Object.fromEntries(new FormData(form).entries());
    /* FormData omits an unchecked checkbox entirely, so read those straight off the inputs. */
    SCHEMAS[schemaKey].filter(f=>f.type==="checkbox").forEach(f=>{data[f.k]=formTarget.querySelector(`[name="${f.k}"]`).checked;});
    if(SCHEMAS[schemaKey].some(f=>f.type==="tagpicks"))data.topics=pickedTags();
    if(isFeed)data.type=type;
    if(galleryField)data.photos=galleryPhotos;
    if(docLinkRows){
      /* The row inputs carry data-k rather than name, so FormData skips them; gather them here.
         A row with no name, text or link is just dropped; one with words but no link is a mistake. */
      const rowEls=[...docLinkRows.querySelectorAll("[data-doclink]")];
      const links=rowEls.map(r=>{const o={};r.querySelectorAll("[data-k]").forEach(i=>o[i.dataset.k]=i.value.trim());return o;});
      const bad=links.findIndex(l=>!l.url&&(l.label||l.text));
      if(bad>-1){toast(docLinkRows.hasAttribute("data-attach")?"Each attachment needs its file — upload the PDF, or remove that line":"Each document or link needs its link (URL) — or remove that line");rowEls[bad].querySelector('[data-k="url"]').focus();return null;}
      data.docLinks=links.filter(l=>l.url);
    }
    if(raceDayPicks){
      /* only days still inside the dates count; ticking every day is the same as ticking none */
      const days=[...raceDayPicks.querySelectorAll("[data-raceday]")];
      const ticked=days.filter(i=>i.checked).map(i=>i.dataset.raceday);
      data.raceDays=ticked.length&&ticked.length<days.length?ticked:null;
      if(!feedLateColsReady){delete data.raceDays;delete data.homepageMode;}
    }
    if(heroSetsField){
      const own=Object.fromEntries(["hd","hp"].filter(heroUsed).map(k=>[k,heroSets[k]]));
      data.heroPhotos=Object.keys(own).length?own:null;
    }
    if(rteEditor)data.body=guideDoc?sanitizeGuideHtml(rteEditor.innerHTML):sanitizeArticleHtml(rteEditor.innerHTML);
    if(galleryField&&galleryPhotos.length)data.img=galleryPhotos[0];
    return data;
  };
  /* Saves a template (migration 039): a new one, or tplId's. Then redraws the Templates group. */
  const storeTemplate=async(tplId,name,data)=>{
    const row={name,type,data:templateData(type,data)};
    const q=sb.from("feed_templates");
    const {error}=tplId?await q.update(row).eq("id",tplId):await q.insert(row);
    if(error){toast(saveErrorMessage(error));return false;}
    await loadTemplates();
    return true;
  };
  $("#saveAsTplBtn")?.addEventListener("click",async e=>{
    const data=gather();
    if(!data)return;
    const name=(prompt("Name the template — only seen in the members' area (e.g. Pool closed).\n\nIt keeps everything on this form except the dates. Tip: put anything that changes each time in [square brackets] first, so it's easy to spot.",data.title||"")||"").trim();
    if(!name)return;
    const clash=feedTemplates.find(t=>t.type===type&&t.name.toLowerCase()===name.toLowerCase());
    if(clash&&!confirm(`There's already a template called "${clash.name}".\n\nOK = replace it with this one\nCancel = keep the old one`))return;
    const btn=e.currentTarget;
    btn.disabled=true;
    const ok=await storeTemplate(clash?.id,name,data);
    btn.disabled=false;
    if(!ok)return;
    redrawTemplates();
    toast(`Saved as the “${name}” template — it's offered under + Add new. This post hasn't been published.`);
  });
  $("#adminForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const asDraft=draftable&&(e.submitter?e.submitter.hasAttribute("data-as-draft"):draftClicked);
    const data=gather();
    if(!data)return;
    if(tplEdit){
      const name=(data.tplName||"").trim();
      if(!name){toast("Give the template a name");return formTarget.querySelector('[name="tplName"]').focus();}
      const clash=feedTemplates.find(t=>t.id!==tplEdit.id&&t.type===type&&t.name.toLowerCase()===name.toLowerCase());
      if(clash){toast(`There's already a template called "${clash.name}" — pick another name`);return formTarget.querySelector('[name="tplName"]').focus();}
      const submit=e.target.querySelector('button[type="submit"]');
      submit.disabled=true;
      const ok=await storeTemplate(tplEdit.id,name,data);
      submit.disabled=false;
      if(!ok)return;
      tplOpen=true;
      redrawTemplates();
      toast(tplEdit.id?"Template saved":"Template added — it's offered under + Add new");
      return;
    }
    /* "[day, date]" and the like, left from a template */
    if(isFeed&&!asDraft&&TEMPLATE_TYPES.includes(type)){
      const blanks=leftoverBlanks([data.title,data.blurb,rteEditor?.textContent].join("\n"));
      if(blanks.length&&!confirm(`This still has ${blanks.length===1?"a bit":"bits"} in square brackets, from a template, that ${blanks.length===1?"looks":"look"} like ${blanks.length===1?"it needs":"they need"} filling in:\n\n${blanks.join("\n")}\n\nOK = publish it as it is\nCancel = go back and change ${blanks.length===1?"it":"them"}`))return;
    }
    if(sec==="topics"){
      data.name=(data.name||"").trim();
      const clash=newsTagList().find(t=>t.name.toLowerCase()===data.name.toLowerCase()&&t.ref!=="t:"+id);
      if(clash){toast(clash.squad?`"${clash.name}" is already a squad, so it's a tag already`:`There's already a tag called "${clash.name}"`);return;}
    }
    if(sec==="partners"){
      data.name=(data.name||"").trim();
      if(data.url&&data.url.trim()&&!partnerUrl(data.url)){toast("That link doesn't look like a web address — check it, or leave it blank");formTarget.querySelector('[name="url"]').focus();return;}
      /* new partners go on the end of the strip, not the front */
      if(!id)data.sortOrder=DB.partners.length?Math.max(...DB.partners.map(p=>p.sortOrder))+1:0;
    }
    if(sec==="themes"){
      data.label=(data.label||"").trim();
      const dated=data.mode==="dates"||data.mode==="yearly";
      if(dated&&(!data.start||!data.end)){toast("Give it both dates — or choose Off, or On now");formTarget.querySelector(`[name="${data.start?"end":"start"}"]`).focus();return;}
      if(data.mode==="dates"&&data.end<data.start){toast("The Until date is before the From date");formTarget.querySelector('[name="end"]').focus();return;}
      if(data.link&&data.link.trim()&&!themeLink(data.link)){toast("That link doesn't look like a page on this site or a web address — check it, or leave it blank");formTarget.querySelector('[name="link"]').focus();return;}
      if(!id)data.sortOrder=DB.themes.length?Math.max(...DB.themes.map(t=>t.sortOrder))+1:0;
    }
    if(sec==="coaches"){data.squads=(data.squadsRaw||"").split(",").map(s=>s.trim()).filter(Boolean);delete data.squadsRaw;}
    if(sec==="committee"){
      data.skills=(data.skillsRaw||"").split("\n").map(s=>s.trim()).filter(Boolean);delete data.skillsRaw;
      data.duties=(data.dutiesRaw||"").split("\n").map(s=>s.trim()).filter(Boolean);delete data.dutiesRaw;
    }
    if(sec==="guides"){
      data.title=(data.title||"").trim();
      if(!rteEditor.textContent.trim()){toast("The guide is empty — write something, or delete the guide instead");return;}
      /* a new guide gets a fixed web address from its name, and goes on the end of the tabs */
      if(!id){
        const base=slugify(data.title)||"guide";
        let uniq=base,n=2;while(DB.guides.some(g=>g.slug===uniq))uniq=`${base}-${n++}`;
        data.slug=uniq;
        data.sortOrder=DB.guides.length?Math.max(...DB.guides.map(g=>g.sortOrder))+1:0;
      }
    }
    if(!id&&sec==="newsDefaults"){
      const base=slugify(data.label)||"category";
      let uniq=base,n=2;while(DB.newsDefaults.some(x=>x.key===uniq))uniq=`${base}-${n++}`;
      data.key=uniq;
      data.bg=NEW_DEFAULT_GRADIENTS[DB.newsDefaults.length%NEW_DEFAULT_GRADIENTS.length];
    }
    if(!asDraft&&articleUpd&&!articleUpd.checked&&meetSnapshot()!==meetAsOpened
      &&confirm(`You've changed this gala, but haven't chosen to update its news article.\n\nPost an update? The article gets a note at the top saying what's changed, and goes back to the top of Club News and the homepage slideshow.\n\nOK = yes, add an update (you'll write it before saving)\nCancel = no, just save the gala`)){
      articleUpd.checked=true;
      $("#meetArticleFields").hidden=false;
      const note=$("#meetArticleNote");
      note.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
      note.focus({preventScroll:true});
      toast("Write what's changed, then save again");
      return;
    }
    let article=null,articleUpdate=null;
    /* A draft gala doesn't post, update or link its article: that happens when it's published. */
    const articleAsked=isFeed&&!!($("#meetArticleOn")?.checked||$("#meetArticleUpd")?.checked||+($("#meetArticleLink")?.value||0));
    const linkArticle=isFeed&&!asDraft?+($("#meetArticleLink")?.value||0):0;
    if(isFeed&&!asDraft&&($("#meetArticleOn")?.checked||$("#meetArticleUpd")?.checked)){
      const title=$("#meetArticleTitle").value.trim(),blurb=$("#meetArticleBlurb").value.trim();
      if(!title||!blurb){toast("The news article needs a headline and a summary");$(title?"#meetArticleBlurb":"#meetArticleTitle").focus();return;}
      if($("#meetArticleOn")?.checked)article={title,blurb,body:meetArticleHtml($("#meetArticleBody").value)};
      else{
        /* "Update, 2 Nov 2026:" in bold, then their words -- paragraphs kept as in the write-up box */
        const note=meetArticleHtml($("#meetArticleNote").value).replace(/^<p>/,`<p><strong>Update, ${fmtDate(isoToday())}:</strong> `);
        articleUpdate={title,blurb,note,bump:true};
        /* a new picture, or new framing of it, goes to the article too (migration 041) */
        if(data.img&&data.img!==(it.img||""))articleUpdate.img=data.img;
      }
    }
    if(isFeed&&id){
      /* bumped_at and the old pin date aren't on the form, so carry them over rather than wipe
         them. Editing a story that isn't already today's offers to bump it to the top of Club News
         (migration 026) and of the homepage slideshow (027); it keeps its id, so links still work. */
      data.bumpedAt=it.bumpedAt;
      data.pinUntil=it.pinUntil;
      if(!asDraft&&!isDraft(it)&&feedBumpColReady&&(type==="news"||type==="training")&&publishedOn(it)<isoToday()
        &&confirm(`You've edited "${data.title||it.title}".\n\nBump it to the top, like a fresh post? It goes to the top of Club News and of the homepage slideshow. Links to it will still work.\n\nOK = bump it to the top\nCancel = leave it where it is`))
        data.bumpedAt=new Date().toISOString();
    }
    const submits=[...e.target.querySelectorAll('button[type="submit"]')];
    submits.forEach(b=>b.disabled=true);
    /* The gala's article is posted, updated or linked by the database (migrations 029, 033),
       since a Meets Secretary may write galas but not news. */
    const articleFailed=(error,migration,what)=>/function|schema cache/i.test(error.message||"")
      ?`Gala saved — but ${what} needs a one-off database update first (migration ${migration})`
      :`Gala saved — but ${what} didn't work: ${error.code==="P0001"||error.code==="42501"?error.message:saveErrorMessage(error)}`;
    const held=()=>!isWebmaster()&&reviewReady();
    const afterSave=article?async meetId=>{
      const {error}=await sb.rpc("post_meet_article",{meet_id:meetId,...article});
      if(error)return articleFailed(error,"029","posting its article");
      return held()?"Saved — the gala and its article go live once another member approves them"
        :"Published — with its news article in Club News and on the homepage";
    }:articleUpdate?async meetId=>{
      let {error}=await sb.rpc("update_meet_article",{meet_id:meetId,...articleUpdate});
      /* before migration 041 the function has no picture argument: update the words anyway */
      let noPicture=false;
      if(error&&/function|schema cache/i.test(error.message||"")){
        const {img,...words}=articleUpdate;
        ({error}=await sb.rpc("update_meet_article",{meet_id:meetId,...words}));
        noPicture=!error;
      }
      if(error)return articleFailed(error,"033","updating its article");
      if(noPicture)return "Saved — its article is updated, but the picture can't follow it there until a one-off database update is run (migration 041)";
      return held()?"Saved — the gala and its updated article go live once another member approves them"
        :"Saved — and its article is updated and back at the top of Club News and the homepage";
    }:linkArticle?async meetId=>{
      const {error}=await sb.rpc("link_meet_article",{meet_id:meetId,article_id:linkArticle});
      if(error)return articleFailed(error,"033","linking the article");
      return held()?"Saved — the gala goes live once another member approves it; its article is linked"
        :"Saved — the article and the gala now link to each other";
    }:null;
    await publishItem(sec,id,data,afterSave,isFeed&&reviewReady()?{draft:asDraft,articleAsked}:undefined);
    submits.forEach(b=>b.disabled=false);
  });
}

/* "Preview as article page" renders the in-progress form through the exact same markup as the
   public article page (articleContentHtml, in core.js), so what an admin sees here is what
   publishes — not a stand-in. */
function showArticlePreview(it){
  let overlay=document.getElementById("articlePreviewOverlay");
  if(!overlay){
    overlay=document.createElement("div");
    overlay.id="articlePreviewOverlay";
    overlay.className="preview-overlay";
    document.body.appendChild(overlay);
    overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.classList.remove("open");});
  }
  overlay.innerHTML=`<div class="preview-overlay-inner">
    <div class="preview-overlay-bar">
      <span>Preview — exactly how this will appear on the site</span>
      <button type="button" class="btn small ghost" id="previewClose">Close</button>
    </div>
    <div class="preview-overlay-body"><div class="container article-container">${articleContentHtml(it)}</div></div>
  </div>`;
  overlay.classList.add("open");
  document.getElementById("previewClose").addEventListener("click",()=>overlay.classList.remove("open"));
  wireArticleGallery((it.photos||[]).length);
}

/* Framing editor. Everything is set separately for each of the four views an article is seen in
   (FRAME_VIEWS in core.js): the admin picks a view with the tabs, and the one preview shows that
   view while they tap the spot that must stay in view, zoom in on it, or tick "whole photo" for
   posters and logos. The homepage previews are to-scale replicas of the real slides with the
   story's card on top, slant and all, and on those two tabs the card itself can be laid out
   for that screen too (side and size on a computer, top/bottom and size on a phone). A gallery
   is framed as a set: the strip along the top switches photo. Framing is stored on each photo's
   URL (imgFraming in core.js), the card layout on the story (feed.hero_card, see
   heroCardClasses). "only" limits the tabs to the views these photos are actually used in -- a
   computer-only homepage picture has nothing to frame for phones or the article page.
   Resolves to {urls, layout}, or null if they cancel. */
const isUploadedPhoto=v=>!!v&&!String(v).startsWith("default:");
/* A real slide's size in px (see .hero-slide in site.css): drawn at that size, then scaled to fit. */
const HERO_REPLICAS={hd:{w:1100,h:520,cls:"frame-hero-desk"},hp:{w:360,h:340,cls:"frame-hero-phone"}};
const ARTICLE_RATIOS={ad:"16/10",ap:"4/3"};
/* The homepage card's options on each screen. Each row switches one hero_card word on or off. */
const CARD_OPTIONS={
  hd:[{label:"Position",token:"right",items:[["","Left"],["right","Right"]]},
      {label:"Size",token:"compact",items:[["","Full"],["compact","Title only"]]}],
  hp:[{label:"Position",token:"p-top",items:[["","Bottom"],["p-top","Top"]]},
      {label:"Size",token:"p-compact",items:[["","Full"],["p-compact","Title only"]]}]
};
function framePreviewHtml(view,card){
  const r=HERO_REPLICAS[view];
  if(!r)return `<div class="frame-preview photo" data-paint="${view}" style="aspect-ratio:${ARTICLE_RATIOS[view]}"></div>`;
  return `<div class="frame-hero-fig ${r.cls}">
    <div class="fh" data-w="${r.w}" style="aspect-ratio:${r.w}/${r.h}">
      <div class="fh-inner" style="width:${r.w}px;height:${r.h}px">
        <div class="fh-photo photo" data-paint="${view}"></div><div class="fh-shade"></div>
        ${card?`<div class="fh-card">
          <p class="eyebrow">${esc(card.tag)}</p>
          <h3>${esc(card.title||"Your headline")}</h3>
          <p class="fh-blurb">${esc(card.blurb||"")}</p>
          <span class="fh-link">Read more →</span>
        </div>`:""}
      </div>
    </div>
  </div>`;
}
function openFramingEditor(urls,start,card,only){
  return new Promise(resolve=>{
    const frames=urls.map(u=>({url:u,v:imgFraming(u)}));
    let cur=Math.max(0,Math.min(start||0,frames.length-1));
    const views=FRAME_VIEWS.filter(v=>!only||only.includes(v.key));
    let view=views[0].key;
    const fr=()=>frames[cur].v[view];
    const layout=new Set(String(card?.layout||"").split(/\s+/).filter(t=>HERO_CARD_TOKENS.includes(t)));
    let overlay=document.getElementById("framingOverlay");
    if(!overlay){
      overlay=document.createElement("div");
      overlay.id="framingOverlay";
      overlay.className="preview-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML=`<div class="preview-overlay-inner" role="dialog" aria-label="Frame this photo">
      <div class="preview-overlay-bar">
        <span id="frameTitle">Frame this photo</span>
        <span style="display:flex;gap:8px">
          <button type="button" class="btn small ghost" data-act="cancel">Cancel</button>
          <button type="button" class="btn small" data-act="done">Done</button>
        </span>
      </div>
      <div class="frame-body">
        ${frames.length>1?`<div class="frame-strip" id="frameStrip">${frames.map((f,i)=>
          `<button type="button" data-photo="${i}" aria-label="Photo ${i+1}"><img src="${esc(String(f.url).split("#")[0])}" alt="" style="${photoImgStyle(f.url)}"></button>`).join("")}</div>`:""}
        <div class="frame-seg frame-seg-views" role="tablist">${views.map(v=>`<button type="button" role="tab" data-view="${v.key}">${v.label}</button>`).join("")}</div>
        <div id="framePreview"></div>
        <div class="frame-card-opts" id="frameCardOpts"></div>
        <div class="frame-controls">
          <p class="hint" style="margin:0">Tap (or drag) on the part of the photo that must stay in view in <b id="frameViewName"></b> — zoom closes in on that spot. Every tab keeps its own settings.</p>
          <div class="frame-stage" id="frameStage"><img alt="" draggable="false"><span class="frame-marker" id="frameMarker"></span></div>
          <div class="frame-zoom">
            <span class="frame-label">Zoom</span>
            <input type="range" id="frameZoom" min="1" max="${ZOOM_MAX}" step="0.05" aria-label="Zoom">
            <output id="frameZoomOut"></output>
          </div>
          <label class="f checkbox-f"><input type="checkbox" id="frameFit"> Show the whole photo, uncropped</label>
          <p class="hint" style="margin:-10px 0 0">Best for posters, logos and anything with writing on it. Any gap around the photo is filled in black.</p>
          ${views.length>1?`<button type="button" class="frame-copy" id="frameCopy">Use this photo framing for all ${views.length===4?"four":views.length} views</button>`:""}
        </div>
      </div>
    </div>`;
    const q=sel=>overlay.querySelector(sel);
    const stage=q("#frameStage"),marker=q("#frameMarker"),fitBox=q("#frameFit"),zoomIn=q("#frameZoom");
    const layoutValue=()=>HERO_CARD_TOKENS.filter(t=>layout.has(t)).join(" ");
    /* The replica is laid out at a real slide's pixel size and scaled down to its box, so the
       card's type, padding and slant land exactly where they will on the live page. */
    const fitReplica=()=>overlay.querySelectorAll(".fh").forEach(fh=>fh.style.setProperty("--s",fh.clientWidth/fh.dataset.w));
    const resizeObs=new ResizeObserver(fitReplica);
    const draw=()=>{
      const f=fr(),photo=frames[cur];
      marker.style.left=`${f.x}%`;marker.style.top=`${f.y}%`;
      stage.classList.toggle("fit",f.fit);
      fitBox.checked=f.fit;
      zoomIn.disabled=f.fit;
      zoomIn.value=f.zoom;
      q("#frameZoomOut").textContent=f.fit?"—":`${f.zoom.toFixed(1)}×`;
      overlay.querySelectorAll("[data-paint]").forEach(el=>{
        const k=el.dataset.paint;
        el.style.cssText=`${k in ARTICLE_RATIOS?`aspect-ratio:${ARTICLE_RATIOS[k]};`:""}${photoUrlVar(photo.url)};${frameVars(photo.v[k])}`;
      });
      overlay.querySelectorAll(".fh-card").forEach(el=>el.className="fh-card"+heroCardClasses(layoutValue()));
      overlay.querySelectorAll("#frameCardOpts [data-token]").forEach(b=>
        b.classList.toggle("on",b.dataset.v?layout.has(b.dataset.token):!layout.has(b.dataset.token)));
      /* the strip thumbnail of the photo being framed follows its article-page framing */
      const thumb=overlay.querySelector(`#frameStrip [data-photo="${cur}"] img`);
      if(thumb)thumb.style.cssText=photoImgStyle(withFraming(photo.url,photo.v));
    };
    /* A tab swaps the one preview (and the card options, which only the homepage has). */
    const showView=v=>{
      view=v;
      const label=FRAME_VIEWS.find(x=>x.key===view).label;
      overlay.querySelectorAll(".frame-seg-views [data-view]").forEach(b=>{
        b.classList.toggle("on",b.dataset.view===view);
        b.setAttribute("aria-selected",b.dataset.view===view);
      });
      q("#frameViewName").textContent=label.toLowerCase();
      resizeObs.disconnect();
      q("#framePreview").innerHTML=framePreviewHtml(view,card);
      overlay.querySelectorAll(".fh").forEach(fh=>resizeObs.observe(fh));
      const opts=card&&CARD_OPTIONS[view];
      q("#frameCardOpts").hidden=!opts;
      q("#frameCardOpts").innerHTML=opts?`<p class="hint" style="margin:0">The story's card on ${view==="hd"?"a computer":"a phone"} — the same for all its photos. Move it off whatever matters in the picture.</p>
        <div class="frame-card-row">${opts.map(o=>`<span class="frame-opt"><span class="frame-label">${o.label}</span>
          <span class="frame-seg">${o.items.map(([v,l])=>`<button type="button" data-token="${o.token}" data-v="${v}">${l}</button>`).join("")}</span></span>`).join("")}</div>`:"";
      draw();
      fitReplica();
    };
    const showPhoto=i=>{
      cur=i;
      stage.querySelector("img").src=String(frames[cur].url).split("#")[0];
      if(frames.length>1)q("#frameTitle").textContent=`Frame photo ${cur+1} of ${frames.length}`;
      overlay.querySelectorAll("#frameStrip [data-photo]").forEach((b,j)=>b.classList.toggle("on",j===cur));
      draw();
    };
    const place=e=>{
      const f=fr();
      if(f.fit)return;
      const r=stage.querySelector("img").getBoundingClientRect();
      f.x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100));
      f.y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));
      draw();
    };
    stage.addEventListener("pointerdown",e=>{stage.setPointerCapture(e.pointerId);place(e);});
    stage.addEventListener("pointermove",e=>{if(stage.hasPointerCapture(e.pointerId))place(e);});
    fitBox.addEventListener("change",()=>{fr().fit=fitBox.checked;draw();});
    zoomIn.addEventListener("input",()=>{fr().zoom=+zoomIn.value;draw();});
    const close=result=>{
      overlay.classList.remove("open");
      resizeObs.disconnect();
      document.removeEventListener("keydown",onKey);
      resolve(result);
    };
    const onKey=e=>{if(e.key==="Escape")close(null);};
    document.addEventListener("keydown",onKey);
    overlay.onclick=e=>{
      if(e.target===overlay)return close(null);
      const pick=e.target.closest("[data-photo]");
      if(pick)return showPhoto(+pick.dataset.photo);
      const tab=e.target.closest("[data-view]");
      if(tab)return showView(tab.dataset.view);
      if(e.target.closest("#frameCopy")){
        const f=fr();
        for(const v of views)frames[cur].v[v.key]={...f};
        toast("Photo framing copied to every view");
        return draw();
      }
      const opt=e.target.closest("[data-token]");
      if(opt){
        if(opt.dataset.v)layout.add(opt.dataset.token);else layout.delete(opt.dataset.token);
        return draw();
      }
      const act=e.target.closest("[data-act]")?.dataset.act;
      if(act==="cancel")return close(null);
      if(act==="done")close({urls:frames.map(f=>withFraming(f.url,f.v)),layout:layoutValue()});
    };
    overlay.classList.add("open");
    showPhoto(cur);
    showView(view);
  });
}

/* The Welfare & Safeguarding page is a single document rather than a list of items, so it
   gets its own editor instead of going through showForm/SCHEMAS — one rich-text box, a Save
   button, and a "Preview the page" button using the exact same markup the public page
   renders (welfarePageHtml, in core.js), so what an admin sees here is what publishes. */
function showWelfareForm(){
  const main=$("#adminMain"),current=DB.welfare[0];
  main.innerHTML=`<h2>${SECTION_META.welfare.name}</h2>
    <div class="admin-note">Changes here publish straight to the public Welfare page — no webmaster needed.</div>
    <form class="stack" id="welfareForm" style="margin-top:10px">
      <div class="f">
        <div class="rte-toolbar" id="rteToolbar">
          <button type="button" data-cmd="bold" title="Bold"><b>B</b></button>
          <button type="button" data-cmd="italic" title="Italic"><i>I</i></button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;h3&gt;" title="Subheading">H3</button>
          <button type="button" data-cmd="formatBlock" data-val="&lt;p&gt;" title="Paragraph">¶</button>
          <button type="button" data-cmd="insertUnorderedList" title="Bullet list">•⁠—</button>
          <button type="button" data-cmd="insertOrderedList" title="Numbered list">1.—</button>
          <button type="button" data-cmd="createLink" title="Insert link">🔗</button>
          <label class="rte-img-btn" title="Insert photo">🖼️ Photo<input type="file" accept="image/*" id="rteImgInput" style="display:none"></label>
          <button type="button" data-rte-library title="Insert a photo that's already been uploaded">🗂️ Library</button>
        </div>
        <div class="rte-editor article-body" id="rteEditor" contenteditable="true">${sanitizeArticleHtml(current?current.body:WELFARE_DEFAULT_BODY)}</div>
        <p class="hint" style="margin-top:6px">This box shows exactly how the page text will look — headings, bold, links, lists and photos, in place.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn" type="submit">Save &amp; publish</button>
        <button type="button" class="btn small ghost" id="welfarePreviewBtn">Preview the page</button>
      </div>
    </form>`;
  const rteEditor=$("#rteEditor");
  $("#rteToolbar").addEventListener("click",e=>{
    if(e.target.closest("[data-rte-library]"))return insertLibraryImages(rteEditor);
    const b=e.target.closest("[data-cmd]");if(!b)return;
    rteEditor.focus();
    if(b.dataset.cmd==="createLink"){
      const url=prompt("Link URL (https://… or mailto:…)");
      if(url)document.execCommand("createLink",false,url);
      return;
    }
    document.execCommand(b.dataset.cmd,false,b.dataset.val||null);
  });
  $("#rteImgInput").addEventListener("change",async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try{
      const url=await uploadImage(file);
      rteEditor.focus();
      document.execCommand("insertHTML",false,`<img src="${url}" alt="">`);
    }catch(err){toast(err.message||"Couldn't upload that photo");}
    e.target.value="";
  });
  /* Pasting from Word/Docs/etc drags in fonts, colours and classes the sanitizer would strip
     anyway — inserting as plain text keeps the editor honest about what will actually publish. */
  rteEditor.addEventListener("paste",e=>{
    e.preventDefault();
    document.execCommand("insertText",false,(e.clipboardData||window.clipboardData).getData("text/plain"));
  });
  $("#welfarePreviewBtn").addEventListener("click",()=>{
    showWelfarePreview(sanitizeArticleHtml(rteEditor.innerHTML));
  });
  $("#welfareForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const submit=e.target.querySelector('button[type="submit"]');
    submit.disabled=true;
    await publishItem("welfare",current?current.id:null,{body:sanitizeArticleHtml(rteEditor.innerHTML)});
    submit.disabled=false;
  });
}
function showWelfarePreview(body){
  let overlay=document.getElementById("articlePreviewOverlay");
  if(!overlay){
    overlay=document.createElement("div");
    overlay.id="articlePreviewOverlay";
    overlay.className="preview-overlay";
    document.body.appendChild(overlay);
    overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.classList.remove("open");});
  }
  overlay.innerHTML=`<div class="preview-overlay-inner">
    <div class="preview-overlay-bar">
      <span>Preview — exactly how this will appear on the site</span>
      <button type="button" class="btn small ghost" id="previewClose">Close</button>
    </div>
    <div class="preview-overlay-body"><div class="container">${welfarePageHtml(body)}</div></div>
  </div>`;
  overlay.classList.add("open");
  document.getElementById("previewClose").addEventListener("click",()=>overlay.classList.remove("open"));
}

/* ================= INSTAGRAM =================
   Not a list of items like the other sections: one setting (which Behold feed to read) plus a
   tick per post. The table stores the posts that are SHOWN (042), so nothing newly posted on
   Instagram reaches the News page until someone ticks it here -- not every Instagram post suits
   the website. Until 042 is run, the old opt-out list (hidden_posts) is what the ticks save. */
const IG_SETUP_HTML=`<ol>
  <li><strong>Make the club's Instagram a professional account</strong> (skip this if it already is). In the Instagram app: <em>Settings → Account type and tools → Switch to professional account</em>, and pick Business or Creator. It's free and followers won't notice any difference.</li>
  <li>Go to <a href="https://behold.so" target="_blank" rel="noopener">behold.so</a> and sign up for a free account.</li>
  <li>Connect <strong>@basildonphoenix_swim</strong>. Behold sends you to Instagram (or Facebook, if the account is linked to a Facebook Page) to sign in with the club's login and approve access.</li>
  <li>Create a feed for that account. When it asks what kind, choose <strong>JSON</strong>, not a widget. The website draws the cards itself so they match the rest of the site.</li>
  <li>In the feed's settings, set the number of posts as high as the plan allows, so there are more to choose from.</li>
  <li>Copy the feed link (it looks like <code>https://feeds.behold.so/AbC123xyz</code>), paste it in the box below and press <em>Save feed link</em>.</li>
</ol>
<p><strong>After that:</strong></p>
<ul>
  <li>New posts appear in the list below, but <strong>not</strong> on the website. Behold checks Instagram on a schedule, so a new post can take up to about a day to reach the list on the free plan.</li>
  <li>Tick <em>Show on website</em> on the posts you want on the News page. Untick one to take it off again. Either way it stays on Instagram; this only changes our site.</li>
  <li>If posts stop updating (for example after the Instagram password changes), sign in to Behold and reconnect the account.</li>
</ul>`;
/* ================= MANAGE IMAGES =================
   Every photo in the image store, with where each one is used, so the webmaster can clear out
   ones nothing needs. A photo is "used" when its file name appears anywhere in the site's
   content -- a card picture, gallery, homepage set, article text, coach or committee photo. */
function photoUses(name){
  const uses=[];
  const has=it=>JSON.stringify(it).includes(name);
  for(const it of DB.feed)if(has(it))uses.push(`${FEED_TYPE_META[it.type]?.label.split(" — ")[0]||"Feed"}: ${it.title}`);
  for(const it of DB.coaches)if(has(it))uses.push(`Coach: ${it.name}`);
  for(const it of DB.committee)if(has(it))uses.push(`Committee: ${it.title}`);
  for(const it of DB.newsDefaults)if(has(it))uses.push(`Default news picture: ${it.label}`);
  for(const t of feedTemplates||[])if(has(t))uses.push(`Template: ${t.name}`);
  if(DB.welfare.some(has))uses.push("Welfare & Safeguarding page");
  for(const k of ["squads","roles"])if(DB[k].some(has))uses.push(SECTION_META[k].name);
  return uses;
}
async function listAllImages(){
  const store=sb.storage.from("site-images"),all=[];
  for(let offset=0;;offset+=100){
    const {data,error}=await store.list("",{limit:100,offset,sortBy:{column:"created_at",order:"desc"}});
    if(error)throw error;
    all.push(...data.filter(f=>f.id&&!f.name.startsWith(".")));
    if(data.length<100)return all;
  }
}
async function showImagesSection(){
  const main=$("#adminMain"),name=SECTION_META.images.name;
  main.innerHTML=`<h2>${name}</h2><p style="color:var(--muted);margin-top:16px">Loading…</p>`;
  let files;
  try{files=await listAllImages();}
  catch(e){
    if(adminSection!=="images")return;
    main.innerHTML=`<h2>${name}</h2><div class="admin-note">Couldn't load the photos: ${esc(saveErrorMessage(e))}</div>`;
    return;
  }
  if(adminSection!=="images")return;
  const store=sb.storage.from("site-images");
  const photos=files.map(f=>({name:f.name,url:store.getPublicUrl(f.name).data.publicUrl,day:fmtDate((f.created_at||"").slice(0,10)),uses:photoUses(f.name)}));
  let unusedOnly=false;
  main.innerHTML=`<div id="imgSection"><h2>${name}</h2>
    <div class="admin-note">Every photo uploaded to the site, newest first. <b>Import photos</b> adds pictures to the photo library without putting them in a post — they're then ready to pick with <em>Choose from library</em> on any post, coach or committee picture. You can also drag photos onto this page. Deleting one removes it for good — anywhere it's still used will show a gap instead, so check the <b>Used in</b> list first.</div>
    <div id="imgManager"></div></div>`;
  const box=$("#imgManager"),section=$("#imgSection");
  let importing="";
  const render=()=>{
    const unused=photos.filter(p=>!p.uses.length).length;
    const shown=unusedOnly?photos.filter(p=>!p.uses.length):photos;
    box.innerHTML=`<div class="img-manage-bar">
        <span class="hint" style="margin:0">${photos.length} photo${photos.length===1?"":"s"} · ${unused} not used anywhere</span>
        <label class="f checkbox-f"><input type="checkbox" id="imgUnusedOnly"${unusedOnly?" checked":""}> Only show unused photos</label>
        <span style="display:flex;align-items:center;gap:10px">
          ${importing?`<span class="hint" style="margin:0">${esc(importing)}</span>`:""}
          <button type="button" class="btn small" id="imgImportBtn"${importing?" disabled":""}>Import photos</button>
          <input type="file" id="imgImportFile" accept="image/*" multiple hidden>
        </span>
      </div>
      ${shown.length?`<div class="img-manage-grid">${shown.map(p=>`<div class="img-manage-card">
          <a href="${esc(p.url)}" target="_blank" rel="noopener" class="img-manage-thumb"><img src="${esc(p.url)}" alt="" loading="lazy"></a>
          <div class="img-manage-info">
            <div class="s">Uploaded ${esc(p.day)}</div>
            ${p.uses.length?`<div class="s img-manage-uses"><b>Used in:</b> ${p.uses.map(esc).join("; ")}</div>`:`<div class="s img-manage-unused">Not used anywhere</div>`}
          </div>
          <button type="button" class="btn small dangerous" data-img-del="${esc(p.name)}">Delete</button>
        </div>`).join("")}</div>`
      :`<p style="color:var(--muted)">${photos.length?"Every photo is in use.":"No photos have been uploaded yet."}</p>`}`;
  };
  render();
  /* Import: straight into the image store (compressed, like every other upload), nothing else.
     Each new photo goes to the top of the list as "Not used anywhere" until a post picks it. */
  const importPhotos=async files=>{
    files=[...files].filter(f=>f.type.startsWith("image/"));
    if(!files.length||importing)return;
    let added=0,failed=0;
    for(let i=0;i<files.length;i++){
      importing=`Importing ${i+1} of ${files.length}…`;
      render();
      try{
        const url=await uploadImage(files[i]);
        photos.unshift({name:url.split("/").pop(),url,day:fmtDate(new Date().toISOString().slice(0,10)),uses:[]});
        added++;
      }catch(err){
        failed++;
        console.error(err);
      }
      if(adminSection!=="images")return;
    }
    importing="";
    unusedOnly=false;
    render();
    toast(failed?`${added} imported, ${failed} couldn't be uploaded`:`${added} photo${added===1?"":"s"} added to the library`);
  };
  box.addEventListener("change",e=>{
    if(e.target.id==="imgUnusedOnly"){unusedOnly=e.target.checked;render();}
    if(e.target.id==="imgImportFile"){importPhotos(e.target.files);e.target.value="";}
  });
  section.addEventListener("dragover",e=>{if([...e.dataTransfer.types].includes("Files"))e.preventDefault();});
  section.addEventListener("drop",e=>{
    if(!e.dataTransfer.files.length)return;
    e.preventDefault();
    importPhotos(e.dataTransfer.files);
  });
  box.addEventListener("click",async e=>{
    if(e.target.id==="imgImportBtn")return $("#imgImportFile").click();
    const btn=e.target.closest("[data-img-del]");if(!btn)return;
    const photo=photos.find(p=>p.name===btn.dataset.imgDel);
    const warning=photo.uses.length
      ?`This photo is still used in:\n\n• ${photo.uses.join("\n• ")}\n\nDeleting it will leave a gap in those places. Delete it anyway?`
      :"Delete this photo for good? This can't be undone.";
    if(!confirm(warning))return;
    btn.disabled=true;
    btn.textContent="Deleting…";
    /* a refused delete comes back as an empty list rather than an error */
    const {data,error}=await store.remove([photo.name]);
    if(error||!data?.length){
      btn.disabled=false;
      btn.textContent="Delete";
      return toast(error?saveErrorMessage(error):"Your account isn't allowed to delete photos. Ask the webmaster if this looks wrong.");
    }
    photos.splice(photos.indexOf(photo),1);
    render();
    toast("Photo deleted");
  });
}

/* Set or change your own password. Someone who has forgotten theirs signs in with an emailed link
   first, so no separate "forgotten password" email is needed. */
const PW_MIN=12;
function showPasswordForm(){
  $("#adminMain").innerHTML=`<h2>Change password</h2>
    <div class="admin-note">Choose a new password of at least ${PW_MIN} characters. You can still sign in with an emailed link whenever you like.</div>
    <form class="stack" id="pwForm" style="max-width:420px">
      <label class="f">New password<input type="password" name="pw" required minlength="${PW_MIN}" autocomplete="new-password"></label>
      <label class="f">Type it again<input type="password" name="pw2" required minlength="${PW_MIN}" autocomplete="new-password"></label>
      <div><button class="btn" type="submit">Save new password</button></div>
    </form>`;
  $("#pwForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(e.target),pw=f.get("pw");
    if(pw!==f.get("pw2"))return toast("The two passwords don't match");
    const btn=e.target.querySelector("button");btn.disabled=true;
    const {error}=await sb.auth.updateUser({password:pw});
    btn.disabled=false;
    if(error)return toast(/reauthentic|recent/i.test(error.message||"")?"For safety, sign out and back in with an emailed link, then change it straight away.":/same|different/i.test(error.message||"")?"That's your current password. Choose a different one.":`Couldn't change it: ${error.message}`);
    e.target.reset();
    toast("Password changed");
  });
}

/* ================= POSTING ACCESS (webmaster) =================
   Who can sign in to the members' area. Removing a row takes effect at once: every save checks
   the members table, and the next page load signs them out. The sign-in itself (Supabase
   Authentication) can't be created from the browser, so adding someone is a two-step job. */
const ACCESS_ROLES=["poster","membership","webmaster"];
async function showAccessSection(){
  const main=$("#adminMain"),name=SECTION_META.access.name;
  main.innerHTML=`<h2>${name}</h2><p style="color:var(--muted);margin-top:16px">Loading…</p>`;
  const {data,error}=await sb.from("members").select("*").order("created_at",{ascending:true});
  if(adminSection!=="access")return;
  if(error){main.innerHTML=`<h2>${name}</h2><div class="admin-note">Couldn't load the list: ${esc(error.message)}</div>`;return;}
  /* before migration 024 a webmaster can only read their own row */
  const ready=data.some(m=>m.email.toLowerCase()!==session.email.toLowerCase());
  const roleName=r=>ROLES[r]?ROLES[r].label:r;
  main.innerHTML=`<h2>${name}</h2>
    <div class="admin-note">Everyone who can sign in to the admin area. <strong>Club Posters</strong> can post and edit every kind of feed item and change the calendar colours, but nothing goes live until someone else approves it. <strong>Membership Team</strong> accounts only see the Join Us enquiries (and the Member Guides). <strong>Webmasters</strong> can change everything, publish straight away and manage this list. Removing someone stops them straight away.</div>
    ${ready?"":`<div class="admin-note">Only your own account shows until the webmaster runs <code>supabase/migrations/024_peer_review.sql</code> in the Supabase SQL Editor.</div>`}
    ${data.map(m=>{const me=m.email.toLowerCase()===session.email.toLowerCase();
      return `<div class="item-row"><div><div class="t">${esc(m.label||roleName(m.role))}${me?" (you)":""}</div>
        <div class="s">${esc(m.email)} · ${esc(roleName(m.role))}</div></div>
        <div class="acts">${me?"":`<button class="btn small dangerous" data-remove="${esc(m.email)}">Remove</button>`}</div></div>`;}).join("")}
    <h3 class="admin-sub">Add someone</h3>
    <form class="stack" id="accessForm">
      <label class="f">Their email address<input type="email" name="email" required autocomplete="off" placeholder="name@example.com"></label>
      <label class="f">Their name (shown as "Signed in as …")<input name="label" required maxlength="60" placeholder="Jane Smith"></label>
      <label class="f">Access<select name="role">${ACCESS_ROLES.map(r=>`<option value="${r}">${esc(ROLES[r].label)} — ${esc(ROLES[r].desc)}</option>`).join("")}</select></label>
      <div><button class="btn" type="submit">Give access</button></div>
    </form>
    <div class="admin-note" style="margin-top:16px"><strong>Then create their sign-in:</strong> in Supabase, open Authentication → Users → Add user → Create new user, enter the same email and a password of 12+ characters, and tick <em>Auto Confirm User</em>. Send them the password separately from this site's address. They can sign in with that password or with an emailed link.</div>`;
  $("#accessForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const f=new FormData(e.target),email=f.get("email").trim().toLowerCase(),role=f.get("role");
    if(!ACCESS_ROLES.includes(role))return;
    const btn=e.target.querySelector('button[type="submit"]');btn.disabled=true;
    const {error}=await sb.from("members").upsert({email,role,label:f.get("label").trim(),feed_types:null});
    btn.disabled=false;
    if(error)return toast(saveErrorMessage(error));
    toast(`${email} added — now create their sign-in in Supabase`);
    showAccessSection();
  });
  main.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",async()=>{
    const email=b.dataset.remove;
    if(!confirm(`Remove ${email}? They won't be able to post or edit anything from now on. Their past posts stay on the site.`))return;
    const {data:gone,error}=await sb.from("members").delete().eq("email",email).select();
    if(error)return toast(saveErrorMessage(error));
    if(!gone.length)return toast("Couldn't remove them: run migration 024 first");
    toast(`${email} removed`);
    showAccessSection();
  }));
}

/* ================= TRIAL ENQUIRIES =================
   Back-up record of Join Us enquiries (each one is also emailed to the club). Only Membership
   and Webmaster accounts can read or delete them -- the database enforces that (migration 035). */
const ENQUIRY_PATHS={lessons:"Academy (swim lesson stage)",competitive:"Competitive swimmer (squad trial)",masters:"Masters"};
async function showEnquiriesSection(){
  const main=$("#adminMain"),name=SECTION_META.enquiries.name;
  main.innerHTML=`<h2>${name}</h2><p style="color:var(--muted);margin-top:16px">Loading…</p>`;
  const {data,error}=await sb.from("enquiries").select("*").order("received_at",{ascending:false}).limit(500);
  if(adminSection!=="enquiries")return;
  const intro=`<div class="admin-note">Every enquiry from the public <em>Join Us</em> form is emailed to <strong>info@phoenixbasildonsc.org</strong> and also kept here as a record. Only the Membership Team and Webmasters can see this list. They include children's details, so please <strong>delete each one once it's been dealt with</strong>.</div>`;
  if(error){
    main.innerHTML=`<h2>${name}</h2>${intro}<div class="admin-note">The enquiry record isn't set up in the database yet. The webmaster needs to run <code>supabase/migrations/035_enquiries.sql</code> in the Supabase SQL Editor. Enquiries are still being emailed in the meantime. (${esc(error.message)})</div>`;
    return;
  }
  const when=d=>new Date(d).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  const dob=d=>d?d.split("-").reverse().join("/"):"";
  const missed=data.filter(q=>!q.emailed).length;
  main.innerHTML=`<h2>${name}</h2>${intro}
    ${missed?`<div class="admin-note"><strong>⚠ ${missed} enquir${missed===1?"y":"ies"} below didn't go out by email</strong> (marked ⚠). The person was asked to email it themselves, but may not have, so check these have been answered.</div>`:""}
    ${data.length?data.map(q=>{
      const bits=[q.parent&&`Parent: ${esc(q.parent)}`,`<a href="mailto:${esc(q.email)}" style="display:inline;padding:0">${esc(q.email)}</a>`,
        q.dob&&`DOB ${dob(q.dob)}`,q.stage&&esc(q.stage),q.se_no&&`SE ${esc(q.se_no)}`,q.level&&esc(q.level)].filter(Boolean);
      return `<div class="item-row"><div style="flex:1;min-width:220px">
        <div class="t">${q.emailed?"":`<span title="The email to the club didn't send">⚠ </span>`}${esc(q.swimmer)} — ${esc(ENQUIRY_PATHS[q.pathway]||q.pathway)}</div>
        <div class="s">${bits.join(" · ")}</div>
        <div class="s">Received ${when(q.received_at)}${q.emailed?"":" · <strong>email didn't send</strong>"}</div>
        ${q.notes?`<div class="s" style="white-space:pre-wrap;margin-top:6px;color:var(--text)">“${esc(q.notes)}”</div>`:""}
      </div><div class="acts">
        <a class="btn small" href="mailto:${esc(q.email)}?subject=${encodeURIComponent("Your enquiry to Basildon & Phoenix SC")}">Reply</a>
        <button class="btn small dangerous" data-del-enquiry="${q.id}">Delete</button>
      </div></div>`;}).join("")
    :`<p style="color:var(--muted)">No enquiries on record.</p>`}`;
  main.querySelectorAll("[data-del-enquiry]").forEach(b=>b.addEventListener("click",async()=>{
    if(!confirm("Delete this enquiry from the record? It can't be undone. (The email copy in the inbox isn't affected.)"))return;
    b.disabled=true;
    const {data:gone,error}=await sb.from("enquiries").delete().eq("id",Number(b.dataset.delEnquiry)).select("id");
    if(error||!gone.length){b.disabled=false;return toast(error?saveErrorMessage(error):"Couldn't delete it — you may not have access");}
    toast("Enquiry deleted");
    showEnquiriesSection();
  }));
}

async function showInstagramSection(){
  const main=$("#adminMain"),name=SECTION_META.instagram.name;
  main.innerHTML=`<h2>${name}</h2><p style="color:var(--muted);margin-top:16px">Loading…</p>`;
  let settings;
  try{settings=await loadInstagramSettings();}
  catch(e){
    if(adminSection!=="instagram")return;
    main.innerHTML=`<h2>${name}</h2>
      <div class="admin-note">The Instagram settings haven't been set up in the database yet. The webmaster needs to run <code>supabase/migrations/014_instagram_settings.sql</code> in the Supabase SQL Editor. (${esc(e.message||e)})</div>`;
    return;
  }
  /* the loads above are async -- if someone clicked another section meanwhile, leave it be */
  if(adminSection!=="instagram")return;
  /* opt-in once 042 is run: the list saved is the posts shown; before that, the posts hidden */
  const optIn=settings.optIn,col=optIn?"shown_posts":"hidden_posts";
  let saved=optIn?settings.shown:settings.hidden;
  const isShown=id=>optIn?saved.includes(id):!saved.includes(id);
  const feedUrl=settings.feedId?`https://feeds.behold.so/${settings.feedId}`:"";
  main.innerHTML=`<h2>${name}</h2>
    <div class="admin-note">The News page can show a row of the club's Instagram posts, brought in through a free service called Behold. Not every Instagram post suits the website, so <strong>nothing goes on the site until you choose it</strong>: tick <em>Show on website</em> on the posts you want. Changes publish straight away.</div>
    ${optIn?"":`<div class="admin-note">The database hasn't been updated for this yet, so for now every post shows unless it's unticked. The webmaster needs to run <code>supabase/migrations/042_instagram_opt_in.sql</code> in the Supabase SQL Editor. After that, new posts stay off the site until ticked (and the row is empty until someone ticks some).</div>`}
    <details class="ig-setup"${settings.feedId?"":" open"}>
      <summary>How to connect the club's Instagram (one-off setup)</summary>
      <div class="ig-setup-body">${IG_SETUP_HTML}</div>
    </details>
    <form class="stack" id="igFeedForm" style="margin-top:22px">
      <label class="f">Behold feed link<input name="feed" value="${esc(feedUrl)}" placeholder="https://feeds.behold.so/…" autocomplete="off"></label>
      <p class="hint" style="margin-top:-8px">Paste the whole link or just the code at the end. Clear the box and save to turn the Instagram row off.</p>
      <div><button class="btn" type="submit">Save feed link</button></div>
    </form>
    <h3 class="admin-sub">Posts</h3>
    <div id="igPosts">${settings.feedId?`<p style="color:var(--muted)">Loading posts from Instagram…</p>`
      :`<p style="color:var(--muted)">Once the feed link is saved, the latest posts appear here, each with a tick to show or hide it.</p>`}</div>`;

  $("#igFeedForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const raw=e.target.feed.value.trim(),id=beholdFeedId(raw);
    if(raw&&!id)return toast("That doesn't look like a Behold feed link");
    const btn=e.target.querySelector('button[type="submit"]');
    btn.disabled=true;
    try{
      /* check the feed actually answers before publishing it, so a typo can't blank the row */
      if(id)await fetchBeholdPosts(id);
      const {error}=await sb.from("instagram_settings").upsert({id:1,feed_id:id||null});
      if(error)throw new Error(saveErrorMessage(error));
      toast(id?(optIn?"Feed saved — tick the posts you want on the News page":"Feed saved — Instagram posts are now on the News page"):"Instagram row turned off");
      showInstagramSection();
    }catch(err){toast(err.message||"Couldn't save the feed link");btn.disabled=false;}
  });

  if(!settings.feedId)return;
  const list=$("#igPosts");
  let posts;
  try{posts=await fetchBeholdPosts(settings.feedId);}
  catch(e){list.innerHTML=`<p style="color:var(--muted)">Couldn't load the posts from Behold: ${esc(e.message)}. Check the feed link above, or try again later.</p>`;return;}
  if(!posts.length){list.innerHTML=`<p style="color:var(--muted)">Behold hasn't returned any posts yet. If the account was only just connected, give it a little while.</p>`;return;}
  list.innerHTML=`<p class="hint" style="margin-bottom:12px">Newest first. The News page shows the newest ${IG_MAX_POSTS} ticked posts.</p>`+posts.map(p=>{
    const img=igPostImage(p),badge=igPostBadge(p),day=(p.timestamp||"").slice(0,10),shown=isShown(p.id);
    return `<div class="item-row ig-admin-row${shown?"":" is-hidden"}">
      <div class="ig-admin-post">
        ${img?`<img src="${esc(img)}" alt="" loading="lazy">`:`<span class="ig-admin-noimg"></span>`}
        <div><div class="t">${day?esc(fmtDate(day)):"Instagram post"}${badge?` · ${badge}`:""}</div>
          <div class="s ig-admin-caption">${esc(igPostCaption(p))||"<em>No caption</em>"}</div>
          <a class="s" href="${esc(p.permalink)}" target="_blank" rel="noopener">Open on Instagram ↗</a></div>
      </div>
      <label class="f checkbox-f"><input type="checkbox" data-ig-post="${esc(p.id)}"${shown?" checked":""}> Show on website</label>
    </div>`;
  }).join("");
  /* Saves are queued one after another so two quick ticks can't each start from the same old
     list and undo each other. */
  let queue=Promise.resolve();
  list.addEventListener("change",e=>{
    const box=e.target.closest("[data-ig-post]");if(!box)return;
    const id=box.dataset.igPost,show=box.checked,row=box.closest(".ig-admin-row");
    row.classList.toggle("is-hidden",!show);
    queue=queue.then(async()=>{
      /* opt-in: showing adds to the list; opt-out (pre-042): showing removes from it */
      const add=optIn?show:!show;
      const next=add?[...new Set([...saved,id])]:saved.filter(h=>h!==id);
      const {error}=await sb.from("instagram_settings").upsert({id:1,[col]:next});
      if(error){box.checked=!show;row.classList.toggle("is-hidden",show);return toast(saveErrorMessage(error));}
      saved=next;
      toast(show?"Showing on the News page":"Hidden from the News page");
    });
  });
}

/* Photos go to the shared image store, so every visitor loads the same file rather than a
   copy embedded in each item. Compressed first — see compressImage in core.js. */
async function uploadImage(file){
  const dataUrl=await compressImage(file);
  const blob=await(await fetch(dataUrl)).blob();
  const name=`${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const {error}=await sb.storage.from("site-images").upload(name,blob,{contentType:"image/jpeg",cacheControl:"31536000"});
  if(error)throw new Error(saveErrorMessage(error));
  return sb.storage.from("site-images").getPublicUrl(name).data.publicUrl;
}

/* Gala PDFs (results, entry packs, meet documents) go to their own store ("documents", migration
   031), kept under the file's own name (tidied) so the link and the download still read as e.g.
   "2026-Autumn-Meet-Results.pdf". folder: "results" or "meet-docs". */
async function uploadPdf(file,folder="results"){
  if(file.type!=="application/pdf"&&!/\.pdf$/i.test(file.name))throw new Error("That isn't a PDF — please choose a .pdf file");
  if(file.size>25*1024*1024)throw new Error("That PDF is over 25 MB — too big to upload");
  const base=file.name.replace(/\.pdf$/i,"").replace(/[^\w.-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,80)||"document";
  const name=`${folder}/${Date.now()}-${base}.pdf`;
  const {error}=await sb.storage.from("documents").upload(name,file,{contentType:"application/pdf",cacheControl:"31536000"});
  if(error){
    if(/bucket not found/i.test(error.message||""))throw new Error("PDF uploads need a one-off database update (migration 031) first");
    throw new Error(saveErrorMessage(error));
  }
  return sb.storage.from("documents").getPublicUrl(name).data.publicUrl;
}
/* A PDF's file name as a line's name: "2026_Meet-Conditions_v2.pdf" -> "2026 Meet Conditions v2" */
const pdfTitle=file=>file.name.replace(/\.pdf$/i,"").replace(/[_-]+/g," ").replace(/\s+/g," ").trim()||"Document";

/* The photo library: every photo already in the image store, newest first, so a picture can be
   used again without uploading it twice. Nothing ever deletes from the store, so sharing a photo
   between items is safe, and framing lives in each item's copy of the link, so every use frames
   it separately. Resolves with the chosen links (in the order picked), or null if cancelled. */
const LIBRARY_PAGE=60;
function pickLibraryImages({single=false}={}){
  return new Promise(resolve=>{
    let overlay=document.getElementById("libraryOverlay");
    if(!overlay){
      overlay=document.createElement("div");
      overlay.id="libraryOverlay";
      overlay.className="preview-overlay";
      document.body.appendChild(overlay);
    }
    overlay.innerHTML=`<div class="preview-overlay-inner" role="dialog" aria-label="Choose from the photo library">
      <div class="preview-overlay-bar">
        <span>${single?"Choose a photo":"Choose photos"}</span>
        <span style="display:flex;gap:8px">
          <button type="button" class="btn small ghost" data-act="cancel">Cancel</button>
          ${single?"":`<button type="button" class="btn small" data-act="done" disabled>Add photos</button>`}
        </span>
      </div>
      <div class="library-body">
        <p class="hint" style="margin:0">Every photo already uploaded to the site, newest first. ${single?"Tap one to use it.":"Tap to pick one or more — they're added in the order you pick them."}</p>
        <div class="library-grid" id="libraryGrid"></div>
        <p class="hint" id="libraryStatus" style="margin:0">Loading…</p>
        <button type="button" class="btn small ghost library-more" data-act="more" hidden>Load more</button>
      </div>
    </div>`;
    const q=sel=>overlay.querySelector(sel);
    const grid=q("#libraryGrid"),status=q("#libraryStatus"),more=q("[data-act=more]"),done=q("[data-act=done]");
    const store=sb.storage.from("site-images");
    const chosen=[];
    let offset=0;
    const load=async()=>{
      more.hidden=true;
      status.hidden=false;
      status.textContent="Loading…";
      const {data,error}=await store.list("",{limit:LIBRARY_PAGE,offset,sortBy:{column:"created_at",order:"desc"}});
      if(error){status.textContent=`Couldn't load the library: ${saveErrorMessage(error)}`;return;}
      offset+=data.length;
      /* folders come back without an id; Supabase's ".emptyFolderPlaceholder" isn't a photo */
      grid.insertAdjacentHTML("beforeend",data.filter(f=>f.id&&!f.name.startsWith(".")).map(f=>{
        const url=store.getPublicUrl(f.name).data.publicUrl,day=fmtDate((f.created_at||"").slice(0,10));
        return `<button type="button" class="library-item" data-url="${esc(url)}" aria-label="Photo uploaded ${esc(day)}">
          <img src="${esc(url)}" alt="" loading="lazy"><span class="library-num"></span><span class="library-date">${esc(day)}</span></button>`;
      }).join(""));
      status.hidden=grid.children.length>0;
      status.textContent="No photos have been uploaded yet.";
      more.hidden=data.length<LIBRARY_PAGE;
    };
    const paint=()=>{
      grid.querySelectorAll("[data-url]").forEach(b=>{
        const i=chosen.indexOf(b.dataset.url);
        b.classList.toggle("on",i>=0);
        b.querySelector(".library-num").textContent=i>=0?i+1:"";
      });
      done.disabled=!chosen.length;
      done.textContent=chosen.length>1?`Add ${chosen.length} photos`:chosen.length?"Add 1 photo":"Add photos";
    };
    const close=result=>{
      overlay.classList.remove("open");
      document.removeEventListener("keydown",onKey);
      resolve(result);
    };
    const onKey=e=>{if(e.key==="Escape")close(null);};
    document.addEventListener("keydown",onKey);
    overlay.onclick=e=>{
      if(e.target===overlay)return close(null);
      const item=e.target.closest("[data-url]");
      if(item){
        if(single)return close([item.dataset.url]);
        const i=chosen.indexOf(item.dataset.url);
        if(i>=0)chosen.splice(i,1);else chosen.push(item.dataset.url);
        return paint();
      }
      const act=e.target.closest("[data-act]")?.dataset.act;
      if(act==="cancel")return close(null);
      if(act==="done")return close(chosen.slice());
      if(act==="more")load();
    };
    overlay.classList.add("open");
    overlay.scrollTop=0;
    load();
  });
}
/* Adds library photos to a list, skipping any it already has (whatever their framing). */
const addNewPhotos=(list,urls)=>{
  for(const u of urls)if(!list.some(p=>String(p).split("#")[0]===u))list.push(u);
};
/* The library opens over the text editor, so remember where the caret was and put the photos there. */
async function insertLibraryImages(editor){
  const sel=getSelection();
  const range=sel.rangeCount&&editor.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null;
  const urls=await pickLibraryImages();
  if(!urls)return;
  editor.focus();
  if(range){sel.removeAllRanges();sel.addRange(range);}
  document.execCommand("insertHTML",false,urls.map(u=>`<img src="${esc(u)}" alt="">`).join(""));
}

/* ================= INIT =================
   A sign-in link lands back on this page with the session in the URL; supabase-js picks it
   up, so just ask who is signed in, then match them to their row in the members table. */
/* Sign out after an hour without any clicks or typing, so a session left open on a shared
   computer doesn't stay open. The time of the last activity is kept in localStorage, so it
   also applies when the page is closed and reopened later. */
const IDLE_LIMIT=60*60*1000, IDLE_KEY="bpsc_members_active";
const IDLE_MESSAGE="You were signed out after an hour without activity. Sign in again to carry on.";
let idleMarked=0;
function markActive(){
  if(Date.now()-idleMarked<15000)return;
  idleMarked=Date.now();
  try{localStorage.setItem(IDLE_KEY,String(idleMarked));}catch(err){}
}
function idleExpired(auth){
  let seen=0;try{seen=Number(localStorage.getItem(IDLE_KEY))||0;}catch(err){}
  /* a fresh sign-in counts as activity, whatever an earlier visit left behind */
  seen=Math.max(seen,idleMarked,Date.parse(auth.user.last_sign_in_at)||0);
  return Date.now()-seen>IDLE_LIMIT;
}
/* arriving from a sign-in link: the address still carries the sign-in details at this point */
if(/access_token=|[?&]code=/.test(location.href))markActive();
["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{if(session)markActive();},true));
setInterval(async()=>{
  if(!session)return;
  const {data:{session:auth}}=await sb.auth.getSession();
  if(!auth||!idleExpired(auth))return;
  await sb.auth.signOut();session=null;renderLogin(IDLE_MESSAGE);
},30000);

async function start(){
  const {data:{session:auth}}=await sb.auth.getSession();
  if(!auth)return renderLogin();
  if(idleExpired(auth)){await sb.auth.signOut();return renderLogin(IDLE_MESSAGE);}
  markActive();
  const {data:member,error}=await sb.from("members").select("*").ilike("email",auth.user.email).maybeSingle();
  if(error)return renderLogin(`Couldn't check your account: ${error.message}`);
  if(!member||!ROLES[member.role]){
    await sb.auth.signOut();
    return renderLogin(`${auth.user.email} isn't set up as a club editor yet. Ask the webmaster to add you.`);
  }
  const defaults=ROLES[member.role];
  session={email:member.email,role:{...defaults,key:member.role,label:member.label||defaults.label,feedTypes:member.feed_types||defaults.feedTypes||[]}};
  adminSection=session.role.sections[0];
  /* clear out anything binned over 7 days ago (migration 025; harmless if not run yet) */
  await sb.rpc("purge_recycle_bin").then(()=>{},()=>{});
  try{await Promise.all([loadContent(),checkFeedLateCols(),
    sb.rpc("feed_drafts_ready").then(r=>{feedDraftsReady=r.data===true;},()=>{}),
    loadTemplates().catch(()=>{feedTemplates=null;})]);}
  catch(e){return renderLogin(`Couldn't load the club content: ${e.message}`);}
  renderAdminShell();
}
start();
