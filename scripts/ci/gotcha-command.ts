import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseDocument } from 'yaml';
import { gotchaSchema, version } from '../../src/lib/schemas';

const WRITE_PERMISSIONS = new Set(['admin', 'maintain', 'write']);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const title = process.env.ISSUE_TITLE ?? '';
const comment = (process.env.COMMENT_BODY ?? '').trim().split('\n')[0]?.trim() ?? '';
const user = (process.env.COMMENTER ?? '').toLowerCase();
const permission = process.env.COMMENTER_PERMISSION ?? 'none';
const issueNumber = Number(process.env.ISSUE_NUMBER);

const target = title.match(/^\[gotcha\]\s*([a-z0-9-]+)\/([a-z0-9-]+)\s*$/);
if (!target) fail(`Issue title must be \`[gotcha] <product>/<id>\`, got \`${title}\`.`);
const [, product, id] = target;
const file = `src/content/gotchas/${product}/${id}.yaml`;
if (!existsSync(file)) fail(`No gotcha file at \`${file}\` yet, a maintainer has to create it first.`);

const command = comment.match(/^\/(me-too|fixed-in|stale)(?:\s+(\S+))?\s*$/);
if (!command) fail(`Unknown command \`${comment}\`. Use \`/me-too\`, \`/fixed-in <version>\` or \`/stale\`.`);
const [, name, argument] = command;

const doc = parseDocument(readFileSync(file, 'utf8'));
const current = gotchaSchema.parse(doc.toJS());
let message: string;

if (name === 'me-too') {
  const voters = current.me_too_by ?? [];
  if (voters.includes(user)) fail(`@${user} is already counted on \`${product}/${id}\`.`);
  doc.set('me_too', current.me_too + 1);
  doc.set('me_too_by', [...voters, user]);
  message = `chore: me-too on ${product}/${id}`;
} else if (name === 'fixed-in') {
  if (!argument || !version.safeParse(argument).success) fail('Usage: `/fixed-in <version>`, e.g. `/fixed-in 9.1`.');
  doc.set('status', 'fixed');
  doc.set('fixed_in', argument);
  const node = doc.get('fixed_in', true);
  if (node && typeof node === 'object' && 'type' in node) node.type = 'QUOTE_DOUBLE';
  message = `chore: mark ${product}/${id} fixed in ${argument}`;
} else {
  if (!WRITE_PERMISSIONS.has(permission)) fail(`Only maintainers can use \`/stale\`, @${user} has \`${permission}\` access.`);
  doc.set('status', 'stale');
  message = `chore: mark ${product}/${id} stale`;
}

if (current.issue === undefined && Number.isInteger(issueNumber) && issueNumber > 0) doc.set('issue', issueNumber);

const updated = gotchaSchema.safeParse(doc.toJS());
if (!updated.success) fail(`Update would make \`${file}\` invalid: ${updated.error.issues.map((issue) => issue.message).join(', ')}`);

writeFileSync(file, doc.toString({ lineWidth: 0 }));
console.log(`${message} (${file})`);

const output = process.env.GITHUB_OUTPUT;
if (output) appendFileSync(output, `file=${file}\nmessage=${message}\n`);
