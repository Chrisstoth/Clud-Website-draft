/* ================= CONTENT STORE =================
   Published content lives in a Supabase (Postgres) database, so an edit made by one
   volunteer is seen by everyone, on every device. This file holds the connection, the
   translation between database rows and the shapes the pages expect, and the loader the
   public pages call before rendering. The editing itself lives in members.js. */
const SUPABASE_URL="https://nvffahmkeekrrvocofod.supabase.co";
/* Publishable key: designed to sit in public code. It grants only what the database's
   row-level security policies allow — anyone may read, only club accounts may write. */
const SUPABASE_KEY="sb_publishable_9bXGN9SgfDyO7UUo9iKtVQ_8eCKHt82";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

/* Locations offered in the timetable editor's location list. */
const TT_LOC={lc:"BSV Long Course",deep:"BSV Short Course – Deep End",shallow:"BSV Short Course – Shallow End",bill:"Billericay Pool",land:"BSV Meeting Room"};

/* In-memory copy of what is published, filled by loadContent() on every page load. */
const DB={feed:[],bin:[],coaches:[],squads:[],topics:[],roles:[],newsDefaults:[],welfare:[],committee:[],partners:null,guides:null,squadDetails:null,themes:null};

/* The database uses snake_case columns and spells the three meet types as separate
   values; the pages were written against these camelCase names, so translate at the edge. */
const FEED_FIELDS={type:"type",title:"title",start:"start_date",end:"end_date",host:"host",league:"league",level:"level",license:"license",poolType:"pool_type",venue:"venue",closing:"closing",status:"status",entryUrl:"entry_url",entryPackUrl:"entry_pack_url",officialsUrl:"officials_url",volunteerUrl:"volunteer_url",resultsUrl:"results_url",liveUrl:"live_url",streamUrl:"stream_url",leagueUrl:"league_url",docLinks:"doc_links",notes:"notes",blurb:"blurb",link:"link",color:"color",note:"note",img:"img",photos:"photos",body:"body",visible:"visible",heroCard:"hero_card",heroPhotos:"hero_photos",pinUntil:"pin_until",topics:"topics",raceDays:"race_days",homepageMode:"homepage_mode",bumpedAt:"bumped_at",masters:"masters",closure:"closure",untilTime:"until_time"};
/* Highlight colours a meet's documents & links line can be given, so one that matters (a changed
   warm-up time, a late programme) stands out. The key is stored on the link; "" is no highlight. */
const LINK_HIGHLIGHTS=[["","No highlight"],["orange","Orange"],["yellow","Yellow"],["green","Green"],["blue","Blue"],["red","Red"]];
const FEED_TYPE_TO_ROW={meet:"meet",externalMeet:"external_meet",teamMeet:"team_meet",social:"social",news:"news",training:"training"};
const FEED_TYPE_FROM_ROW=Object.fromEntries(Object.entries(FEED_TYPE_TO_ROW).map(([k,v])=>[v,k]));

function feedFromRow(row){
  const it={id:row.id,type:FEED_TYPE_FROM_ROW[row.type]};
  for(const [key,col] of Object.entries(FEED_FIELDS))if(key!=="type"&&row[col]!==null)it[key]=row[col];
  /* The day it was first saved (read-only, never written back): tells the homepage whether a news
     story was written ahead of its date -- i.e. it's about something coming up (renderHeroFeed). */
  if(row.created_at){it.created=isoDay(new Date(row.created_at));it.createdAt=row.created_at;}
  /* Read-only, like created: the gala this news article is about (migrations 022, 029). */
  if(row.source_meet_id)it.sourceMeetId=row.source_meet_id;
  /* Read-only peer review (migration 024): the database sets these on every save. */
  if(row.review)it.review=row.review;
  if(row.submitted_by)it.submittedBy=row.submitted_by;
  if(row.approved_by)it.approvedBy=row.approved_by;
  /* Read-only recycle bin (migration 025) */
  if(row.deleted_at){it.deletedAt=row.deleted_at;it.deletedBy=row.deleted_by||"";}
  /* Read-only slideshow place (migration 027): changed only by set_slide_pin / reorder_slides. */
  if(row.hero_at)it.heroAt=row.hero_at;
  if(typeof row.pinned==="boolean")it.pinned=row.pinned;
  /* Read-only (migration 030): taken off the slideshow by the red cross, via set_slide_off. */
  if(row.off_slideshow)it.offSlideshow=true;
  return it;
}
function feedToRow(it){
  const row={type:FEED_TYPE_TO_ROW[it.type]};
  for(const [key,col] of Object.entries(FEED_FIELDS))if(key!=="type")row[col]=it[key]===""||it[key]===undefined?null:it[key];
  /* "visible", "photos", "doc_links" and "topics" are not-null columns; types whose form has no
     visibility checkbox, gallery, link list or tag picker never set them, so fill in the column
     default rather than writing a null the database would reject. */
  if(row.visible===null)row.visible=true;
  if(row.photos===null)row.photos=[];
  if(row.doc_links===null)row.doc_links=[];
  if(row.topics===null)row.topics=[];
  if(Array.isArray(row.race_days)&&!row.race_days.length)row.race_days=null;
  if(row.masters===null)row.masters=false;
  if(row.closure===null)row.closure=false;
  /* columns from a migration that may not have been run yet: leave them out rather than have
     every save fail with "column not found" (see checkFeedLateCols) */
  if(!feedLateColsReady)Object.values(FEED_LATE_COLS).forEach(c=>delete row[c]);
  if(!feedStreamColReady)delete row.stream_url;
  if(!feedPackColReady)delete row.entry_pack_url;
  if(!feedBumpColReady)delete row.bumped_at;
  if(!feedMastersColReady)delete row.masters;
  if(!feedClosureColsReady){delete row.closure;delete row.until_time;}
  return row;
}
/* Galas' racing days and homepage style (migration 021). The members' area asks once, at sign-in,
   whether the columns exist yet; until it knows they do, saves leave them out. */
const FEED_LATE_COLS={raceDays:"race_days",homepageMode:"homepage_mode"};
let feedLateColsReady=false;
/* A gala's live stream link (migration 023), checked on its own so a site that has run 021 but not
   023 can still save racing days. */
let feedStreamColReady=false;
/* A gala's entry pack, kept apart from its entry link (migration 034), checked on its own likewise. */
let feedPackColReady=false;
/* "Bump to the top" for an edited news story (migration 026), checked on its own likewise. */
let feedBumpColReady=false;
/* The arranged homepage slideshow (migration 027): until it's there the members' area shows the
   slideshow without the pin and up/down buttons. */
let feedSlideColsReady=false;
/* Taking a post off the slideshow (migration 030): until it's there, no red cross. */
let feedSlideOffReady=false;
/* A gala ticked as a Masters gala (migration 036), checked on its own likewise. */
let feedMastersColReady=false;
/* A training change's pool closure tick box and "until" time (migration 040), likewise. */
let feedClosureColsReady=false;
async function checkFeedLateCols(){
  const [late,stream,pack,bump,slide,off,masters,closure]=await Promise.all([
    sb.from("feed").select(Object.values(FEED_LATE_COLS).join(",")).limit(1),
    sb.from("feed").select("stream_url").limit(1),
    sb.from("feed").select("entry_pack_url").limit(1),
    sb.from("feed").select("bumped_at").limit(1),
    sb.from("feed").select("hero_at,pinned").limit(1),
    sb.from("feed").select("off_slideshow").limit(1),
    sb.from("feed").select("masters").limit(1),
    sb.from("feed").select("closure,until_time").limit(1)]);
  feedLateColsReady=!late.error;
  feedStreamColReady=!stream.error;
  feedPackColReady=!pack.error;
  feedBumpColReady=!bump.error;
  feedSlideColsReady=!slide.error;
  feedSlideOffReady=!off.error;
  feedMastersColReady=!masters.error;
  feedClosureColsReady=!closure.error;
  return feedLateColsReady;
}
const coachFromRow=r=>({id:r.id,name:r.name,role:r.role,quals:r.quals||"",squads:r.squads||[],photo:r.photo||"",bio:r.bio||"",sortOrder:r.sort_order??0});
const coachToRow=c=>({name:c.name,role:c.role,quals:c.quals||null,squads:c.squads||[],photo:c.photo||null,bio:c.bio||null});
const squadFromRow=r=>({id:r.id,name:r.name,lead:r.lead||"",sessions:r.sessions||[]});
const squadToRow=s=>({name:s.name,lead:s.lead||null,sessions:s.sessions||[]});
/* The words on the Coaches & Squads page's Squads tab, one row per squad by name (migration 028). */
const squadDetailFromRow=r=>({key:r.key,age:r.age_label||"",level:r.level||"",blurb:r.blurb||"",competitive:!!r.competitive});
const squadDetailToRow=d=>({key:d.key,age_label:d.age||null,level:d.level||null,blurb:d.blurb||null,competitive:!!d.competitive});
const topicFromRow=r=>({id:r.id,name:r.name});
const topicToRow=t=>({name:t.name});
const roleFromRow=r=>({id:r.id,title:r.title,category:r.category||"volunteering",commitment:r.commitment||"",training:r.training||"",blurb:r.blurb});
const roleToRow=r=>({title:r.title,category:r.category||"volunteering",commitment:r.commitment||null,training:r.training||null,blurb:r.blurb});
const pictureFromRow=r=>({id:r.id,key:r.key,label:r.label,icon:r.icon||"",bg:r.bg||"",img:r.img||""});
const pictureToRow=p=>({key:p.key,label:p.label,icon:p.icon||null,bg:p.bg||null,img:p.img||null});
const welfareFromRow=r=>({id:r.id,body:r.body||""});
const welfareToRow=w=>({body:w.body||""});
const committeeFromRow=r=>({id:r.id,title:r.title,tier:r.tier||"committee",person:r.person||"",email:r.email||"",photo:r.photo||"",summary:r.summary||"",commitment:r.commitment||"",skills:r.skills||[],duties:r.duties||[]});
const partnerFromRow=r=>({id:r.id,name:r.name,url:r.url||"",sortOrder:r.sort_order??0});
const partnerToRow=p=>({name:p.name,url:partnerUrl(p.url)||null,...(p.sortOrder!==undefined&&{sort_order:p.sortOrder})});
/* Partner links are typed in by hand: "www.arena.com" is taken to mean https://, and anything
   that isn't an ordinary web address (a typo, or a javascript: link) is dropped rather than linked. */
