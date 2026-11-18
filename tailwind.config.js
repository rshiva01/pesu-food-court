const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      backgroundImage: {
        'login-page-background': "url('/images/loginBgImage.png')",
      },
      screens: {
        // Narrow-phone / phone-only tiers (Tailwind can't do arbitrary
        // min-[]/max-[] variants when screens contain objects).
        narrow: { max: '419px' },
        phone: { max: '599px' },
        // Existing breakpoints kept as-is so current screens don't shift.
        sm: { max: '930px' },
        // iPad / large phone landscape tier.
        tab: { min: '600px', max: '930px' },
        // 600px and up (iPad + desktop)
        tabup: '600px',
        md: '931px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
      fontFamily: {
        poppins: ['var(--font-poppins)', 'Poppins', 'sans-serif'],
      },
      fontSize: {
        // 1.25 scale from 16px base
        caption: ['0.75rem', { lineHeight: '1rem' }],
        meta: ['0.875rem', { lineHeight: '1.25rem' }],
        body: ['1rem', { lineHeight: '1.5rem' }],
        h3: ['1.25rem', { lineHeight: '1.75rem' }],
        h2: ['1.5625rem', { lineHeight: '2rem', letterSpacing: '-0.01em' }],
        h1: ['1.9375rem', { lineHeight: '2.375rem', letterSpacing: '-0.015em' }],
        token: [
          'clamp(3rem, 14vw, 4.75rem)',
          { lineHeight: '1', letterSpacing: '-0.02em' },
        ],
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '.45' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-6px)' },
          '40%, 80%': { transform: 'translateX(6px)' },
        },
      },
      animation: {
        rise: 'rise 240ms cubic-bezier(0.23, 1, 0.32, 1) both',
        shake: 'shake 320ms ease-in-out',
        'pulse-soft': 'pulseSoft 1.6s ease-in-out infinite',
      },
    },
    // Names are roles, kept from the original palette so no component changes
    // when the palette does. Values live as RGB channels in globals.css.
    //   purple = page bg · burgundy = card/surface · dark-pink = primary action
    //   pink = accent / secondary text / borders · white = body text
    //   pure-white = strongest text · ready / danger = status
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      black: '#000000',
      purple: v('purple'),
      white: v('white'),
      pink: v('pink'),
      'dark-pink': v('dark-pink'),
      'pure-white': v('pure-white'),
      burgundy: v('burgundy'),
      'burgundy-hover': v('burgundy-hover'),
      ready: v('ready'),
      danger: v('danger'),
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
