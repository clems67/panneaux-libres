-- The claimed profile's role is now derived from the inviter's role:
--   admin invites -> animator, animator invites -> basic.
-- The city is still inherited from the inviter.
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

    SELECT p.city_id, p.role INTO v_city_id, v_inviter_role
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