function partnerUrl(u){
  const s=String(u||"").trim();
  if(!s)return "";
  const full=/^[a-z][a-z0-9+.-]*:/i.test(s)?s:"https://"+s.replace(/^\/+/,"");
  try{const x=new URL(full);return /^https?:$/.test(x.protocol)&&x.hostname.includes(".")?x.href:"";}catch(e){return "";}
}
const guideFromRow=r=>({id:r.id,slug:r.slug,title:r.title,body:r.body||"",sortOrder:r.sort_order??0});
/* slug is only written when a guide is created -- a rename mustn't break links to it */
const guideToRow=g=>({title:g.title,body:g.body||"",...(g.slug&&{slug:g.slug}),...(g.sortOrder!==undefined&&{sort_order:g.sortOrder})});
const committeeToRow=c=>({title:c.title,tier:c.tier||"committee",person:c.person||null,email:c.email||null,photo:c.photo||null,summary:c.summary||null,commitment:c.commitment||null,skills:c.skills||[],duties:c.duties||[]});

/* ================= SEASONAL THEMES =================
   A light-touch dressing for the public site (migration 032): the stripe under the header and
   above the footer, a badge on the logo, the lane-rope dividers, and an optional message ribbon.
   Each look's colours live in site.css (body.season-<key>); "snow" also snows on the homepage. */
const THEME_LOOKS={
  christmas:{label:"Christmas",icon:"🎄",snow:true},
  easter:{label:"Easter pastels",icon:"🐣"},
  summer:{label:"Summer sun",icon:"☀️"},
  icy:{label:"Icy blue (winter meets)",icon:"❄️",snow:true},
  gold:{label:"Gold medal (summer meets)",icon:"🏅"},
  finals:{label:"Finals (chequered flag)",icon:"🏆"},
  halloween:{label:"Halloween",icon:"🎃"},
  club:{label:"Club colours",icon:"🎉"}
};
const THEME_MODES=[["off","Off"],["on","On now — until someone switches it off"],["dates","Between the dates below"],["yearly","Between the dates below, every year"]];
const themeFromRow=r=>({id:r.id,label:r.label,look:r.look,mode:r.mode,start:r.start_date||"",end:r.end_date||"",message:r.message||"",link:r.link||"",sortOrder:r.sort_order??0});
const themeToRow=t=>({label:t.label,look:t.look,mode:t.mode,start_date:t.start||null,end_date:t.end||null,message:(t.message||"").trim()||null,link:themeLink(t.link)||null,...(t.sortOrder!==undefined&&{sort_order:t.sortOrder})});
/* A message's link is either a page on this site ("news", "open-meets#winter") or a web address,
   checked the same way as a partner's. */
