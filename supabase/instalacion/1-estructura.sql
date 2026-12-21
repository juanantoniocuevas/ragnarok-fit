-- PASO 1 de 2. Ejecutar en un proyecto Supabase NUEVO y vacío.

-- === 20260604015405_534f36b1-bed2-4f61-b1dc-936158693a51.sql ===

-- Roles enum
CREATE TYPE public.app_role AS ENUM ('trainer', 'client');

-- profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- user_roles table (separate to avoid privilege escalation)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);

-- evaluations
CREATE TABLE public.evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  weight NUMERIC(5,2),
  body_fat NUMERIC(5,2),
  muscle_mass NUMERIC(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- attendance
CREATE TABLE public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- recommendations
CREATE TABLE public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Grants
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.evaluations TO authenticated;
GRANT ALL ON public.evaluations TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance TO authenticated;
GRANT ALL ON public.attendance TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recommendations TO authenticated;
GRANT ALL ON public.recommendations TO service_role;

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

-- Security definer role checker
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

-- profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Trainers can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers can insert profiles" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers can update profiles" ON public.profiles
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

-- user_roles policies
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Trainers can view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));

-- evaluations policies
CREATE POLICY "Clients view own evaluations" ON public.evaluations
  FOR SELECT TO authenticated USING (auth.uid() = client_id);
CREATE POLICY "Trainers view all evaluations" ON public.evaluations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers insert evaluations" ON public.evaluations
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers update evaluations" ON public.evaluations
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers delete evaluations" ON public.evaluations
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'trainer'));

-- attendance policies
CREATE POLICY "Clients view own attendance" ON public.attendance
  FOR SELECT TO authenticated USING (auth.uid() = client_id);
CREATE POLICY "Trainers view all attendance" ON public.attendance
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers insert attendance" ON public.attendance
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers delete attendance" ON public.attendance
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'trainer'));

-- recommendations policies
CREATE POLICY "Clients view own recommendations" ON public.recommendations
  FOR SELECT TO authenticated USING (auth.uid() = client_id);
CREATE POLICY "Trainers view all recommendations" ON public.recommendations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers insert recommendations" ON public.recommendations
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY "Trainers delete recommendations" ON public.recommendations
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'trainer'));

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
;

-- === 20260604015419_5c196a06-118b-4a70-9983-a073d7f6e654.sql ===

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
;

-- === 20260604024111_a2ed30b4-4216-497e-8bab-e1c166dfaa5a.sql ===
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon, service_role;
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;;

-- === 20260621013854_e7917e73-8c17-4a23-97d8-e2579f241321.sql ===

-- Auto-create profile and default 'client' role when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'client'::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
;

-- === 20260621013907_25929b25-fa1c-4285-9daf-2dcbd9137a7d.sql ===

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
;

-- === 20260622042244_aa004ecd-1201-45b5-bac7-1b1111bd38ed.sql ===

-- ============= 1. CLEAN OLD =============
DROP TABLE IF EXISTS public.attendance CASCADE;
DROP TABLE IF EXISTS public.evaluations CASCADE;
DROP TABLE IF EXISTS public.recommendations CASCADE;

