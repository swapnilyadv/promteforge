# Security policy

## Reporting a problem

Please report security problems privately, not in a public issue: use GitHub's **Report a vulnerability** button on the [Security tab](https://github.com/swapnilyadv/promteforge/security/advisories/new). Include what you found, how to reproduce it, and what an attacker could do with it. You should hear back within 7 days. Please give us a reasonable time to ship a fix before you publish details.

## Supported versions

Only the latest release (the files on the website and the `main` branch) gets security fixes.

## How PromptForge is built to be safe

- **Your text stays on your device.** The website and phone app run entirely in the browser. The extensions use the built-in rules or Ollama on `localhost`. There are no PromptForge servers, accounts or analytics.
- **Chrome extension:** the only network permission is your own Ollama port (`localhost:11434`). The rule that lets it talk to Ollama applies only to the extension's own requests, so websites cannot use it to reach your Ollama. The background worker accepts messages only from the extension itself and checks every request (type, length, page, approach). The page button lives in a closed shadow root and is built without `innerHTML`.
- **VS Code extension:** the Ollama address is a machine setting: a project's `.vscode/settings.json` cannot change it, so opening someone else's repository cannot redirect your text.
- **Secrets:** API keys, tokens, private keys and passwords in your text are detected and never sent to a cloud model; they are put back locally.
- **Website:** a strict Content-Security-Policy (scripts only from the site itself, no inline scripts), plus `X-Frame-Options`, `nosniff`, HSTS, a tight `Permissions-Policy` and `Referrer-Policy`.
- **Limits:** messages over 20,000 characters are refused, so a huge paste cannot tie up your computer.
- **Harmful requests:** PromptForge does not expand clearly harmful requests (malware, phishing, weapons, stalking, sexual content involving children); it hands the text back unchanged.
- **Downloads:** each release lists SHA-256 checksums at [`/downloads/SHA256SUMS`](https://promteforge-orpin.vercel.app/downloads/SHA256SUMS). Check with `shasum -a 256 -c SHA256SUMS`.
- **Dependencies:** `pnpm audit` reports no known vulnerabilities at release; CI builds, type-checks and tests every change.
