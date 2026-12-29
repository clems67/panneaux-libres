<script lang="ts">
	import './layout.css';
	import Install from '#lib/components/Install.svelte';
	import { invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import CheckIcon from '@lucide/svelte/icons/check';
	import { Menu } from '@skeletonlabs/skeleton-svelte';
	import { resolve } from '$app/paths';

	let { data, children } = $props();
	let { supabase, claims, role } = $derived(data);

	const can_manage_users = $derived(role === 'admin' || role === 'animator');

	const STORAGE_KEY = 'panneaux-libres:marker-option';

	const markerOptions = [
		{ value: 'panneaux', label: 'Panneaux' },
		{ value: 'porte-a-porte', label: 'Porte à porte' }
	];

	let markerOption = $state('panneaux');

	function setMarkerOption(value: string, persist = true) {
		if (!markerOptions.some((item) => item.value === value)) return;
		markerOption = value;
		if (persist)
			try {
				localStorage.setItem(STORAGE_KEY, value);
			} catch {
				/* ignore */
			}
	}

	let online = $state(true);

	onMount(() => {
		try {
			const saved = localStorage.getItem(STORAGE_KEY);
			if (saved) setMarkerOption(saved, false);
		} catch {
			// Fall back to the default when storage is unavailable.
		}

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

					<Menu.Positioner class="z-50">
						<Menu.Content
							class="border-surface-300-700 bg-surface-50-950 text-surface-950-50 min-w-52 rounded-lg border p-1.5 shadow-lg"
						>
							{#each markerOptions as item (item)}
								<Menu.OptionItem
									type="radio"
									checked={item.value === markerOption}
									value={item.value}
									onCheckedChange={() => setMarkerOption(item.value)}
									class="hover:bg-surface-200-800 data-highlighted:bg-surface-200-800 flex cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm outline-none"
								>
									<Menu.ItemText>{item.label}</Menu.ItemText>
									<Menu.ItemIndicator
										class="text-primary-600-400 hidden data-[state=checked]:block"
									>
										<CheckIcon class="size-4" />
									</Menu.ItemIndicator>
								</Menu.OptionItem>
							{/each}
							<Menu.Separator class="bg-surface-300-700 my-1.5 h-px" />
							<Menu.Item
								value="new"
								class="hover:bg-surface-200-800 data-highlighted:bg-surface-200-800 rounded-md outline-none"
							>
								<Menu.ItemText class="flex-1">
									<a
										href={resolve('user_management')}
										class="block w-full px-3 py-2 text-sm text-inherit no-underline"
									>
										Gestion utilisateurs
									</a>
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
