import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, Folder, RecipeRecord } from '../../api';
@Component({
  selector: 'app-library',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './library.html',
  styleUrl: '../recipe-create/recipe-create.scss',
})
export class LibraryComponent {
  private api = inject(ApiService);
  protected folders = signal<Folder[]>([]);
  protected recipes = signal<RecipeRecord[]>([]);
  protected error = signal('');
  protected folderName = '';
  protected parentId = '';
  protected selected = '';
  protected query = '';
  protected category = '';
  constructor() {
    inject(ActivatedRoute).queryParamMap.subscribe(
      (params) => (this.query = params.get('q') ?? ''),
    );
    void this.load();
  }
  protected async load() {
    try {
      const [folders, recipes] = await Promise.all([
        this.api.request<Folder[]>('/folders'),
        this.api.request<RecipeRecord[]>('/recipes'),
      ]);
      this.folders.set(folders);
      this.recipes.set(recipes);
      this.error.set('');
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
  protected async addFolder() {
    if (!this.folderName.trim()) {
      this.error.set('フォルダ名を入力してください。');
      return;
    }
    try {
      await this.api.request(
        '/folders',
        this.api.json('POST', { name: this.folderName, parentId: this.parentId || null }),
      );
      this.folderName = '';
      await this.load();
    } catch (e) {
      this.error.set((e as Error).message);
    }
  }
  protected get filtered() {
    return this.recipes().filter(
      (r) =>
        (!this.selected || r.data.folder === this.selected) &&
        (!this.query || r.data.title.toLowerCase().includes(this.query.toLowerCase())) &&
        (!this.category || r.data.categories?.includes(this.category)),
    );
  }
  protected folderNameFor(id: string | null): string {
    return this.folders().find((f) => f.id === id)?.name ?? 'ルート';
  }
  protected async renameFolder(folder: Folder): Promise<void> {
    const name = prompt('新しいフォルダ名', folder.name);
    if (name === null) return;
    if (!name.trim()) {
      this.error.set('フォルダ名を入力してください。');
      return;
    }
    try {
      await this.api.request('/folders/' + folder.id, this.api.json('PUT', { name }));
      await this.load();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
  protected async deleteFolder(folder: Folder): Promise<void> {
    if (!confirm(`フォルダ「${folder.name}」を削除しますか？`)) return;
    try {
      await this.api.request('/folders/' + folder.id, { method: 'DELETE' });
      if (this.selected === folder.id) this.selected = '';
      await this.load();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
