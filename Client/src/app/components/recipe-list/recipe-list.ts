import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, RecipeRecord } from '../../api';
import { recipeImage } from '../../recipe-image';
@Component({
  selector: 'app-recipe-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './recipe-list.html',
  styleUrl: '../../app.scss',
})
export class RecipeListComponent {
  protected readonly recipeImage = recipeImage;
  private api = inject(ApiService);
  readonly query = input('');
  readonly category = input('');
  protected recipes = signal<RecipeRecord[]>([]);
  protected error = signal('');
  protected page = signal(1);
  protected readonly pageSize = signal(10);
  protected filtered = computed(() => {
    const q = this.query().trim().toLowerCase(),
      category = this.category();
    return this.recipes().filter(
      (r) =>
        (!category || r.data.categories?.includes(category)) &&
        (!q || r.data.title.toLowerCase().includes(q)),
    );
  });
  protected pages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / this.pageSize())),
  );
  protected visible = computed(() =>
    this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()),
  );
  protected changePageSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if (![10, 25, 50, 100].includes(size)) return;
    this.pageSize.set(size);
    this.page.set(1);
  }
  constructor() {
    effect(() => {
      this.query();
      this.category();
      this.page.set(1);
    });
    void this.load();
  }
  private async load() {
    try {
      this.recipes.set(await this.api.request<RecipeRecord[]>('/recipes'));
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
}
