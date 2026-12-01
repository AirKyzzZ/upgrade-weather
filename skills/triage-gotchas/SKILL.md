---
name: triage-gotchas
description: Keep Upgrade Weather gotchas clean. Find duplicate gotcha ids across reports and merge them, promote a recurring gotcha to a src/content/gotchas entry with its discussion issue, and apply the /me-too, /fixed-in and /stale slash commands from gotcha issues. Use when asked to triage, dedup or promote gotchas, or to process slash commands on AirKyzzZ/upgrade-weather.
---

# Triage gotchas

A gotcha is a problem many people hit on the same upgrade path. Reports mention gotchas by `id` in their `gotchas` list. Once a gotcha recurs, it gets its own file `src/content/gotchas/<product>/<id>.yaml` and a discussion issue labelled `gotcha`, titled `[gotcha] <product>/<id>`. The site links every report that uses the id and shows the `me_too` count.

Files next to this skill:

- `inventory.mjs`: lists every gotcha id used in reports, with authors, paths, titles and whether it is promoted.
- `gotcha-template.yaml`: skeleton of a gotcha entry.

Work in an up-to-date clone of https://github.com/AirKyzzZ/upgrade-weather with `pnpm install --frozen-lockfile` done. Add `-R AirKyzzZ/upgrade-weather` to `gh` commands run outside the clone.

## 1. Take inventory

```bash
node skills/triage-gotchas/inventory.mjs            # all products
node skills/triage-gotchas/inventory.mjs proxmox-ve # one product
ls src/content/gotchas/<product>/
```

Each line reads `product/id  authors=N  reports=N  promoted|new  paths=...`, followed by the titles and report files.

## 2. Merge duplicate ids

Within one product, read the titles and `fix` snippets of every id. Two ids are duplicates when they share the same root cause and the same fix, even if the wording differs (`docker-repo-conflict` and `apt-docker-bookworm`). Same symptom with different causes is not a duplicate.

Pick the canonical id, in this order: the one that already has a gotcha file, then the one used by the most authors, then the one that names the cause most clearly.

In every report using the other id, change only the `id` line. Keep the contributor's `title` and `fix`, they are their words. Then:

```bash
pnpm validate
git switch -c fix/gotcha-<product>-<canonical-id>
git commit -am "fix: merge duplicate gotcha ids into <product>/<canonical-id>"
gh pr create --title "fix: merge duplicate gotcha ids into <product>/<canonical-id>" \
  --body "Merges <old-id> into <canonical-id>: same cause, same fix. Only the id lines change."
```

If both ids already have a gotcha file, merge them by hand: keep the canonical file, add the `me_too` counts, close the other issue with a link to the canonical one, and delete the other file in the same PR.

## 3. Promote a recurring gotcha

Promote when an id marked `new` is used by **two or more distinct authors**. One author, however detailed, is not a pattern yet.

1. Check no issue exists: `gh issue list --label gotcha --search "<product>/<id> in:title" --state all`.
2. Open the discussion issue first, to get its number:

   ```bash
   gh issue create --label gotcha --title "[gotcha] <product>/<id>" --body-file body.md
   ```

   `body.md` follows the gotcha form: product, id, title, affects from and to, what happens (merge the reports' descriptions), workaround (the most complete `fix`, shellchecked), related reports (paths from the inventory). End with: "Hit this too? Comment `/me-too`. Fixed upstream? Comment `/fixed-in <version>`."

3. Copy `gotcha-template.yaml` to `src/content/gotchas/<product>/<id>.yaml`. `affects` is the upgrade path most reports share. `me_too` starts at the number of distinct authors. `issue` is the number from step 2.
4. Validate and open the PR:

   ```bash
   pnpm validate
   git switch -c feature/gotcha-<product>-<id>
   git add src/content/gotchas
   git commit -m "feat: promote <product>/<id> gotcha"
   gh pr create --title "feat: promote <product>/<id> gotcha" --body "Discussion in #<issue>. Used by <N> authors: <report paths>."
   ```
