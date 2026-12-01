# Pre-submission checklist

Go through every line before opening the pull request or issue. Any "no" means fix first.

## Facts

- [ ] Every value comes from the user or from a command output, nothing is guessed.
- [ ] `from` and `to` are the exact versions the user ran, quoted, and `to` is newer than `from`.
- [ ] `date` is the day the upgrade ran, not today by default.
- [ ] `outcome` follows the rule: `smooth` nothing to fix, `minor` small manual fixes, `broken` service down until fixed, `rolled-back` reverted.
- [ ] `time_spent_minutes` includes the time spent on fixes.
- [ ] Each `sources` URL was given or confirmed by the user.

## Format

- [ ] File path is `src/content/reports/<product>/<from>-to-<to>/<yyyy-mm-dd>-<author>.yaml` and matches the content.
- [ ] `author` is the lowercase GitHub handle of the person who ran the upgrade.
- [ ] `summary` is one sentence, 140 characters or less.
- [ ] Gotcha ids are kebab-case, and existing ids from `src/content/gotchas/<product>/` are reused for the same problem.
- [ ] No leftover `<placeholder>` from the template, optional keys without a value are deleted.

## Safety

- [ ] No password, token, API key, private key or cookie.
- [ ] No hostname, FQDN, public IP, email or customer name. `platform` stays generic.
- [ ] `fix` snippets are what the user actually ran, pass shellcheck, and contain no destructive shortcut (`rm -rf /`, `dd of=/dev/sdX`, `mkfs`, `curl ... | sh`, `chmod -R 777`).
- [ ] `gitleaks` finds nothing in the file.

## Checks

- [ ] `pnpm validate` passes.
- [ ] `pnpm build` passes.
- [ ] The user has read the final YAML and approved it.
