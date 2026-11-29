CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Citizen',
  avatar_url text NOT NULL DEFAULT '',
  robot_style text NOT NULL DEFAULT 'classic',
  robot_color text NOT NULL DEFAULT '#38bdf8',
  character text NOT NULL DEFAULT 'robot',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.friendships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  addressee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (requester_id, addressee_id),
  CHECK (requester_id <> addressee_id),
  CHECK (status IN ('pending','accepted'))
);
CREATE INDEX ON public.friendships (addressee_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY friend_read ON public.friendships FOR SELECT TO authenticated USING (requester_id = (select auth.uid()) OR addressee_id = (select auth.uid()));
CREATE POLICY friend_insert ON public.friendships FOR INSERT TO authenticated WITH CHECK (requester_id = (select auth.uid()) AND status = 'pending');
CREATE POLICY friend_accept ON public.friendships FOR UPDATE TO authenticated USING (addressee_id = (select auth.uid())) WITH CHECK (addressee_id = (select auth.uid()));
CREATE POLICY friend_delete ON public.friendships FOR DELETE TO authenticated USING (requester_id = (select auth.uid()) OR addressee_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.are_friends(a uuid, b uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.friendships f WHERE f.status = 'accepted' AND ((f.requester_id = a AND f.addressee_id = b) OR (f.requester_id = b AND f.addressee_id = a)))
$$;
REVOKE EXECUTE ON FUNCTION public.are_friends(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.are_friends(uuid, uuid) TO authenticated, service_role;

CREATE TABLE public.community_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.community_messages (created_at DESC);
CREATE INDEX ON public.community_messages (sender_id);
GRANT SELECT, INSERT, DELETE ON public.community_messages TO authenticated;
GRANT ALL ON public.community_messages TO service_role;
ALTER TABLE public.community_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY community_read ON public.community_messages FOR SELECT TO authenticated USING (created_at > now() - interval '7 days');
CREATE POLICY community_insert ON public.community_messages FOR INSERT TO authenticated WITH CHECK (sender_id = (select auth.uid()));
CREATE POLICY community_delete ON public.community_messages FOR DELETE TO authenticated USING (sender_id = (select auth.uid()));

CREATE POLICY "profiles visible to related citizens" ON public.profiles FOR SELECT TO authenticated USING (
  id = (SELECT auth.uid())
  OR EXISTS (SELECT 1 FROM public.friendships f WHERE (f.requester_id = (SELECT auth.uid()) AND f.addressee_id = profiles.id) OR (f.addressee_id = (SELECT auth.uid()) AND f.requester_id = profiles.id))
  OR EXISTS (SELECT 1 FROM public.community_messages c WHERE c.sender_id = profiles.id AND c.created_at > now() - interval '7 days')
);
CREATE POLICY profile_update ON public.profiles FOR UPDATE TO authenticated USING (id = (select auth.uid())) WITH CHECK (id = (select auth.uid()));
CREATE POLICY profile_insert ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = (select auth.uid()));

CREATE TABLE public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  room_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.messages (sender_id, created_at DESC);
CREATE INDEX ON public.messages (recipient_id, created_at DESC);
GRANT SELECT, INSERT ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY msg_read ON public.messages FOR SELECT TO authenticated USING (sender_id = (select auth.uid()) OR recipient_id = (select auth.uid()));
CREATE POLICY msg_insert ON public.messages FOR INSERT TO authenticated WITH CHECK (sender_id = (select auth.uid()) AND public.are_friends(sender_id, recipient_id));

CREATE TABLE public.phone_numbers (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  number text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.phone_numbers TO authenticated;
GRANT ALL ON public.phone_numbers TO service_role;
ALTER TABLE public.phone_numbers ENABLE ROW LEVEL SECURITY;
CREATE POLICY phone_read ON public.phone_numbers FOR SELECT TO authenticated USING (user_id = (select auth.uid()) OR public.are_friends((select auth.uid()), user_id));

CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  owner_name text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT 'Untitled room',
  description text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'hangout',
  theme text NOT NULL DEFAULT 'neon',
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  published boolean NOT NULL DEFAULT false,
  plays integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.rooms (owner_id, updated_at DESC);
CREATE INDEX ON public.rooms (published, updated_at DESC);
GRANT SELECT ON public.rooms TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rooms TO authenticated;
GRANT ALL ON public.rooms TO service_role;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY rooms_read_anon ON public.rooms FOR SELECT TO anon USING (published);
CREATE POLICY rooms_read ON public.rooms FOR SELECT TO authenticated USING (published OR owner_id = (select auth.uid()));
CREATE POLICY rooms_insert ON public.rooms FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY rooms_update ON public.rooms FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY rooms_delete ON public.rooms FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER rooms_touch BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text; tries int := 0;
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, left(coalesce(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1), 'Citizen'), 40))
  ON CONFLICT (id) DO NOTHING;
  LOOP
    n := '555-' || lpad((floor(random() * 10000000))::int::text, 7, '0');
    BEGIN
      INSERT INTO public.phone_numbers (user_id, number) VALUES (NEW.id, n) ON CONFLICT (user_id) DO NOTHING;
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      tries := tries + 1; IF tries > 10 THEN EXIT; END IF;
    END;
  END LOOP;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.search_citizens(_q text)
RETURNS TABLE(id uuid, display_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.display_name FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND length(trim(_q)) >= 1 AND p.id <> auth.uid()
    AND p.display_name ILIKE '%' || replace(replace(left(_q, 40), '%', ''), '_', '') || '%'
  ORDER BY p.display_name LIMIT 10
$$;
CREATE OR REPLACE FUNCTION public.citizen_name(_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.display_name FROM public.profiles p WHERE auth.uid() IS NOT NULL AND p.id = _id
$$;
REVOKE EXECUTE ON FUNCTION public.search_citizens(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.citizen_name(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_citizens(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.citizen_name(uuid) TO authenticated;

CREATE POLICY citizen_photo_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'citizen-photos' AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR EXISTS (SELECT 1 FROM public.friendships f WHERE f.status = 'accepted' AND (
      (f.requester_id = (SELECT auth.uid()) AND f.addressee_id::text = (storage.foldername(name))[1])
      OR (f.addressee_id = (SELECT auth.uid()) AND f.requester_id::text = (storage.foldername(name))[1])))
  )
);
CREATE POLICY citizen_photo_write ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'citizen-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY citizen_photo_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'citizen-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY citizen_photo_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'citizen-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);