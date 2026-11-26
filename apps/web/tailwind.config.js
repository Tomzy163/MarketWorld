const token = (name) => `var(--${name})`;

export default {
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        background: token('bg'),
        surface: token('surface'),
        'surface-muted': token('surface-2'),
        border: token('border'),
        foreground: token('text'),
        muted: token('text-muted'),
        accent: token('accent'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
      },
      spacing: {
        0.5: token('space-0-5'),
        1: token('space-1'),
        1.5: token('space-1-5'),
        2: token('space-2'),
        2.5: token('space-2-5'),
        3: token('space-3'),
        3.5: token('space-3-5'),
        4: token('space-4'),
        4.5: token('space-4-5'),
        5: token('space-5'),
        6: token('space-6'),
        7: token('space-7'),
        8: token('space-8'),
        9: token('space-9'),
        10: token('space-10'),
        12: token('space-12'),
      },
      borderRadius: {
        sm: token('radius-sm'),
        md: token('radius-md'),
        lg: token('radius-lg'),
        xl: token('radius-xl'),
      },
      fontFamily: {
        sans: token('font-sans'),
      },
      fontSize: {
        xs: token('font-size-xs'),
        sm: token('font-size-sm'),
        base: token('font-size-base'),
        lg: token('font-size-lg'),
        xl: token('font-size-xl'),
        '2xl': token('font-size-2xl'),
      },
      boxShadow: {
        soft: token('shadow-soft'),
      },
    },
  },
};
