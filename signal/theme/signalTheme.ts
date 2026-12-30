// Rebuild signal.css and signal.js after a change: npx astryx theme build theme/signalTheme.ts
import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

/* India's business papers are printed on pink. By day Signal is that paper; by night it is the same ink turned inside out.
   Each pair is [day, night]. */
export const signalTheme = defineTheme({
  name: 'signal',
  extends: neutralTheme,
  tokens: {
    '--font-family-body': '"Archivo Variable", system-ui, sans-serif',
    '--font-family-heading': '"Archivo Variable", system-ui, sans-serif',
    '--color-accent': ['#5836b8', '#bca6ff'],
    '--color-on-accent': ['#ffffff', '#1a1024'],
    '--color-icon-accent': ['#5836b8', '#bca6ff'],
    '--color-text-primary': ['#1f1216', '#f8e8df'],
    '--color-text-secondary': ['#6f4b41', '#bba3a8'],
    '--color-text-accent': ['#5836b8', '#bca6ff'],
    '--color-icon-primary': ['#1f1216', '#f8e8df'],
    '--color-icon-secondary': ['#6f4b41', '#bba3a8'],
    '--color-background-body': ['#f6cfbd', '#110b16'],
    '--color-background-surface': ['#fef3ec', '#1d1424'],
    '--color-background-card': ['#fef3ec', '#1d1424'],
    '--color-background-popover': ['#fff8f4', '#261b2f'],
    '--color-background-muted': ['#fbe2d6', '#2a1e33'],
    '--color-border': ['#1f121626', '#f8e8df24'],
    '--color-border-control': ['#a07a6e', '#7d6680'],
    '--color-border-emphasized': ['#a07a6e', '#7d6680'],
    '--color-neutral': ['#1f121612', '#f8e8df1a'],
    '--radius-element': '3px',
    '--radius-container': '4px',
    '--radius-inner': '2px',
  },
});
