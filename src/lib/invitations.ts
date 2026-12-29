import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Invitations are identified by a UUID that the inviter generates and shares
 * as a link. The `invitations` table has no SELECT policy, so the id has to be
 * chosen before inserting instead of being read back with `.select()`.
 */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Creates an invitation for the signed-in user and returns its id.
 * Only profiles with the `admin` or `animator` role may create invitations
 * (enforced by the table's INSERT policy). The invitation grants the city of
 * the inviter, so the policy also requires `city_id` to match that profile.
 *
 * The client must come from the caller: `data.supabase` (created in
 * `+layout.ts`) in the browser, or `event.locals.supabase` on the server.
 * Both store the session in cookies so the request is authenticated.
 */
export async function createInvitation(supabase: SupabaseClient): Promise<string> {
	const {
		data: { user },
		error: userError
	} = await supabase.auth.getUser();

	if (userError) {
		throw userError;
	}

	if (!user) {
		throw new Error('Authentication required to create an invitation.');
	}

	const { data: profile, error: profileError } = await supabase
		.from('profiles')
		.select('city_id')
		.eq('id', user.id)
		.single();

	if (profileError) {
		throw profileError;
	}

	if (profile.city_id === null) {
		throw new Error('A city is required to create an invitation.');
	}

	const id = crypto.randomUUID();

	const { error } = await supabase
		.from('invitations')
		.insert({ id, inviter: user.id, city_id: profile.city_id });

	if (error) {
		throw error;
	}

	return id;
}

/**
 * Checks whether an invitation id exists and has not been claimed yet.
 * Safe to call anonymously, e.g. from the invitation landing page.
 */
export async function checkInvitation(
	supabase: SupabaseClient,
	invitationId: string
): Promise<boolean> {
	if (!UUID_PATTERN.test(invitationId)) {
		return false;
	}

	const { data, error } = await supabase.rpc('check_invitation', { p_id: invitationId });

	if (error) {
		throw error;
	}

	return data === true;
}

/**
 * Claims an invitation for the signed-in user.
 * Returns `false` when the invitation is unknown or already claimed, or when
 * the user's profile role is not `pending`.
 */
export async function claimInvitation(
	supabase: SupabaseClient,
	invitationId: string
): Promise<boolean> {
	if (!UUID_PATTERN.test(invitationId)) {
		return false;
	}

	const {
		data: { user },
		error: userError
	} = await supabase.auth.getUser();

	if (userError) {
		throw userError;
	}

	if (!user) {
		throw new Error('Authentication required to claim an invitation.');
	}

	const { data, error } = await supabase.rpc('claim_invitation', { p_id: invitationId });

	if (error) {
		throw error;
	}

	return data === true;
}
