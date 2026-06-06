// Resume templates configuration

export const TEMPLATES = {
  modern: {
    id: 'modern',
    name: 'Modern',
    description: 'Clean two-column layout with accent colors',
    layout: 'two-column',
    preview: '/templates/modern.png',
    sections: {
      left: ['personalInfo', 'skills', 'certifications', 'languages'],
      right: ['summary', 'experience', 'education', 'projects'],
    },
    styles: {
      headerStyle: 'accent-bg',
      bulletStyle: 'dot',
      sectionDivider: 'line',
      nameSize: 'xl',
      spacing: 'comfortable',
    },
  },
  classic: {
    id: 'classic',
    name: 'Classic',
    description: 'Traditional single-column professional format',
    layout: 'one-column',
    preview: '/templates/classic.png',
    sections: {
      main: ['personalInfo', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications'],
    },
    styles: {
      headerStyle: 'centered',
      bulletStyle: 'dot',
      sectionDivider: 'double-line',
      nameSize: 'xxl',
      spacing: 'normal',
    },
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean and simple with plenty of whitespace',
    layout: 'one-column',
    preview: '/templates/minimal.png',
    sections: {
      main: ['personalInfo', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications'],
    },
    styles: {
      headerStyle: 'left-aligned',
      bulletStyle: 'dash',
      sectionDivider: 'none',
      nameSize: 'lg',
      spacing: 'spacious',
    },
  },
  ats: {
    id: 'ats',
    name: 'ATS-Friendly',
    description: 'Optimized for Applicant Tracking Systems',
    layout: 'one-column',
    preview: '/templates/ats.png',
    sections: {
      main: ['personalInfo', 'summary', 'experience', 'education', 'skills', 'certifications', 'projects'],
    },
    styles: {
      headerStyle: 'simple',
      bulletStyle: 'dot',
      sectionDivider: 'line',
      nameSize: 'xl',
      spacing: 'normal',
    },
  },
}

export const COLOR_THEMES = {
  blue: {
    id: 'blue',
    name: 'Professional Blue',
    primary: '#0ea5e9',
    secondary: '#0284c7',
    accent: '#e0f2fe',
    text: '#0f172a',
    textLight: '#64748b',
    headerBg: '#0ea5e9',
    headerText: '#ffffff',
  },
  green: {
    id: 'green',
    name: 'Fresh Green',
    primary: '#22c55e',
    secondary: '#16a34a',
    accent: '#dcfce7',
    text: '#0f172a',
    textLight: '#64748b',
    headerBg: '#22c55e',
    headerText: '#ffffff',
  },
  purple: {
    id: 'purple',
    name: 'Creative Purple',
    primary: '#a855f7',
    secondary: '#9333ea',
    accent: '#f3e8ff',
    text: '#0f172a',
    textLight: '#64748b',
    headerBg: '#a855f7',
    headerText: '#ffffff',
  },
  orange: {
    id: 'orange',
    name: 'Vibrant Orange',
    primary: '#f97316',
    secondary: '#ea580c',
    accent: '#fff7ed',
    text: '#0f172a',
    textLight: '#64748b',
    headerBg: '#f97316',
    headerText: '#ffffff',
  },
  slate: {
    id: 'slate',
    name: 'Classic Slate',
    primary: '#64748b',
    secondary: '#475569',
    accent: '#f1f5f9',
    text: '#0f172a',
    textLight: '#64748b',
    headerBg: '#334155',
    headerText: '#ffffff',
  },
}

export const FONT_FAMILIES = {
  inter: {
    id: 'inter',
    name: 'Inter',
    family: 'Inter, system-ui, sans-serif',
    category: 'sans-serif',
    weights: [400, 500, 600, 700],
  },
  georgia: {
    id: 'georgia',
    name: 'Georgia',
    family: 'Georgia, "Times New Roman", serif',
    category: 'serif',
    weights: [400, 700],
  },
  roboto: {
    id: 'roboto',
    name: 'Roboto',
    family: 'Roboto, "Helvetica Neue", Arial, sans-serif',
    category: 'sans-serif',
    weights: [400, 500, 700],
  },
}

// Section labels and icons
export const SECTION_CONFIG = {
  personalInfo: {
    id: 'personalInfo',
    label: 'Personal Information',
    icon: 'user',
    required: true,
  },
  summary: {
    id: 'summary',
    label: 'Professional Summary',
    icon: 'file-text',
    required: false,
  },
  experience: {
    id: 'experience',
    label: 'Work Experience',
    icon: 'briefcase',
    required: true,
  },
  education: {
    id: 'education',
    label: 'Education',
    icon: 'graduation-cap',
    required: true,
  },
  skills: {
    id: 'skills',
    label: 'Skills',
    icon: 'zap',
    required: true,
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    icon: 'folder',
    required: false,
  },
  certifications: {
    id: 'certifications',
    label: 'Certifications',
    icon: 'award',
    required: false,
  },
}

// Default section order
export const DEFAULT_SECTION_ORDER = [
  'personalInfo',
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
]

// Helper to get template by id
export const getTemplate = (templateId) => {
  return TEMPLATES[templateId] || TEMPLATES.modern
}

// Helper to get color theme by id
export const getColorTheme = (themeId) => {
  return COLOR_THEMES[themeId] || COLOR_THEMES.blue
}

// Helper to get font family by id
export const getFontFamily = (fontId) => {
  return FONT_FAMILIES[fontId] || FONT_FAMILIES.inter
}

// PDF-specific font mappings (for @react-pdf/renderer)
export const PDF_FONTS = {
  inter: {
    family: 'Helvetica',
    bold: 'Helvetica-Bold',
  },
  georgia: {
    family: 'Times-Roman',
    bold: 'Times-Bold',
  },
  roboto: {
    family: 'Helvetica',
    bold: 'Helvetica-Bold',
  },
}

// DOCX-specific font mappings
export const DOCX_FONTS = {
  inter: 'Calibri',
  georgia: 'Times New Roman',
  roboto: 'Arial',
}

export default {
  TEMPLATES,
  COLOR_THEMES,
  FONT_FAMILIES,
  SECTION_CONFIG,
  DEFAULT_SECTION_ORDER,
  getTemplate,
  getColorTheme,
  getFontFamily,
  PDF_FONTS,
  DOCX_FONTS,
}
