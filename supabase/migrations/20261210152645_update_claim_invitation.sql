CREATE OR REPLACE FUNCTION public.claim_invitation(p_id UUID)
RETURNS BOOLEAN
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id UUID := (SELECT auth.uid());
    v_city_id SMALLINT;
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.profiles WHERE id = v_user_id
    ) THEN
        RETURN FALSE;
    END IF;

    SELECT p.city_id INTO v_city_id
    FROM public.invitations i
    JOIN public.profiles p ON p.id = i.inviter
    WHERE i.id = p_id AND i.invitee IS NULL
    FOR UPDATE OF i;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    UPDATE public.invitations
    SET invitee = v_user_id
    WHERE id = p_id;

    INSERT INTO public.profiles (id, role, city_id)
    VALUES (v_user_id, 'basic', v_city_id);

    RETURN TRUE;
END;
$$;