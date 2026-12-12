export function createModel(canvas: HTMLCanvasElement): {
  draw(angle: number, color: string): void
  dispose(): void
}
