import { ChangeDetectorRef, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FlowEditorComponent, FlowStep } from '../../components/flow-editor/flow-editor';
import { ActivatedRoute, Router } from '@angular/router';
import { inject } from '@angular/core';
import { ApiService, Folder, Repository } from '../../api';
import { recipeImage } from '../../recipe-image';

type Category = '機能' | 'フロントエンド' | 'HTML/CSS' | 'バックエンド';
interface RecipeDraft {
  title: string;
  image: string;
  noteImages: string[];
  screenImages: string[];
  folder: string;
  mode: 'manual' | 'automatic';
  categories: Category[];
  flow: string;
  flowSteps: FlowStep[];
  related: string;
  repository: string;
  repositoryId: string;
  ide: string;
  path: string;
  code: string;
  comment: string;
  notes: string;
  materials: string;
  request: string;
  response: string;
  tables: string;
  sql: string;
  result: string;
}
const emptyDraft = (): RecipeDraft => ({
  title: '',
  image: '',
  noteImages: [],
  screenImages: [],
  folder: '',
  mode: 'manual',
  categories: [],
  flow: '',
  flowSteps: [],
  related: '',
  repository: '',
  repositoryId: '',
  ide: 'VS Code',
  path: '',
  code: '',
  comment: '',
  notes: '',
  materials: '',
  request: '',
  response: '',
  tables: '',
  sql: '',
  result: '',
});

@Component({
  selector: 'app-recipe-create',
  standalone: true,
  imports: [FormsModule, FlowEditorComponent],
  templateUrl: './recipe-create.html',
  styleUrl: './recipe-create.scss',
})
export class RecipeCreateComponent {
  protected readonly recipeImage = recipeImage;
  private readonly route = inject(ActivatedRoute);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly recipeId = this.route.snapshot.paramMap.get('id');
  protected draft = emptyDraft();
  protected readonly categories: Category[] = [
    '機能',
    'フロントエンド',
    'HTML/CSS',
    'バックエンド',
  ];
  protected readonly folders = signal<Folder[]>([]);
  protected readonly repositories = signal<Repository[]>([]);
  protected readonly message = signal('');
  protected readonly coverError = signal('');
  protected readonly selectedFiles = signal<string[]>([]);
  protected readonly storageKey = 'code-recipe-create-draft';

