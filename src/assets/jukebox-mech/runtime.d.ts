export const TURN: {
  mount(stage: HTMLElement, data: Record<string, unknown>): {
    set(values: Record<string, unknown>): unknown;
    destroy(): void;
  };
};
