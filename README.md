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

## Contributing

Everything on the site is a YAML file in this repository, so every contribution is a pull request. Three ways in:

- **Issue form**, for anyone. Fill in the [Upgrade report form](https://github.com/AirKyzzZ/upgrade-weather/issues/new?template=upgrade-report.yml). A workflow turns the issue into a pull request titled `report: <product> <from> -> <to>` that closes the issue.
- **Direct pull request**, for people at ease with Git. Add `src/content/reports/<product>/<from>-to-<to>/<yyyy-mm-dd>-<handle>.yaml` using the template in [CONTRIBUTING.md](CONTRIBUTING.md).
- **Gotcha issues**, for problems many people hit. Each known gotcha has an issue labelled `gotcha` where comments drive the data through GitOps commands:

| Command | Who | Effect |
|---|---|---|
| `/me-too` | anyone | increments the gotcha's `me_too` counter |
| `/fixed-in <version>` | anyone | marks it fixed in that version |
| `/stale` | maintainers | marks it stale, hidden from forecasts |

The bot commits each change to the gotcha file, so the site is rebuilt with the new counts.

```mermaid
flowchart LR
  A[Issue form] -->|bot writes YAML| C[Pull request]
  B[Direct PR] --> C
  S[Slash command on a gotcha issue] -->|bot commits| G
  C --> D{CI checks}
  D -->|fail| E[Bot comment, contributor fixes]
  E --> C
  D -->|pass| F[Maintainer review]
  F -->|changes requested| E
  F -->|approve| G[Merge to main]
  G --> H[Site rebuilt and deployed to GitHub Pages]
```

The full how-to, field reference and ground rules are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Moderation

When reports pour in, maintainers cannot read every line of YAML. These are the options we considered to secure, filter, annotate and score contributions, in decreasing priority. Priority weighs risk removed and review time saved against implementation cost. The last column tracks what the CI pipeline of atelier 2 actually implements.

| # | Option | Value | Feasibility | Atelier 2 |
|---|---|---|---|---|
| 1 | Schema validation | blocks every malformed report before a human looks at it | easy, zod schema plus `pnpm validate` | planned |
| 2 | Cross-file consistency | no orphan product, misplaced file or broken link to a gotcha | easy, same validator | planned |
| 3 | Version existence | catches typos and impossible upgrades (`9.0 -> 8.4`) | easy, endoflife.date API | planned |
| 4 | Secret and PII scanning | stops credential and hostname leaks, the worst failure for a public repo | easy, gitleaks action | planned |
| 5 | Dangerous command detection | protects readers who copy paste `fix` snippets | medium, shellcheck plus a blocklist | planned |
| 6 | Duplicate detection | avoids double counting in forecasts | easy for exact, medium for near duplicates | planned |
| 7 | Required review and branch protection | a human signs off on everything that ships | trivial, GitHub settings | planned |
| 8 | CODEOWNERS per product | routes each report to someone who knows the product | trivial, one file | planned |
| 9 | First-time contributor gating | stops drive-by spam and workflow abuse | easy, GitHub setting plus a label | planned |
| 10 | Scheduled EOL archival | keeps forecasts relevant as versions age out | easy, weekly cron | planned |
| 11 | Rate limiting | caps floods from one account | easy, count open PRs per author | planned |
| 12 | Link checking | no dead `sources` | easy, lychee | planned |
| 13 | Outlier detection | flags reports that contradict the forecast for a closer look | medium, stats over the collection | planned |
| 14 | Contributor reputation | trusted reporters get faster reviews, newcomers get more care | medium, count merged reports | planned |
| 15 | Auto-labelling | sortable queue by product, outcome and risk | easy, labeler action | planned |
| 16 | AI triage | summaries, dedup clustering of gotchas, quality score | hard, needs an API key and a budget | planned |

## Credits

- Maxime M.
- Grégoire L.
