export type PointerSignal = {
  get: () => { x: number; y: number; active: boolean };
  set: (x: number, y: number, active: boolean) => void;
};
