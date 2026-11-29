import { Injectable } from '@angular/core';
export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
}
export interface Repository {
  id: string;
  name: string;
  localPath: string;
  remoteUrl: string | null;
}
export interface RecipeRecord {
  id: string;
  data: { title: string; folder: string; categories: string[]; [key: string]: any };
}
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly root = 'http://localhost:5053/api';
  async request<T>(path: string, options?: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(this.root + path, options);
    } catch {
      throw new Error(
        'APIに接続できません。Apiフォルダで dotnet run --launch-profile http を実行してください。',
      );
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'APIに接続できません。SQL ServerとAPIを確認してください。');
    }
    return response.status === 204 ? (undefined as T) : response.json();
  }
  json(method: string, value: unknown): RequestInit {
    return { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value) };
  }
}