-- ============= 2. PHYSICAL PROFILES =============
CREATE TABLE public.physical_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  age INT CHECK (age > 0 AND age < 130),
  sex TEXT CHECK (sex IN ('male','female')),
  height_cm NUMERIC(5,2) CHECK (height_cm > 0 AND height_cm < 300),
  goal TEXT CHECK (goal IN ('lose_fat','gain_muscle','maintain','performance','other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.physical_profiles TO authenticated;
GRANT ALL ON public.physical_profiles TO service_role;
ALTER TABLE public.physical_profiles ENABLE ROW LEVEL SECURITY;

-- ============= 3. TRAINER CLIENTS =============
CREATE TABLE public.trainer_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (trainer_id, client_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trainer_clients TO authenticated;
GRANT ALL ON public.trainer_clients TO service_role;
ALTER TABLE public.trainer_clients ENABLE ROW LEVEL SECURITY;

-- Helper: is the given trainer assigned to the given client?
CREATE OR REPLACE FUNCTION public.is_trainer_of(_trainer UUID, _client UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.trainer_clients WHERE trainer_id = _trainer AND client_id = _client)
$$;

-- ============= 4. MEASUREMENTS =============
CREATE TABLE public.measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- raw inputs (editable by user only at creation; never modified afterwards)
  weight_kg NUMERIC(6,2) NOT NULL CHECK (weight_kg > 0),
  waist_cm NUMERIC(5,2) NOT NULL CHECK (waist_cm > 0),
  neck_cm NUMERIC(5,2) NOT NULL CHECK (neck_cm > 0),
  hip_cm NUMERIC(5,2),
  activity_level TEXT NOT NULL CHECK (activity_level IN ('sedentary','light','moderate','high','very_high')),
  -- auto-calculated (locked, computed by trigger)
  imc NUMERIC(6,2),
  healthy_weight_kg NUMERIC(6,2),
  bmr NUMERIC(7,2),
  daily_calories NUMERIC(7,2),
  body_fat_pct NUMERIC(5,2),
  fat_mass_kg NUMERIC(6,2),
  lean_mass_kg NUMERIC(6,2),
  water_pct NUMERIC(5,2),
  muscle_mass_kg NUMERIC(6,2),
  visceral_fat NUMERIC(5,2),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX measurements_user_created_idx ON public.measurements (user_id, created_at DESC) WHERE deleted_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.measurements TO authenticated;
GRANT ALL ON public.measurements TO service_role;
ALTER TABLE public.measurements ENABLE ROW LEVEL SECURITY;

-- ============= 5. RECOMMENDATIONS =============
CREATE TABLE public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 5000),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX recommendations_client_idx ON public.recommendations (client_id, created_at DESC) WHERE deleted_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recommendations TO authenticated;
GRANT ALL ON public.recommendations TO service_role;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

-- ============= 6. AUTO-CALC TRIGGER =============
CREATE OR REPLACE FUNCTION public.calculate_measurement_metrics()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  p RECORD;
  h_m NUMERIC; h_cm NUMERIC; act NUMERIC; bf NUMERIC; lean NUMERIC; fat NUMERIC;
BEGIN
  SELECT age, sex, height_cm INTO p FROM public.physical_profiles WHERE user_id = NEW.user_id;
  IF p IS NULL OR p.height_cm IS NULL OR p.age IS NULL OR p.sex IS NULL THEN
    -- profile incomplete, leave metrics null; only IMC needs height
    RETURN NEW;
  END IF;

  h_cm := p.height_cm;
  h_m  := h_cm / 100.0;

  -- IMC
  NEW.imc := ROUND(NEW.weight_kg / (h_m * h_m), 2);
  -- Healthy weight (BMI 22)
  NEW.healthy_weight_kg := ROUND(22 * h_m * h_m, 2);

  -- BMR (Mifflin-St Jeor)
  IF p.sex = 'male' THEN
    NEW.bmr := ROUND(10 * NEW.weight_kg + 6.25 * h_cm - 5 * p.age + 5, 2);
  ELSE
    NEW.bmr := ROUND(10 * NEW.weight_kg + 6.25 * h_cm - 5 * p.age - 161, 2);
  END IF;

  act := CASE NEW.activity_level
    WHEN 'sedentary' THEN 1.2
    WHEN 'light' THEN 1.375
    WHEN 'moderate' THEN 1.55
    WHEN 'high' THEN 1.725
    WHEN 'very_high' THEN 1.9
  END;
  NEW.daily_calories := ROUND(NEW.bmr * act, 2);

  -- Body fat % (US Navy)
  BEGIN
    IF p.sex = 'male' THEN
      bf := 86.010 * log(10, NEW.waist_cm - NEW.neck_cm) - 70.041 * log(10, h_cm) + 36.76;
    ELSE
      IF NEW.hip_cm IS NULL THEN
        bf := NULL;
      ELSE
        bf := 163.205 * log(10, NEW.waist_cm + NEW.hip_cm - NEW.neck_cm) - 97.684 * log(10, h_cm) - 78.387;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN bf := NULL;
  END;

  IF bf IS NOT NULL AND bf > 2 AND bf < 70 THEN
    NEW.body_fat_pct := ROUND(bf, 2);
    fat := NEW.weight_kg * bf / 100.0;
    lean := NEW.weight_kg - fat;
    NEW.fat_mass_kg := ROUND(fat, 2);
    NEW.lean_mass_kg := ROUND(lean, 2);
    -- Water % approx: lean * 0.732 / weight * 100
    NEW.water_pct := ROUND((lean * 0.732 / NEW.weight_kg) * 100, 2);
    -- Muscle mass approx: ~ 50% of lean mass (skeletal muscle)
    NEW.muscle_mass_kg := ROUND(lean * 0.5, 2);
  END IF;

  -- Visceral fat estimate (rough): scales with waist/height ratio and age
  NEW.visceral_fat := ROUND(
    GREATEST(1, LEAST(30,
      ( (NEW.waist_cm / h_cm) * 20 ) + (p.age * 0.05) - 8
    )), 1);

  RETURN NEW;
END;
$$;

CREATE TRIGGER measurements_calc_before_insert
  BEFORE INSERT ON public.measurements
  FOR EACH ROW EXECUTE FUNCTION public.calculate_measurement_metrics();

-- Block UPDATE of raw inputs and calculated fields on measurements (only deleted_at and updated_at can change)
CREATE OR REPLACE FUNCTION public.measurements_lock_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.weight_kg IS DISTINCT FROM OLD.weight_kg
     OR NEW.waist_cm IS DISTINCT FROM OLD.waist_cm
     OR NEW.neck_cm IS DISTINCT FROM OLD.neck_cm
     OR NEW.hip_cm IS DISTINCT FROM OLD.hip_cm
     OR NEW.activity_level IS DISTINCT FROM OLD.activity_level
     OR NEW.imc IS DISTINCT FROM OLD.imc
     OR NEW.bmr IS DISTINCT FROM OLD.bmr
     OR NEW.body_fat_pct IS DISTINCT FROM OLD.body_fat_pct
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Las mediciones registradas no pueden editarse';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER measurements_lock_update_trigger
  BEFORE UPDATE ON public.measurements
  FOR EACH ROW EXECUTE FUNCTION public.measurements_lock_update();

-- updated_at maintainers
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END;
$$;
CREATE TRIGGER physical_profiles_touch BEFORE UPDATE ON public.physical_profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER recommendations_touch BEFORE UPDATE ON public.recommendations FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============= 7. RLS POLICIES =============

-- physical_profiles
CREATE POLICY pp_owner_select ON public.physical_profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY pp_trainer_select ON public.physical_profiles FOR SELECT TO authenticated USING (public.is_trainer_of(auth.uid(), user_id));
CREATE POLICY pp_owner_insert ON public.physical_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY pp_owner_update ON public.physical_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- trainer_clients
CREATE POLICY tc_trainer_select ON public.trainer_clients FOR SELECT TO authenticated USING (auth.uid() = trainer_id);
CREATE POLICY tc_client_select ON public.trainer_clients FOR SELECT TO authenticated USING (auth.uid() = client_id);
CREATE POLICY tc_trainer_insert ON public.trainer_clients FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = trainer_id AND public.has_role(auth.uid(), 'trainer'));
CREATE POLICY tc_trainer_delete ON public.trainer_clients FOR DELETE TO authenticated USING (auth.uid() = trainer_id);

-- measurements
CREATE POLICY m_owner_select ON public.measurements FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY m_trainer_select ON public.measurements FOR SELECT TO authenticated USING (public.is_trainer_of(auth.uid(), user_id));
CREATE POLICY m_owner_insert ON public.measurements FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY m_owner_softdelete ON public.measurements FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- profiles: allow trainers to read assigned clients' base profile
CREATE POLICY profiles_trainer_select ON public.profiles FOR SELECT TO authenticated USING (public.is_trainer_of(auth.uid(), id));

-- recommendations
CREATE POLICY rec_client_select ON public.recommendations FOR SELECT TO authenticated
  USING (auth.uid() = client_id AND deleted_at IS NULL);
CREATE POLICY rec_admin_select ON public.recommendations FOR SELECT TO authenticated
  USING (auth.uid() = admin_id);
CREATE POLICY rec_admin_insert ON public.recommendations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = admin_id AND public.is_trainer_of(auth.uid(), client_id));
CREATE POLICY rec_admin_update ON public.recommendations FOR UPDATE TO authenticated
  USING (auth.uid() = admin_id) WITH CHECK (auth.uid() = admin_id);
