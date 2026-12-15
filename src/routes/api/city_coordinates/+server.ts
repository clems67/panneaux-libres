import { withAuth } from '#lib/auth.ts';
import type { RequestHandler } from '@sveltejs/kit';

export const GET: RequestHandler = withAuth(async ({ locals }) => {
	// RLS restricts cities to the row matching the caller's profiles.city_id.
	const { data, error } = await locals.supabase
		.from('cities')
		.select('latitude, longitude')
		.maybeSingle();

	if (error) {
		console.error('Failed to fetch city coordinates:', error);
		return Response.json({ error: error.message }, { status: 500 });
	}

	return Response.json({
		latitude: data?.latitude ?? null,
		longitude: data?.longitude ?? null
	});
});
