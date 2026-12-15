<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { checkInvitation, claimInvitation } from '#lib/invitations.ts';

	let { data } = $props();
	let { supabase } = $derived(data);

	const invitationId = $derived(page.url.searchParams.get('invitationId') ?? '');

	let invitationStatus = $state<'idle' | 'checking' | 'valid' | 'invalid'>('idle');

	let email = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let error = $state<string | null>(null);
	let loading = $state(false);

	const canSubmit = $derived(invitationStatus === 'valid');

	$effect(() => {
		const id = invitationId;

		if (!id) {
			invitationStatus = 'idle';
			return;
		}

		let cancelled = false;
		invitationStatus = 'checking';

		checkInvitation(supabase, id)
			.then((valid) => {
				if (!cancelled) invitationStatus = valid ? 'valid' : 'invalid';
			})
			.catch((err: unknown) => {
				console.error('Unable to check invitation', err);
				if (!cancelled) invitationStatus = 'invalid';
			});

		return () => {
			cancelled = true;
		};
	});

	async function handleSubmit(event: Event) {
		event.preventDefault();
		if (!canSubmit) return;

		if (password !== confirmPassword) {
			error = 'Les mots de passe ne correspondent pas.';
			return;
		}

		loading = true;
		error = null;

		const { data, error: signUpError } = await supabase.auth.signUp({
			email: email.trim(),
			password
		});

		if (signUpError) {
			loading = false;
			error = signUpError.message;
			return;
		}

		if (data.session) {
			if (invitationId && invitationStatus === 'valid') {
				try {
					await claimInvitation(supabase, invitationId);
				} catch (claimError) {
					loading = false;
					console.error('Unable to claim invitation', claimError);
					error =
						"Compte créé, mais l'invitation n'a pas pu être utilisée. Contactez un administrateur.";
					return;
				}
			}

			await goto('/');
			return;
		}

		loading = false;
	}
</script>

<svelte:head>
	<title>Créer un compte</title>
</svelte:head>

<div class="mt-8 flex min-h-0 flex-1 items-center justify-center px-4">
	<div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-lg">
		<h1 class="mb-6 text-center text-2xl font-bold text-[#4c0297]">Créer un compte</h1>

		{#if invitationStatus === 'checking'}
			<p class="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
				Vérification de l’invitation…
			</p>
		{:else if invitationStatus === 'valid'}
			<p class="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-600">
				Invitation valide : votre compte sera rattaché à cette invitation.
			</p>
		{:else if invitationStatus === 'invalid'}
			<p class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
				Cette invitation est invalide, a déjà été utilisée, ou n’a pas pu être vérifiée.
			</p>
		{:else}
			<p class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
				Un lien d’invitation est nécessaire.
			</p>
		{/if}

		{#if error}
			<p class="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
		{/if}

		<form class="flex flex-col gap-4" onsubmit={handleSubmit}>
			<div class="flex flex-col gap-2">
				<label class="text-sm font-semibold text-gray-700" for="email">Email</label>
				<input
					id="email"
					name="email"
					type="email"
					bind:value={email}
					required
					class="rounded-lg border border-gray-300 px-3 py-2 focus:border-[#4c0297] focus:outline-2 focus:outline-offset-2 focus:outline-[#4c0297]"
				/>
			</div>

			<div class="flex flex-col gap-2">
				<label class="text-sm font-semibold text-gray-700" for="password">Mot de passe</label>
				<input
					id="password"
					name="password"
					type="password"
					bind:value={password}
					required
					class="rounded-lg border border-gray-300 px-3 py-2 focus:border-[#4c0297] focus:outline-2 focus:outline-offset-2 focus:outline-[#4c0297]"
				/>
			</div>

			<div class="flex flex-col gap-2">
				<label class="text-sm font-semibold text-gray-700" for="confirmPassword">
					Confirmer le mot de passe
				</label>
				<input
					id="confirmPassword"
					name="confirmPassword"
					type="password"
					bind:value={confirmPassword}
					required
					class="rounded-lg border border-gray-300 px-3 py-2 focus:border-[#4c0297] focus:outline-2 focus:outline-offset-2 focus:outline-[#4c0297]"
				/>
			</div>

			<button
				type="submit"
				class="w-full rounded-lg bg-[#4c0297] px-4 py-2 font-bold text-white transition hover:bg-[#6a03b3] disabled:cursor-not-allowed disabled:opacity-60"
				disabled={!canSubmit}
			>
				{loading ? 'Création…' : 'Créer le compte'}
			</button>
		</form>

		<p class="mt-4 text-center text-sm text-gray-600">
			Déjà un compte ?
			<a href="/login" class="font-semibold text-[#4c0297] hover:underline">Se connecter</a>
		</p>
	</div>
</div>
