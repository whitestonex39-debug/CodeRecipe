import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, RecipeRecord } from '../../api';
import { recipeImage } from '../../recipe-image';
import { FlowEditorComponent } from '../../components/flow-editor/flow-editor';
@Component({
  selector: 'app-recipe-view',
  standalone: true,
  imports: [RouterLink, FlowEditorComponent],
  templateUrl: './recipe-view.html',
  styleUrl: '../recipe-create/recipe-create.scss',
})
export class RecipeViewComponent {
  protected readonly recipeImage = recipeImage;
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  protected recipe = signal<RecipeRecord | null>(null);
  protected error = signal('');
  protected deleting = signal(false);
  constructor() {
    void this.load();
  }
  private async load() {
    try {
      this.recipe.set(
        await this.api.request<RecipeRecord>('/recipes/' + this.route.snapshot.paramMap.get('id')),
      );
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
  protected async deleteRecipe(item: RecipeRecord): Promise<void> {
    if (this.deleting() || !confirm(`「${item.data.title}」を削除しますか？`)) return;
    this.deleting.set(true);
    this.error.set('');
    try {
      await this.api.request('/recipes/' + encodeURIComponent(item.id), { method: 'DELETE' });
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set((error as Error).message);
    } finally {
      this.deleting.set(false);
    }
  }
}
