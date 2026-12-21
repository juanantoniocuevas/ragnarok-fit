-- Carpeta pública para la foto del coach. Cualquiera puede verla;
-- solo el dueño puede subirla o cambiarla.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('equipo', 'equipo', true, 2097152, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS equipo_owner_select ON storage.objects;
DROP POLICY IF EXISTS equipo_owner_insert ON storage.objects;
DROP POLICY IF EXISTS equipo_owner_update ON storage.objects;

CREATE POLICY equipo_owner_select ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'equipo' AND public.is_owner(auth.uid()));

CREATE POLICY equipo_owner_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'equipo' AND name = 'coach.jpg' AND public.is_owner(auth.uid()));

CREATE POLICY equipo_owner_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'equipo' AND public.is_owner(auth.uid()))
  WITH CHECK (bucket_id = 'equipo' AND name = 'coach.jpg' AND public.is_owner(auth.uid()));
