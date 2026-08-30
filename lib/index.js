/**
 * DeepSeek balance display — host half.
 *
 * Registers an exact HTTP route on the webserver that resolves the DeepSeek
 * API key from the credentials store (reference `DEEPSEEK_API_KEY`, the same
 * reference the Web Models settings page writes) and returns the account
 * balance from `GET https://api.deepseek.com/user/balance`. The route never
 * exposes the key itself — only balance facts reach the browser.
 *
 * Configuration (optional, from the profile row's `config`):
 *   cacheTtlMs  number  server-side cache TTL for repeated polls (default 10000).
 */
const name = "deepseek-balance";
const inject = ["webServer", "credentials"];

const ROUTE_PATH = "/api/deepseek-balance";
const DEFAULT_TTL_MS = 10000;
const BALANCE_URL = "https://api.deepseek.com/user/balance";
const API_KEY_REF = "DEEPSEEK_API_KEY";

function apply(ctx, config) {
	const configMap = config ?? {};
	let cached = null; // { at, value }
	let inflight = null; // Promise<value>

	const ttl = () => {
		const value = Number(configMap.cacheTtlMs ?? DEFAULT_TTL_MS);
		return Number.isFinite(value) && value >= 0 ? value : DEFAULT_TTL_MS;
	};

	const fetchBalance = async () => {
		const credential = await ctx.credentials.resolve(API_KEY_REF);
		if (credential === undefined) {
			return {
				ok: false,
				error: { code: "no-key", message: `${API_KEY_REF} is not configured; add your DeepSeek API key in the Web Models settings page.` },
				at: Date.now()
			};
		}
		let response;
		try {
			response = await fetch(BALANCE_URL, {
				headers: { Authorization: `Bearer ${credential.value}` }
			});
		} catch (error) {
			return { ok: false, error: { code: "network", message: String(error?.message ?? error) }, at: Date.now() };
		}
		const data = await response.json().catch(() => null);
		if (!response.ok) {
			return {
				ok: false,
				error: {
					code: "http",
					status: response.status,
					message: String(data?.error?.message ?? response.statusText)
				},
				at: Date.now()
			};
		}
		return { ok: true, value: data, at: Date.now() };
	};

	const getBalance = async () => {
		const now = Date.now();
		if (cached !== null && now - cached.at < ttl()) return cached.value;
		if (inflight === null) {
			inflight = (async () => {
				try {
					const value = await fetchBalance();
					cached = { at: Date.now(), value };
					return value;
				} finally {
					inflight = null;
				}
			})();
		}
		return inflight;
	};

	const handler = async (req, res) => {
		let body;
		try {
			body = await getBalance();
		} catch (error) {
			body = { ok: false, error: { code: "internal", message: String(error?.message ?? error) }, at: Date.now() };
		}
		const json = JSON.stringify(body);
		res.writeHead(200, {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store"
		});
		res.end(json);
	};

	const disposer = ctx.webServer.register({ kind: "exact", path: ROUTE_PATH, handler });
	ctx.effect(() => () => disposer(), "deepseek-balance: balance route");
}

export { apply, inject, name };
