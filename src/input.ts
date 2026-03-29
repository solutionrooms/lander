export class InputManager {
  private held = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      this.held.add(e.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());
  }

  isHeld(code: string): boolean {
    return this.held.has(code);
  }

  clear(): void {
    this.held.clear();
  }
}
