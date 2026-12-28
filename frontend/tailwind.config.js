const warmNeutrals = {
  50: '#fbf8f2',
  100: '#f4ecdf',
  200: '#e8d9c3',
  300: '#d8c1a1',
  400: '#a99a86',
  500: '#7d746a',
  600: '#5f5b56',
  700: '#45423e',
  800: '#2e2c2a',
  900: '#171717',
  950: '#0d0d0d'
};

const amber = {
  50: '#fff8ef',
  100: '#ffedd5',
  200: '#f6c48b',
  300: '#f0b071',
  400: '#d98a43',
  500: '#c87832',
  600: '#b4651e',
  700: '#8f4e16',
  800: '#703d11',
  900: '#4f2b0c',
  950: '#2f1907'
};

const graphite = {
  50: '#faf8f5',
  100: '#f4ecdf',
  200: '#e8d9c3',
  300: '#d8c1a1',
  400: '#8f8880',
  500: '#5f5b56',
  600: '#45423e',
  700: '#2e2c2a',
  800: '#22201e',
  900: '#171717',
  950: '#0d0d0d'
};

module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: amber,
        accent: amber,
        ink: graphite,
        graphite,
        slate: warmNeutrals,
        gray: warmNeutrals,
        canvas: '#f7f4ed',
        sand: {
          50: '#fbf8f2',
          100: '#f4ecdf',
          200: '#e8d9c3',
          300: '#d8c1a1'
        }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif']
      },
      boxShadow: {
        card: '0 16px 40px rgba(23, 23, 23, 0.08)',
        float: '0 18px 45px rgba(180, 101, 30, 0.16)',
        store: '0 24px 60px rgba(23, 23, 23, 0.12)',
        glow: '0 18px 45px rgba(180, 101, 30, 0.2)'
      },
      borderRadius: {
        card: '1.5rem'
      }
    }
  },
  plugins: []
};
