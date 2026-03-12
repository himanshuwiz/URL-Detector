/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        safe: {
          DEFAULT: '#10b981',
          light: '#d1fae5',
          dark: '#059669',
        },
        suspicious: {
          DEFAULT: '#f59e0b',
          light: '#fef3c7',
          dark: '#d97706',
        },
        malicious: {
          DEFAULT: '#ef4444',
          light: '#fee2e2',
          dark: '#dc2626',
        },
        background: {
          DEFAULT: '#fafafa',
          dark: '#0B0F19',
        },
        surface: {
          DEFAULT: '#ffffff',
          dark: '#1A1F2E',
        },
        border: {
          DEFAULT: '#e5e5e5',
          dark: '#2D3748',
        },
        text: {
          main: '#171717',
          muted: '#525252',
          darkmain: '#f3f4f6',
          darkmuted: '#9ca3af',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

