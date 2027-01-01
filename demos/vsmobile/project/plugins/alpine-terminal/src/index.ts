import { registerPlugin } from '@capacitor/core';

import type { AlpineTerminalPlugin } from './definitions';

const AlpineTerminal = registerPlugin<AlpineTerminalPlugin>('AlpineTerminal', {
  web: () => import('./web').then(m => new m.AlpineTerminalWeb()),
});

export * from './definitions';
export { AlpineTerminal };