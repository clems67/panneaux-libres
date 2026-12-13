import type { SupabaseClient } from '@supabase/supabase-js';
import type { RequestHandler } from '@sveltejs/kit';

/**
 * Whether the current session carries valid (and non-expired) auth claims
 * for an existing user. Performs a server-side lookup via the Auth server so
 * that users deleted in the meantime are rejected as well.
 */
export const hasAuthClaims = async (supabase: SupabaseClient): Promise<boolean> => {
	const { data, error } = await supabase.auth.getUser();
	const user = error ? null : data?.user;
	return user != null;
};

export const getPostLoginRedirect = (redirectTo: string | null): string => {
	if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
		return redirectTo;
	}

	return '/';
};

export function withAuth(handler: RequestHandler): RequestHandler {
	return async (event) => {
		const { data, error } = await event.locals.supabase.auth.getUser();

		if (error) {
			if (error.status === 401) {
				await event.locals.supabase.auth.signOut();

				return Response.json({ error: 'Unauthorized' }, { status: 401 });
			}

			console.error('Authentication check failed:', error);

			return Response.json({ error: 'Authentication service unavailable' }, { status: 503 });
		}

		if (!data.user) {
			return Response.json({ error: 'Unauthorized' }, { status: 401 });
		}

		event.locals.user = data.user;

		return handler(event);
	};
}
