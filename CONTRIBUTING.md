# Contributing to Upgrade Weather

Every piece of content on the site is a YAML file in this repository. You can add one in three ways:

1. **Issue form**: fill in a form, a bot opens the pull request for you. No Git needed.
2. **Direct pull request**: add the YAML file yourself.
3. **Gotcha issues**: discuss a known problem and vote on it with slash commands.

Whatever the path, nothing reaches the site without passing CI and a maintainer review.

## 1. Submit a report with the issue form

1. Open [New issue → Upgrade report](https://github.com/AirKyzzZ/upgrade-weather/issues/new?template=upgrade-report.yml).
2. Fill in the fields. Each one maps to a key of the report file, and your GitHub handle becomes `author`.
3. Submit. A workflow parses the issue, writes the file at the right path and opens a pull request titled `report: <product> <from> -> <to>` that closes your issue.
4. Follow the pull request: CI comments there if something needs fixing, and you can edit your issue to regenerate the file.

## 2. Submit a report with a pull request

### Where the file goes

```
src/content/reports/<product>/<from>-to-<to>/<yyyy-mm-dd>-<github-handle>.yaml
```

For example `src/content/reports/proxmox-ve/8.4-to-9.0/2026-11-20-airkyzzz.yaml`. The product must already exist in `src/content/products/`. If it does not, add `src/content/products/<slug>.yaml` in the same pull request:

```yaml
name: Proxmox VE
category: virtualization
homepage: https://www.proxmox.com/
eol: proxmox-ve
```

`category` is one of `virtualization`, `database`, `orchestration`, `self-hosted`, `os`, `other`. `eol` is the product id on [endoflife.date](https://endoflife.date), optional but it lets CI check that your versions exist.

### Report template

```yaml
product: proxmox-ve
from: "8.4"
to: "9.0"
date: 2026-11-20
author: airkyzzz
environment:
  kind: homelab
  platform: "3-node cluster, bare metal, ZFS"
  scale: "12 VMs, 20 LXC"
outcome: minor
time_spent_minutes: 90
summary: "Docker repo broke apt, the rest of the cluster went fine."
gotchas:
  - id: docker-repo-conflict
    title: "apt fails because of the Docker repository"
    fix: |
      sed -i 's/bookworm/trixie/g' /etc/apt/sources.list.d/docker.list
      apt update
details: |
  Followed the official guide node by node, migrating guests off each node
  before running `apt dist-upgrade`. The first node stopped halfway because
  `docker.list` still targeted bookworm.
sources:
  - https://pve.proxmox.com/wiki/Upgrade_from_8_to_9
```

### Field reference

| Field | Required | Rules |
|---|---|---|
| `product` | yes | slug of an existing product |
| `from`, `to` | yes | quoted strings, `to` must be newer than `from` |
| `date` | yes | `YYYY-MM-DD`, the day you ran the upgrade |
| `author` | yes | your GitHub handle, lowercase, must match the file name |
| `environment.kind` | yes | `homelab`, `staging` or `production` |
| `environment.platform` | yes | short, generic description, no hostnames |
| `environment.scale` | no | rough size of what you upgraded |
| `outcome` | yes | `smooth` (nothing to fix), `minor` (small manual fixes), `broken` (down until fixed), `rolled-back` (you reverted) |
| `time_spent_minutes` | yes | integer, including the fixes |
| `summary` | yes | one sentence, 140 characters max |
| `gotchas` | no | list of `id` (kebab-case), `title`, optional `fix` shell snippet |
| `details` | no | markdown |
| `sources` | no | list of URLs |

If a gotcha with the same `id` already exists in `src/content/gotchas/<product>/`, your report is linked to it. Reuse existing ids whenever it is the same problem.

### Open the pull request

```bash
git switch -c report/proxmox-ve-8.4-to-9.0
pnpm install
pnpm validate
pnpm build
git add src/content/reports
git commit -m "report: proxmox-ve 8.4 -> 9.0"
git push -u origin report/proxmox-ve-8.4-to-9.0
```

`pnpm validate` checks every content file against the schema, then the cross-file rules: the path matches the content, the product exists, no duplicate report for the same author, path and date. It also lists the gotcha ids that are new. `pnpm build` makes sure the site still renders. Title the pull request `report: <product> <from> -> <to>`.

## 3. Discuss gotchas with slash commands

A gotcha is a problem that hits many people on the same upgrade path. Each one lives in `src/content/gotchas/<product>/<id>.yaml`:

```yaml
product: proxmox-ve
id: docker-repo-conflict
title: "apt fails because of the Docker repository"
affects: { from: "8.4", to: "9.0" }
status: open
fixed_in: null
me_too: 3
issue: 12
```

Each gotcha has a discussion issue labelled `gotcha` and titled `[gotcha] <product>/<id>`. Open one with the [Gotcha form](https://github.com/AirKyzzZ/upgrade-weather/issues/new?template=gotcha.yml) if it does not exist yet. In its comments, a bot understands these commands:

| Command | Who | Effect on the gotcha file |
|---|---|---|
| `/me-too` | anyone | increments `me_too` (once per GitHub user) |
| `/fixed-in <version>` | anyone | sets `status: fixed` and `fixed_in: "<version>"` |
| `/stale` | maintainers | sets `status: stale`, the gotcha is hidden from forecasts |

The command must be alone on the first line of the comment. The bot commits the change, reacts with a thumbs up when it is applied and a thumbs down plus a reply when it is refused (unknown gotcha, invalid version, missing permission). The site rebuilds after each commit, so the counters on the upgrade path page stay current.

`/me-too` is the cheapest contribution there is: if you hit a known gotcha and have nothing new to add, vote instead of writing a full report.

## What happens after you submit

```mermaid
flowchart LR
  A[Issue form] -->|bot writes YAML| C[Pull request]
  B[Direct PR] --> C
  C --> D{CI checks}
  D -->|fail| E[Bot comment, contributor fixes]
  E --> C
  D -->|pass| F[Maintainer review]
  F -->|changes requested| E
  F -->|approve| G[Merge to main]
  G --> H[Site rebuilt and deployed to GitHub Pages]
```

CI runs on every report pull request: schema validation, product and path consistency, version existence on endoflife.date, secret scanning on the diff, shellcheck plus a dangerous command blocklist on `fix` snippets, and duplicate detection. A risky snippet adds the `needs-human` label instead of failing. See the Moderation section of the [readme](README.md#moderation) for the full list.

## Ground rules

- No secrets, tokens, internal hostnames, public IPs or customer names. A pull request with a leak is closed, and you should rotate the leaked credential right away since the diff stays visible on GitHub.
- `fix` snippets must be what you actually ran. No `curl | sh`, no `rm -rf /` style shortcuts.
- One report per upgrade you ran. Ran it on two clusters with different results? Two reports.
- Be factual. "The Ceph upgrade must happen first" helps. "Proxmox is garbage" does not.