  constructor() {
    if (this.recipeId) void this.loadRecipe(this.recipeId);
    void this.loadOptions();
  }
  private async loadOptions(): Promise<void> {
    try {
      const [folders, repositories] = await Promise.all([
        this.api.request<Folder[]>('/folders'),
        this.api.request<Repository[]>('/repositories'),
      ]);
      this.folders.set(folders);
      this.repositories.set(repositories);
    } catch (error) {
      this.message.set((error as Error).message);
    }
  }
  protected async openIde(): Promise<void> {
    if (
      !this.draft.repositoryId ||
      !this.repositories().some((repo) => repo.id === this.draft.repositoryId)
    ) {
      if (confirm('リポジトリが選択されていません。設定画面で登録しますか？'))
        await this.router.navigateByUrl('/settings');
      return;
    }
    try {
      await this.api.request(
        '/repositories/' + this.draft.repositoryId + '/open',
        this.api.json('POST', { ide: this.draft.ide }),
      );
    } catch (error) {
      this.message.set((error as Error).message);
    }
  }
  private async loadRecipe(id: string): Promise<void> {
    try {
      const response = await fetch(`http://localhost:5053/api/recipes/${encodeURIComponent(id)}`);
      if (!response.ok) throw new Error();
      const recipe = await response.json();
      this.draft = { ...emptyDraft(), ...recipe.data };
    } catch {
      this.message.set('レシピを読み込めませんでした。APIとデータベースを確認してください。');
    }
  }
  protected async saveRecipe(): Promise<void> {
    if (!this.draft.title.trim()) {
      this.message.set('レシピ名を入力してください。');
      return;
    }
    try {
      const response = await fetch(
        `http://localhost:5053/api/recipes${this.recipeId ? '/' + encodeURIComponent(this.recipeId) : ''}`,
        {
          method: this.recipeId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.draft),
        },
      );
      if (!response.ok) throw new Error();
      await this.router.navigateByUrl('/');
    } catch {
      this.message.set('保存できませんでした。APIとSQL Serverの接続を確認してください。');
    }
  }

  protected hasCategory(category: Category): boolean {
    return this.draft.categories.includes(category);
  }
  protected setCategory(category: Category, checked: boolean): void {
    this.draft.categories = checked
      ? [...this.draft.categories, category]
      : this.draft.categories.filter((item) => item !== category);
  }
  protected async chooseFolder(): Promise<void> {
    const picker = (window as Window & { showDirectoryPicker?: () => Promise<{ name: string }> })
      .showDirectoryPicker;
    if (!picker) {
      this.message.set(
        'このブラウザではフォルダ選択に対応していません。対応ブラウザで開いてください。',
      );
      return;
    }
    try {
      const folder = await picker.call(window);
      this.draft.folder = folder.name;
      this.message.set('フォルダを選択しました。保存機能は準備中です。');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        this.message.set('フォルダを選択できませんでした。');
      }
    }
  }
  protected async readFiles(event: Event): Promise<void> {
    const files = Array.from((event.target as HTMLInputElement).files ?? []);
    this.selectedFiles.set(files.map((file) => file.name));
    if (files.length === 1) {
      this.draft.code = await files[0].text();
      this.message.set('ファイルを読み込みました。自動生成機能は準備中です。');
    } else if (files.length > 1) {
      this.message.set('ファイルを選択しました。複数ファイルの自動解析は準備中です。');
    }
  }
  protected async readImages(event: Event, target: 'notes' | 'screen'): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    try {
      await this.addImages(files, target);
    } finally {
      input.value = '';
    }
  }
  protected async pasteNoteImage(event: ClipboardEvent): Promise<void> {
    const files = Array.from(event.clipboardData?.items ?? [])
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter((file): file is File => file !== null);
    if (!files.length) return;
    event.preventDefault();
    await this.addImages(files, 'notes');
  }
  private async addImages(files: File[], target: 'notes' | 'screen'): Promise<void> {
    if (!files.length) return;
    if (files.some((file) => !file.type.startsWith('image/') || file.size > 2 * 1024 * 1024)) {
      this.message.set('添付画像は1枚あたり2MB以下の画像を選択してください。');
      return;
    }
    try {
      const previews = await Promise.all(
        files.map(
          (file) =>
            new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(String(reader.result));
              reader.onerror = () => reject(reader.error);
              reader.readAsDataURL(file);
            }),
        ),
      );
      const current = target === 'notes' ? this.draft.noteImages : this.draft.screenImages;
      const total =
        this.draft.image.length +
        this.draft.noteImages.join('').length +
        this.draft.screenImages.join('').length +
        previews.join('').length;
      if (total > 12 * 1024 * 1024) {
        this.message.set('画像の合計サイズが大きすぎます。画像を減らしてください。');
        return;
      }
      if (target === 'notes') this.draft.noteImages = [...current, ...previews];
      else this.draft.screenImages = [...current, ...previews];
      this.message.set('');
      this.changeDetector.markForCheck();
    } catch {
      this.message.set('画像を読み込めませんでした。');
    }
  }
  protected removeImage(target: 'notes' | 'screen', index: number): void {
    if (target === 'notes')
      this.draft.noteImages = this.draft.noteImages.filter((_, i) => i !== index);
    else this.draft.screenImages = this.draft.screenImages.filter((_, i) => i !== index);
  }
  protected readCover(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      this.coverError.set('レシピ画像は1MB以下の画像を選択してください。');
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.draft.image = String(reader.result);
      this.coverError.set('');
      this.changeDetector.markForCheck();
    };
    reader.onerror = () => this.coverError.set('画像を読み込めませんでした。');
    input.value = '';
    reader.readAsDataURL(file);
  }
  protected saveDraft(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.draft));
      this.message.set('入力内容をこのブラウザに一時保存しました。');
    } catch {
      this.message.set('一時保存できませんでした。ブラウザの保存設定を確認してください。');
    }
  }
  protected restoreDraft(): void {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (!saved) {
        this.message.set('一時保存した内容がありません。');
        return;
      }
      this.draft = { ...emptyDraft(), ...JSON.parse(saved) };
      this.message.set('一時保存した入力内容を復元しました。');
    } catch {
      this.message.set('一時保存した内容を読み込めませんでした。');
    }
  }
}