function themeLink(u){
  const s=String(u||"").trim();
  if(/^[a-z0-9-]+(\.html)?([?#][^\s"'<>]*)?$/i.test(s))return s;
  return partnerUrl(s);
}
/* "yearly" compares only the month and day, so 20 Dec – 5 Jan runs over New Year every year. */
function themeShowsOn(t,day){
  if(t.mode==="on")return true;
  if(!t.start||!t.end)return false;
  if(t.mode==="dates")return t.start<=day&&day<=t.end;
  if(t.mode!=="yearly")return false;
  const md=day.slice(5),s=t.start.slice(5),e=t.end.slice(5);
  return s<=e?s<=md&&md<=e:md>=s||md<=e;
}
function themeSpanDays(t){
  const n=Math.round((Date.parse(t.end)-Date.parse(t.start))/864e5);
  return n<0?n+365:n;
}
/* One theme at a time: one switched on now beats any with dates; otherwise the shortest dates win
   (Winter Nationals inside a month of Christmas), then whichever is higher in the list. */
function activeTheme(list,day=isoToday()){
  const rank=t=>t.mode==="on"?-1:themeSpanDays(t);
  return (list||[]).filter(t=>THEME_LOOKS[t.look]&&themeShowsOn(t,day))
    .sort((a,b)=>rank(a)-rank(b)||(a.sortOrder??0)-(b.sortOrder??0))[0]||null;
}

/* Each members'-area section, and the table and translation it reads and writes. */
/* The feed is read column by column (migration 037): who posted, approved or binned an item is
   kept off the public API, so asking for "*" is refused. These are the columns the pages use --
   FEED_FIELDS plus the read-only ones feedFromRow picks up. A column added to the feed later needs
   sharing in its migration (select public.share_feed_columns();) as well as adding here. */
const FEED_READ_COLS=[...new Set(["id","created_at","source_meet_id","review","deleted_at","hero_at","pinned","off_slideshow",...Object.values(FEED_FIELDS)])].join(",");
/* The same, less the columns of the newest migration (040), for a database that hasn't run it yet:
   after 037 a "*" read is refused, so without this the whole feed would fail to load. */
const FEED_READ_COLS_OLDER=FEED_READ_COLS.split(",").filter(c=>c!=="closure"&&c!=="until_time").join(",");
const SECTIONS={
  feed:{table:"feed",from:feedFromRow,to:feedToRow,order:"start_date",cols:FEED_READ_COLS,olderCols:FEED_READ_COLS_OLDER},
  coaches:{table:"coaches",from:coachFromRow,to:coachToRow,order:"sort_order"},
  squads:{table:"squads",from:squadFromRow,to:squadToRow,order:"sort_order"},
  topics:{table:"news_topics",from:topicFromRow,to:topicToRow,order:"name"},
  roles:{table:"volunteer_roles",from:roleFromRow,to:roleToRow,order:"sort_order"},
  newsDefaults:{table:"news_defaults",from:pictureFromRow,to:pictureToRow,order:"id"},
  welfare:{table:"welfare_page",from:welfareFromRow,to:welfareToRow,order:"id"},
  committee:{table:"committee_roles",from:committeeFromRow,to:committeeToRow,order:"sort_order"},
  /* optional: if the table isn't there yet (migration 019 not run), DB.partners stays null and
     the pages keep the partner list written into their HTML, instead of the whole load failing */
  partners:{table:"partners",from:partnerFromRow,to:partnerToRow,order:"sort_order",optional:true},
  /* optional for the same reason (migration 020): the guides page keeps its HTML copy */
  guides:{table:"member_guides",from:guideFromRow,to:guideToRow,order:"sort_order",optional:true},
  /* optional (migration 028): until it's run the Squads tab keeps the wording in pathway.js */
  squadDetails:{table:"squad_details",from:squadDetailFromRow,to:squadDetailToRow,order:"key",optional:true},
  /* optional (migration 032): until it's run the site simply has no seasonal theme */
  themes:{table:"site_themes",from:themeFromRow,to:themeToRow,order:"sort_order",optional:true}
};

/* Feed items awaiting peer review (migration 024). The database already hides them from the
   public, but a signed-in club account can read them, and the public pages must still leave them
   out for that person. Only the members' area turns this on. */
let showPendingFeed=false;
async function loadContent(){
  const keys=Object.keys(SECTIONS);
  const read=(k,cols)=>sb.from(SECTIONS[k].table).select(cols).order(SECTIONS[k].order,{ascending:true,nullsFirst:false});
  /* With a column list, fall back to "*" if it's refused -- a column on the list that an older
     migration hasn't added yet, or a database from before 037 -- rather than show an empty site. */
  const readSection=async k=>{
    if(!SECTIONS[k].cols)return read(k,"*");
    const r=await read(k,SECTIONS[k].cols);
    if(!r.error)return r;
    const older=SECTIONS[k].olderCols&&await read(k,SECTIONS[k].olderCols);
    return older&&!older.error?older:read(k,"*");
  };
  const [results,names]=await Promise.all([
    Promise.all(keys.map(readSection)),
    /* the members' area alone: who posted, approved and binned each item, for club accounts only */
    showPendingFeed?sb.rpc("feed_names").then(r=>r.data||[],()=>[]):[],
    loadCalColours().catch(()=>{})]);
  const fi=keys.indexOf("feed");
  if(names.length&&results[fi].data){
    const by=new Map(names.map(n=>[n.id,n]));
    results[fi].data.forEach(row=>{const n=by.get(row.id);if(n){row.submitted_by=n.submitted_by;row.approved_by=n.approved_by;row.deleted_by=n.deleted_by;}});
  }
  const failed=results.find((r,i)=>r.error&&!SECTIONS[keys[i]].optional);
  if(failed)throw failed.error;
  keys.forEach((k,i)=>{
    if(results[i].error){console.warn(`Couldn't load ${SECTIONS[k].table}`,results[i].error);DB[k]=null;return;}
    DB[k]=results[i].data.map(SECTIONS[k].from);
  });
  /* Binned items (migration 025) only ever appear in the members' area recycle bin. */
  DB.bin=DB.feed.filter(it=>it.deletedAt);
  /* Drafts (migration 038) never leave the members' area either. */
  DB.feed=DB.feed.filter(it=>!it.deletedAt&&(showPendingFeed||(it.review!=="pending"&&it.review!=="draft")));
}

/* Join Us enquiries are emailed (send-enquiry.php) and never stored. Earlier drafts kept them
   in the browser; clear any that are left, as they hold children's names and dates of birth. */
try{localStorage.removeItem("bpsc_enquiries_v1");}catch(e){}

/* Photos come off phones at 3–12MB, far larger than any card displays them. Shrinking them
   on upload keeps pages quick to load and stops one photo filling the whole storage budget.
   JPEG (not PNG) because these are photographs, and the source may be HEIC/PNG/anything.
   Every photo a visitor sees is downloaded from Supabase Storage and counts against the free
   plan's 5 GB of (cached) egress a month, so they're kept to 1280px at 0.75: about 120–200KB,
   against 250–500KB at the 1600px / 0.8 used before November 2026. */
const IMG_MAX_EDGE=1280, IMG_QUALITY=0.75;
function compressImage(file){
  return new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(file);
    const img=new Image();
    img.onload=()=>{
      const scale=Math.min(1,IMG_MAX_EDGE/Math.max(img.width,img.height));
      const c=document.createElement("canvas");
      c.width=Math.round(img.width*scale);
      c.height=Math.round(img.height*scale);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg",IMG_QUALITY));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("That file couldn't be read as an image"));};
    img.src=url;
  });
}
const dataUrlKB=s=>Math.round(s.length*0.75/1024);

/* Resolves a news item's img field (real path/data-URL, "default:<key>" token, or empty) into
   what a box needs to draw it: {cls, style, icon} for class="thing ${r.cls}" style="${r.style}",
   plus "bg" (the plain CSS background) for the gradient defaults, which aren't photos. Shared by
   the news grid, the hero carousel and the picker. Looks defaults up live in DB.newsDefaults so
   webmaster edits to the default picture library apply immediately. A default with a real "img"
   set wins over its gradient. "pair" picks per-view framing -- see photoLook. */
function resolveNewsImage(img,pair){
  if(!img)return null;
  if(img.indexOf("default:")===0){
    const d=DB.newsDefaults.find(x=>x.key===img.slice(8));
    if(!d)return null;
    return d.img?photoLook(d.img,pair):{cls:"",style:`background:${d.bg}`,bg:d.bg,icon:d.icon};
  }
  return photoLook(img,pair);
}

/* Framing. Every place crops a photo differently -- a wide slanted strip on the homepage, near
   square on phones, 16:10 on the article page -- so an admin frames each photo separately for
   each of the four views an article is really seen in (FRAME_VIEWS): the spot that must stay in
   view (focus, percent across/down), how far to zoom in on it, or "fit" to show the whole photo
   uncropped (posters and logos). Zooming happens around the focus point, so that spot never
   drifts out of frame however far in the admin goes.

   It rides in the URL fragment, which never reaches the server: the same URL loads the same
   file everywhere and no column had to change shape. The article-page framing is the base
   ("#focus=30,70&zoom=1.6", or "#fit") and is also what small cards and thumbnails use; the other
   views are stored only where they differ from it ("&hd=20,40,1.8", "&hp=fit").  */
const ZOOM_MAX=3;
const FRAME_VIEWS=[
  {key:"hd",label:"Homepage — computer"},
  {key:"hp",label:"Homepage — phone"},
  {key:"ad",label:"Article page"},
  {key:"ap",label:"Article — phone"}
];
const FRAME_CENTRE={x:50,y:50,zoom:1,fit:false};
const okPct=n=>Number.isFinite(n)&&n>=0&&n<=100;
const clampZoom=z=>Number.isFinite(z)?Math.min(ZOOM_MAX,Math.max(1,z)):1;
function parseViewFrame(v){
  if(v==="fit")return {...FRAME_CENTRE,fit:true};
  const [x,y,z]=String(v||"").split(",").map(Number);
  return okPct(x)&&okPct(y)?{x,y,zoom:clampZoom(z),fit:false}:null;
}
const viewFrameToken=f=>f.fit?"fit":`${Math.round(f.x)},${Math.round(f.y)},${Math.round(f.zoom*100)/100}`;
/* -> {hd,hp,ad,ap}, every view filled in (falling back to the base). */
function imgFraming(url){
  const p=new URLSearchParams(String(url||"").split("#")[1]||"");
  const [x,y]=(p.get("focus")||"").split(",").map(Number);
  const base=p.has("fit")?{...FRAME_CENTRE,fit:true}
    :{...(okPct(x)&&okPct(y)?{x,y}:{x:50,y:50}),zoom:clampZoom(Number(p.get("zoom"))),fit:false};
  const views={ad:base};
  for(const k of ["hd","hp","ap"])views[k]=parseViewFrame(p.get(k))||{...base};
  return views;
}
function withFraming(url,views){
  const clean=String(url).split("#")[0];
  const b=views.ad;
  const parts=[];
  if(b.fit)parts.push("fit");
  else{
    if(Math.round(b.x)!==50||Math.round(b.y)!==50)parts.push(`focus=${Math.round(b.x)},${Math.round(b.y)}`);
    if(b.zoom>1.001)parts.push(`zoom=${Math.round(b.zoom*100)/100}`);
  }
  for(const k of ["hd","hp","ap"])if(viewFrameToken(views[k])!==viewFrameToken(b))parts.push(`${k}=${viewFrameToken(views[k])}`);
  return parts.length?`${clean}#${parts.join("&")}`:clean;
}
/* One view's framing as the custom properties the .photo class draws from (site.css). */
const frameVars=(f,sfx="")=>`--pos${sfx}:${f.x}% ${f.y}%;--size${sfx}:${f.fit?"contain":"cover"};--z${sfx}:${f.fit?1:f.zoom}`;
const photoUrlVar=url=>`--img:url('${esc(String(url).split("#")[0])}')`;

/* ================= PHOTO CDN (Cloudinary) =================
   Photos stay in Supabase Storage -- uploads, the photo library and deleting all work as before
   -- but visitors are sent them through Cloudinary's free "fetch" service. It copies each photo
   from Supabase once, keeps it, and hands it out resized to the spot it's shown in, as
   WebP/AVIF where the browser takes it (f_auto), compressed as far as it can go without a visible
   difference (q_auto). Supabase's free plan allows 5 GB of photo traffic a month; Cloudinary's
   allows about 20 GB, and each photo it sends is a fraction of the size.
   Set CLOUDINARY_CLOUD to the account's cloud name (Cloudinary dashboard) to turn it on; "" sends
   photos straight from Supabase, as before. In the Cloudinary account: Settings > Security, allow
   "Fetched URL" (untick it under restricted media types) and put the Supabase address,
   nvffahmkeekrrvocofod.supabase.co, in "Allowed fetch domains" so nobody else can use it.
   Only our own uploaded photos go this way -- anything else (an outside link) is left alone. */
const CLOUDINARY_CLOUD="dtwwa4cu";
const OWN_PHOTOS=`${SUPABASE_URL}/storage/v1/object/public/site-images/`;
/* A few fixed widths, so each photo is only ever made in two or three sizes. */
const CDN_WIDTHS=[400,800,1024,1280,1600];
function cdnPhoto(url,width){
  const clean=String(url||"").split("#")[0];
  if(!CLOUDINARY_CLOUD||!clean.startsWith(OWN_PHOTOS))return clean;
  const w=CDN_WIDTHS.find(x=>x>=width)||CDN_WIDTHS[CDN_WIDTHS.length-1];
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/image/fetch/f_auto,q_auto,c_limit,w_${w}/${clean}`;
}
/* How wide a photo needs to be, in real pixels, for a box that's "css" wide on screen: times the
   screen's sharpness (an ordinary laptop 1, phones 2–3 -- capped at 2, past which nobody can tell),
   and more again when it's framed zoomed in (zooming 3x shows a third of the photo, so that third
   needs the pixels). */
const SCREEN_DPR=Math.min(2,Math.max(1,window.devicePixelRatio||1));
const photoWidth=(css,f)=>css*SCREEN_DPR*(f&&!f.fit?f.zoom:1);
const cdnUrlVar=(name,url,width)=>`${name}:url('${esc(cdnPhoto(url,width))}')`;
/* What a box needs to draw a framed photo. With no pair it uses the base (article-page)
   framing -- right for cards and thumbnails. With a pair ("hero" or "article") it carries the
   wide and narrow views of that place, and the .photo-hero / .photo-article classes switch
   between them at the same breakpoints the layouts themselves switch at. */
const FRAME_PAIRS={hero:["hd","hp"],article:["ad","ap"]};
function photoLook(url,pair){
  const v=imgFraming(url);
  /* cards and thumbnails: never much over 400px wide on screen */
  if(!pair)return {cls:`photo${PHOTO_WAIT}`,style:`${cdnUrlVar("--img",url,photoWidth(400,v.ad))};${frameVars(v.ad)}`,icon:null};
  /* the homepage strip and article page: full width on a computer (the wide copy), phone width
     on a phone (the narrow copy) -- site.css picks one, and only that one is downloaded */
  const [wide,narrow]=FRAME_PAIRS[pair];
  return {cls:`photo photo-${pair}${PHOTO_WAIT}`,
    style:`${cdnUrlVar("--img-w",url,photoWidth(1100,v[wide]))};${cdnUrlVar("--img-n",url,photoWidth(450,v[narrow]))};${frameVars(v[wide],"-w")};${frameVars(v[narrow],"-n")}`,icon:null};
}

/* ================= LAZY PHOTOS =================
   Every photo is downloaded from Supabase Storage, and the free plan allows 5 GB of that a
   month. Drawing every photo on a page straight away meant a first visit to the homepage pulled
   the whole slideshow -- every gallery picture of all six stories -- and every news card's
   photo, 5–8MB before anyone scrolled. So a box photoLook draws starts as "photo-wait", which
   site.css draws without its picture (the plain dark background), and loses it only when the box
   comes within a screen-and-a-bit of being seen. A box out of sight in a closed tab, a hidden
   phone/computer version, or a slide off to the side of the slideshow never downloads at all.
   The slideshow's cross-fading gallery layers are all "in view" at once, so they wait for
   cycleHeroPhotos (site.js) instead, which loads each one a step before it fades in. */
const PHOTO_WAIT="IntersectionObserver" in window&&"MutationObserver" in window?" photo-wait":"";
function showPhoto(el){
  if(!el||!el.classList.contains("photo-wait"))return;
  el.classList.remove("photo-wait");
  if(photoWatch)photoWatch.unobserve(el);
}
/* A slideshow gallery layer is due if it's showing or is the next to fade in. */
function heroLayerDue(el){
  const layers=[...el.parentElement.children];
  const cur=Math.max(0,layers.findIndex(x=>x.classList.contains("show")));
  const i=layers.indexOf(el);
  return i===cur||i===(cur+1)%layers.length;
}
const photoWatch=PHOTO_WAIT?new IntersectionObserver(entries=>entries.forEach(e=>{
  if(!e.isIntersecting)return;
  if(e.target.classList.contains("hero-slide-photo")&&!heroLayerDue(e.target))return;
  showPhoto(e.target);
}),{rootMargin:"400px 200px"}):null;
if(photoWatch){
  const watchNew=()=>document.querySelectorAll(".photo-wait").forEach(el=>photoWatch.observe(el));
  new MutationObserver(watchNew).observe(document.documentElement,{childList:true,subtree:true});
  watchNew();
}
/* The base framing for an <img> (admin thumbnails), where object-fit does the cropping. */
function photoImgStyle(url){
  const f=imgFraming(url).ad;
  if(f.fit)return "object-fit:contain";
  const pos=`${f.x}% ${f.y}%`;
  return `object-position:${pos}`+(f.zoom>1?`;transform:scale(${f.zoom});transform-origin:${pos}`:"");
}

/* ================= NEWS TAGS =================
   One list the club manages, which both labels a story and is what visitors follow: every squad
   in Squad Timetables (automatically) plus the club's own tags (DB.topics -- Trips, Open Water…).
   A story holds references, not names ("s:<squad id>", "t:<tag id>"), so a rename carries through
   and a deleted tag or squad just drops out. Squads read as who a story is for ("For Gold 1"); the
   club's tags read as what it's about, in the card's eyebrow. */
function newsTagList(){
  return DB.topics.map(t=>({ref:"t:"+t.id,name:t.name,squad:false}))
    .concat(DB.squads.map(s=>({ref:"s:"+s.id,name:s.name,squad:true})));
}
function storyTags(it){
  const refs=it.topics||[];
  return newsTagList().filter(t=>refs.includes(t.ref));
}
/* What a story is about, for eyebrows: its club tags, or plain "Club News" with none. A social
   event says it's a social either way. */
const storyTopicLabel=it=>{
  const about=storyTags(it).filter(t=>!t.squad).map(t=>t.name).join(" · ");
  if(it.type==="social")return about?`${about} · Social`:"Club Calendar · Social";
  return about||"Club News";
};
/* A social event with tags also runs in Club News and counts for people following its tags. */
const inClubNews=it=>it.type==="news"||it.type==="training"||(it.type==="social"&&(it.topics||[]).length>0);
/* Who it's for: its squads, e.g. "Gold 1, Silver 2" -- empty when it's for the whole club. */
const storySquadLabel=it=>storyTags(it).filter(t=>t.squad).map(t=>t.name).join(", ");

/* Hero carousel: a list the club arranges in the members' area (migration 027). Every new post
   goes to the top (hero_at = when it was posted) -- for a gala, that's its news article; the
   up/down arrows reorder it; pinned posts lead until someone unpins them. The first HERO_SLOTS
   are on the homepage. Socials and training changes leave the list once they're over.
   Lives here rather than in site.js so the members' area can show which items are on the
   homepage right now; pass it only the items the public can see. */
/* Club News order. When an item went up: the day it was posted -- or its own date, if that's
   earlier (a story back-dated to when something happened, or older items typed in after the
   fact). An item about something still to come (camp in a fortnight, a training change next week)
   is therefore filed under the day it was announced, not the day it's about. A story bumped to the
   top after an edit (migration 026) counts as posted the day it was bumped. */
const publishedOn=it=>it.bumpedAt?isoDay(new Date(it.bumpedAt)):[it.start,it.created].filter(Boolean).sort()[0]||"";
/* Newest first by publish date; two on the same day go most recently added (or bumped) first. */
const newestFirst=(a,b)=>publishedOn(b).localeCompare(publishedOn(a))||(b.bumpedAt||b.createdAt||"").localeCompare(a.bumpedAt||a.createdAt||"");
const HERO_SLOTS=6;
/* Before migration 027 there's no pinned column: the old "pin until" date still counts. */
/* A pool closure (migration 040) is pinned by itself until it's over, whatever the pin says. */
const heroPinned=it=>closurePinned(it)||(it.pinned!==undefined?!!it.pinned:!!(it.start&&it.pinUntil&&it.pinUntil>=isoToday()));
const slideTime=it=>Date.parse(it.heroAt||it.bumpedAt||it.createdAt||"")||0;
const slideOver=it=>it.type!=="news"&&!!(it.end||it.start)&&(it.end||it.start)<isoToday();
/* The whole arranged list, pinned first, each part top-down. A gala isn't a slide of its own --
   its news article (posted from the gala form, migration 029) is -- unless someone pins it.
   A post taken off with the red cross (migration 030) isn't on the list at all. */
function heroSlideOrder(feed){
  const live=feed.filter(it=>!it.offSlideshow&&!slideOver(it)&&(!isMeet(it)||heroPinned(it))).sort((a,b)=>slideTime(b)-slideTime(a));
  return live.filter(heroPinned).concat(live.filter(it=>!heroPinned(it)));
}
const heroFeedItems=feed=>heroSlideOrder(feed).slice(0,HERO_SLOTS);
const isoShift=(iso,days)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+days);return isoDay(d);};

/* Homepage hero card text for any feed item. Lives here rather than in site.js so the framing
   editor in the members' area can put the real card over its homepage previews. */
function heroFeedContent(it){
  if(isMeet(it))return {tag:it.type==="teamMeet"?"Team Meet":"Open Meet",title:it.title,blurb:`${it.venue||"Venue TBC"} · ${fmtDate(it.start)}`,linkAttrs:'href="open-meets"',img:it.img||null};
  if(it.type==="social")return {tag:"Club Calendar",title:it.title,blurb:it.blurb||fmtDate(it.start),linkAttrs:`href="article?id=${it.id}"`,img:it.img||null};
  if(it.type==="training")return {tag:"Training change",title:it.title,blurb:trainingSummary(it)||fmtDate(it.start),linkAttrs:trainingLink(it),img:it.img||null};
  const about=storyTopicLabel(it);
  return {tag:about==="Club News"?about:`${about} · Club News`,title:it.title,blurb:it.blurb,linkAttrs:`href="article?id=${it.id}"`,img:it.img||null};
}
/* An item's hero_card setting as the classes the card takes: space-separated words, each for one
   screen -- computer: "right", "compact"; phone: "p-top", "p-compact"; empty is the default
   (left/bottom, full size). Whitelisted, since it ends up in a class attribute. */
const HERO_CARD_TOKENS=["right","compact","p-top","p-compact"];
const heroCardClasses=v=>String(v||"").split(/\s+/).filter(t=>HERO_CARD_TOKENS.includes(t)).map(t=>` card-${t}`).join("");

/* Shown on the Welfare & Safeguarding page (and in its admin editor) until the welfare_page
   row loads or if it's ever emptied out — the real content is normally in the database, kept
   here only as a fallback so the page is never blank. */
const WELFARE_DEFAULT_BODY=`<p><strong>If you believe a child or adult to be in immediate danger, call 999</strong>, then notify our Welfare Officer for further advice. If no immediate danger is apparent, contact our Welfare Officer directly — you don't need to go through your coach or the committee first.</p>
<h3>Club Welfare Officers</h3>
<ul>
<li>Katie Doel — BPSC Welfare Officer — <a href="mailto:welfare@phoenixbasildonsc.org">welfare@phoenixbasildonsc.org</a></li>
<li>Kathy Morey — BPSC Welfare Officer — <a href="mailto:welfare@phoenixbasildonsc.org">welfare@phoenixbasildonsc.org</a></li>
</ul>
<h3>Swim England contacts</h3>
<ul>
<li>Cheryl Ellis — Essex Welfare Officer — <a href="mailto:welfare@essexswimming.org">welfare@essexswimming.org</a></li>
<li>Fran Vesztrocy — East Region Welfare Officer — <a href="mailto:eastwelfare@swimming.org">eastwelfare@swimming.org</a></li>
</ul>
<h3>Safeguarding policy</h3>
<p>Swim England's Wavepower child safeguarding policy manual sets out our safeguarding procedures — see the <a href="https://www.swimming.org/swimengland/wavepower-child-safeguarding-for-clubs/">Wavepower policy manual</a>. See also <a href="policies">Club Policies</a> for our codes of conduct, and <a href="coaches">Coaches &amp; Squads</a> for DBS checks and safeguarding training.</p>
<h3>Other safeguarding organisations and resources</h3>
<p>Recommended by Swim England — the full list is <a href="https://www.swimming.org/swimengland/other-safeguarding-organisations-resources/">here</a>.</p>
<ul>
<li><a href="https://www.escb.co.uk/working-with-children/concerns-about-the-welfare-of-a-child/">Essex Safeguarding Children Board</a></li>
<li><a href="https://www.essex.gov.uk/adult-social-care-and-health/report-concern-about-adult/report-concern-about-child">Essex County Council — Children's Social Care</a></li>
<li><a href="https://www.activeessex.org/dealing-with-a-concern/">Active Essex — Dealing with a concern</a></li>
</ul>`;

/* Full public Welfare & Safeguarding page markup, shared by the page itself (site.js, body
   only — the page-head there is static HTML) and the admin "preview as welfare page" (members.js,
   whole thing) so an admin sees exactly what will publish. */
function welfarePageHtml(body){
  return `<div class="page-head">
      <p class="eyebrow">Every swimmer. Every time.</p>
      <h2 class="display">Welfare &amp; Safeguarding</h2>
      <div class="lane-rope"></div>
      <p>Safeguarding is everyone's responsibility. Here's what to do if you have a concern, who to contact, and where our policies live.</p>
    </div>
    <div class="article-body article-container" style="max-width:760px">${sanitizeArticleHtml(body||WELFARE_DEFAULT_BODY)}</div>`;
}

/* ================= ARTICLES (news & socials) =================
   Article bodies are written with a WYSIWYG editor in the members' area (members.js) and stored
   as HTML. Sanitized again here on the way out, in case a row was ever edited by hand in the
   database — DOMPurify is only loaded on the pages that actually render or edit article bodies
   (article.html, members.html), so this is a no-op everywhere else. */
const ARTICLE_TAGS=["p","br","strong","b","em","i","u","h3","ul","ol","li","a","img","blockquote"];
const ARTICLE_ATTR=["href","src","alt"];
if(window.DOMPurify){
  DOMPurify.addHook("afterSanitizeAttributes",node=>{
    if(node.tagName==="A"){node.setAttribute("target","_blank");node.setAttribute("rel","noopener noreferrer");}
  });
}
function sanitizeArticleHtml(html){
  return window.DOMPurify?DOMPurify.sanitize(html||"",{ALLOWED_TAGS:ARTICLE_TAGS,ALLOWED_ATTR:ARTICLE_ATTR}):"";
}

/* ================= MEMBER GUIDES =================
   A guide is a document: an opening paragraph, then headings (h3) with bullet points under them,
   and blockquotes for the orange highlight boxes. .guide-doc (site.css) styles exactly this, both
   on the page and in the members' area editor, so what an editor types is what publishes.
   Links to other pages on this site or to another guide (#gala-entry) stay in the same tab;
   only links off the site open a new one. */
const GUIDE_TAGS=["p","br","strong","b","em","i","u","h3","ul","li","a","blockquote"];
function sanitizeGuideHtml(html){
  if(!window.DOMPurify)return "";
  const t=document.createElement("template");
  t.innerHTML=DOMPurify.sanitize(html||"",{ALLOWED_TAGS:GUIDE_TAGS,ALLOWED_ATTR:["href"]});
  t.content.querySelectorAll("a").forEach(a=>{
    if(!/^https?:/i.test(a.getAttribute("href")||"")){a.removeAttribute("target");a.removeAttribute("rel");}
  });
  /* pressing Enter a few times in the editor leaves empty lines behind; drop them */
  t.content.querySelectorAll("p,h3,li,blockquote,ul").forEach(el=>{if(!el.textContent.trim())el.remove();});
  return t.innerHTML;
}
/* "Gala Entry" is headed "Gala Entry Guide"; a name that already says guide is left alone */
const guideHeading=t=>/guide\s*$/i.test(t||"")?t:`${t} Guide`;

/* Gallery + body markup, shared by the public article page (site.js) and the admin "preview as
   article page" (members.js) so an admin sees exactly what will publish. */
function articleGalleryHtml(photos){
  if(!photos||!photos.length)return "";
  return `<div class="article-gallery">
    <div class="article-gallery-track" id="agTrack">
      ${photos.map(p=>{const r=photoLook(p,"article");return `<div class="article-gallery-slide ${r.cls}" style="${r.style}" role="img" aria-label="Photo"></div>`;}).join("")}
    </div>
    ${photos.length>1?`
    <button type="button" class="gallery-arrow prev" id="agPrev" aria-label="Previous photo">‹</button>
    <button type="button" class="gallery-arrow next" id="agNext" aria-label="Next photo">›</button>
    <div class="gallery-dots" id="agDots">${photos.map((_,i)=>`<button type="button" class="gallery-dot${i===0?" active":""}" data-i="${i}" aria-label="Photo ${i+1} of ${photos.length}"></button>`).join("")}</div>`:""}
  </div>`;
}
/* Wires up whichever gallery was just inserted into the DOM (there is only ever one on screen
   at a time -- the public article page, or the admin preview overlay). It plays itself as a
   slideshow, looping, until someone touches it: from then on they're in charge. No autoplay
   for people who've asked their device for reduced motion. */
const GALLERY_AUTOPLAY_MS=7000;
function wireArticleGallery(n){
  const track=document.getElementById("agTrack");
  if(!track||!n||n<2)return;
  let idx=0,auto=null;
  const stop=()=>{clearInterval(auto);auto=null;};
  const update=()=>document.querySelectorAll(".gallery-dot").forEach((d,i)=>d.classList.toggle("active",i===idx));
  const go=(i,byUser)=>{
    if(byUser)stop();
    idx=(i+n)%n;
    track.scrollTo({left:track.clientWidth*idx,behavior:"smooth"});
    update();
  };
  document.getElementById("agPrev")?.addEventListener("click",()=>go(idx-1,true));
  document.getElementById("agNext")?.addEventListener("click",()=>go(idx+1,true));
  document.getElementById("agDots")?.addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)go(+b.dataset.i,true);});
  ["pointerdown","wheel"].forEach(ev=>track.addEventListener(ev,stop,{passive:true}));
  let scrollTimer;
  track.addEventListener("scroll",()=>{
    clearTimeout(scrollTimer);
    scrollTimer=setTimeout(()=>{idx=Math.round(track.scrollLeft/track.clientWidth);update();},80);
  },{passive:true});
  update();
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  auto=setInterval(()=>{
    if(!track.isConnected)return stop();   // the admin preview was closed or re-rendered
    if(!document.hidden)go(idx+1);
  },GALLERY_AUTOPLAY_MS);
}
/* Full article view: eyebrow/title/date, gallery (falls back to the single cover picture used
   elsewhere on the site when there's no gallery yet), then the rich body (or the summary, for an
   article that hasn't had a body written yet). */
/* ================= TRAINING CHANGES =================
   A change can be one line ("No Monday AM for Gold 1") or a whole weekend rearranged. The full
   details are written like an article (body -- the same editor as news, so headings per session
   and a bullet per squad) and get their own page; everywhere else (homepage, Club News, the
   slideshow) shows only a short summary that links through to it. Older changes kept their
   details as plain text in "note"; that's shown the same way until someone edits them, when the
   members' area moves it into the details box. */
/* the words in some article HTML, a line per paragraph/heading/bullet (DOMParser runs nothing) */
function htmlText(html){
  if(!html)return "";
  const d=new DOMParser().parseFromString(String(html),"text/html");
  d.body.querySelectorAll("p,h3,li,blockquote,br").forEach(el=>el.after("\n"));
  return d.body.textContent||"";
}
/* Plain-text details as article HTML. Blocks are split at blank lines; a block that opens with a
   short line with no full stop ("Friday PM changes", "Sunday AM:") followed by more lines is read
   the way it was typed -- a heading with a bullet for each line under it. Anything else stays a
   paragraph, line breaks kept. */
const plainTextHtml=t=>String(t||"").split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>{
  const lines=p.split("\n").map(l=>l.trim()).filter(Boolean);
  if(lines.length>1&&lines[0].length<=40&&!/[.!?;,]$/.test(lines[0]))
    return `<h3>${esc(lines[0].replace(/:$/,""))}</h3><ul>${lines.slice(1).map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`;
  return `<p>${lines.map(esc).join("<br>")}</p>`;
}).join("");
/* the line cards show: its own summary, or else the first line of its details */
const trainingSummary=it=>it.blurb||(htmlText(it.body)||it.note||"").split("\n").map(s=>s.trim()).find(Boolean)||"";
const trainingHasDetails=it=>!!(htmlText(it.body).trim()||(it.note||"").trim());
const trainingLink=it=>trainingHasDetails(it)?`href="article?id=${it.id}"`:'href="club-calendar"';
/* When a training change is over (migration 040): its "until" time on its last day, e.g. when the
   pool opens again, or else the end of that day. Times are the club's (UK) clock, as the browser's. */
const TIME_RX=/^([01]\d|2[0-3]):[0-5]\d$/;
function trainingEndsAt(it){
  const day=it.end||it.start;
  if(!day)return 0;
  const timed=TIME_RX.test(it.untilTime||"");
  const at=new Date(`${day}T${timed?it.untilTime:"00:00"}:00`);
  if(!timed)at.setDate(at.getDate()+1);
  return at.getTime();
}
const trainingOver=it=>Date.now()>=trainingEndsAt(it);
/* "4pm", "9:30am" */
const fmtClock=t=>{if(!TIME_RX.test(t||""))return "";let [h,m]=t.split(":").map(Number);const ap=h<12?"am":"pm";h=h%12||12;return `${h}${m?":"+String(m).padStart(2,"0"):""}${ap}`;};
/* A pool closure: pinned to the top of the slideshow from when it's posted until it's over, with
   the warning ribbon on every page from the day before. */
const closurePinned=it=>it.type==="training"&&it.closure===true&&!!it.start&&!trainingOver(it);
const closureWarning=it=>closurePinned(it)&&it.start<=isoShift(isoToday(),1);
const trainingWhen=it=>fmtDate(it.start)+(it.end&&it.end!==it.start?" – "+fmtDate(it.end):"");

/* A gala's article (sourceMeetId, migrations 029/033) ends with a box drawn live from the gala, so
   dates, entry status and the entry pack are never out of date, and leads to the gala's card.
   Articles posted before 033 had those links typed onto the end; with the box showing they go. */
const articleMeet=it=>it.sourceMeetId?DB.feed.find(x=>x.id===it.sourceMeetId&&isMeet(x)):null;
const stripMeetLinks=html=>String(html||"")
  .replace(/<p>See all the details on the <a href="open-meets#meet-\d+"[^>]*>Open Meets page<\/a>(, or <a [^>]*>read the entry pack<\/a>)?\.<\/p>\s*$/,"")
  .replace(/<p><a [^>]*>Read the entry pack<\/a>, or see all the details on the <a href="open-meets"[^>]*>Open Meets<\/a> page\.<\/p>\s*$/,"");
function articleMeetBoxHtml(m){
  const done=meetDone(m),team=m.type==="teamMeet";
  const dates=m.end&&m.end!==m.start?`${fmtDate(m.start)} – ${fmtDate(m.end)}`:fmtDate(m.start);
  const s=meetEntryState(m),open=!!s&&(s.kind==="open"||s.kind==="soon");
  const state=done?"Completed":team||!s?"":open?(m.closing?`Entries close <strong>${fmtDate(m.closing)}</strong>`:"Entries open"):"Entries closed";
  const ext=(url,label,cls)=>`<a class="btn small${cls?" "+cls:""}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>`;
  return `<aside class="article-meet" id="the-gala">
    <p class="eyebrow">The gala</p>
    <h3>${esc(m.title)}</h3>
    <div class="venue">${esc(m.venue||"Venue TBC")} · ${dates}</div>
    ${state?`<div class="state">${state}</div>`:""}
    <div class="actions"><a class="btn small" href="open-meets#meet-${esc(m.id)}">Gala details &amp; documents →</a>${open&&m.entryUrl?ext(m.entryUrl,"Enter here","ghost"):""}${!team&&!done&&m.entryPackUrl?ext(m.entryPackUrl,"Entry pack","ghost"):""}${done&&m.resultsUrl?ext(m.resultsUrl,"Results","ghost"):""}</div>
  </aside>`;
}
/* The strip at the very top of a gala's story, above anything written: the story's words were
   true when posted, this says how things stand today. Closed is said plainly; open counts down
   to the closing date with the way to enter right there. */
function articleEntryBannerHtml(m){
  const s=meetEntryState(m);
  if(!s)return "";
  const details=`<a href="open-meets#meet-${esc(m.id)}">Gala details →</a>`;
  if(s.kind==="done")return m.resultsUrl?`<div class="entry-banner is-done" role="status"><strong>This gala has finished.</strong> <a href="${esc(m.resultsUrl)}" target="_blank" rel="noopener">See the results →</a></div>`:"";
  if(s.kind==="closed")return `<div class="entry-banner is-closed" role="status"><strong>Entries for this gala have now closed.</strong>
    <span>${m.closing&&entriesPastClosing(m)?`They closed at the end of ${fmtDate(m.closing)}. `:""}This story was written while they were open.</span> ${details}</div>`;
  const enter=m.entryUrl?`<a class="btn small" href="${esc(m.entryUrl)}" target="_blank" rel="noopener">Enter here</a>`
    :`<a class="btn small" href="${esc(m.entryPackUrl)}" target="_blank" rel="noopener">Entry pack</a>`;
  const when=m.closing?(s.days===0?` Entries close at the end of today, ${fmtDate(m.closing)}.`:` Entries close at the end of ${fmtDate(m.closing)}.`):"";
  return `<div class="entry-banner is-${s.kind}" role="status"><strong>${esc(s.kind==="soon"?s.label:"Entries are open.")}</strong><span>${when}</span> ${enter}</div>`;
}
/* A gala story's entry status as a small label for its card (Club News, homepage slideshow) */
function storyEntryMarkHtml(it,cls){
  const s=it.type==="news"?meetEntryState(articleMeet(it)):null;
  return s&&s.kind!=="done"?`<span class="${cls} entry-${s.kind}">${esc(s.label)}</span>`:"";
}
/* An article's attachments (its doc_links: a brochure, a letter…) as download buttons under the
   text. Most are PDFs kept in the "documents" store; anything that isn't a plain web address is
   left out rather than linked. */
function articleAttachmentsHtml(it){
  const files=(it.docLinks||[]).map(l=>l&&{name:(l.label||"").trim(),url:partnerUrl(l.url)}).filter(l=>l&&l.url);
  if(!files.length)return "";
  const isPdf=u=>/\.pdf([?#].*)?$/i.test(u);
  return `<section class="article-files" aria-label="Attachments">
    <p class="eyebrow">${files.length===1?"Attachment":"Attachments"}</p>
    ${files.map(f=>{
      let fallback=f.url.split(/[?#]/)[0].split("/").pop()||"";
      try{fallback=decodeURIComponent(fallback);}catch(e){}
      fallback=fallback.replace(/^\d{10,}-/,"")||"Download";
      return `<a class="article-file" href="${esc(f.url)}" target="_blank" rel="noopener">
        <span class="article-file-ico" aria-hidden="true">${isPdf(f.url)?"PDF":"↗"}</span>
        <span class="article-file-name">${esc(f.name||fallback)}</span>
        <span class="article-file-go">${isPdf(f.url)?"Open":"Visit"} <span aria-hidden="true">→</span></span>
      </a>`;}).join("")}
  </section>`;
}
function articleContentHtml(it){
  const photos=it.photos||[];
  const cover=!photos.length?resolveNewsImage(it.img,"article"):null;
  const forWho=it.type==="news"||it.type==="social"?storySquadLabel(it):"";
  const training=it.type==="training";
  const dateLabel=training?(it.start?`Applies ${trainingWhen(it)}`:"")
    :[it.start?fmtDate(it.start):"",forWho?`For ${forWho}`:""].filter(Boolean).join(" · ");
  const eyebrow=training?"Training change":storyTopicLabel(it);
  const media=photos.length?articleGalleryHtml(photos)
    :(cover?`<div class="article-cover ${cover.cls}" style="${cover.style}">${cover.icon?`<span class="news-thumb-icon">${cover.icon}</span>`:""}</div>`:"");
  const meet=articleMeet(it);
  const bodyHtml=sanitizeArticleHtml(meet?stripMeetLinks(it.body):it.body||"")||(training?plainTextHtml(it.note):"")||`<p>${esc(it.blurb||"")}</p>`;
  return `<div class="page-head">
      <p class="eyebrow">${esc(eyebrow)}</p>
      <h2 class="display">${esc(it.title||"Untitled")}</h2>
      <div class="lane-rope"></div>
      ${dateLabel?`<p style="color:var(--muted)">${esc(dateLabel)}</p>`:""}
    </div>
    ${meet?articleEntryBannerHtml(meet):""}
    ${media}
    <div class="article-body">${bodyHtml}</div>
    ${articleAttachmentsHtml(it)}
    ${meet?articleMeetBoxHtml(meet):""}`;
}

/* ================= HELPERS ================= */
const $ = s => document.querySelector(s);
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),2600);}
function fmtDate(iso){if(!iso)return"";const d=new Date(iso+"T12:00:00");return d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});}
function dateParts(iso){const d=new Date(iso+"T12:00:00");return{d:d.getDate(),m:d.toLocaleDateString("en-GB",{month:"short"})};}

