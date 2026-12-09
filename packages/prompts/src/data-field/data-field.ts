/**
 * The one place untrusted text enters a prompt (spec §7.2). The values are JSON on a single line between
 * `<data>` tags; angle brackets and line separators are escaped, so nothing inside can close the field,
 * open another, or start a new line of the prompt. `JSON.parse` of the inside gives the values back.
 */
export function dataField(values: Record<string, unknown>): string {
  const json = JSON.stringify(values).replace(
    /[<>\u2028\u2029]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );

  return `<data>${json}</data>`;
}
