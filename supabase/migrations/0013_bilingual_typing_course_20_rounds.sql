alter table public.typing_course_rounds
  add column if not exists language text not null default 'en',
  add column if not exists skill_round_number smallint;

update public.typing_course_rounds
set language=case when round_number<=10 then 'en' else 'ur' end,
    skill_round_number=case when round_number<=10 then round_number else round_number-10 end
where skill_round_number is null;

alter table public.typing_course_rounds
  add constraint typing_course_rounds_language_check check (language in ('en','ur')),
  add constraint typing_course_rounds_skill_round_check check (skill_round_number between 1 and 10);

create unique index if not exists typing_course_rounds_language_level_idx
  on public.typing_course_rounds(language,skill_round_number);

insert into public.typing_course_rounds(round_number,language,skill_round_number,title_en,title_ur,description_en,description_ur,pass_percent,is_active)
select n,
       case when n<=10 then 'en' else 'ur' end,
       case when n<=10 then n else n-10 end,
       case when n<=10 then 'English Typing — Level '||(n) else 'Urdu Typing — Level '||(n-10) end,
       case when n<=10 then 'انگریزی ٹائپنگ — لیول '||(n) else 'اردو ٹائپنگ — لیول '||(n-10) end,
       case when n<=10 then 'Progressive English typing assessment. Complete all 10 questions.' else 'Progressive Urdu typing assessment. Complete all 10 questions.' end,
       case when n<=10 then 'انگریزی ٹائپنگ کی مرحلہ وار جانچ۔ تمام 10 سوالات مکمل کریں۔' else 'اردو ٹائپنگ کی مرحلہ وار جانچ۔ تمام 10 سوالات مکمل کریں۔' end,
       70,true
from generate_series(1,20) as n
on conflict (round_number) do nothing;