CREATE POLICY rec_admin_delete ON public.recommendations FOR DELETE TO authenticated
  USING (auth.uid() = admin_id);
;

-- === 20260622042311_f271fd0f-86f1-481b-93ca-4dcdc30f4e0e.sql ===

ALTER FUNCTION public.touch_updated_at() SET search_path = public;
ALTER FUNCTION public.measurements_lock_update() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.is_trainer_of(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.calculate_measurement_metrics() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
;

-- === 20260624191831_e3cde471-9260-4665-bf61-3e5e15916732.sql ===

-- 1) Lock down SECURITY DEFINER functions: revoke broad EXECUTE, grant only where needed.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.calculate_measurement_metrics() FROM PUBLIC, anon, authenticated;
-- has_role and is_trainer_of are referenced by RLS policies; callers must retain EXECUTE.
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
REVOKE ALL ON FUNCTION public.is_trainer_of(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_trainer_of(uuid, uuid) TO authenticated;

-- 2) trainer_clients: require explicit client consent before the relationship grants access.
ALTER TABLE public.trainer_clients
  ADD COLUMN IF NOT EXISTS accepted_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS requested_by uuid NULL;

-- Trainer creates a pending invitation (accepted_at must be NULL, requested_by = trainer).
DROP POLICY IF EXISTS tc_trainer_insert ON public.trainer_clients;
CREATE POLICY tc_trainer_insert ON public.trainer_clients
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = trainer_id
    AND public.has_role(auth.uid(), 'trainer'::app_role)
    AND accepted_at IS NULL
    AND requested_by = auth.uid()
  );

