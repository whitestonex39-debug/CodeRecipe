import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [RouterLink, FormsModule],
  templateUrl: './hero.html',
  styleUrl: '../../app.scss',
})
export class HeroComponent {
  protected query = '';
  protected category = '';
  readonly filtersChange = output<{ query: string; category: string }>();
  protected updateFilters(): void {
    this.filtersChange.emit({ query: this.query, category: this.category });
  }
}
