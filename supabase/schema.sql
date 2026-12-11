-- BPSC website content store.
-- Run this once in the Supabase SQL editor (Database -> SQL editor -> New query).
--
-- Shape follows the site: one "feed" table holding every dated/publishable item tagged
-- by type, plus coaches, squads, volunteer roles and the default picture library.
-- Trial enquiries are emailed to the membership address; a back-up copy is kept in the
-- enquiries table, readable only by Membership/Webmaster (see migrations/035_enquiries.sql).

create table if not exists public.feed (
  id                   bigint generated always as identity primary key,
  type                 text not null check (type in ('meet','external_meet','team_meet','social','news','training')),
  title                text not null,
  start_date           date,
  end_date             date,
  -- meets
  host                 text,
  league               text,
  level                text,
  license              text,
  pool_type            text,
  venue                text,
  closing              date,
  status               text check (status in ('open','closed')),
  entry_url            text,
  officials_url        text,
  volunteer_url        text,
  results_url          text,
  league_url           text,
  conditions_url       text,
  conditions_label     text,
  entry_file_url       text,
  entry_file_label     text,
  results_file_url     text,
  results_file_label   text,
  current_entries_url  text,
  notes                text,
  -- website visibility: lets an admin pull a meet off the public site without deleting it
  visible              boolean not null default true,
  -- socials & news
  blurb                text,
  link                 text,
  color                text,
  tag                  text,
  note                 text,
  img                  text,
  -- full article view (news & socials): a photo gallery for the article's slideshow, and a
  -- rich (sanitized-HTML) body. "blurb" stays the short summary used in cards and the home feed.
  photos               jsonb not null default '[]'::jsonb,
  body                 text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists feed_type_start_idx on public.feed (type, start_date);

-- Safe to re-run against a database created before these columns existed.
alter table public.feed add column if not exists photos jsonb not null default '[]'::jsonb;
alter table public.feed add column if not exists body text;
alter table public.feed add column if not exists visible boolean not null default true;
-- Live results feed published from the poolside laptop, shown only while a gala is running.
alter table public.feed add column if not exists live_url text;
-- Sports Systems / Lenex results file (the .zip other clubs import). Separate from the
-- entry file, and from the human-readable results PDF that results_url points at.
alter table public.feed add column if not exists results_file_url text;
alter table public.feed add column if not exists results_file_label text;
-- Homepage slide card layout for the item: "right" and/or "compact" (see migration 012).
alter table public.feed add column if not exists hero_card text;
-- Homepage pictures per screen when they differ from the gallery: {"hd":[…],"hp":[…]} (migration 013).
alter table public.feed add column if not exists hero_photos jsonb;
-- Homepage slideshow: keep this item in front until this date; null = normal order (migration 015).
alter table public.feed add column if not exists pin_until date;
-- Meet documents & links, a free list: [{"label","text","url","hl"}] (migration 016). Replaces the
-- fixed conditions / entry file / results file / current entries columns, which are now unused.
alter table public.feed add column if not exists doc_links jsonb not null default '[]'::jsonb;
-- News tags on a story, as references: "s:<squads.id>" / "t:<news_topics.id>"; empty = whole club.
-- Visitors follow tags on the News page (migration 017). Replaces the free-text "tag" (category).
alter table public.feed add column if not exists topics jsonb not null default '[]'::jsonb;
-- Galas, homepage V2 (migration 021): the days there's actually racing when start-to-end includes
-- days without (null = every day), and how the homepage features it (null = automatic, 'off',
-- 'race', 'home_meet', 'championship').
alter table public.feed add column if not exists race_days date[];
alter table public.feed add column if not exists homepage_mode text;
alter table public.feed drop constraint if exists feed_homepage_mode_check;
alter table public.feed add constraint feed_homepage_mode_check
  check (homepage_mode is null or homepage_mode in ('off','race','home_meet','championship'));
-- Galas: live video stream of the racing (YouTube etc.), shown only on racing days (migration 023).
alter table public.feed add column if not exists stream_url text;
-- Galas: entry pack (PDF or link), its own button beside the entry link's "Enter here" (migration 034).
alter table public.feed add column if not exists entry_pack_url text;

create table if not exists public.coaches (
  id          bigint generated always as identity primary key,
  name        text not null,
  role        text not null,
  quals       text,
  squads      jsonb not null default '[]'::jsonb,
  photo       text,
  bio         text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- Short bio shown alongside a coach's card on the Coaches page (migration 018).
alter table public.coaches add column if not exists bio text;

-- Weekly sessions stay as jsonb: they are always edited and displayed as one whole
-- week per squad, never queried individually, and "end" is awkward as a column name.
-- Each entry: {"day":"Mon","start":"05:30","end":"07:00","loc":"BSV Long Course","type":"pool"}
create table if not exists public.squads (
  id          bigint generated always as identity primary key,
  name        text not null,
  lead        text,
  sessions    jsonb not null default '[]'::jsonb,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- The club's own news tags (Trips, Open Water…); every squad is a tag too, automatically (migration 017).
create table if not exists public.news_topics (
  id          bigint generated always as identity primary key,
  name        text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- The "Proud Partners" strip under the header on every page (migration 019).
create table if not exists public.partners (
  id          bigint generated always as identity primary key,
  name        text not null,
  url         text,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.volunteer_roles (
  id          bigint generated always as identity primary key,
  title       text not null,
  category    text not null default 'volunteering' check (category in ('officiating', 'team_manager', 'volunteering')),
  commitment  text,
  training    text,
  blurb       text not null,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.news_defaults (
  id          bigint generated always as identity primary key,
  key         text not null unique,
  label       text not null,
  icon        text,
  bg          text,
  img         text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Welfare & Safeguarding page: a single row of rich (sanitized-HTML) body text, edited
-- through the same WYSIWYG box as a news article. Single-row by design (id is pinned to 1).
create table if not exists public.welfare_page (
  id          smallint primary key default 1,
  body        text not null default '',
  updated_at  timestamptz not null default now(),
  constraint welfare_page_single_row check (id = 1)
);

-- Club Committee: one row per post, with who holds it and (where the club's "BPSC Committee
-- Roles" document defines one) what it takes and what it involves. skills/duties are short
-- bullet lists (jsonb text arrays); a post can leave them empty (Head Coach, Website & Club
-- Email) if it's a contact point rather than a documented committee role.
create table if not exists public.committee_roles (
  id          bigint generated always as identity primary key,
  title       text not null,
  tier        text not null default 'committee' check (tier in ('executive', 'committee')),
  person      text,
  email       text,
  photo       text,
  summary     text,
  commitment  text,
  skills      jsonb not null default '[]'::jsonb,
  duties      jsonb not null default '[]'::jsonb,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Instagram row on the News page: a single row holding the Behold feed ID (behold.so serves
-- the club's latest Instagram posts as JSON) and the post IDs an editor has chosen to show.
-- Only posts listed in shown_posts appear (042); hidden_posts is the old opt-out list, unused.
create table if not exists public.instagram_settings (
  id            smallint primary key default 1,
  feed_id       text,
  hidden_posts  text[] not null default '{}',
  shown_posts   text[] not null default '{}',
  updated_at    timestamptz not null default now(),
  constraint instagram_settings_single_row check (id = 1)
);
insert into public.instagram_settings (id) values (1) on conflict (id) do nothing;

-- Who may edit what. Rows are added by hand in the dashboard; there is no sign-up.
-- feed_types limits which feed items a role may write (null = all of them).
create table if not exists public.members (
  email       text primary key,
  role        text not null,
  label       text not null,
  feed_types  text[],
  created_at  timestamptz not null default now()
);

create or replace function public.current_member()
returns public.members
language sql stable security definer set search_path = public as $$
  select * from public.members where lower(email) = lower(auth.jwt() ->> 'email');
$$;

create or replace function public.can_edit(section text, feed_type text default null)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where lower(m.email) = lower(auth.jwt() ->> 'email')
      and (
        m.role = 'webmaster'
        or (section = 'feed'    and m.feed_types is not null and feed_type = any (m.feed_types))
        or (section = 'coaches' and m.role = 'coaching')
        or (section = 'squads'  and m.role = 'coaching')
        or (section = 'roles'     and m.role = 'volunteers')
        or (section = 'welfare'   and m.role = 'welfare')
        or (section = 'committee' and m.role = 'secretary')
        or (section = 'instagram' and m.role in ('comms', 'socials'))
        or (section = 'topics'    and m.role = 'comms')
      )
  );
$$;

alter table public.feed            enable row level security;
alter table public.coaches         enable row level security;
alter table public.squads          enable row level security;
alter table public.volunteer_roles enable row level security;
alter table public.news_defaults   enable row level security;
alter table public.welfare_page    enable row level security;
alter table public.committee_roles enable row level security;
alter table public.instagram_settings enable row level security;
alter table public.news_topics     enable row level security;
alter table public.partners        enable row level security;
alter table public.members         enable row level security;

-- Anyone may read published content; the public site uses the publishable key.
create policy "public read feed"      on public.feed            for select using (true);
create policy "public read coaches"   on public.coaches         for select using (true);
create policy "public read squads"    on public.squads          for select using (true);
create policy "public read roles"     on public.volunteer_roles for select using (true);
create policy "public read pictures"  on public.news_defaults   for select using (true);
create policy "public read welfare"   on public.welfare_page    for select using (true);
create policy "public read committee" on public.committee_roles for select using (true);
create policy "public read instagram" on public.instagram_settings for select using (true);
create policy "public read topics"    on public.news_topics     for select using (true);
create policy "public read partners"  on public.partners        for select using (true);

-- Signed-in club accounts may see their own membership row (drives the members' area menu).
create policy "read own membership" on public.members for select
  using (lower(email) = lower(auth.jwt() ->> 'email'));

-- Writes are limited to the section (and for the feed, the item type) each role owns.
create policy "feed insert" on public.feed for insert to authenticated
  with check (public.can_edit('feed', type));
create policy "feed update" on public.feed for update to authenticated
  using (public.can_edit('feed', type)) with check (public.can_edit('feed', type));
create policy "feed delete" on public.feed for delete to authenticated
  using (public.can_edit('feed', type));

create policy "coaches write" on public.coaches for all to authenticated
  using (public.can_edit('coaches')) with check (public.can_edit('coaches'));
create policy "squads write" on public.squads for all to authenticated
  using (public.can_edit('squads')) with check (public.can_edit('squads'));
create policy "roles write" on public.volunteer_roles for all to authenticated
  using (public.can_edit('roles')) with check (public.can_edit('roles'));
create policy "pictures write" on public.news_defaults for all to authenticated
  using (public.can_edit('newsDefaults')) with check (public.can_edit('newsDefaults'));
create policy "welfare write" on public.welfare_page for all to authenticated
  using (public.can_edit('welfare')) with check (public.can_edit('welfare'));
create policy "committee write" on public.committee_roles for all to authenticated
  using (public.can_edit('committee')) with check (public.can_edit('committee'));
create policy "instagram write" on public.instagram_settings for all to authenticated
  using (public.can_edit('instagram')) with check (public.can_edit('instagram'));
create policy "topics write" on public.news_topics for all to authenticated
  using (public.can_edit('topics')) with check (public.can_edit('topics'));
create policy "partners write" on public.partners for all to authenticated
  using (public.can_edit('partners')) with check (public.can_edit('partners'));

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['feed','coaches','squads','volunteer_roles','news_defaults','welfare_page','committee_roles','instagram_settings','news_topics','partners'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$I', t);
    execute format('create trigger touch_%1$s before update on public.%1$I
                    for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- Photos: a public bucket, readable by anyone, writable by any signed-in club account.
insert into storage.buckets (id, name, public)
values ('site-images', 'site-images', true)
on conflict (id) do nothing;

create policy "images public read" on storage.objects for select
  using (bucket_id = 'site-images');
create policy "images club write" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and (public.current_member()).email is not null);
create policy "images club delete" on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and (public.current_member()).email is not null);

-- Seed the Welfare & Safeguarding page with the content carried across from the old
-- WordPress site (basildonswimming.org/welfare/) so the page isn't blank on first run.
insert into public.welfare_page (id, body) values (1, $body$<p><strong>If you believe a child or adult to be in immediate danger, call 999</strong>, then notify our Welfare Officer for further advice. If no immediate danger is apparent, contact our Welfare Officer directly — you don't need to go through your coach or the committee first.</p>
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
</ul>$body$)
on conflict (id) do nothing;
