<script lang="ts">
	import './layout.css';
	import Install from '#lib/components/Install.svelte';
	import { invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import { Menu } from '@skeletonlabs/skeleton-svelte';
	import { resolve } from '$app/paths';

	let { data, children } = $props();
	let { supabase, claims, role } = $derived(data);

	const can_manage_users = $derived(role === 'admin' || role === 'animator');

	let online = $state(true);

	onMount(() => {
		const goOnline = () => (online = true);
		const goOffline = () => (online = false);

		online = navigator.onLine;
		window.addEventListener('online', goOnline);
		window.addEventListener('offline', goOffline);

		const { data } = supabase.auth.onAuthStateChange((event, _session) => {
			if (_session?.expires_at !== claims?.exp) {
				invalidate('supabase:auth');
			}
		});

		return () => {
			window.removeEventListener('online', goOnline);
			window.removeEventListener('offline', goOffline);
			data.subscription.unsubscribe();
		};
	});
</script>

<div class="flex h-dvh flex-col">
	<header
		class="relative z-[1000] flex h-[10dvh] max-h-24 min-h-14 shrink-0 items-center justify-between gap-3 bg-[#4c0297] px-3 text-white shadow-md"
	>
		<div class="flex items-center">
			<img
				src="/icons/icon-192.png"
				alt=""
				width="36"
				height="36"
				class="h-9 w-9 shrink-0 rounded-lg"
			/>
			{#if can_manage_users}
				<Menu>
					<Menu.Trigger class="btn">
						<MenuIcon />
					</Menu.Trigger>

					<Menu.Positioner>
						<Menu.Content>
							<Menu.Item value="new">
								<Menu.ItemText>
									<a href={resolve('user_management')}>Gestion utilisateurs</a>
								</Menu.ItemText>
							</Menu.Item>
						</Menu.Content>
					</Menu.Positioner>
				</Menu>
			{/if}

			<h2 class="truncate text-base font-semibold sm:text-sm">Panneaux Libres</h2>
		</div>

		<Install />
	</header>

	{#if !online}
		<p
			role="status"
			class="shrink-0 bg-amber-100 px-3 py-1.5 text-center text-xs font-semibold text-amber-900"
		>
			Hors ligne — les modifications ne seront pas enregistrées.
		</p>
	{/if}

	<main class="min-h-0 flex-1 overflow-y-auto">
		{@render children()}
	</main>
</div>
