export function sortString(a: string, b: string): number {
  if (!a && !b) {
    return 0;
  }

  if (!a || !b) {
    return a ? 1 : -1;
  }

  return a.toLowerCase() > b.toLowerCase() ? 1 : -1;
}
