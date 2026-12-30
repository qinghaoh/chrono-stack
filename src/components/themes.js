/**
 * How the bars look. The colors of the text are used in turn, like those of the bars. Without
 * an `outline`, bars have none.
 * @typedef {{ colors: string[], textColors: string[], outline?: string }} Theme
 */

// Old map pigments, light and dark in turn, ordered so that neighbors stay easy to tell
// apart, including for color-blind readers
const ATLAS_THEME = {
  colors: [
    '#d09a34', // ochre
    '#a03c28', // brick
    '#40b096', // verdigris
    '#7d3669', // plum
    '#a0a63f', // olive
    '#33609f', // slate blue
    '#d98656', // sienna
    '#484a97', // indigo
  ],
  textColors: ['#1a120b', '#fbf6e9'], // ink on the light pigments, ivory on the dark ones
  outline: '#4a3a28',
};

const COLORFUL_THEME = {
  colors: [
    '#3b82f6', // blue
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#ec4899', // pink
    '#06b6d4', // cyan
    '#f97316', // orange
    '#84cc16', // lime
    '#6366f1', // indigo
  ],
  textColors: ['#fff'],
};

const CLASSIC_THEME = {
  colors: [
    '#dbeafe', // light blue
    '#fee2e2', // light red
    '#d1fae5', // light green
    '#fef3c7', // light amber
    '#ede9fe', // light purple
    '#fce7f3', // light pink
    '#cffafe', // light cyan
    '#fed7aa', // light orange
    '#ecfccb', // light lime
    '#e0e7ff', // light indigo
  ],
  textColors: ['#1f2937'],
  outline: '#9ca3af',
};

/** @satisfies {Record<string, Theme>} */
export const THEMES = { atlas: ATLAS_THEME, colorful: COLORFUL_THEME, classic: CLASSIC_THEME };
