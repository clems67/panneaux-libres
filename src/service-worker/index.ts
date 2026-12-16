import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, assets } from '$app/manifest';
import { resolve } from '$app/paths';

/**
 * Service worker for Panneaux Libres.
 *
 * Three caches, all scoped to the current deployment (`version` is a build
 * timestamp), so a new deployment always starts from a clean slate:
 *
 * - shell: build output and small static files, precached on install
 * - pages: HTML navigations and SvelteKit data responses, network first
 * - data: the last `/api/panneaux` payload, served when the network is down
 */
const PREFIX = 'panneaux';
const SHELL = `${PREFIX}-shell-${version}`;
const PAGES = `${PREFIX}-pages-${version}`;
const DATA = `${PREFIX}-data-${version}`;
const CURRENT = [SHELL, PAGES, DATA];

const OFFLINE_PAGE = resolve('/offline.html');
const PANNEAUX = resolve('/api/panneaux');

/**
 * The install screenshots are only reachable through the install guide, which
 * needs a network to be found in the first place. They are left out of the
 * precache and cached lazily if the guide is visited.
 */
const PRECACHE = [
	...immutable.map(({ path }) => resolve(path)),
	...assets.filter(({ path }) => !path.startsWith('images/')).map(({ path }) => resolve(path))
];

async function cacheFirst(cacheName: string, request: Request): Promise<Response> {
	const cache = await caches.open(cacheName);
	const cached = await cache.match(request);

	return cached ?? fetch(request);
}

async function networkFirst(cacheName: string, request: Request): Promise<Response> {
	const cache = await caches.open(cacheName);

	try {
		const response = await fetch(request);

		if (
			response.ok &&
			!response.redirected &&
			!response.headers.get('cache-control')?.includes('no-store')
		) {
			await cache.put(request, response.clone());
		}

		return response;
	} catch (error) {
		const cached = await cache.match(request);

		if (cached) return cached;

		if (request.mode === 'navigate') {
			const offline = await caches.match(OFFLINE_PAGE);

			if (offline) return offline;
		}

		throw error;
	}
}

/**
 * The panneaux list is the only endpoint worth caching: it is what the map
 * needs to stay useful offline. It is purged as soon as the server reports an
 * expired session, so a later sign-in never sees another account's city.
 */
async function panneaux(request: Request): Promise<Response> {
	const cache = await caches.open(DATA);

	try {
		const response = await fetch(request);

		if (response.ok) {
			await cache.put(request, response.clone());
		} else if (response.status === 401 || response.status === 403) {
			await cache.delete(request);
		}

		return response;
	} catch (error) {
		const cached = await cache.match(request);

		if (cached) return cached;

		throw error;
	}
}

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(SHELL);
			await cache.addAll(PRECACHE);
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key.startsWith(`${PREFIX}-`) && !CURRENT.includes(key)) {
					await caches.delete(key);
				}
			}
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;

	// Mutations are never cached: an offline edit must fail visibly.
	if (request.method !== 'GET') return;

	const url = new URL(request.url);

	// Supabase calls and map tiles are cross-origin and stay untouched.
	if (url.origin !== self.location.origin) return;

	const { pathname } = url;

	if (pathname === PANNEAUX) {
		event.respondWith(panneaux(request));
		return;
	}

	// Other endpoints are per-user and must always reach the server.
	if (pathname.startsWith('/api/')) return;

	if (PRECACHE.includes(pathname)) {
		event.respondWith(cacheFirst(SHELL, request));
		return;
	}

	event.respondWith(networkFirst(PAGES, request));
});
