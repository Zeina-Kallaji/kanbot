import { createContext } from 'react';
import type { PaletteMode } from '@mui/material/styles';

export interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
  setMode: (mode: PaletteMode) => void;
  /** True until the user picks light or dark, and again after followSystem(). */
  followsSystem: boolean;
  /** Forgets the choice and follows the device setting. */
  followSystem: () => void;
}

export const ThemeModeContext = createContext<ThemeModeContextValue | null>(
  null,
);
