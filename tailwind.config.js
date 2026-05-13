/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0a0a0b',
          800: '#111113',
          700: '#18181b',
          600: '#1f1f23',
          500: '#27272a',
          400: '#3f3f46',
        },
        light: {
          50: '#ffffff',
          100: '#fafafa',
          200: '#f4f4f5',
          300: '#e4e4e7',
          400: '#a1a1aa',
          500: '#71717a',
          600: '#52525b',
          700: '#3f3f46',
          800: '#27272a',
          900: '#18181b',
        },
        // Neon colors for dark mode
        neon: {
          cyan: '#00f5ff',
          purple: '#bf5af2',
          green: '#30d158',
          orange: '#ff9f0a',
          pink: '#ff375f',
          blue: '#0a84ff',
        },
        // Softer accent colors for light mode (HCI friendly)
        accent: {
          primary: '#0891b2',      // Soft cyan - main brand
          secondary: '#7c3aed',    // Soft purple
          success: '#059669',      // Soft green
          warning: '#d97706',      // Soft orange
          danger: '#dc2626',       // Soft red
          info: '#2563eb',         // Soft blue
        },
        status: {
          saved: '#3b82f6',
          applied: '#f59e0b',
          interview: '#8b5cf6',
          offer: '#10b981',
          rejected: '#ef4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
