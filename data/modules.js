import { MODULE_P3_1 } from './p3_1.js';

export const MODULES = [
  MODULE_P3_1
];

export function getModuleById(id) {
  return MODULES.find((m) => m.id === id) || MODULES[0];
}
