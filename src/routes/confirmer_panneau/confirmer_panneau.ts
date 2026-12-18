import type {
	HistoryEntry,
	PanneauxHistoryResponse,
	PanneauxResponse
} from './confirmer_panneau.types.ts';

export function getPanneauId(searchParams: { get(name: string): string | null }): string | null {
	return searchParams.get('id');
}

export function canEditDescription(role: string | null | undefined): boolean {
	return role === 'admin' || role === 'animator';
}

export function formatDate(value: string): string {
	return new Date(value).toLocaleString('fr-FR', {
		dateStyle: 'short',
		timeStyle: 'short'
	});
}

export async function fetchHistory(panneauxId: string): Promise<HistoryEntry[]> {
	const response = await fetch(
		`/api/panneaux_historique?panneaux_id=${encodeURIComponent(panneauxId)}`
	);

	if (!response.ok) throw new Error(`HTTP error: ${response.status}`);

	const data = (await response.json()) as PanneauxHistoryResponse;

	return data.history ?? [];
}

export async function fetchDescription(panneauxId: string): Promise<string> {
	const response = await fetch('/api/panneaux', {
		method: 'GET',
		headers: {
			'Content-Type': 'application/json'
		}
	});

	if (!response.ok) throw new Error(`HTTP error: ${response.status}`);

	const payload = (await response.json()) as PanneauxResponse;
	const panneau = payload.panneaux?.find((entry) => String(entry.id) === String(panneauxId));

	return panneau?.description ?? '';
}

export async function updateStatus(panneauxId: string, newStatus: boolean): Promise<void> {
	const response = await fetch('/api/panneaux_status', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ id: panneauxId, new_status: newStatus })
	});

	if (!response.ok) throw new Error('Update failed');
}

export async function updateDescription(panneauxId: string, description: string): Promise<void> {
	const response = await fetch('/api/panneaux', {
		method: 'PATCH',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ id: panneauxId, description })
	});

	if (!response.ok) throw new Error(`HTTP error: ${response.status}`);
}
