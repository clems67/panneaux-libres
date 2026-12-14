import { withAuth } from '#lib/auth.ts';
import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = withAuth(async ({ locals }) => {
	const { data, error } = await locals.supabase.from('panneaux').select('*');

	if (error) {
		console.error('Failed to fetch panneaux:', error);
		return Response.json({ error: error.message }, { status: 500 });
	}

	return Response.json({ panneaux: data ?? [] });
});