/* A meet moves to "Completed galas" automatically once its last day (end, or start for one-day meets) has passed. */
function isoDay(n){return `${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`;}
function isoToday(){return isoDay(new Date());}
const meetDone=m=>(m.end||m.start)<isoToday();
/* Entries close at the end of the closing date, so from the next day an "open" meet counts as
   closed everywhere -- nobody has to remember to flip the entry status by hand. */
const entriesPastClosing=m=>!!m.closing&&m.closing<isoToday();
const autoCloseEntries=m=>{if(m.status==="open"&&entriesPastClosing(m))m.status="closed";return m;};
/* Where a gala's entries stand right now, worked out afresh from its closing date every time it's
   drawn -- so a gala story, its cards and its gala box all say "Entries closed" from the morning
   after the closing date without anyone editing a word, and count down beforehand so nobody
   misses the deadline. null where there's nothing to say: team galas (no entries) and galas with
   no entry link or pack yet. days = whole days left (0 = closing today). */
function meetEntryState(m){
  if(!m||m.type==="teamMeet")return null;
  if(meetDone(m))return {kind:"done",label:"Gala finished"};
  if(!m.entryUrl&&!m.entryPackUrl)return null;
  if(m.status!=="open"||entriesPastClosing(m))return {kind:"closed",label:"Entries closed"};
  if(!m.closing)return {kind:"open",label:"Entries open"};
  const days=Math.round((new Date(m.closing+"T12:00")-new Date(isoToday()+"T12:00"))/864e5);
  if(days<=0)return {kind:"soon",days:0,label:"Last day to enter: today"};
  if(days===1)return {kind:"soon",days,label:"Entries close tomorrow"};
  if(days<=7)return {kind:"soon",days,label:`Entries close in ${days} days`};
  return {kind:"open",days,label:"Entries open"};
}

