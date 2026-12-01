# Moderation reply templates

Replace every `{placeholder}`. Keep the tone friendly and specific: say what is wrong, where, and how to fix it. Never quote a secret back, not even partially.

## Accept

Use with `gh pr review <n> --approve --body-file -`.

```markdown
Thanks @{author}, this is a useful report. Checks are green and the content reads well.

{optional: one line on what makes it valuable, e.g. "First report on this path from a Ceph cluster, that is exactly what was missing."}

A maintainer will merge it shortly and the {product} {from} → {to} forecast will update on the next deploy.
```

## Request changes

Use with `gh pr review <n> --request-changes --body-file -`. One bullet per problem, each with the fix.

```markdown
Thanks @{author}, a few things to adjust before we can merge:

- `{field}`: {what is wrong}. {how to fix it, e.g. "Use the exact version from `pveversion`, quoted: `"9.0.3"`."}
- `{field}`: {what is wrong}. {how to fix it}

Push to the same branch and CI will run again. If you submitted through the issue form, edit the issue and the bot regenerates the file.
```

Common bullets:

- `summary`: longer than 140 characters. Keep one sentence and move the rest to `details`.
- `outcome`: you describe the service being down until the fix, that is `broken` rather than `minor`.
- `gotchas[{i}].id`: this looks like the existing `{existing-id}` gotcha. Reuse that id so both reports are counted together.
- `environment.platform`: please keep it generic, without hostnames or company names.
- `fix`: shellcheck reports `{SCxxxx}` on line {n}. {suggested correction}.

## Reject as duplicate

Use with `gh pr close <n> --comment "$(cat reply.md)"`.

```markdown
Thanks @{author}. This report duplicates {link to the existing report or PR}: same author, same upgrade path, same date.

If something is different (another cluster, a second attempt), open a new report with its own date or environment. If you want to correct the existing one, edit that file in a new pull request instead.
```

## Reject for secrets leak

Close first, then comment. Do not say which value leaked in a public comment.

```markdown
@{author}, I closed this pull request because the CI secret scan found what looks like a credential or private identifier in `{file}`.

Please treat it as compromised and rotate it now: the diff of a closed pull request stays visible on GitHub. Then open a new pull request without it. Keep `environment.platform` and `details` generic (no hostnames, IPs, emails or tokens).

A maintainer has been notified to ask GitHub to purge the cached view if needed. Sorry for the hassle, and thanks for contributing.
```

## Flag dangerous command

Use with `gh pr edit <n> --add-label needs-human` and `gh pr comment <n> --body-file -`. This does not block the report, it asks for a human decision.

```markdown
Heads up @{author}: the `fix` snippet of gotcha `{gotcha-id}` contains `{pattern}`, which can {risk, e.g. "wipe a disk if the device name differs on the reader's machine"}.

Readers paste these snippets on real machines, so a maintainer will review it before merge. To speed things up, you can:

- make the command safer ({suggestion, e.g. "use `/dev/disk/by-id/...` and add a confirmation step"}), or
- move it to `details` with a sentence explaining when it is safe to run.

I added the `needs-human` label.
```
