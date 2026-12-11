-- Instagram posts go on the News page only when someone chooses them.
--
-- Until now (014) every Instagram post showed on the website unless an editor unticked it, so a
-- post meant only for Instagram could be on the site for up to a day before anyone saw it. This adds
-- shown_posts: the Instagram post IDs an editor has ticked "Show on website". The News page now
-- shows only those. Anything new stays off the site until someone ticks it in the members' area.
--
-- After running this the Instagram row on the News page is empty (and so hidden) until someone
-- ticks the posts they want. hidden_posts is no longer used, but it is kept so nothing is lost.
--
-- The site keeps working if this hasn't been run: the News page carries on as before (every post
-- not unticked), and the members' area section says to run this before posts can be chosen.
--
-- Run once in the Supabase SQL Editor, after 014. Safe to re-run.

alter table public.instagram_settings
  add column if not exists shown_posts text[] not null default '{}';

notify pgrst, 'reload schema';
