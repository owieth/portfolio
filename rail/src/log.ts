/** What the steps share to say what they did. */

export type Log = (message: string) => void;

export function count(value: number): string {
  return value.toLocaleString('en-US');
}

export function plural(
  value: number,
  noun: string,
  many: string = `${noun}s`,
): string {
  return `${count(value)} ${value === 1 ? noun : many}`;
}
