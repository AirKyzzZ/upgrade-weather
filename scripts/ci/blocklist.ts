export const BLOCKLIST: { name: string; pattern: RegExp }[] = [
  { name: 'rm -rf /', pattern: /\brm\s+(?:-[A-Za-z-]+\s+)*(["']?)\/\*?\1(?=[\s;&|]|$)/ },
  { name: 'curl piped to a shell', pattern: /\bcurl\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b/ },
  { name: 'wget piped to a shell', pattern: /\bwget\b[^|\n]*\|\s*(?:sudo\s+)?(?:ba|z|da)?sh\b/ },
  { name: 'chmod 777', pattern: /\bchmod\s+(?:-R\s+)?0?777\b/ },
  { name: 'mkfs', pattern: /\bmkfs(?:\.\w+)?\b/ },
  { name: 'dd to a block device', pattern: /\bdd\b[^\n]*\bof=\/dev\// },
  { name: 'fork bomb', pattern: /:\s*\(\s*\)\s*\{/ },
];

export type BlocklistHit = { rule: string; line: string };

export function scanSnippet(snippet: string): BlocklistHit[] {
  return snippet.replace(/\\\n/g, ' ').split('\n').flatMap((line) =>
    BLOCKLIST.filter(({ pattern }) => pattern.test(line)).map(({ name }) => ({ rule: name, line: line.trim() })),
  );
}
