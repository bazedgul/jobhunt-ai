// Comprehensive skills database for autocomplete

export const SKILLS_DATABASE = {
  // Programming Languages
  languages: [
    'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'C', 'Go', 'Rust',
    'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'R', 'MATLAB', 'Perl', 'Haskell',
    'Clojure', 'Elixir', 'Erlang', 'Lua', 'Dart', 'Julia', 'F#', 'Objective-C',
    'Assembly', 'COBOL', 'Fortran', 'Groovy', 'VBA', 'Shell', 'Bash', 'PowerShell',
  ],

  // Frontend
  frontend: [
    'React', 'React.js', 'Vue.js', 'Vue', 'Angular', 'Next.js', 'Nuxt.js', 'Svelte',
    'SvelteKit', 'Gatsby', 'Redux', 'MobX', 'Zustand', 'Recoil', 'Vuex', 'Pinia',
    'HTML5', 'CSS3', 'SASS', 'SCSS', 'Less', 'Tailwind CSS', 'Bootstrap', 'Material UI',
    'Chakra UI', 'Ant Design', 'Styled Components', 'Emotion', 'CSS Modules',
    'jQuery', 'Webpack', 'Vite', 'Parcel', 'Rollup', 'esbuild', 'Babel',
    'Storybook', 'Figma', 'Adobe XD', 'Sketch', 'Framer Motion', 'GSAP',
    'Three.js', 'D3.js', 'Chart.js', 'Highcharts', 'WebGL', 'Canvas',
  ],

  // Backend
  backend: [
    'Node.js', 'Express.js', 'Express', 'NestJS', 'Fastify', 'Koa', 'Hapi',
    'Django', 'Flask', 'FastAPI', 'Tornado', 'Pyramid',
    'Spring Boot', 'Spring', 'Spring MVC', 'Hibernate', 'JPA',
    'Ruby on Rails', 'Rails', 'Sinatra',
    'ASP.NET', '.NET Core', '.NET', 'Entity Framework',
    'Laravel', 'Symfony', 'CodeIgniter',
    'Gin', 'Echo', 'Fiber', 'Buffalo',
    'Phoenix', 'Actix', 'Rocket',
    'GraphQL', 'REST API', 'RESTful API', 'gRPC', 'WebSocket', 'Socket.io',
    'Microservices', 'Serverless', 'Lambda', 'API Gateway',
  ],

  // Databases
  databases: [
    'PostgreSQL', 'MySQL', 'MariaDB', 'SQL Server', 'Oracle', 'SQLite',
    'MongoDB', 'Redis', 'Elasticsearch', 'Cassandra', 'DynamoDB',
    'Firebase', 'Firestore', 'Supabase', 'PlanetScale', 'CockroachDB',
    'Neo4j', 'ArangoDB', 'InfluxDB', 'TimescaleDB', 'ClickHouse',
    'Prisma', 'Sequelize', 'TypeORM', 'Mongoose', 'Knex.js',
    'SQL', 'NoSQL', 'Database Design', 'Data Modeling', 'ETL',
  ],

  // Cloud & DevOps
  cloudDevops: [
    'AWS', 'Amazon Web Services', 'Azure', 'Google Cloud', 'GCP', 'Heroku',
    'Vercel', 'Netlify', 'DigitalOcean', 'Linode', 'Cloudflare',
    'Docker', 'Kubernetes', 'K8s', 'OpenShift', 'Rancher', 'Helm',
    'Terraform', 'Ansible', 'Puppet', 'Chef', 'Vagrant',
    'Jenkins', 'GitHub Actions', 'GitLab CI', 'CircleCI', 'Travis CI',
    'ArgoCD', 'Spinnaker', 'Tekton',
    'Nginx', 'Apache', 'HAProxy', 'Traefik', 'Caddy',
    'Prometheus', 'Grafana', 'Datadog', 'New Relic', 'Splunk', 'ELK Stack',
    'Linux', 'Ubuntu', 'CentOS', 'Red Hat', 'Debian', 'Alpine',
    'CI/CD', 'DevOps', 'SRE', 'Infrastructure as Code', 'IaC',
  ],

  // Data & AI/ML
  dataAI: [
    'Machine Learning', 'Deep Learning', 'Neural Networks', 'NLP',
    'Computer Vision', 'TensorFlow', 'PyTorch', 'Keras', 'scikit-learn',
    'Pandas', 'NumPy', 'SciPy', 'Matplotlib', 'Seaborn', 'Plotly',
    'Jupyter', 'Jupyter Notebook', 'Google Colab',
    'Apache Spark', 'Hadoop', 'Kafka', 'Airflow', 'dbt',
    'Tableau', 'Power BI', 'Looker', 'Metabase', 'Superset',
    'Data Analysis', 'Data Visualization', 'Statistical Analysis',
    'A/B Testing', 'Hypothesis Testing', 'Regression Analysis',
    'OpenAI API', 'GPT', 'LangChain', 'Hugging Face', 'BERT',
    'RAG', 'Vector Databases', 'Pinecone', 'Weaviate', 'Chroma',
  ],

  // Mobile
  mobile: [
    'React Native', 'Flutter', 'Dart', 'iOS', 'Android',
    'Swift', 'SwiftUI', 'UIKit', 'Kotlin', 'Jetpack Compose',
    'Xcode', 'Android Studio', 'Expo', 'Capacitor', 'Cordova',
    'Mobile App Development', 'Cross-platform Development',
    'App Store Optimization', 'Push Notifications', 'In-App Purchases',
  ],

  // Testing
  testing: [
    'Jest', 'Mocha', 'Chai', 'Jasmine', 'Cypress', 'Playwright',
    'Selenium', 'Puppeteer', 'Testing Library', 'React Testing Library',
    'Enzyme', 'Vitest', 'AVA', 'Karma',
    'PyTest', 'unittest', 'JUnit', 'TestNG', 'RSpec', 'PHPUnit',
    'Unit Testing', 'Integration Testing', 'E2E Testing', 'TDD', 'BDD',
    'Load Testing', 'Performance Testing', 'Security Testing',
    'Postman', 'Insomnia', 'API Testing',
  ],

  // Tools & Platforms
  tools: [
    'Git', 'GitHub', 'GitLab', 'Bitbucket', 'SVN',
    'VS Code', 'Visual Studio', 'IntelliJ IDEA', 'WebStorm', 'PyCharm',
    'Vim', 'Neovim', 'Emacs', 'Sublime Text', 'Atom',
    'Jira', 'Confluence', 'Trello', 'Asana', 'Monday.com', 'Linear',
    'Slack', 'Microsoft Teams', 'Discord', 'Zoom',
    'Notion', 'Obsidian', 'Roam Research',
    'Figma', 'Adobe Creative Suite', 'Photoshop', 'Illustrator',
    'npm', 'yarn', 'pnpm', 'pip', 'Maven', 'Gradle',
  ],

  // Security
  security: [
    'Cybersecurity', 'Information Security', 'Network Security',
    'Penetration Testing', 'Vulnerability Assessment', 'Security Auditing',
    'OWASP', 'OAuth', 'OAuth 2.0', 'JWT', 'SAML', 'OpenID Connect',
    'SSL/TLS', 'HTTPS', 'Encryption', 'Cryptography',
    'Firewalls', 'VPN', 'IDS/IPS', 'SIEM',
    'SOC 2', 'GDPR', 'HIPAA', 'PCI DSS', 'ISO 27001',
  ],

  // Soft Skills
  softSkills: [
    'Leadership', 'Team Leadership', 'People Management',
    'Communication', 'Written Communication', 'Verbal Communication',
    'Problem Solving', 'Critical Thinking', 'Analytical Thinking',
    'Time Management', 'Project Management', 'Task Prioritization',
    'Collaboration', 'Teamwork', 'Cross-functional Collaboration',
    'Mentoring', 'Coaching', 'Training',
    'Presentation Skills', 'Public Speaking', 'Storytelling',
    'Negotiation', 'Conflict Resolution', 'Stakeholder Management',
    'Adaptability', 'Flexibility', 'Learning Agility',
    'Creativity', 'Innovation', 'Design Thinking',
    'Attention to Detail', 'Quality Focus', 'Continuous Improvement',
    'Customer Focus', 'Client Relations', 'User Empathy',
    'Strategic Thinking', 'Business Acumen', 'Decision Making',
    'Emotional Intelligence', 'Empathy', 'Active Listening',
  ],

  // Languages (spoken)
  spokenLanguages: [
    'English', 'Spanish', 'French', 'German', 'Italian', 'Portuguese',
    'Chinese', 'Mandarin', 'Cantonese', 'Japanese', 'Korean',
    'Arabic', 'Hindi', 'Urdu', 'Bengali', 'Punjabi',
    'Russian', 'Polish', 'Dutch', 'Swedish', 'Norwegian', 'Danish',
    'Turkish', 'Vietnamese', 'Thai', 'Indonesian', 'Malay',
    'Hebrew', 'Greek', 'Czech', 'Hungarian', 'Romanian',
  ],

  // Project Management & Methodologies
  methodologies: [
    'Agile', 'Scrum', 'Kanban', 'Lean', 'SAFe', 'XP',
    'Waterfall', 'Prince2', 'PMP', 'Six Sigma',
    'SDLC', 'ITIL', 'DevSecOps', 'GitOps',
    'OKRs', 'KPIs', 'Sprint Planning', 'Retrospectives',
    'Requirements Gathering', 'Technical Documentation',
    'System Design', 'Architecture Design', 'API Design',
  ],
}

