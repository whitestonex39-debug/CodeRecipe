import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

export interface FlowStep {
  id: string;
  type: 'process' | 'input' | 'condition';
  label: string;
  recipeUrl: string;
  branchOf?: string;
}
@Component({
  selector: 'app-flow-editor',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './flow-editor.html',
  styleUrl: './flow-editor.scss',
})
export class FlowEditorComponent {
  readonly steps = input.required<FlowStep[]>();
  readonly readOnly = input(false);
  readonly stepsChange = output<FlowStep[]>();
  protected readonly selectedId = signal<string | null>(null);
  protected direction: 'above' | 'below' | 'right' = 'below';
  protected readonly selectedStep = computed(() =>
    this.steps().find((step) => step.id === this.selectedId()),
  );
  protected readonly layout = computed(() => {
    const nodes: { step: FlowStep; x: number; y: number }[] = [];
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    let maxCol = 0;
    const place = (items: FlowStep[], col: number, row: number): number => {
      let previousY: number | undefined;
      for (const step of items) {
        const x = 100 + col * 250;
        const y = 185 + row * 150;
        maxCol = Math.max(maxCol, col);
        nodes.push({ step, x, y });
        if (previousY !== undefined) lines.push({ x1: x, y1: previousY + 40, x2: x, y2: y - 40 });
        previousY = y;
        const children = this.branchSteps(step.id);
        if (step.type === 'condition' && children.length) {
          lines.push({ x1: x + 80, y1: y, x2: x + 170, y2: y });
          row = Math.max(row + 1, place(children, col + 1, row));
        } else row++;
      }
      return row;
    };
    const endRow = place(this.mainSteps(), 0, 0);
    const endY = 185 + endRow * 150;
    const main = nodes.filter((node) => !node.step.branchOf);
    lines.push({ x1: 100, y1: 55, x2: 100, y2: main.length ? main[0].y - 40 : endY - 22 });
    if (main.length)
      lines.push({ x1: 100, y1: main[main.length - 1].y + 40, x2: 100, y2: endY - 22 });
    return { nodes, lines, width: Math.max(250, 200 + maxCol * 250), height: endY + 55, endY };
  });
  protected mainSteps(): FlowStep[] {
    return this.steps().filter((step) => !step.branchOf);
  }
  protected branchStep(id: string): FlowStep | undefined {
    return this.steps().find((step) => step.branchOf === id);
  }
  protected branchSteps(id: string): FlowStep[] {
    return this.steps().filter((step) => step.branchOf === id);
  }
  protected branchIndex(step: FlowStep): number {
    return this.branchSteps(step.branchOf!).findIndex((item) => item.id === step.id);
  }
  protected mainIndex(id: string): number {
    return this.mainSteps().findIndex((step) => step.id === id);
  }
  protected addStep(direction: 'above' | 'below' | 'right' = 'below'): void {
    const selected = this.steps().find((item) => item.id === this.selectedId());
    if (direction === 'right' && (!selected || selected.type !== 'condition')) return;
    const branchOf = direction === 'right' ? selected?.id : selected?.branchOf;
    const step: FlowStep = {
      id: crypto.randomUUID(),
      type: 'process',
      label: '新しい処理',
      recipeUrl: '',
      ...(branchOf ? { branchOf } : {}),
    };
    const updated = [...this.steps()];
    if (direction === 'right' && selected) {
      const branch = this.branchSteps(selected.id);
      const last = branch[branch.length - 1];
      updated.splice(
        last ? updated.findIndex((item) => item.id === last.id) + 1 : updated.length,
        0,
        step,
      );
    } else if (selected) {
      updated.splice(
        updated.findIndex((item) => item.id === selected.id) + (direction === 'above' ? 0 : 1),
        0,
        step,
      );
    } else {
      updated.push(step);
    }
    this.stepsChange.emit(updated);
    this.selectedId.set(step.id);
  }
  protected updateStep(id: string, change: Partial<FlowStep>): void {
    this.stepsChange.emit(
      this.steps().map((step) => (step.id === id ? { ...step, ...change } : step)),
    );
  }
  protected removeStep(id: string): void {
    const removed = new Set([id]);
    let previousSize: number;
    do {
      previousSize = removed.size;
      for (const step of this.steps()) {
        if (step.branchOf && removed.has(step.branchOf)) removed.add(step.id);
      }
    } while (removed.size !== previousSize);
    this.stepsChange.emit(this.steps().filter((step) => !removed.has(step.id)));
    this.selectedId.set(null);
  }
  protected moveStep(index: number, offset: number): void {
    const ordered = this.mainSteps();
    const target = index + offset;
    if (target < 0 || target >= ordered.length) return;
    const reordered = [...this.steps()];
    const from = reordered.findIndex((step) => step.id === ordered[index].id);
    const to = reordered.findIndex((step) => step.id === ordered[target].id);
    [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
    this.stepsChange.emit(reordered);
  }
  protected moveBranch(step: FlowStep, offset: number): void {
    const ordered = this.branchSteps(step.branchOf!);
    const index = ordered.findIndex((item) => item.id === step.id);
    const target = index + offset;
    if (target < 0 || target >= ordered.length) return;
    const reordered = [...this.steps()];
    const from = reordered.findIndex((item) => item.id === step.id);
    const to = reordered.findIndex((item) => item.id === ordered[target].id);
    [reordered[from], reordered[to]] = [reordered[to], reordered[from]];
    this.stepsChange.emit(reordered);
  }
}
