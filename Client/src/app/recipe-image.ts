export function recipeImage(
  image: string | undefined,
  categories: readonly string[] | undefined,
): string {
  if (image) return image;
  const mapping: [string, string][] = [
    ['機能', 'feature'],
    ['フロントエンド', 'frontend'],
    ['HTML/CSS', 'html-css'],
    ['バックエンド', 'backend'],
  ];
  const name = mapping.find(([category]) => categories?.includes(category))?.[1] ?? 'default';
  return `images/categories/${name}.svg`;
}
