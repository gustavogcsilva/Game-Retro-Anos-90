export type VirtualControlKey = 'left' | 'right' | 'jump';

export interface VirtualInputState {
  left: boolean;
  right: boolean;
  jump: boolean;
}

const state: VirtualInputState = {
  left: false,
  right: false,
  jump: false,
};

export function setVirtualControl(key: VirtualControlKey, pressed: boolean): void {
  state[key] = pressed;
}

export function resetVirtualInput(): void {
  state.left = false;
  state.right = false;
  state.jump = false;
}

export function getVirtualInput(): Readonly<VirtualInputState> {
  return state;
}