// Flatten all skills into a single searchable array
export const ALL_SKILLS = Object.values(SKILLS_DATABASE).flat()

// Get unique skills (remove duplicates)
export const UNIQUE_SKILLS = [...new Set(ALL_SKILLS)]

// Search skills with fuzzy matching
export const searchSkills = (query, limit = 10) => {
  if (!query || query.length < 2) return []

  const lowerQuery = query.toLowerCase()

  // Exact match first, then starts with, then contains
  const exactMatches = []
  const startsWithMatches = []
  const containsMatches = []

  UNIQUE_SKILLS.forEach(skill => {
    const lowerSkill = skill.toLowerCase()
    if (lowerSkill === lowerQuery) {
      exactMatches.push(skill)
    } else if (lowerSkill.startsWith(lowerQuery)) {
      startsWithMatches.push(skill)
    } else if (lowerSkill.includes(lowerQuery)) {
      containsMatches.push(skill)
    }
  })

  return [...exactMatches, ...startsWithMatches, ...containsMatches].slice(0, limit)
}

// Get skills by category
export const getSkillsByCategory = (category) => {
  return SKILLS_DATABASE[category] || []
}

// Get skill category
export const getSkillCategory = (skill) => {
  const lowerSkill = skill.toLowerCase()
  for (const [category, skills] of Object.entries(SKILLS_DATABASE)) {
    if (skills.some(s => s.toLowerCase() === lowerSkill)) {
      return category
    }
  }
  return 'other'
}

// Suggest related skills
export const getSuggestedSkills = (currentSkills, limit = 5) => {
  if (!currentSkills || currentSkills.length === 0) {
    // Return popular skills
    return ['JavaScript', 'Python', 'React', 'Node.js', 'SQL'].slice(0, limit)
  }

  // Find categories of current skills
  const categories = new Set()
  currentSkills.forEach(skill => {
    const category = getSkillCategory(skill)
    if (category !== 'other') {
      categories.add(category)
    }
  })

  // Get skills from same categories that aren't already added
  const currentLower = new Set(currentSkills.map(s => s.toLowerCase()))
  const suggestions = []

  categories.forEach(category => {
    const categorySkills = SKILLS_DATABASE[category] || []
    categorySkills.forEach(skill => {
      if (!currentLower.has(skill.toLowerCase()) && suggestions.length < limit * 2) {
        suggestions.push(skill)
      }
    })
  })

  // Shuffle and return limited
  return suggestions.sort(() => Math.random() - 0.5).slice(0, limit)
}

export default {
  SKILLS_DATABASE,
  ALL_SKILLS,
  UNIQUE_SKILLS,
  searchSkills,
  getSkillsByCategory,
  getSkillCategory,
  getSuggestedSkills,
}
