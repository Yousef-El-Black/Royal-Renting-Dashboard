export const move = <T>(items: T[], from: number, to: number): T[] => {
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
};
export const replaceAt = <T>(items: T[], index: number, item: T): T[] =>
  items.map((old, position) => (position === index ? item : old));
export const removeAt = <T>(items: T[], index: number): T[] =>
  items.filter((_, position) => position !== index);
