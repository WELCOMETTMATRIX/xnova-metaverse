CREATE OR REPLACE FUNCTION public.are_friends(a uuid, b uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT (auth.uid() = a OR auth.uid() = b) AND EXISTS (SELECT 1 FROM public.friendships f WHERE f.status = 'accepted' AND ((f.requester_id = a AND f.addressee_id = b) OR (f.requester_id = b AND f.addressee_id = a)))
$$;

CREATE OR REPLACE FUNCTION public.citizen_name(_id uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT p.display_name FROM public.profiles p
  WHERE auth.uid() IS NOT NULL AND p.id = _id AND (
    p.id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.friendships f WHERE (f.requester_id = auth.uid() AND f.addressee_id = _id) OR (f.addressee_id = auth.uid() AND f.requester_id = _id))
    OR EXISTS (SELECT 1 FROM public.community_messages c WHERE c.sender_id = _id AND c.created_at > now() - interval '7 days')
  )
$$;

DROP POLICY IF EXISTS "citizen models readable" ON storage.objects;
CREATE POLICY "citizen models readable" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'citizen-models' AND (
  owner_id = (select auth.uid()::text)
  OR (storage.foldername(name))[1] = (select auth.uid()::text)
  OR public.are_friends((select auth.uid()), owner_id::uuid)
));