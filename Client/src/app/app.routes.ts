import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home';
import { RecipeCreateComponent } from './pages/recipe-create/recipe-create';
import { RecipeViewComponent } from './pages/recipe-view/recipe-view';
import { LibraryComponent } from './pages/library/library';
import { SettingsComponent } from './pages/settings/settings';
import { CategoryComponent } from './pages/category/category';
export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'recipes/new', component: RecipeCreateComponent },
  { path: 'recipes/:id/edit', component: RecipeCreateComponent },
  { path: 'recipes/:id', component: RecipeViewComponent },
  { path: 'library', component: LibraryComponent },
  { path: 'categories', component: CategoryComponent },
  { path: 'settings', component: SettingsComponent },
];
