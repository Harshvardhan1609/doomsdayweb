-- Migration 001000: Storage Buckets & Access Policies
-- Buckets: brand-public (public), worlds (public), resumes, auditions, consents, vendor-docs (private),
-- sponsor-logos (private until published).

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES
      ('brand-public', 'brand-public', true),
      ('worlds', 'worlds', true),
      ('resumes', 'resumes', false),
      ('auditions', 'auditions', false),
      ('consents', 'consents', false),
      ('vendor-docs', 'vendor-docs', false),
      ('sponsor-logos', 'sponsor-logos', false)
    ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;
  END IF;
END
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'objects'
  ) THEN
    DROP POLICY IF EXISTS "public_read_brand_and_worlds" ON storage.objects;
    CREATE POLICY "public_read_brand_and_worlds" ON storage.objects
      FOR SELECT TO anon, authenticated
      USING (bucket_id IN ('brand-public', 'worlds'));

    DROP POLICY IF EXISTS "staff_manage_public_media" ON storage.objects;
    CREATE POLICY "staff_manage_public_media" ON storage.objects
      FOR ALL TO authenticated
      USING (
        bucket_id IN ('brand-public', 'worlds')
        AND public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[])
      )
      WITH CHECK (
        bucket_id IN ('brand-public', 'worlds')
        AND public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[])
      );

    DROP POLICY IF EXISTS "private_resumes_access" ON storage.objects;
    CREATE POLICY "private_resumes_access" ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'resumes'
        AND public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[])
      );

    DROP POLICY IF EXISTS "private_consents_access" ON storage.objects;
    CREATE POLICY "private_consents_access" ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'consents'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.has_any_role(ARRAY['super_admin','director','welfare_officer','registration','institution_coordinator']::public.app_role[])
        )
      );

    DROP POLICY IF EXISTS "private_auditions_access" ON storage.objects;
    CREATE POLICY "private_auditions_access" ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'auditions'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.has_any_role(ARRAY['super_admin','director','competition_lead','judge']::public.app_role[])
        )
      );

    DROP POLICY IF EXISTS "private_vendor_docs_access" ON storage.objects;
    CREATE POLICY "private_vendor_docs_access" ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'vendor-docs'
        AND (
          (storage.foldername(name))[1] = auth.uid()::text
          OR public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager']::public.app_role[])
        )
      );

    DROP POLICY IF EXISTS "private_sponsor_logos_access" ON storage.objects;
    CREATE POLICY "private_sponsor_logos_access" ON storage.objects
      FOR SELECT TO authenticated
      USING (
        bucket_id = 'sponsor-logos'
        AND public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','content_editor']::public.app_role[])
      );
  END IF;
END
$$;
