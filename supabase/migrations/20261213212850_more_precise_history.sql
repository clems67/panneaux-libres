-- Attribution of history entries to the user who made the change.
-- Nullable on purpose: rows recorded before this migration have no known author.
ALTER TABLE public.panneaux_historique
    ADD COLUMN user_id UUID
        REFERENCES auth.users(id)
        ON DELETE CASCADE;

COMMENT ON COLUMN public.panneaux_historique.user_id IS
    'User who recorded the change; NULL for history rows predating the column.';

-- Supports the ON DELETE CASCADE when an auth user is deleted.
CREATE INDEX panneaux_historique_user_id_idx
    ON public.panneaux_historique (user_id);

-- Timestamp of the last status change; existing rows fall back to their creation date.
ALTER TABLE public.panneaux
    ADD COLUMN last_date_change TIMESTAMPTZ;

UPDATE public.panneaux
SET last_date_change = created_at;

ALTER TABLE public.panneaux
    ALTER COLUMN last_date_change SET DEFAULT NOW(),
    ALTER COLUMN last_date_change SET NOT NULL;
