export interface Recipe {
  title: string;
  icon: string;
  kind: string;
  minutes: number;
}
export interface RecipeSection {
  title: string;
  recipes: Recipe[];
}
