<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';

	type HistoryEntry = {
		id: number;
		created_at: string;
		panneaux_id: number;
		status: boolean;
	};

	const getParam = (key: string) => page.url.searchParams.get(key);

	let id = $derived(getParam('id'));
	let status = $derived(getParam('status') === 'true');

	let question = $derived(status ? 'Voulez-vous rendre le point rouge ?' : 'Voulez-vous rendre le point vert ?');
	let color = $derived(
		status ? 'bg-red-500 hover:bg-red-700' : 'bg-green-500 hover:bg-green-700'
	);

	let history = $state<HistoryEntry[]>([]);
	let history_error = $state<string | null>(null);

	function format_date(value: string) {
		return new Date(value).toLocaleString('fr-FR', {
			dateStyle: 'short',
			timeStyle: 'short'
		});
	}

	$effect(() => {
		const panneaux_id = id;

		if (!panneaux_id) return;

		history_error = null;

		void (async () => {
			try {
				const response = await fetch(
					`/api/panneaux_historique?panneaux_id=${encodeURIComponent(panneaux_id)}`
				);

				if (!response.ok) throw new Error(`HTTP error: ${response.status}`);

				const data = (await response.json()) as { history?: HistoryEntry[] };
				history = data.history ?? [];
			} catch (error) {
				console.error('Failed to fetch panneaux history:', error);
				history_error = "Impossible de charger l'historique.";
			}
		})();
	});

	async function change_status() {
		const new_status = !status;
		console.log(new_status);

		const response = await fetch('/api/panneaux_status', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ id: id, new_status: new_status })
		});

		if (!response.ok) {
			throw new Error('Update failed');
		} else {
			window.location.href = '/';
		}
	}
</script>

<div class="flex flex-col items-center">
	<div class="m-6">{question}</div>
	<div class="flex gap-4">
		<button onclick={change_status} class="rounded px-4 py-2 font-bold text-white {color}">
			OUI
		</button>
		<a href={resolve('/')}>
			<button class="rounded bg-gray-500 px-4 py-2 font-bold text-white hover:bg-gray-700">
				ANNULER
			</button>
		</a>
	</div>

	<section class="w-full max-w-md px-4 pb-6 pt-8">
		<h2 class="mb-3 text-center text-base font-semibold">Historique des changements</h2>

		{#if history_error}
			<p class="text-center text-red-600">{history_error}</p>
		{:else if history.length === 0}
			<p class="text-center text-gray-600">Aucun changement enregistré.</p>
		{:else}
			<ul class="divide-y divide-gray-200 rounded border border-gray-200">
				{#each history as entry (entry.id)}
					<li class="flex items-center justify-between gap-3 px-3 py-2">
						<span class="flex items-center gap-2">
							<span
								class="h-3 w-3 shrink-0 rounded-full {entry.status ? 'bg-green-500' : 'bg-red-500'}"
							></span>
							<span>{entry.status ? 'Vert' : 'Rouge'}</span>
						</span>
						<time class="text-sm text-gray-600" datetime={entry.created_at}>
							{format_date(entry.created_at)}
						</time>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
