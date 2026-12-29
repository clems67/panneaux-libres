-- The city an invitation grants is now stored on the invitation itself instead of
-- being inherited from the inviter's profile at claim time.
ALTER TABLE public.invitations
ADD COLUMN city_id smallint
    REFERENCES public.cities(city_id)
    ON DELETE CASCADE;

-- Existing invitations keep granting the city of their inviter.
UPDATE public.invitations i
SET city_id = p.city_id
FROM public.profiles p
WHERE p.id = i.inviter;

ALTER TABLE public.invitations
ALTER COLUMN city_id SET NOT NULL;

-- Inviting into a city is only allowed for the inviter's own city: `city_id`
-- is now the authorization-relevant value read by `claim_invitation`, so the
-- client must not be able to pick an arbitrary city.
DROP POLICY "Admin and animators can create invitations" ON public.invitations;

CREATE POLICY "Admin and animators can create invitations"
ON public.invitations
FOR INSERT
TO authenticated
WITH CHECK (
    inviter = (SELECT auth.uid())
    AND city_id = (
        SELECT p.city_id
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
    )
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role IN ('admin', 'animator')
    )
);

-- The claimed profile's role is still derived from the inviter's role:
--   admin invites -> animator, animator invites -> basic.
-- The city now comes from the invitation, not from the inviter's profile.
CREATE OR REPLACE FUNCTION public.claim_invitation(p_id UUID)
RETURNS BOOLEAN
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := (SELECT auth.uid());
    v_city_id SMALLINT;
    v_inviter_role TEXT;
    v_invitee_role TEXT;
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.profiles WHERE id = v_user_id
    ) THEN
        RETURN FALSE;
    END IF;

    SELECT i.city_id, p.role INTO v_city_id, v_inviter_role
    FROM public.invitations i
    JOIN public.profiles p ON p.id = i.inviter
    WHERE i.id = p_id AND i.invitee IS NULL
    FOR UPDATE OF i;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    v_invitee_role := CASE v_inviter_role
        WHEN 'admin' THEN 'animator'
        WHEN 'animator' THEN 'basic'
    END;

    -- Any other inviter role (e.g. an inviter demoted to `basic` after creating
    -- the invitation) grants no role: refuse instead of guessing one.
    IF v_invitee_role IS NULL THEN
        RETURN FALSE;
    END IF;

    UPDATE public.invitations
    SET invitee = v_user_id
    WHERE id = p_id;

    INSERT INTO public.profiles (id, role, city_id)
    VALUES (v_user_id, v_invitee_role, v_city_id);

    RETURN TRUE;
END;
$$;
