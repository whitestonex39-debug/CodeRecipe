import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, RecipeRecord } from '../../api';
import { HeroComponent } from '../../components/hero/hero';

@Component({
  selector: 'app-category',
  standalone: true,
  imports: [FormsModule, RouterLink, HeroComponent],
  templateUrl: './category.html',
  styleUrl: '../recipe-create/recipe-create.scss',
})
export class CategoryComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  protected readonly recipes = signal<RecipeRecord[]>([]);
  protected readonly error = signal('');
  protected category = '';
  protected query = '';
  protected subcategory = '';
  protected readonly subcategories = ['フロントエンド', 'HTML/CSS', 'バックエンド'];
  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const category = params.get('category') || '';
      if (category !== this.category) this.subcategory = '';
      this.category = category;
      this.query = params.get('q') || '';
    });
    void this.load();
  }
  private async load(): Promise<void> {
    try {
      this.recipes.set(await this.api.request<RecipeRecord[]>('/recipes'));
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
  protected get filtered(): RecipeRecord[] {
    const query = this.query.trim().toLowerCase();
    return this.recipes().filter(
      (recipe) =>
        (!this.category || recipe.data.categories?.includes(this.category)) &&
        (!this.subcategory || recipe.data.categories?.includes(this.subcategory)) &&
        (!query || recipe.data.title.toLowerCase().includes(query)),
    );
  }
}
