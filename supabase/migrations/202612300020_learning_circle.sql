-- OBRC Learning Circle: courses, registrations, learning content and learner records.
create table if not exists public.learning_courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text not null default '',
  description text not null,
  category text not null default 'General',
  cover_image_url text,
  instructor_name text not null default '',
  instructor_bio text not null default '',
  course_level text not null default 'Beginner' check (course_level in ('Beginner','Intermediate','Advanced','All levels')),
  course_language text not null default 'English',
  estimated_duration text not null default '',
  learning_objectives jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','forthcoming','active','completed','archived')),
  starts_at timestamptz,
  registration_deadline timestamptz,
  capacity integer check (capacity is null or capacity > 0),
  enrolment_type text not null default 'open' check (enrolment_type in ('open','approval','invitation')),
  passing_score integer not null default 70 check (passing_score between 1 and 100),
  certificate_enabled boolean not null default true,
  sequential_modules boolean not null default true,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists learning_courses_status_idx on public.learning_courses(status, starts_at);
create index if not exists learning_courses_category_idx on public.learning_courses(category);

create table if not exists public.learning_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  title text not null,
  description text not null default '',
  module_order integer not null default 1,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id, module_order)
);
create index if not exists learning_modules_course_idx on public.learning_modules(course_id,module_order);

create table if not exists public.learning_lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.learning_modules(id) on delete cascade,
  title text not null,
  video_url text,
  video_duration_seconds integer,
  summary text not null default '',
  key_points jsonb not null default '[]'::jsonb,
  resources jsonb not null default '[]'::jsonb,
  lesson_order integer not null default 1,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(module_id, lesson_order)
);
create index if not exists learning_lessons_module_idx on public.learning_lessons(module_id,lesson_order);

create table if not exists public.learning_questions (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.learning_modules(id) on delete cascade,
  question_text text not null,
  question_type text not null default 'single_select' check (question_type in ('single_select','multi_select','true_false')),
  options jsonb not null default '[]'::jsonb,
  correct_answers jsonb not null default '[]'::jsonb,
  explanation text not null default '',
  question_order integer not null default 1,
  created_at timestamptz not null default now(),
  unique(module_id, question_order)
);

create table if not exists public.learning_preregistrations (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pre_registered' check (status in ('pre_registered','approved','rejected','converted','cancelled')),
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(course_id,user_id)
);
create index if not exists learning_prereg_course_idx on public.learning_preregistrations(course_id,status);

create table if not exists public.learning_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'enrolled' check (status in ('enrolled','completed','withdrawn','suspended')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  unique(course_id,user_id)
);
create index if not exists learning_enrollments_user_idx on public.learning_enrollments(user_id,status);

create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.learning_enrollments(id) on delete cascade,
  lesson_id uuid references public.learning_lessons(id) on delete cascade,
  module_id uuid references public.learning_modules(id) on delete cascade,
  video_completed boolean not null default false,
  summary_viewed boolean not null default false,
  assessment_passed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(enrollment_id,lesson_id)
);

create table if not exists public.learning_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.learning_enrollments(id) on delete cascade,
  module_id uuid not null references public.learning_modules(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score numeric(5,2) not null default 0,
  passed boolean not null default false,
  attempted_at timestamptz not null default now()
);
create index if not exists learning_attempts_enrollment_idx on public.learning_assessment_attempts(enrollment_id,attempted_at desc);