-- Client can accept their own pending invitation (set accepted_at; cannot change trainer_id/client_id).
CREATE POLICY tc_client_accept ON public.trainer_clients
  FOR UPDATE TO authenticated
  USING (auth.uid() = client_id)
  WITH CHECK (auth.uid() = client_id AND accepted_at IS NOT NULL);

-- Client can decline / revoke (delete) their own row.
CREATE POLICY tc_client_delete ON public.trainer_clients
  FOR DELETE TO authenticated
  USING (auth.uid() = client_id);

-- is_trainer_of must only return true for ACCEPTED relationships.
CREATE OR REPLACE FUNCTION public.is_trainer_of(_trainer uuid, _client uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainer_clients
    WHERE trainer_id = _trainer
      AND client_id = _client
      AND accepted_at IS NOT NULL
  )
$$;
REVOKE ALL ON FUNCTION public.is_trainer_of(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_trainer_of(uuid, uuid) TO authenticated;

-- 3) user_roles: add explicit deny policies for INSERT/UPDATE/DELETE so role assignment
-- is impossible via the Data API. Role provisioning happens only through the
-- SECURITY DEFINER trigger handle_new_user(), which bypasses RLS.
CREATE POLICY user_roles_no_insert ON public.user_roles
  FOR INSERT TO authenticated, anon
  WITH CHECK (false);

CREATE POLICY user_roles_no_update ON public.user_roles
  FOR UPDATE TO authenticated, anon
  USING (false)
  WITH CHECK (false);

