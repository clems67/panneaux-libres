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

export const PATCH: RequestHandler = withAuth(async ({ locals, request }) => {
	const { id, description } = await request.json();

	if (id === undefined || id === null || typeof description !== 'string') {
		return Response.json({ error: 'Invalid request body' }, { status: 400 });
	}

	const { data: profile, error: profileError } = await locals.supabase
		.from('profiles')
		.select('role')
		.eq('id', locals.user.id)
		.maybeSingle();

	if (profileError) {
		console.error('Failed to fetch profile:', profileError);
		return Response.json({ error: profileError.message }, { status: 500 });
	}

	if (profile?.role !== 'animator' && profile?.role !== 'admin') {
		return Response.json({ error: 'Forbidden' }, { status: 403 });
	}

	const { data, error } = await locals.supabase
		.from('panneaux')
		.update({ description })
		.eq('id', id)
		.select();

	if (error) {
		console.error('Failed to update panneaux description:', error);
		return Response.json({ error: error.message }, { status: 500 });
	}

	return Response.json(data ?? []);
});
