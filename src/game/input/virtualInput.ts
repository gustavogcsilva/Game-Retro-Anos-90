export type VirtualControlKey = 'left' | 'right' | 'down' | 'up' | 'jump' | 'power';

export interface VirtualInputState {
  left: boolean;
  right: boolean;
  down: boolean;
  up: boolean;
  jump: boolean;
  power: boolean;
}

const state: VirtualInputState = {
  left: false,
  right: false,
  down: false,
  up: false,
  jump: false,
  power: false,
};

export function setVirtualControl(key: VirtualControlKey, pressed: boolean): void {
  state[key] = pressed;
}

export function resetVirtualInput(): void {
  state.left = false;
  state.right = false;
  state.down = false;
  state.up = false;
  state.jump = false;
  state.power = false;
}

export function getVirtualInput(): Readonly<VirtualInputState> {
  return state;
}