CREATE POLICY user_roles_no_delete ON public.user_roles
  FOR DELETE TO authenticated, anon
  USING (false);
;

-- === 20260625201100_46cdb032-51d4-47ea-b8fc-b3aad7bc69b0.sql ===

-- 1) Lock immutable columns and only allow accepted_at to transition from NULL -> non-NULL
CREATE OR REPLACE FUNCTION public.trainer_clients_lock_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.trainer_id IS DISTINCT FROM OLD.trainer_id
     OR NEW.client_id IS DISTINCT FROM OLD.client_id
     OR NEW.requested_by IS DISTINCT FROM OLD.requested_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Immutable columns on trainer_clients cannot be modified';
  END IF;
  IF OLD.accepted_at IS NOT NULL AND NEW.accepted_at IS DISTINCT FROM OLD.accepted_at THEN
    RAISE EXCEPTION 'accepted_at cannot be modified once set';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trainer_clients_lock_update ON public.trainer_clients;
CREATE TRIGGER trainer_clients_lock_update
BEFORE UPDATE ON public.trainer_clients
FOR EACH ROW EXECUTE FUNCTION public.trainer_clients_lock_update();

-- 2) Tighten client accept policy so it only applies when transitioning pending -> accepted
DROP POLICY IF EXISTS tc_client_accept ON public.trainer_clients;
CREATE POLICY tc_client_accept ON public.trainer_clients
FOR UPDATE TO authenticated
USING (auth.uid() = client_id AND accepted_at IS NULL)
WITH CHECK (auth.uid() = client_id AND accepted_at IS NOT NULL);

-- 3) Switch helper functions from SECURITY DEFINER to SECURITY INVOKER.
--    Underlying tables (user_roles, trainer_clients) already have RLS policies
--    that let the caller see their own rows, which is exactly what these
--    helpers need when invoked from RLS as auth.uid().
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE OR REPLACE FUNCTION public.is_trainer_of(_trainer uuid, _client uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainer_clients
    WHERE trainer_id = _trainer
      AND client_id = _client
      AND accepted_at IS NOT NULL
  )
$$;
;

-- === 20260625201345_3f6e4ea1-07e4-4cb4-b6a8-d340dd132881.sql ===

DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can update profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can insert profiles" ON public.profiles;

CREATE POLICY "Trainers can update assigned client profiles"
ON public.profiles FOR UPDATE
TO authenticated
USING (public.is_trainer_of(auth.uid(), id))
WITH CHECK (public.is_trainer_of(auth.uid(), id));
;

-- === 20260714010156_bbec6cb2-2b8b-4d79-b4ec-9a726acdbe3c.sql ===

-- Drop auto-calc trigger; we no longer store derived metrics
DROP TRIGGER IF EXISTS measurements_calc_before_insert ON public.measurements;

-- Add new anthropometric columns
ALTER TABLE public.measurements
  ADD COLUMN IF NOT EXISTS height_cm numeric,
  ADD COLUMN IF NOT EXISTS arm_relaxed_cm numeric,
  ADD COLUMN IF NOT EXISTS arm_flexed_cm numeric,
  ADD COLUMN IF NOT EXISTS calf_cm numeric,
  ADD COLUMN IF NOT EXISTS mid_thigh_cm numeric;

-- Relax legacy NOT NULLs so old fields become optional
ALTER TABLE public.measurements ALTER COLUMN waist_cm DROP NOT NULL;
ALTER TABLE public.measurements ALTER COLUMN neck_cm DROP NOT NULL;
ALTER TABLE public.measurements ALTER COLUMN activity_level DROP NOT NULL;

