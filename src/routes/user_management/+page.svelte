<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import { PUBLIC_SITE_URL } from '$app/env/public';
	import { createInvitation } from '#lib/invitations.ts';

	let { data } = $props();
	let { supabase } = $derived(data);

	let invitation_id = $state('');

	let url = $derived(`${PUBLIC_SITE_URL}signup?invitationId=${invitation_id}`);

	async function create_invitation() {
		invitation_id = await createInvitation(supabase);
	}

	async function copyUrl() {
		await navigator.clipboard.writeText(url);
	}
</script>

<div class="m-6 flex flex-col items-center gap-5">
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
