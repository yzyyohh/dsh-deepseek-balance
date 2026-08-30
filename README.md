# @deepseek-ai/dsh-deepseek-balance

Sidebar footer badge for the DeepSeek Harness Web GUI that shows the
DeepSeek API account balance in real time.

## What it does

- **Host half** (`lib/index.js`) registers an exact HTTP route
  `GET /api/deepseek-balance` on the Web server. It resolves the DeepSeek API
  key from the credentials store (reference `DEEPSEEK_API_KEY` — the same
  reference the Web **Models** settings page writes), calls
  `GET https://api.deepseek.com/user/balance`, and returns the balance as JSON.
  The route never exposes the API key; only balance facts reach the browser.
  A short server-side cache (`cacheTtlMs`, default 10000 ms) absorbs repeated
  polls.
- **Client half** (`lib/client.js`) registers a badge in the sidebar footer
  action slot (`sidebar.footer.action`) and polls the route every 30 s,
  showing the total balance, currency, and hover details (topped-up/granted,
  availability). Clicking the badge refreshes immediately. When no key is
  configured it shows a `—` with an explanatory tooltip.

## Install (into the `web` profile)

The package must live where the `web` profile resolves out-of-tree plugins,
i.e. `$DSH_HOME/profiles/node_modules/@deepseek-ai/dsh-deepseek-balance`.

```pwsh
$prof = "$env:DSH_HOME\profiles\node_modules\@deepseek-ai\dsh-deepseek-balance"
New-Item -ItemType Directory -Force -Path $prof | Out-Null
Copy-Item -Recurse -Force "$PSScriptRoot\..\..\plugin" "$prof" # adjust source path
```

Then append the host row to the profile's patch layer
(`$DSH_HOME/profiles/web/cordis.patch.yml`). New rows are **inserted** — a
bare `id`/`name` row would be treated as an override of an existing base row
and silently skipped:

```yaml
- insert:
    - id: deepseek-balance
      name: '@deepseek-ai/dsh-deepseek-balance'
      inject: [webServer, credentials]
      config:
        cacheTtlMs: 10000
```

Finally **restart `dsh web`** — new client plugins and host rows are scanned on
boot, so they take effect on restart, not on a page refresh.

## Configure the key

The balance endpoint needs a DeepSeek API key. Store it through the Web
**Models** settings page (writes to `$DSH_HOME/.credentials.yaml` under
reference `DEEPSEEK_API_KEY`), or set `DEEPSEEK_API_KEY` in the environment that
launches `dsh web`.

## Response shape

`GET /api/deepseek-balance` returns:

```json
{
  "ok": true,
  "value": { "is_available": true, "balance_infos": [{ "currency": "CNY", "total_balance": "110.00", "granted_balance": "10.00", "topped_up_balance": "100.00" }] },
  "at": 1700000000000
}
```

On a missing key or upstream failure it returns `{ "ok": false, "error": { "code": "no-key" | "http" | "network" | "internal", "message": "..." }, "at": ... }`.

## Security

The API key stays on the host (credentials store/environment) and is never sent
to the browser. The exposed route reports balance facts only.
