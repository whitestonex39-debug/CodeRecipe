import { Component, signal } from '@angular/core';
import { HeroComponent } from '../../components/hero/hero';
import { RecipeListComponent } from '../../components/recipe-list/recipe-list';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [HeroComponent, RecipeListComponent],
  template: `<app-hero (filtersChange)="filters.set($event)" /><app-recipe-list
      [query]="filters().query"
      [category]="filters().category"
    />`,
})
export class HomeComponent {
  protected readonly filters = signal({ query: '', category: '' });
}
