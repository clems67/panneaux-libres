<script lang="ts">
	import { onMount } from 'svelte';
	import 'leaflet/dist/leaflet.css';
	import type { Map } from 'leaflet';
	import { interpolateColor } from '#lib/marker.ts';

	// Last resort when the user has no saved view and no city coordinates.
	const FALLBACK_CENTER: [number, number] = [48.576, 7.75];
	const ZOOM = 13;
	const STORAGE_KEY = 'panneaux-libres:map-view';

	const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

	type MapView = { center: [number, number]; zoom: number };

	function readSavedMapView(): MapView | null {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw) as Partial<MapView> | null;
				const center = parsed?.center;
				const zoom = parsed?.zoom;

				if (
					Array.isArray(center) &&
					center.length === 2 &&
					center.every((value) => typeof value === 'number' && Number.isFinite(value)) &&
					typeof zoom === 'number' &&
					Number.isFinite(zoom)
				) {
					return { center: [center[0], center[1]], zoom };
				}
			}
		} catch {
			// Ignore invalid or inaccessible storage and fall back to the API.
		}

		return null;
	}

	async function fetchCityCenter(): Promise<[number, number] | null> {
		try {
			const response = await fetch('/api/city_coordinates', {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json'
				}
			});

			if (!response.ok) {
				throw new Error(`HTTP error: ${response.status}`);
			}

			const { latitude, longitude } = (await response.json()) as {
				latitude: number | null;
				longitude: number | null;
			};

			if (
				typeof latitude === 'number' &&
				Number.isFinite(latitude) &&
				typeof longitude === 'number' &&
				Number.isFinite(longitude)
			) {
				return [latitude, longitude];
			}
		} catch (error) {
			console.error('Failed to fetch city coordinates:', error);
		}

		return null;
	}

	async function loadMapView(): Promise<MapView> {
		const savedView = readSavedMapView();

		if (savedView) return savedView;

		const cityCenter = await fetchCityCenter();

		return { center: cityCenter ?? FALLBACK_CENTER, zoom: ZOOM };
	}

	function getStaleness(panneau: { status: boolean; last_date_change: string }): number {
		if (!panneau.status) return 1;

		const elapsed = Date.now() - new Date(panneau.last_date_change).getTime();

		if (!Number.isFinite(elapsed)) return 1;

		return Math.min(Math.max(elapsed / STALE_AFTER_MS, 0), 1);
	}

	let mapElement: HTMLDivElement;

	onMount(() => {
		let map: Map;
		let destroyed = false;

		void import('leaflet').then(async ({ default: L }) => {
			if (destroyed) return;

			const initialView = await loadMapView();

			if (destroyed) return;

			map = L.map(mapElement).setView(initialView.center, initialView.zoom);

			map.on('moveend', () => {
				const center = map.getCenter();
				const view: MapView = {
					center: [center.lat, center.lng],
					zoom: map.getZoom()
				};

				try {
					localStorage.setItem(STORAGE_KEY, JSON.stringify(view));
				} catch {
					// Ignore storage failures (private mode, quota, etc.).
				}
			});

			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
			}).addTo(map);

			const response = await fetch('/api/panneaux', {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json'
				}
			});

			if (!response.ok) {
				throw new Error(`HTTP error: ${response.status}`);
			}

			const { panneaux } = await response.json();

			function createMarkerIcon(n: number) {
				const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="25" height="41" viewBox="0 0 25 41">
            <path
                d="M12.5 0C5.6 0 0 5.6 0 12.5
                   C0 22 12.5 41 12.5 41
                   S25 22 25 12.5C25 5.6 19.4 0 12.5 0Z"
                fill="${interpolateColor(n)}"
                stroke="#ffffff"
                stroke-width="1"
            />
            <circle cx="12.5" cy="12.5" r="5" fill="white"/>
        </svg>
    `;

				return L.divIcon({
					className: '',
					html: svg,
					iconSize: [25, 41],
					iconAnchor: [12.5, 41],
					popupAnchor: [0, -41]
				});
			}

			if (map != undefined) {
				panneaux.forEach(
					(element: {
						latitude: number;
						longitude: number;
						status: boolean;
						last_date_change: string;
						id: string | number | boolean;
					}) => {
						L.marker([element.latitude, element.longitude], {
							icon: createMarkerIcon(getStaleness(element))
						})
							.bindPopup(
								`<a href="https://www.google.com/maps?q=${element.latitude},${element.longitude}" target="_blank" rel="noopener noreferrer">Google Maps</a>
							<br>
							<br>
							<a href="/confirmer_panneau?id=${encodeURIComponent(element.id)}&status=${element.status}">Changer le statut</a>
							`
							)
							.addTo(map);
					}
				);
			}
		});

		return () => {
			destroyed = true;
			map?.remove();
		};
	});
</script>

<div id="map" bind:this={mapElement}></div>

<style>
	#map {
		height: 100%;
		width: 100%;
	}
</style>
