<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';

	type InstallPromptEvent = Event & {
		prompt: () => Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
	};

	const BUTTON_CLASS =
		'flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm font-semibold whitespace-nowrap text-black [text-shadow:none] transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-4';

	let promptEvent = $state<InstallPromptEvent | null>(null);
	let installed = $state(false);

	onMount(() => {
		installed = window.matchMedia('(display-mode: standalone)').matches;

		const onPrompt = (event: Event) => {
			// Keeps Chrome from showing its own mini-infobar and lets the button decide.
			event.preventDefault();
			promptEvent = event as InstallPromptEvent;
		};

		const onInstalled = () => {
			installed = true;
			promptEvent = null;
		};

		window.addEventListener('beforeinstallprompt', onPrompt);
		window.addEventListener('appinstalled', onInstalled);

		return () => {
			window.removeEventListener('beforeinstallprompt', onPrompt);
			window.removeEventListener('appinstalled', onInstalled);
		};
	});

	async function install() {
		const event = promptEvent;
		if (!event) return;

		await event.prompt();

		const { outcome } = await event.userChoice;
		installed = outcome === 'accepted';
		promptEvent = null;
	}
</script>

{#snippet content()}
	<svg
		aria-hidden="true"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		class="h-4 w-4 shrink-0"
	>
		<path d="M12 3v12" />
		<path d="m7 11 5 5 5-5" />
		<path d="M5 21h14" />
	</svg>
	<span class="hidden sm:inline">Installer l'app</span>
	<span class="sm:hidden">Installer</span>
{/snippet}

{#if !installed}
	{#if promptEvent}
		<button type="button" class={BUTTON_CLASS} onclick={install}>
			{@render content()}
		</button>
	{:else}
		<a href={resolve('/installer')} class={BUTTON_CLASS}>
			{@render content()}
		</a>
	{/if}
{/if}
