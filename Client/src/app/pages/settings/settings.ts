import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Repository } from '../../api';
@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.html',
  styleUrl: '../recipe-create/recipe-create.scss',
})
export class SettingsComponent {
  private api = inject(ApiService);
  protected repositories = signal<Repository[]>([]);
  protected error = signal('');
  protected name = '';
  protected localPath = '';
  protected remoteUrl = '';
  constructor() {
    void this.load();
  }
  protected async load() {
    try {
      this.repositories.set(await this.api.request<Repository[]>('/repositories'));
      this.error.set('');
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
  protected async add() {
    if (!this.name.trim() || !this.localPath.trim()) {
      this.error.set('リポジトリ名とローカルリポジトリのフルパスを入力してください。');
      return;
    }
    try {
      await this.api.request(
        '/repositories',
        this.api.json('POST', {
          name: this.name,
          localPath: this.localPath,
          remoteUrl: this.remoteUrl || null,
        }),
      );
      this.name = '';
      this.localPath = '';
      this.remoteUrl = '';
      await this.load();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
  protected async remove(item: Repository) {
    if (!confirm(`「${item.name}」の登録を解除しますか？`)) return;
    try {
      await this.api.request('/repositories/' + item.id, { method: 'DELETE' });
      await this.load();
    } catch (error) {
      this.error.set((error as Error).message);
    }
  }
}
