ALTER TABLE public.cities
ADD COLUMN latitude float4,
ADD COLUMN longitude float4;

-- Only members of a city may read its row
REVOKE ALL ON public.cities FROM anon;

GRANT SELECT ON TABLE public.cities TO authenticated;

ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their city"
ON public.cities
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.city_id = cities.city_id
    )
);
