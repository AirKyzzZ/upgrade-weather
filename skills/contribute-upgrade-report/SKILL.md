---
name: contribute-upgrade-report
description: Turn a user's account of an infrastructure upgrade (Proxmox, PostgreSQL, Kubernetes, Debian, Immich...) into an Upgrade Weather field report, validate it locally and submit it as a pull request or through the issue form. Use when the user wants to share, write, log or submit an upgrade report, or says something like "my Proxmox 9 upgrade broke apt, let's report it".
---

# Contribute an upgrade report

You help a user publish one field report on https://github.com/AirKyzzZ/upgrade-weather. A report is one YAML file. Your job is to collect facts, write the file, make it safe, validate it, get the user's approval and submit it.

Files next to this skill:

- `report-template.yaml`: the report skeleton.
- `checklist.md`: run it before submitting.

The schema reference is the "Field reference" table in `CONTRIBUTING.md` at the repository root. The validator is `scripts/validate.ts`.

## 1. Gather the facts

Ask in one message, not field by field. Skip what the user already told you.

| Need | Ask | Notes |
|---|---|---|
| product | What did you upgrade? | map to a slug, see step 2 |
| from, to | Exact versions before and after? | `pveversion`, `psql --version`, `kubectl version` output is best |
| date | When did you run it? | do not default to today without asking |
| environment.kind | Homelab, staging or production? | |
| environment.platform | Hardware, topology, storage? | generic only, see safety below |
| environment.scale | How much ran on it? | optional |
| outcome | How did it end? | apply the rule below yourself, then confirm |
| time_spent_minutes | How long, fixes included? | convert to minutes |
| gotchas | What went wrong, and what did you run to fix it? | one gotcha per distinct problem |
| sources | Docs or threads you relied on? | optional, only URLs the user gives |

Outcome rule: `smooth` nothing to fix, `minor` small manual fixes but the service stayed up or came back quickly, `broken` down until fixed, `rolled-back` reverted to the old version.

Never invent a value. If the user does not know, leave optional fields out and ask again for required ones.

Get the author handle rather than asking:

```bash
gh api user -q .login | tr '[:upper:]' '[:lower:]'
```

## 2. Check the existing data

Work from an up-to-date clone (`gh repo fork AirKyzzZ/upgrade-weather --clone` if the user has no push access, otherwise `gh repo clone`).

```bash
ls src/content/products/
ls src/content/gotchas/<product>/
ls src/content/reports/<product>/<from>-to-<to>/
```

- Product missing: add `src/content/products/<slug>.yaml` (`name`, `category`, `homepage`, optional `eol` id from endoflife.date) in the same pull request.
- Gotchas: read each existing file of the product. If the user's problem is the same, reuse its `id` exactly. Otherwise create a new kebab-case id that names the cause, not the symptom (`docker-repo-conflict`, not `apt-error`).
- Reports: a file with the same date and author means this report already exists. Stop and ask.

## 3. Write the file

Copy `report-template.yaml` to:

```
src/content/reports/<product>/<from>-to-<to>/<yyyy-mm-dd>-<author>.yaml
```

Fill every placeholder. Delete optional keys you have no value for (`scale`, `gotchas`, `fix`, `details`, `sources`). Keep versions quoted. Write `summary` as the one sentence a reader needs, 140 characters max. Put the narrative in `details`, in the user's words, tightened.

## 4. Make it safe

Readers copy these files and paste `fix` snippets as root. Check:

- Strip hostnames, FQDNs, IPs, emails, usernames, customer or company names. Replace with generic words (`node 2`, `the NAS`).
- `fix` contains only what the user actually ran. If a snippet is destructive or pipes a download into a shell, tell the user and rewrite it or drop it.

```bash
F=src/content/reports/<product>/<from>-to-<to>/<yyyy-mm-dd>-<author>.yaml
gitleaks detect --no-git --no-banner --source "$F"
node --input-type=module -e "import {parse} from 'yaml';import {readFileSync} from 'node:fs';for (const g of parse(readFileSync(process.argv[1],'utf8')).gotchas ?? []) if (g.fix) console.log(g.fix)" "$F" | shellcheck -s bash -
```

Fix every shellcheck warning you can without changing what the command does.

## 5. Validate

```bash
pnpm install --frozen-lockfile
pnpm validate
pnpm build
```

`pnpm validate` prints `error` lines with the file, the field and the reason; fix them and rerun. `notice` lines about new gotcha ids are expected for new problems. Then go through `checklist.md`.

## 6. Get approval

Show the user the final YAML and the path. Do not submit until they say yes. If they ask for changes, go back to step 3.

## 7. Submit

Pull request, the default when `gh` is authenticated:

```bash
git switch -c report/<product>-<from>-to-<to>
git add src/content
git commit -m "report: <product> <from> -> <to>"
git push -u origin HEAD
gh pr create -R AirKyzzZ/upgrade-weather \
  --title "report: <product> <from> -> <to>" \
  --body "<summary>. <outcome>, <time_spent_minutes> min on <environment.kind>."
```

Issue form, when the user has no GitHub CLI or prefers the browser: open `https://github.com/AirKyzzZ/upgrade-weather/issues/new?template=upgrade-report.yml` and give the user each field value ready to paste, in form order. Paste `gotchas` as the YAML list from the file. The bot turns the issue into a pull request.

## 8. Follow up

Give the user the PR or issue link. If CI comments, read the failing job (`gh pr checks <n>`, `gh run view <id> --log-failed`), fix the file on the same branch and push. A `needs-human` label is not a failure: a maintainer will look at the flagged snippet.
