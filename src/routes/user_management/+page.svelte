<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { createInvitation } from '#lib/invitations.ts';
	import { Toast, createToaster } from '@skeletonlabs/skeleton-svelte';

	const toaster = createToaster();

	let { data } = $props();
	let { supabase } = $derived(data);

	let invitation_id = $state('');

	let url = $derived(`${PUBLIC_SITE_URL}signup?invitationId=${invitation_id}`);

	async function create_invitation() {
		invitation_id = await createInvitation(supabase);
		toaster.success({
			description: "Un nouveau lien d'invitation a été créé !"
		});
		await navigator.clipboard.writeText(url);
	}

	async function copyUrl() {
		await navigator.clipboard.writeText(url);
		toaster.success({
			description: "Copié ! Le lien d'invitation est maintenant dans le presse-papiers."
		});
	}
</script>

<div class="m-6 flex flex-col items-center gap-5">
	<a href="/">
		<button class="mb-8 rounded bg-gray-500 px-4 py-2 font-bold text-white hover:bg-gray-700">
			RETOUR
		</button>
	</a>
	<div class="max-w-100 text-center">
		Un lien = une personne.<br />
		Ne l’envoyez qu’à des militants que vous <br />
		<div class="underline">connaissez personnellement.</div>
	</div>

	<button type="button" class="btn preset-filled" onclick={create_invitation}>
		Créer un lien d'invitation
	</button>

	{#if invitation_id}
		<input type="text" class="input max-w-xl flex-1" value={url} readonly />
		<button type="button" class="flex items-center gap-3" onclick={copyUrl}>
			<p>Copier le lien</p>
			<Copy size={18} />
		</button>
	{/if}
</div>

<Toast.Group {toaster}>
	{#snippet children(toast)}
		<Toast {toast}>
			<Toast.Message>
				<Toast.Title>{toast.title}</Toast.Title>
				<Toast.Description>{toast.description}</Toast.Description>
			</Toast.Message>
			<Toast.CloseTrigger />
		</Toast>
	{/snippet}
</Toast.Group>