create table if not exists public.learning_certificates (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.learning_courses(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  certificate_number text not null unique,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique(course_id,user_id)
);

-- All tables are private by default. Public catalogue visibility is deliberately limited.
alter table public.learning_courses enable row level security;
alter table public.learning_modules enable row level security;
alter table public.learning_lessons enable row level security;
alter table public.learning_questions enable row level security;
alter table public.learning_preregistrations enable row level security;
alter table public.learning_enrollments enable row level security;
alter table public.learning_progress enable row level security;
alter table public.learning_assessment_attempts enable row level security;
alter table public.learning_certificates enable row level security;

drop policy if exists learning_courses_public_read on public.learning_courses;
create policy learning_courses_public_read on public.learning_courses for select to anon,authenticated using (status in ('forthcoming','active','completed'));
drop policy if exists learning_courses_staff_all on public.learning_courses;
create policy learning_courses_staff_all on public.learning_courses for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_modules_public_read on public.learning_modules;
drop policy if exists learning_modules_learner_read on public.learning_modules;
create policy learning_modules_learner_read on public.learning_modules for select to authenticated using (is_published=true and exists(select 1 from public.learning_enrollments e where e.course_id=learning_modules.course_id and e.user_id=auth.uid() and e.status='enrolled'));
drop policy if exists learning_modules_staff_all on public.learning_modules;
create policy learning_modules_staff_all on public.learning_modules for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_lessons_public_read on public.learning_lessons;
drop policy if exists learning_lessons_learner_read on public.learning_lessons;
create policy learning_lessons_learner_read on public.learning_lessons for select to authenticated using (is_published=true and exists(select 1 from public.learning_modules m join public.learning_enrollments e on e.course_id=m.course_id where m.id=learning_lessons.module_id and m.is_published=true and e.user_id=auth.uid() and e.status='enrolled'));
drop policy if exists learning_lessons_staff_all on public.learning_lessons;
create policy learning_lessons_staff_all on public.learning_lessons for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_questions_staff_all on public.learning_questions;
create policy learning_questions_staff_all on public.learning_questions for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
-- Learners never receive direct SELECT access to correct answers. Assessments are served by a server-side route.

drop policy if exists learning_prereg_own_read on public.learning_preregistrations;
create policy learning_prereg_own_read on public.learning_preregistrations for select to authenticated using (user_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_prereg_own_insert on public.learning_preregistrations;
create policy learning_prereg_own_insert on public.learning_preregistrations for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.learning_courses c where c.id=course_id and c.status in ('forthcoming','active') and c.enrolment_type in ('open','approval')));
drop policy if exists learning_prereg_staff_update on public.learning_preregistrations;
create policy learning_prereg_staff_update on public.learning_preregistrations for update to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_enrollments_own_read on public.learning_enrollments;
create policy learning_enrollments_own_read on public.learning_enrollments for select to authenticated using (user_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_enrollments_own_insert on public.learning_enrollments;
create policy learning_enrollments_own_insert on public.learning_enrollments for insert to authenticated with check (user_id=auth.uid() and status='enrolled' and exists(select 1 from public.learning_courses c where c.id=course_id and c.status='active' and c.enrolment_type='open'));
drop policy if exists learning_enrollments_staff_all on public.learning_enrollments;
create policy learning_enrollments_staff_all on public.learning_enrollments for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_progress_own_read on public.learning_progress;
create policy learning_progress_own_read on public.learning_progress for select to authenticated using (exists(select 1 from public.learning_enrollments e where e.id=enrollment_id and e.user_id=auth.uid()) or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_progress_staff_all on public.learning_progress;
create policy learning_progress_staff_all on public.learning_progress for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_attempts_own_read on public.learning_assessment_attempts;
create policy learning_attempts_own_read on public.learning_assessment_attempts for select to authenticated using (exists(select 1 from public.learning_enrollments e where e.id=enrollment_id and e.user_id=auth.uid()) or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_attempts_staff_all on public.learning_assessment_attempts;
create policy learning_attempts_staff_all on public.learning_assessment_attempts for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

drop policy if exists learning_certificates_public_verify on public.learning_certificates;
drop policy if exists learning_certificates_own_read on public.learning_certificates;
create policy learning_certificates_own_read on public.learning_certificates for select to authenticated using (user_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_certificates_staff_all on public.learning_certificates;
create policy learning_certificates_staff_all on public.learning_certificates for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor'))) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('learning-resources','learning-resources',false,52428800,array['application/pdf','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do update set public=false,file_size_limit=52428800,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists learning_resources_staff_insert on storage.objects;
create policy learning_resources_staff_insert on storage.objects for insert to authenticated with check(bucket_id='learning-resources' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
drop policy if exists learning_resources_staff_select on storage.objects;
create policy learning_resources_staff_select on storage.objects for select to authenticated using(bucket_id='learning-resources' and (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')) or exists(select 1 from public.learning_enrollments e where e.user_id=auth.uid())));
drop policy if exists learning_resources_staff_delete on storage.objects;
create policy learning_resources_staff_delete on storage.objects for delete to authenticated using(bucket_id='learning-resources' and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role in ('admin','editor')));
