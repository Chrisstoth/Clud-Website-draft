-- A gala's picture follows it into its news article when the article is updated.
--
-- Until now the article took the gala's picture only once, when it was first posted (029). Adding
-- or changing the gala's picture later and ticking "Update the news article" changed the headline,
-- summary and note, but the story -- and so Club News and the homepage -- kept its old picture, or
-- none. update_meet_article() now takes the picture too:
--
--   - img: the gala's picture as just saved (its framing rides in the URL, see core.js), sent by
--     the members' area when the picture or its framing changed in that save. It replaces the
--     story's picture.
--   - Otherwise, a story with no photo of its own (none, or one of the default category pictures)
--     picks up the gala's picture, so a gala whose picture was added before this fix catches up
--     the next time its article is updated.
--
-- The members' area keeps working if this hasn't been run: the article still updates, without
-- the picture, and the message says to run this.
--
-- Run once in the Supabase SQL Editor, after 033. Safe to re-run.

drop function if exists public.update_meet_article(bigint, text, text, text, boolean);

create or replace function public.update_meet_article(meet_id bigint, title text, blurb text, note text, bump boolean, img text default null)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  me public.members;
  meet public.feed;
  story public.feed;
  new_body text;
  new_img text;
begin
  me := public.current_member();
  select * into meet from public.feed where id = meet_id;
  if not found or meet.type not in ('meet', 'external_meet', 'team_meet') then
    raise exception 'That gala no longer exists';
  end if;
  if me.email is null or not public.can_edit('feed', meet.type) then
    raise exception 'Your account can''t update the article for that gala' using errcode = '42501';
  end if;
  select * into story from public.feed
   where source_meet_id = meet_id and deleted_at is null order by id desc limit 1;
  if not found then
    raise exception 'This gala has no news article to update' using errcode = 'P0001';
  end if;
  if coalesce(btrim(title), '') = '' or coalesce(btrim(blurb), '') = '' then
    raise exception 'The article needs a headline and a summary' using errcode = 'P0001';
  end if;

  -- the links 022/029 typed onto the end -- the article page's gala box replaces them
  new_body := coalesce(story.body, '');
  new_body := regexp_replace(new_body,
    '<p>See all the details on the <a href="open-meets#meet-[0-9]+"[^>]*>Open Meets page</a>(, or <a [^>]*>read the entry pack</a>)?\.</p>\s*$', '');
  new_body := regexp_replace(new_body,
    '<p><a [^>]*>Read the entry pack</a>, or see all the details on the <a href="open-meets"[^>]*>Open Meets</a> page\.</p>\s*$', '');
  if coalesce(btrim(note), '') <> '' then
    new_body := btrim(note) || new_body;
  end if;

  -- a picture sent with the update wins; otherwise a story without a real photo takes the gala's
  new_img := story.img;
  if coalesce(btrim(update_meet_article.img), '') <> '' then
    new_img := btrim(update_meet_article.img);
  elsif (coalesce(story.img, '') = '' or story.img like 'default:%')
        and coalesce(meet.img, '') <> '' and meet.img not like 'default:%' then
    new_img := meet.img;
  end if;

  update public.feed
     set title = btrim(update_meet_article.title),
         blurb = btrim(update_meet_article.blurb),
         body = new_body,
         img = new_img,
         bumped_at = case when bump then now() else bumped_at end
   where id = story.id;
  return story.id;
end;
$$;

revoke all on function public.update_meet_article(bigint, text, text, text, boolean, text) from public, anon;
grant execute on function public.update_meet_article(bigint, text, text, text, boolean, text) to authenticated;

notify pgrst, 'reload schema';
