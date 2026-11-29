import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { ApiService } from '../../api';
import { RecipeCreateComponent } from './recipe-create';

describe('Recipe images', () => {
  it('previews a selected cover and removes it', async () => {
    await TestBed.configureTestingModule({
      imports: [RecipeCreateComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { request: async () => [] } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(RecipeCreateComponent);
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['example'], 'cover.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(
        (fixture.nativeElement.querySelector('.cover-preview') as HTMLImageElement).getAttribute(
          'src',
        ),
      ).toMatch(/^data:image\/png;base64,/);
    });
    const remove = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('画像を削除'));
    expect(remove).toBeTruthy();
    remove!.click();
    fixture.detectChanges();
    expect(
      (fixture.nativeElement.querySelector('.cover-preview') as HTMLImageElement).getAttribute(
        'src',
      ),
    ).toContain('images/categories/');
  });
  it('includes attached images when saving and preserves them in a draft', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 201 }));
    try {
      await TestBed.configureTestingModule({
        imports: [RecipeCreateComponent],
        providers: [
          provideRouter([]),
          { provide: ApiService, useValue: { request: async () => [] } },
        ],
      }).compileComponents();
      const fixture = TestBed.createComponent(RecipeCreateComponent);
      fixture.detectChanges();
      const component = fixture.componentInstance as any;
      component.draft.title = '画像付きレシピ';
      const file = new File(['example'], 'screen.png', { type: 'image/png' });
      await component.readImages(
        { target: { files: [file], value: '' } } as unknown as Event,
        'screen',
      );
      component.saveDraft();
      component.draft.screenImages = [];
      component.restoreDraft();
      expect(component.draft.screenImages).toHaveLength(1);
      await component.saveRecipe();
      const payload = JSON.parse(fetchMock.mock.calls[0][1]!.body as string);
      expect(payload.screenImages[0]).toMatch(/^data:image\/png;base64,/);
    } finally {
      localStorage.removeItem('code-recipe-create-draft');
      fetchMock.mockRestore();
    }
  });
});
