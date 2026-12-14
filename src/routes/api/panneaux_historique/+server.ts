import { withAuth } from '#lib/auth.ts';
import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = withAuth(async ({ locals, url }) => {
	const panneauxId = url.searchParams.get('panneaux_id');

	let query = locals.supabase
		.from('panneaux_historique')
		.select('*')
		.order('created_at', { ascending: false });

	if (panneauxId) {
		query = query.eq('panneaux_id', panneauxId);
	}

	const { data, error } = await query;

	if (error) {
		console.error('Failed to fetch panneaux history:', error);
		return Response.json({ error: error.message }, { status: 500 });
	}

	return Response.json({ history: data ?? [] });
});