-- Replace lock function so it doesn't reference retired workflow fields but still keeps history immutable
CREATE OR REPLACE FUNCTION public.measurements_lock_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.weight_kg IS DISTINCT FROM OLD.weight_kg
     OR NEW.height_cm IS DISTINCT FROM OLD.height_cm
     OR NEW.arm_relaxed_cm IS DISTINCT FROM OLD.arm_relaxed_cm
     OR NEW.arm_flexed_cm IS DISTINCT FROM OLD.arm_flexed_cm
     OR NEW.calf_cm IS DISTINCT FROM OLD.calf_cm
     OR NEW.mid_thigh_cm IS DISTINCT FROM OLD.mid_thigh_cm
     OR NEW.waist_cm IS DISTINCT FROM OLD.waist_cm
     OR NEW.hip_cm IS DISTINCT FROM OLD.hip_cm THEN
    RAISE EXCEPTION 'Las evaluaciones registradas no pueden editarse';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$function$;
;

-- === 20260715021119_5b9abb7f-2022-4ae5-8e3c-5767df7f1f2c.sql ===

-- 1. Add profile columns for admin management
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS disabled_at timestamptz;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_status_check') THEN
    ALTER TABLE public.profiles ADD CONSTRAINT profiles_status_check CHECK (status IN ('active','disabled'));
  END IF;
END $$;

-- 2. Ensure the auth user -> profile/role trigger exists (idempotent)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.email,
    NEW.raw_user_meta_data->>'phone'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'client'::app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Backfill: create profile/role rows for any existing auth users missing them
INSERT INTO public.profiles (id, full_name, email, phone)
SELECT u.id,
       COALESCE(u.raw_user_meta_data->>'full_name', u.email),
       u.email,
       u.raw_user_meta_data->>'phone'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'client'::app_role
FROM auth.users u
LEFT JOIN public.user_roles r ON r.user_id = u.id
WHERE r.user_id IS NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. Profiles: trainers can see and update ALL clients (drop assigned-only policies)
DROP POLICY IF EXISTS "Trainers can update assigned client profiles" ON public.profiles;
DROP POLICY IF EXISTS profiles_trainer_select ON public.profiles;
DROP POLICY IF EXISTS "Trainers can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Trainers can insert profiles" ON public.profiles;

CREATE POLICY profiles_trainer_select_all ON public.profiles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'));

CREATE POLICY profiles_trainer_update_all ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'))
  WITH CHECK (public.has_role(auth.uid(), 'trainer'));

-- 5. user_roles: trainers can read all roles (to filter clients by role)
DROP POLICY IF EXISTS "Trainers can view all roles" ON public.user_roles;
CREATE POLICY user_roles_trainer_select_all ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'));

-- 6. physical_profiles: trainers can read/update ALL
DROP POLICY IF EXISTS pp_trainer_select ON public.physical_profiles;
CREATE POLICY pp_trainer_select_all ON public.physical_profiles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY pp_trainer_update_all ON public.physical_profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'))
  WITH CHECK (public.has_role(auth.uid(), 'trainer'));

-- 7. measurements: trainers can read ALL
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename='measurements' AND policyname='m_trainer_select') THEN
    DROP POLICY m_trainer_select ON public.measurements;
  END IF;
END $$;
CREATE POLICY m_trainer_select_all ON public.measurements
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'trainer'));

-- 8. recommendations: trainers can read/create/update/delete for any client
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename='recommendations' AND policyname='r_trainer_select') THEN
    DROP POLICY r_trainer_select ON public.recommendations;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename='recommendations' AND policyname='r_trainer_insert') THEN
    DROP POLICY r_trainer_insert ON public.recommendations;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename='recommendations' AND policyname='r_trainer_update') THEN
    DROP POLICY r_trainer_update ON public.recommendations;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename='recommendations' AND policyname='r_trainer_delete') THEN
    DROP POLICY r_trainer_delete ON public.recommendations;
  END IF;
END $$;

CREATE POLICY r_trainer_select_all ON public.recommendations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'trainer'));
CREATE POLICY r_trainer_insert_all ON public.recommendations
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'trainer') AND admin_id = auth.uid());
CREATE POLICY r_trainer_update_all ON public.recommendations
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'trainer') AND admin_id = auth.uid())
  WITH CHECK (public.has_role(auth.uid(), 'trainer') AND admin_id = auth.uid());
