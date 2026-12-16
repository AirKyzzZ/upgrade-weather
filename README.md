# Upgrade Weather

[![Deploy](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/deploy.yml/badge.svg)](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/deploy.yml)
[![Validate](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/validate.yml/badge.svg)](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/validate.yml)
[![Security](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/security.yml/badge.svg)](https://github.com/AirKyzzZ/upgrade-weather/actions/workflows/security.yml)

> What actually broke for people like you, before you hit enter.

Live site: https://airkyzzz.github.io/upgrade-weather/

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

When reports pour in, maintainers cannot read every line of YAML. These are the options we considered to secure, filter, annotate and score contributions, in decreasing priority. Priority weighs risk removed and review time saved against implementation cost. The last column tracks what the CI pipeline of atelier 2 actually implements, see [Pipeline](#pipeline) for the workflows and [Skipped options](#skipped-options) for why the rest is not.

| # | Option | Value | Feasibility | Atelier 2 |
|---|---|---|---|---|
| 1 | Schema validation | blocks every malformed report before a human looks at it | easy, zod schema plus `pnpm validate` | implemented, `pnpm validate`, `astro check` and build in [`validate.yml`](.github/workflows/validate.yml) and [`deploy.yml`](.github/workflows/deploy.yml) |
| 2 | Cross-file consistency | no orphan product, misplaced file or broken link to a gotcha | easy, same validator | implemented in `scripts/validate.ts`, author check only in the [report bot](.github/workflows/report-bot.yml) |
| 3 | Version existence | catches typos and impossible upgrades (`9.0 -> 8.4`) | easy, endoflife.date API | implemented, [`check-versions.ts`](scripts/ci/check-versions.ts) in [`validate.yml`](.github/workflows/validate.yml) |
| 4 | Secret and PII scanning | stops credential and hostname leaks, the worst failure for a public repo | easy, gitleaks action | implemented, gitleaks CLI default rules in [`security.yml`](.github/workflows/security.yml) |
| 5 | Dangerous command detection | protects readers who copy paste `fix` snippets | medium, shellcheck plus a blocklist | implemented, fails and labels `needs-human` via [`security.yml`](.github/workflows/security.yml) and [`label.yml`](.github/workflows/label.yml) |
| 6 | Duplicate detection | avoids double counting in forecasts | easy for exact, medium for near duplicates | exact duplicates implemented in `scripts/validate.ts`, near duplicates skipped |
| 7 | Required review and branch protection | a human signs off on everything that ships | trivial, GitHub settings | skipped |
| 8 | CODEOWNERS per product | routes each report to someone who knows the product | trivial, one file | skipped |
| 9 | First-time contributor gating | stops drive-by spam and workflow abuse | easy, GitHub setting plus a label | implemented, repository setting (approval for first-time contributors) |
| 10 | Scheduled EOL archival | keeps forecasts relevant as versions age out | easy, weekly cron | implemented, weekly tracking issue in [`eol.yml`](.github/workflows/eol.yml) and end-of-life flag on the site |
| 11 | Rate limiting | caps floods from one account | easy, count open PRs per author | skipped |
| 12 | Link checking | no dead `sources` | easy, lychee | skipped |
| 13 | Outlier detection | flags reports that contradict the forecast for a closer look | medium, stats over the collection | skipped |
| 14 | Contributor reputation | trusted reporters get faster reviews, newcomers get more care | medium, count merged reports | skipped |
| 15 | Auto-labelling | sortable queue by product, outcome and risk | easy, labeler action | partly, `report`, `gotcha` and `needs-human` labels only |
| 16 | AI triage | summaries, dedup clustering of gotchas, quality score | hard, needs an API key and a budget | skipped |

### Automated checks on every pull request

**1. Schema validation.** Every YAML file is parsed and checked against the zod schemas of the content collections: required fields, enums, quoted versions, summary length, valid URLs. *Value:* most review comments on a structured format are about structure, so this removes them entirely and gives the contributor an exact error message in seconds. *How:* `pnpm validate` (`scripts/validate.ts`) and `astro build` in a GitHub Actions job required by branch protection.

**2. Cross-file consistency.** The product exists in `src/content/products/`, the file path matches its content (`<product>/<from>-to-<to>/<date>-<author>.yaml`), `author` matches the PR author, and new gotcha ids are listed. *Value:* the site generator can trust the tree, and impersonation (`author` set to someone else) is caught. *How:* the same validator, plus `author` compared to the PR author (or the issue author for form submissions).

**3. Version existence.** `from` and `to` must be real releases and `to` must be newer than `from`. *Value:* catches typos (`9.9` for `9.0`) and nonsense upgrades that would create fake paths. *How:* query `https://endoflife.date/api/v1/products/<eol>` for products with an `eol` id and match each version against a release cycle (`9.0` fits cycle `9` while it is not newer than the cycle's latest release); warning instead of failure when the product has no id or the API is down; numeric comparison for the downgrade check.

**4. Secret and PII scanning.** Scan the diff for tokens, private keys, passwords, public IPs, internal hostnames and emails. *Value:* a leaked credential in a public repo is the one mistake we cannot undo, since the PR diff stays visible. *How:* `gitleaks` on the PR commit range with a custom config adding IP and FQDN rules; fail the job and comment with the line, never the secret itself.

**5. Dangerous command detection.** Lint every `fix` snippet and look for destructive or risky patterns: `rm -rf /`, `dd of=/dev/sd*`, `mkfs`, `curl ... | sh`, `chmod -R 777`, `iptables -F`, disabling SELinux or firewalls. *Value:* readers paste these snippets as root on production machines; a bad one is a real outage. *How:* a script extracts the snippets of changed reports, runs `shellcheck` and matches a blocklist. A blocklist hit fails the job with the offending line and adds the `needs-human` label, so a maintainer decides whether it is legitimate in context. The label is applied by a separate `workflow_run` workflow, because PRs from forks only get a read-only token and `pull_request_target` would run untrusted code with write access.

**6. Duplicate detection.** Same author, same upgrade path, same date is an exact duplicate. Near duplicates are same path with a very similar summary. *Value:* one person submitting twice (form and PR) would skew the forecast. *How:* exact match in the validator; near duplicates with a string similarity score (trigram or Levenshtein) against reports of the same path, posted as a comment.

### Review and community safeguards

**7. Required review and branch protection.** `main` only accepts merges through a PR with green checks and one approving review. *Value:* automation filters, a human decides; nothing reaches the site unseen. *How:* branch protection rule with required status checks and one review; no direct pushes except the slash command bot.

**8. CODEOWNERS per product.** `src/content/reports/proxmox-ve/ @someone` assigns the review to a maintainer who runs that product. *Value:* faster and better reviews, the reviewer spots a wrong gotcha immediately. *How:* a `.github/CODEOWNERS` file, grown as volunteers join.

**9. First-time contributor gating.** Workflows from first-time contributors wait for approval, and their PRs get a `first-contribution` label. *Value:* blocks spam and CI abuse at zero cost for regular contributors. *How:* repository setting "Require approval for first-time contributors", plus `actions/first-interaction` for a welcome message with the rules.

**10. Scheduled EOL archival.** A weekly job checks endoflife.date and flags reports whose `to` version is end of life. *Value:* forecasts stay focused on upgrades people still run, without anyone curating by hand. *How:* `schedule` cron workflow that opens or updates one issue labelled `eol` listing the paths to archive, without committing anything.

**11. Rate limiting.** No more than a few open report PRs per author at a time. *Value:* one account cannot flood the queue, by mistake or on purpose. *How:* a job counts open PRs with the `report` label by the same author through the GitHub API and fails above the limit.

**12. Link checking.** Every URL in `sources` must answer. *Value:* sources are the proof behind a report; dead ones erode trust. *How:* `lychee` on changed files in the PR, plus a monthly run over the whole collection that opens an issue.

### Scoring and annotation

**13. Outlier detection.** Compare a new report with the others on its path: `time_spent_minutes` ten times the median, `smooth` on a path where most reports are `broken`, or gotchas nobody else mentions. *Value:* points the reviewer at the one report in twenty that deserves a careful read. *How:* a script computes median and spread per path and posts an annotation comment; it never blocks, a surprising report can be the first to spot a real regression.

**14. Contributor reputation.** Count each author's merged reports and confirmed gotchas (`/me-too` from others). *Value:* trusted reporters get a light review and newcomers a closer one, so review time goes where the risk is. *How:* computed from the Git history in a workflow, exposed as a `trusted` label; later, auto-merge for trusted authors when every check is green.

**15. Auto-labelling.** Label PRs by product, outcome and risk (`needs-human`, `first-contribution`). *Value:* maintainers filter the queue to their products or to the risky ones. *How:* `actions/labeler` on paths for products, a small script reading the YAML for outcome.

**16. AI triage.** An LLM summarises long `details`, clusters gotchas that describe the same problem under different ids, and scores report quality (specific, reproducible, sourced). *Value:* the largest time saver at scale, especially for gotcha dedup across hundreds of reports. *How:* a workflow calling a model API with the diff and the existing gotchas of the path, output as a PR comment, never a merge decision. Lowest priority because it needs an API key, a budget and guardrails against prompt injection in report text. The [skills](skills/) describe the same procedures for a human-supervised agent today.

### Skipped options

- **Near-duplicate detection (6).** Exact duplicates are caught. A similarity threshold on summaries needs real data to tune, and with two to four reports per path today it would mostly produce false positives.
- **Author matches the PR author (2).** Enforced by construction in the report bot, which writes the issue author's handle. On direct PRs it would break legitimate cases like a maintainer committing a report for someone, so review covers it.
- **Custom gitleaks rules for IPs and hostnames (4).** Default rules only. Public IPs and FQDNs appear legitimately in `sources` and `fix` snippets, so a generic rule would fail many legitimate reports.
- **Required review and branch protection (7).** The team is two people merging their own workshop PRs, and the slash command bot pushes straight to `main` with `GITHUB_TOKEN`, which branch protection would block without a GitHub App or a personal token to bypass it. To turn on once outside contributors show up.
- **CODEOWNERS (8).** No per-product volunteer yet, both maintainers would own everything, so the file would add nothing.
- **Rate limiting (11).** Volume is a handful of PRs a week, and first-time contributor approval already stops floods from new accounts.
- **Link checking (12).** Forums and vendor sites often rate limit or block CI runners, so lychee would fail PRs for reasons the contributor cannot fix. Sources are checked by eye in review.
- **Outlier detection (13) and contributor reputation (14).** Both need a history: a median over three reports or a reputation from zero merged reports means nothing. Worth revisiting past a few hundred reports.
- **Auto-labelling by product and outcome (15).** Issue forms already label `report` and `gotcha` and CI adds `needs-human`; with six products a path-based labeler would not make the queue easier to sort.
- **AI triage (16).** Needs an API key stored as a secret, a monthly budget, and guardrails against prompt injection in report text, none of which fit a student project. The [skills](skills/) cover the same procedures with a human driving the agent.

## Pipeline

Every check runs in GitHub Actions, with third-party actions pinned to commit SHAs and the narrowest `permissions` per job.

| Workflow | Trigger | What it does |
|---|---|---|
| [`deploy.yml`](.github/workflows/deploy.yml) | push to `main`, weekly, manual | `pnpm validate`, `pnpm build` with end-of-life flags from endoflife.date, publish `dist/` to GitHub Pages |
| [`validate.yml`](.github/workflows/validate.yml) | pull request | `pnpm validate`, `pnpm check`, `pnpm build`, versions checked against endoflife.date |
| [`security.yml`](.github/workflows/security.yml) | pull request | gitleaks on the PR commits, shellcheck and blocklist on `fix` snippets |
| [`label.yml`](.github/workflows/label.yml) | after `Security` | adds `needs-human` from the flags artifact, never checks out PR code |
| [`report-bot.yml`](.github/workflows/report-bot.yml) | `report` issue opened or edited | turns the form into a report file, validates it, opens the PR and comments on the issue |
| [`gotcha-commands.yml`](.github/workflows/gotcha-commands.yml) | comment on a `gotcha` issue | applies `/me-too`, `/fixed-in`, `/stale`, commits to `main`, redeploys |
| [`eol.yml`](.github/workflows/eol.yml) | weekly, manual | lists upgrade paths whose target is end of life in one `eol` issue |

PRs and pushes made with `GITHUB_TOKEN` do not trigger other workflows, so the report bot runs the PR checks itself before opening its PR, and the gotcha bot dispatches `Deploy` after its commit.

```mermaid
flowchart LR
  IF[Report issue form] --> RB[report-bot.yml<br/>parse, validate]
  RB -->|errors| IC[Comment on the issue]
  RB -->|ok| PR[Pull request]
  DP[Direct PR] --> PR
  PR --> V[validate.yml<br/>schema, check, build, versions]
  PR --> S[security.yml<br/>gitleaks, shellcheck, blocklist]
  S -->|flags artifact| L[label.yml<br/>needs-human]
  V --> M[Review and merge]
  S --> M
  GC[Slash command on a gotcha issue] --> GB[gotcha-commands.yml]
  GB -->|commit| MAIN[main]
  M --> MAIN
  MAIN --> D[deploy.yml]
  GB -->|dispatch| D
  D --> P[GitHub Pages]
  C[Weekly cron] --> E[eol.yml] --> EI[EOL tracking issue]
```

## Skills

Contribution and moderation can be delegated to an AI agent. The [`skills/`](skills/) folder holds agent skills in the Claude skill format (`SKILL.md` plus supporting files), maintained with the site:

| Skill | What the agent does |
|---|---|
| [`contribute-upgrade-report`](skills/contribute-upgrade-report/SKILL.md) | interviews the user, writes the report YAML from the template, scrubs secrets, validates it and opens the PR or prefills the issue form |
| [`moderate-upgrade-report`](skills/moderate-upgrade-report/SKILL.md) | reviews a report PR through the moderation options above and answers with the matching reply template |
| [`triage-gotchas`](skills/triage-gotchas/SKILL.md) | merges duplicate gotcha ids, promotes recurring gotchas with their discussion issue, applies `/me-too`, `/fixed-in` and `/stale` |

## Credits

- Maxime M.
- Grégoire L.
