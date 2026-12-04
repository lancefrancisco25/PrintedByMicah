// Joins CSS class names safely while skipping empty or false values
export function joinClasses(
  ...names: Array<string | false | null | undefined>
): string {
  return names.filter(Boolean).join(' ');
}