CREATE POLICY r_trainer_delete_all ON public.recommendations
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'trainer') AND admin_id = auth.uid());
;

-- === 20260724015756_6f0783bc-b05a-48fb-8282-64e83f38b996.sql ===

-- Helper: check target is a client and not a trainer
CREATE OR REPLACE FUNCTION public.is_manageable_client(_target uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _target AND role = 'client'::app_role)
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _target AND role = 'trainer'::app_role)
$$;

REVOKE ALL ON FUNCTION public.is_manageable_client(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_manageable_client(uuid) TO authenticated, service_role;

-- profiles: restrict trainer SELECT/UPDATE to client rows only
DROP POLICY IF EXISTS profiles_trainer_select_all ON public.profiles;
DROP POLICY IF EXISTS profiles_trainer_update_all ON public.profiles;

CREATE POLICY profiles_trainer_select_clients ON public.profiles
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(id));

CREATE POLICY profiles_trainer_update_clients ON public.profiles
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(id))
  WITH CHECK (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(id));

-- physical_profiles
DROP POLICY IF EXISTS pp_trainer_select_all ON public.physical_profiles;
DROP POLICY IF EXISTS pp_trainer_update_all ON public.physical_profiles;

CREATE POLICY pp_trainer_select_clients ON public.physical_profiles
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(user_id));

CREATE POLICY pp_trainer_update_clients ON public.physical_profiles
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(user_id))
  WITH CHECK (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(user_id));

-- measurements
DROP POLICY IF EXISTS m_trainer_select_all ON public.measurements;
CREATE POLICY m_trainer_select_clients ON public.measurements
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(user_id));

-- recommendations
DROP POLICY IF EXISTS r_trainer_select_all ON public.recommendations;
DROP POLICY IF EXISTS r_trainer_insert_all ON public.recommendations;
DROP POLICY IF EXISTS r_trainer_update_all ON public.recommendations;
DROP POLICY IF EXISTS r_trainer_delete_all ON public.recommendations;

CREATE POLICY r_trainer_select_clients ON public.recommendations
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND public.is_manageable_client(client_id));

CREATE POLICY r_trainer_insert_clients ON public.recommendations
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'trainer'::app_role) AND admin_id = auth.uid() AND public.is_manageable_client(client_id));

CREATE POLICY r_trainer_update_clients ON public.recommendations
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND admin_id = auth.uid() AND public.is_manageable_client(client_id))
  WITH CHECK (has_role(auth.uid(), 'trainer'::app_role) AND admin_id = auth.uid() AND public.is_manageable_client(client_id));

CREATE POLICY r_trainer_delete_clients ON public.recommendations
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND admin_id = auth.uid() AND public.is_manageable_client(client_id));

-- user_roles: restrict trainer SELECT to client rows only
DROP POLICY IF EXISTS user_roles_trainer_select_all ON public.user_roles;
CREATE POLICY user_roles_trainer_select_clients ON public.user_roles
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'trainer'::app_role) AND role = 'client'::app_role);

-- Defense-in-depth trigger: block any INSERT/UPDATE of user_roles to 'trainer' outside service_role
CREATE OR REPLACE FUNCTION public.prevent_trainer_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'trainer'::app_role AND current_setting('request.jwt.claim.role', true) IS DISTINCT FROM 'service_role' THEN
    -- Also allow when session is superuser/service (no JWT claim)
    IF (auth.uid() IS NOT NULL) THEN
      RAISE EXCEPTION 'Trainer role can only be granted server-side';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_roles_prevent_trainer_escalation ON public.user_roles;
CREATE TRIGGER user_roles_prevent_trainer_escalation
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_trainer_role_escalation();
;

-- === 20261127190000_rol_dueno.sql ===
-- Paso 1 de 2: agrega el rol "owner" (dueño / cuenta maestra).
-- Va en un archivo aparte porque Postgres no permite usar un valor nuevo
-- de un tipo enum en la misma transacción en que se crea.
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'owner';
;
