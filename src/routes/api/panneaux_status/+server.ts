import { withAuth } from '#lib/auth.ts';
import type { RequestHandler } from '@sveltejs/kit';

export const POST: RequestHandler = withAuth(async ({ locals, request }) => {
	const { id, new_status } = await request.json();

	const { data, error } = await locals.supabase
		.from('panneaux')
		.update({ status: new_status, last_date_change: new Date().toISOString() })
		.eq('id', id)
		.select();

	if (error) {
		return new Response(JSON.stringify({ error: error.message }), {
			status: 500,
			headers: {
				'Content-Type': 'application/json'
			}
		});
	}

	if (data.length > 0) {
		const { error: historyError } = await locals.supabase
			.from('panneaux_historique')
			.insert({ panneaux_id: id, status: new_status, user_id: locals.user.id });

		if (historyError) {
			console.error('Failed to record panneaux history:', historyError);

			return new Response(JSON.stringify({ error: historyError.message }), {
				status: 500,
				headers: {
					'Content-Type': 'application/json'
				}
			});
		}
	}

	return new Response(JSON.stringify(data), {
		status: 200,
		headers: {
			'Content-Type': 'application/json'
		}
	});
});
