# Upgrade Weather

> What actually broke for people like you, before you hit enter.

Upgrade Weather is a static, community-driven site where infrastructure practitioners share **field reports on upgrades**: Proxmox 8 → 9, PostgreSQL 16 → 17, Kubernetes 1.33 → 1.34, Immich v1 → v2, and so on.

Vendor release notes tell you what changed. Forums tell you, eventually, what broke, buried in 40-page threads. Upgrade Weather sits in between: every report is a small structured file (product, from, to, environment, outcome, time spent, gotchas, fix commands), so the site can aggregate them into a forecast for each upgrade path.

## Audience

Sysadmins, SREs, platform engineers and homelabbers who are about to run an upgrade and want to know what to expect.

## Concept

- **Upgrade paths**: one page per `product / from → to`, with a forecast built from every report (e.g. "8 reports, 6 smooth, 1 minor, 1 rolled back").
- **Field reports**: one YAML file per report, contributed through Git.
- **Gotchas**: known issues shared across reports, with a "me too" counter and the version that fixed them.
- **No accounts, no backend**: the site is generated from the repository and published on GitHub Pages. Every contribution goes through a pull request and the CI pipeline.

## Mockup

Three pages: the home page with trending upgrade paths, the forecast for one upgrade path (Proxmox VE 8.4 → 9.0) and a single field report. The source is a static HTML file in [`mockup/index.html`](mockup/index.html).

![Upgrade Weather mockup: home, upgrade path and report pages](docs/mockup.png)

## Credits

- Maxime M.
- Grégoire L.
