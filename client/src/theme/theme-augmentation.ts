import type {} from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    custom: {
      primarySoft: string;
      primarySoftHover: string;
      surfaceSecondary: string;
      todoCard: string;
      todoCardBorder: string;
      borderStrong: string;
      fieldBorder: string;
      textMuted: string;
      sectionHeader: string;
      sprintSelected: string;
      sprintMuted: string;
      focus: string;
      focusRing: string;
      overdue: string;
      /** Gradient for the AI sparkle icon; AI buttons stay neutral otherwise. */
      aiGradientFrom: string;
      aiGradientTo: string;
      typeTaskBg: string;
      typeTaskText: string;
      typeBugBg: string;
      typeBugText: string;
      typeStoryBg: string;
      typeStoryText: string;
      priorityUrgentBg: string;
      priorityUrgentText: string;
      priorityHighBg: string;
      priorityHighText: string;
      priorityMediumBg: string;
      priorityMediumText: string;
      priorityLowBg: string;
      priorityLowText: string;
    };
  }

  interface PaletteOptions {
    custom?: Palette['custom'];
  }
}

export {};
