<script lang="ts">
	import './layout.css';
	import Install from '#lib/components/Install.svelte';
	import { goto, invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import CheckIcon from '@lucide/svelte/icons/check';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import { Menu } from '@skeletonlabs/skeleton-svelte';
	import { resolve } from '$app/paths';

	let { data, children } = $props();
	let { supabase, claims, role } = $derived(data);

	const can_manage_users = $derived(role === 'admin' || role === 'animator');

	const STORAGE_KEY = 'panneaux-libres:marker-option';

	const markerOptions = [
		{ value: 'panneaux', label: 'Panneaux libres' },
		{ value: 'porte-a-porte', label: 'Porte à porte' }
	];

	let markerOption = $state('panneaux');

	const markerOptionLabel = $derived(
		markerOptions.find((item) => item.value === markerOption)?.label ?? markerOptions[0].label
	);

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

	async function signOut() {
		await supabase.auth.signOut();
		await goto(resolve('/login'));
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
		class="relative z-[1000] flex h-[10dvh] max-h-24 min-h-14 shrink-0 items-center justify-between gap-3 bg-[linear-gradient(to_right,var(--color-blue-600)_0%,var(--color-white)_35%,var(--color-white)_65%,var(--color-red-600)_100%)] px-3 text-white shadow-md [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]"
	>
		<div class="flex min-w-0 items-center gap-2">
			<img
				src="/icons/Favicon-M27.svg"
				alt=""
				width="36"
				height="36"
				class="h-9 w-9 shrink-0 rounded-lg"
			/>
			{#if can_manage_users}
				<Menu
					onSelect={(details) => {
						if (details.value === 'sign-out') signOut();
					}}
				>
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
										Gestion des utilisateurs
									</a>
								</Menu.ItemText>
							</Menu.Item>
							<Menu.Separator class="bg-surface-300-700 my-1.5 h-px" />
							<Menu.Item
								value="sign-out"
								class="hover:bg-surface-200-800 data-highlighted:bg-surface-200-800 cursor-pointer rounded-md outline-none"
							>
								<Menu.ItemText class="flex-1">
									<span class="flex items-center gap-2 px-3 py-2 text-sm">
										<LogOutIcon class="size-4" />
										Déconnecter
									</span>
								</Menu.ItemText>
							</Menu.Item>
						</Menu.Content>
					</Menu.Positioner>
				</Menu>
			{/if}

			<h2
				class="flex min-w-0 items-center gap-2 rounded-full border border-gray-200 bg-white/95 px-3 py-1.5 text-sm font-bold text-gray-900 shadow-md [text-shadow:none]"
			>
				<span class="truncate">{markerOptionLabel}</span>
			</h2>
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
