const NO_RESPONSE = '_No response_';

export function parseIssueForm(body: string): Map<string, string> {
  const fields = new Map<string, string>();
  const sections = body.replace(/\r\n/g, '\n').split(/^### /m).slice(1);
  for (const section of sections) {
    const newline = section.indexOf('\n');
    const label = (newline === -1 ? section : section.slice(0, newline)).trim();
    const value = newline === -1 ? '' : section.slice(newline + 1).trim();
    fields.set(label, value === NO_RESPONSE ? '' : value);
  }
  return fields;
}

export function stripCodeFence(value: string): string {
  const match = value.match(/^```[\w-]*\n([\s\S]*?)\n?```$/);
  return match ? match[1] : value;
}
