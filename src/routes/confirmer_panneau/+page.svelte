<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import {
		canEditDescription,
		fetchDescription,
		fetchHistory,
		formatDate,
		getPanneauId,
		updateDescription,
		updateStatus
	} from './confirmer_panneau.ts';
	import type { HistoryEntry } from './confirmer_panneau.types.ts';

	let { data } = $props();
	let can_edit_description = $derived(canEditDescription(data.role));

	let id = $derived(getPanneauId(page.url.searchParams));

	let history = $state<HistoryEntry[]>([]);
	let history_error = $state<string | null>(null);

	let description = $state('');
	let description_error = $state<string | null>(null);
	let description_message = $state<string | null>(null);
	let description_success = $state(false);
	let saving_description = $state(false);

	$effect(() => {
		const panneaux_id = id;

		if (!panneaux_id) return;

		history_error = null;

		void (async () => {
			try {
				history = await fetchHistory(panneaux_id);
			} catch (error) {
				console.error('Failed to fetch panneaux history:', error);
				history_error = "Impossible de charger l'historique.";
			}
		})();
	});

	$effect(() => {
		const panneaux_id = id;

		if (!panneaux_id || !can_edit_description) return;

		description_error = null;

		void (async () => {
			try {
				description = await fetchDescription(panneaux_id);
			} catch (error) {
				console.error('Failed to fetch panneaux description:', error);
				description_error = 'Impossible de charger la description.';
			}
		})();
	});

	async function set_status(new_status: boolean) {
		if (!id) return;

		try {
			await updateStatus(id, new_status);
			window.location.href = '/';
		} catch (error) {
			console.error('Failed to update panneaux status:', error);
		}
	}

	async function update_description() {
		if (!id || saving_description) return;

		saving_description = true;
		description_message = null;
		description_error = null;

		try {
			await updateDescription(id, description);
			description_success = true;
			description_message = 'Description mise à jour.';
		} catch (error) {
			console.error('Failed to update panneaux description:', error);
			description_success = false;
			description_message = 'Impossible de mettre à jour la description.';
		} finally {
			saving_description = false;
		}
	}
</script>

<div class="m-6 flex flex-col items-center">
	<a href={resolve('/')}>
		<button class="rounded bg-gray-500 px-4 py-2 font-bold text-white hover:bg-gray-700">
			ANNULER
		</button>
	</a>

	<div class="m-6">Mettre le panneaux en ...</div>
	<div class="flex gap-4">
		<button
			onclick={() => set_status(false)}
			class="rounded bg-red-500 px-4 py-2 font-bold text-white hover:bg-red-700"
		>
			ROUGE
		</button>
		<button
			onclick={() => set_status(true)}
			class="rounded bg-green-500 px-4 py-2 font-bold text-white hover:bg-green-700"
		>
			VERT
		</button>
	</div>

	{#if can_edit_description}
		<form
			class="w-full max-w-md px-4 pt-8"
			onsubmit={(event) => {
				event.preventDefault();
				void update_description();
			}}
		>
			<label class="mb-2 block text-base font-semibold" for="description">Description</label>
			<input
				id="description"
				type="text"
				class="input w-full"
				bind:value={description}
				disabled={saving_description}
			/>
			{#if description_error}
				<p class="mt-2 text-center text-red-600">{description_error}</p>
			{/if}
			{#if description_message}
				<p class="mt-2 text-center {description_success ? 'text-green-700' : 'text-red-600'}">
					{description_message}
				</p>
			{/if}
			<button
				type="submit"
				class="mt-4 w-full rounded bg-blue-600 px-4 py-2 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
				disabled={saving_description}
			>
				Mettre à jour la description
			</button>
		</form>
	{/if}

	<section class="w-full max-w-md px-4 pt-8 pb-6">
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
							{formatDate(entry.created_at)}
						</time>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>
