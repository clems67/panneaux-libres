-- TABLE INVITATIONS
CREATE TABLE public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    inviter UUID NOT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    invitee UUID DEFAULT NULL
        REFERENCES auth.users(id)
        ON DELETE CASCADE,

    CONSTRAINT invitations_no_self_invite
        CHECK (invitee IS NULL OR invitee <> inviter)
);

REVOKE ALL ON public.invitations FROM PUBLIC, anon, authenticated;

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- INSERT for ADMIN and ANIMATORS
CREATE POLICY "Admin and animators can create invitations"
ON public.invitations
FOR INSERT
TO authenticated
WITH CHECK (
    inviter = (SELECT auth.uid())
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role IN ('admin', 'animator')
    )
);

GRANT INSERT ON public.invitations TO authenticated;

-- function CHECK_INVITATION
CREATE OR REPLACE FUNCTION public.check_invitation(p_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.invitations i
        WHERE i.id = p_id
            AND i.invitee IS NULL
    );
$$;

GRANT EXECUTE ON FUNCTION public.check_invitation(UUID)
TO PUBLIC;

-- function CLAIM_INVITATION
CREATE OR REPLACE FUNCTION public.claim_invitation(p_id UUID)
RETURNS BOOLEAN
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
            AND p.role = 'pending'
    ) THEN
        RETURN FALSE;
    END IF;

    UPDATE public.invitations
    SET invitee = auth.uid()
    WHERE id = p_id
      AND invitee IS NULL;

    RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_invitation(UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.claim_invitation(UUID)
TO authenticated;