/* Open meets (BPSC-hosted or another club's) aren't published with entries/officials/volunteering
   details until they're getting close, so a meet still 4+ months out just clutters the Open Meets
   page with a near-empty card. Team/league galas are exempt -- those are fixed-season fixtures
   people want to see well ahead. */
function isoPlusMonths(n){const d=new Date();d.setMonth(d.getMonth()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
const meetTooFarAhead=m=>m.type!=="teamMeet"&&m.start>isoPlusMonths(4);

/* A meet is "running" from its first day to its last day inclusive -- that's the window in which the
   live results feed from the poolside laptop is worth pointing people at. meetLive() also needs a
   liveUrl, because a gala with no results page set up has nothing to show. */
const meetRunning=m=>{const t=isoToday();return m.start<=t&&t<=(m.end||m.start);};
/* A gala's start-to-end dates can include days with no racing (a championship over three weekends).
   If the editor has ticked its racing days (raceDays), only those count -- for live results too, so
   the button doesn't pulse on the Wednesday in between. With none ticked, every day counts. */
const meetRaceDays=m=>(Array.isArray(m.raceDays)?m.raceDays:[]).filter(d=>d>=m.start&&d<=(m.end||m.start)).sort();
const meetRacingOn=(m,iso)=>{const days=meetRaceDays(m);return days.length?days.includes(iso):m.start<=iso&&iso<=(m.end||m.start);};
const meetRacingToday=m=>meetRacingOn(m,isoToday());
const meetLive=m=>!!m.liveUrl&&meetRacingToday(m);
/* Same rule for a live video stream of the racing (streamUrl): only on racing days, only when linked. */
const meetStreaming=m=>!!m.streamUrl&&meetRacingToday(m);

/* Three kinds of meet share the Open Meets page: "meet" = open meet hosted by BPSC, "externalMeet" = open meet
   hosted by someone else (county champs etc.), "teamMeet" = league/team gala (no entries or volunteers). */
const MEET_TYPES=["meet","externalMeet","teamMeet"];
const isMeet=it=>MEET_TYPES.includes(it.type);
/* Any of the three can be ticked as a Masters gala (migration 036): it then has its own section on
   Open Meets and its own colour on the Club Calendar, whoever hosts it. */
const isMastersMeet=it=>isMeet(it)&&it.masters===true;

/* ================= CALENDAR COLOURS =================
   Each kind of event on the Club Calendar has a colour, used for its chips, its dot in the key
   and its label on cards. site.css holds the built-in ones (--cal-<kind>); the club can change them
   in the members' area (migration 036), and loadContent() lays those over the top. The swatches
   all carry white text, and are the only colours offered. */
const CAL_KINDS=[
  {key:"comp",label:"Competitions",what:"Open meets: our own and other clubs' (not Masters)",def:"#c9660a"},
  {key:"league",label:"League galas",what:"Team meets: Arena League, Essex League… (not Masters)",def:"#101014"},
  {key:"masters",label:"Masters galas",what:"Any gala ticked as a Masters gala, including Masters leagues",def:"#1d5fc4"},
  {key:"social",label:"Socials",what:"Socials and events",def:"#f5841f"},
  {key:"training",label:"Key training changes",what:"Training changes",def:"#b3261e"}
];
const CAL_SWATCHES=[
  ["#f5841f","Club orange"],["#c9660a","Dark orange"],["#b3261e","Red"],["#be185d","Pink"],
  ["#7e22ce","Purple"],["#4338ca","Indigo"],["#1d5fc4","Blue"],["#0f766e","Teal"],
  ["#15803d","Green"],["#a16207","Gold"],["#475569","Slate"],["#101014","Black"]
];
const okCalColour=c=>/^#[0-9a-f]{6}$/.test(String(c||""));
const calSwatchName=c=>(CAL_SWATCHES.find(([h])=>h===c)||[c,c])[1];
/* Reads only each kind and its live colour -- what the public is allowed to see. A missing table
   (migration 036 not run) just leaves the built-in colours. */
async function loadCalColours(){
  const {data,error}=await sb.from("calendar_colours").select("kind,colour");
  if(error||!data)return;
  data.forEach(r=>{if(CAL_KINDS.some(k=>k.key===r.kind)&&okCalColour(r.colour))document.documentElement.style.setProperty(`--cal-${r.kind}`,r.colour);});
}
/* Our own pool -- the homepage calls a gala there a home meet, and points at the venue page for it. */
const isHomeVenue=m=>/basildon/i.test(m.venue||"");

/* ================= CLUB PULSE (homepage V2) =================
   What matters at the club today, worked out from the feed. A gala is on on its racing days --
   the same test as the live-results button (meetRacingToday), so the homepage and Open Meets can
   never disagree -- and an editor can switch it off for the homepage or pick its style
   (homepageMode); nothing needs filling in for the automatic version. Returns:
   - training: training changes on today (or starting tomorrow -- worth knowing the night before);
   - today: events on today, most important first (BPSC gala, team gala, other gala, social; one
     with live results ahead of one without); focus is the first of them, or null;
   - next / nextDay: the next event after today, and its next day on; results: a gala finished in the last 3 days with results;
   - weekNews / weekEvents: stories posted in the past 7 days, events in the next 7 after today. */
const PULSE_EVENT_RANK={meet:0,teamMeet:1,externalMeet:2,social:3};
const feedDaysBetween=(a,b)=>Math.round((new Date(b+"T12:00:00")-new Date(a+"T12:00:00"))/86400000);
const byStart=(a,b)=>a.start<b.start?-1:a.start>b.start?1:0;
function clubPulse(feed){
  const today=isoToday(),tomorrow=isoShift(today,1);
  const dated=(feed||[]).filter(it=>it&&it.start);
  const events=dated.filter(it=>it.type in PULSE_EVENT_RANK);
  const training=dated.filter(it=>it.type==="training"&&(meetRunning(it)||it.start===tomorrow)&&!trainingOver(it)).sort(byStart);
  /* a gala is "on" only on its racing days, and not at all if an editor switched it off for the homepage */
  const onToday=it=>isMeet(it)?it.homepageMode!=="off"&&meetRacingToday(it):meetRunning(it);
  const on=events.filter(onToday).sort((a,b)=>
    PULSE_EVENT_RANK[a.type]-PULSE_EVENT_RANK[b.type]||meetLive(b)-meetLive(a)||meetStreaming(b)-meetStreaming(a)||byStart(a,b));
  /* the soonest racing day (or event day) after today -- which can be the next weekend of a
     championship that's already started. An open meet months away is left off Open Meets until
     it's close (meetTooFarAhead), so here too. */
  const upcoming=events.filter(it=>!(isMeet(it)&&meetTooFarAhead(it))&&!(isMeet(it)&&it.homepageMode==="off"))
    .map(it=>({it,day:nextEventDay(it,today)})).filter(x=>x.day).sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:0);
  const results=events.filter(it=>isMeet(it)&&it.resultsUrl&&meetDone(it)&&(it.end||it.start)>=isoShift(today,-3))
    .sort((a,b)=>byStart(b,a))[0]||null;
  return {
    training,today:on,focus:on[0]||null,next:upcoming[0]?upcoming[0].it:null,nextDay:upcoming[0]?upcoming[0].day:null,results,
    weekNews:dated.filter(it=>it.type==="news"&&it.start>=isoShift(today,-6)&&it.start<=today).length,
    weekEvents:upcoming.filter(x=>x.day<=isoShift(today,6)).length
  };
}
/* The first day after `after` that the event is on: its start, or for a gala with racing days
   ticked, the next of those. Null once it's all behind us. */
function nextEventDay(it,after){
  const days=isMeet(it)?meetRaceDays(it):[];
  if(days.length)return days.find(d=>d>after)||null;
  return it.start>after?it.start:null;
}
/* Where an event that's on today is up to: "Today", "Day 2 of 3" (counting only racing days when
   they're ticked) -- or, for a long run of dates with none ticked, just "Under way", since the days
   in between may have no racing and we can't tell which. */
function eventDayLabel(it){
  const days=isMeet(it)?meetRaceDays(it):[];
  if(days.length){
    const i=days.indexOf(isoToday());
    return days.length===1||i<0?"Today":`Day ${i+1} of ${days.length}`;
  }
  const span=feedDaysBetween(it.start,it.end||it.start)+1;
  if(span<=1)return "Today";
  if(span<=4)return `Day ${feedDaysBetween(it.start,isoToday())+1} of ${span}`;
  return "Under way";
}

/* ================= INSTAGRAM (via Behold) =================
   Behold (behold.so) holds the club's Instagram login and serves its latest posts as JSON.
   Which feed to read, and which posts an editor has chosen to show, live in the single-row
   instagram_settings table -- kept out of SECTIONS/loadContent on purpose, so a missing table
   only switches the Instagram row off rather than failing every page's content load.
   Posts are opt-in (042): only those in shown_posts go on the site. optIn is false while 042
   hasn't been run, and then the old opt-out list (hidden_posts) still applies. */
/* how many posts the News page row shows (the members' area quotes it too) */
const IG_MAX_POSTS=12;
async function loadInstagramSettings(){
  const {data,error}=await sb.from("instagram_settings").select("*").eq("id",1).maybeSingle();
  if(error)throw error;
  const optIn=!!(data&&Array.isArray(data.shown_posts));
  return {feedId:(data&&data.feed_id)||"",optIn,shown:optIn?data.shown_posts:[],hidden:(data&&data.hidden_posts)||[]};
}
/* the posts the News page shows, newest first, given the settings above */
const igVisiblePosts=(posts,s)=>posts.filter(p=>s.optIn?s.shown.includes(p.id):!s.hidden.includes(p.id));
/* Accepts the feed ID on its own or the whole feed URL Behold shows (https://feeds.behold.so/<id>). */
function beholdFeedId(input){
  const s=String(input||"").trim();
  const m=s.match(/feeds\.behold\.so\/([A-Za-z0-9_-]+)/);
  return m?m[1]:/^[A-Za-z0-9_-]+$/.test(s)?s:"";
}
async function fetchBeholdPosts(feedId){
  const r=await fetch(`https://feeds.behold.so/${encodeURIComponent(feedId)}`);
  if(!r.ok)throw new Error(r.status===404?"Behold doesn't recognise that feed ID":`Behold replied with an error (${r.status})`);
  const data=await r.json();
  /* newer Behold feeds wrap the posts with profile details; older ones are a bare array */
  return (Array.isArray(data)?data:data.posts||[]).filter(p=>p&&p.id&&p.permalink);
}
/* videos/reels carry their still in thumbnailUrl; Behold's resized copies are lighter */
const igPostImage=p=>(p.sizes&&p.sizes.medium&&p.sizes.medium.mediaUrl)||(p.mediaType==="VIDEO"?p.thumbnailUrl:p.mediaUrl)||p.thumbnailUrl||"";
const igPostCaption=p=>(p.prunedCaption||p.caption||"").trim();
const igPostBadge=p=>p.mediaType==="VIDEO"?(p.isReel?"Reel":"Video"):p.mediaType==="CAROUSEL_ALBUM"?"Album":"";

const TT_DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const TT_DAY_NAMES={Mon:"Monday",Tue:"Tuesday",Wed:"Wednesday",Thu:"Thursday",Fri:"Friday",Sat:"Saturday",Sun:"Sunday"};
const ttPeriod=s=>s.start<"12:00"?"AM":"PM";
const ttSort=(a,b)=>TT_DAYS.indexOf(a.day)-TT_DAYS.indexOf(b.day)||a.start.localeCompare(b.start);

const MOON_ICON='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>';
const SUN_ICON='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.2M12 19.8V22M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2 12h2.2M19.8 12H22M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6"/></svg>';
function syncThemeToggles(){
  const on=document.body.classList.contains("theme-dark");
  document.querySelectorAll(".theme-toggle").forEach(t=>{
    t.setAttribute("aria-pressed",on);
    const icon=t.querySelector(".icon");
    if(icon)icon.innerHTML=on?MOON_ICON:SUN_ICON;else t.innerHTML=on?MOON_ICON:SUN_ICON;
    const label=t.querySelector(".label");
    if(label)label.textContent=on?"Dark mode":"Light mode";
  });
  // the phone's status bar / installed app's title bar matches the header
  const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.content=on?"#111116":"#ffffff";
  return on;
}
function toggleTheme(e){e&&e.preventDefault();document.body.classList.toggle("theme-dark");
  const on=syncThemeToggles();
  try{localStorage.setItem("bpsc_theme",on?"dark":"light");}catch(err){}
  toast(on?"Black & orange theme":"Light theme");}
document.querySelectorAll(".theme-toggle").forEach(t=>t.addEventListener("click",toggleTheme));
syncThemeToggles();
// No saved choice → follow the device's light/dark setting as it changes
if(window.matchMedia){const mq=matchMedia("(prefers-color-scheme: light)");
  const follow=()=>{let saved=null;try{saved=localStorage.getItem("bpsc_theme");}catch(err){}
    if(!saved){document.body.classList.toggle("theme-dark",!mq.matches);syncThemeToggles();}};
  mq.addEventListener?mq.addEventListener("change",follow):mq.addListener&&mq.addListener(follow);}

/* ================= INSTALL AS AN APP =================
   sw.js is what makes the site installable. Chrome, Edge and Android offer the install
   themselves; the "Install the app" footer link appears only when the browser says it can
   install (or on an iPhone/iPad, where Safari has no prompt and it has to be done through
   the Share menu). Hidden once running as the installed app. */
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
(function(){
  const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
  const col=document.querySelector("footer.site .foot-grid > div:last-child");
  if(standalone||!col)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const link=document.createElement("a");link.href="#";link.textContent="Install the app";
  const show=on=>link.style.display=on?"":"none";show(ios);
  col.appendChild(link);
  let deferred=null;
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferred=e;show(true);});
  window.addEventListener("appinstalled",()=>{show(false);deferred=null;toast("Installed — find B&P Swim on your home screen");});
  link.addEventListener("click",e=>{e.preventDefault();
    if(deferred){deferred.prompt();deferred.userChoice.finally(()=>{deferred=null;show(false);});}
    else if(ios)toast("Tap the Share button, then “Add to Home Screen”");});
})();
