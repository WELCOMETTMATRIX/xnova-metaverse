DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
CREATE UNIQUE INDEX IF NOT EXISTS phone_numbers_number_key ON public.phone_numbers(number);
INSERT INTO public.profiles (id, display_name)
SELECT u.id, left(coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(u.email,'@',1), 'Citizen'),40)
FROM auth.users u ON CONFLICT (id) DO NOTHING;
INSERT INTO public.phone_numbers (user_id, number)
SELECT u.id, '555-' || lpad((1000000 + row_number() over (order by u.created_at) * 7919 % 8999999)::text, 7, '0')
FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.phone_numbers p WHERE p.user_id = u.id)
ON CONFLICT DO NOTHING;