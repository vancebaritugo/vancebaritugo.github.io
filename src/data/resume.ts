/**
 * Single source of truth for every piece of resume content on this site.
 *
 * The homepage sections, the /resume print route, the generated PDF and the
 * JSON-LD structured data all read from this file — so they can never drift
 * out of sync. Editing this file is the only thing needed to update the site.
 */
import type { IconName } from '../lib/icons';

export type Link = {
  label: string;
  href: string;
  /** Shown instead of the raw URL in the PDF and on hover. */
  handle?: string;
  icon?: IconName;
};

export type Experience = {
  company: string;
  role: string;
  /** ISO-ish `YYYY-MM`, or a plain year. Used for both display and sorting. */
  start: string;
  end: string | 'Present';
  location?: string;
  summary?: string;
  /** Impact-form bullets: verb + what + measurable result. */
  bullets: string[];
  /**
   * Only technologies actually named in that role's bullets. Left empty rather
   * than padded out — a chip list that guesses is worse than no chip list.
   */
  tech: string[];
  /**
   * Indices into `bullets` that survive the 60-second view. Pick the ones with
   * a measurable result; everything else is hidden until the visitor asks.
   */
  key?: number[];
};

export type Highlight = {
  /** Short and numeric — it is set large in the hero. */
  value: string;
  label: string;
};

/**
 * A worked example of one piece of work: what was wrong, what was done and
 * what changed. Every sentence here must be traceable to the experience
 * bullets — this is evidence, not marketing copy.
 */
export type CaseStudy = {
  slug: string;
  title: string;
  company: string;
  period: string;
  /** One sentence, shown before the visitor expands the card. */
  summary: string;
  metric: Highlight;
  challenge: string;
  approach: string[];
  outcome: string[];
  role: string;
  tech: string[];
};

export type Project = {
  name: string;
  blurb: string;
  role?: string;
  tech: string[];
  links: { repo?: string; live?: string; docs?: string };
  /** Featured projects span two columns in the grid and lead the section. */
  featured?: boolean;
};

export type SkillGroup = {
  group: string;
  items: string[];
};

export type Education = {
  school: string;
  degree: string;
  field?: string;
  start?: string;
  end?: string;
  location?: string;
  notes?: string;
};

export type SpokenLanguage = {
  name: string;
  /** LinkedIn's proficiency scale: "Native or bilingual", "Elementary"… */
  level: string;
};

export type Certification = {
  name: string;
  issuer: string;
  issued?: string;
  credentialUrl?: string;
};

export type Resume = {
  profile: {
    name: string;
    shortName: string;
    headline: string;
    location: string;
    email: string;
    /** Rendered as the About section; paragraphs are split on a blank line. */
    summary: string;
    /** One sentence — the hero line, and the page's meta description. */
    pitch: string;
    available: boolean;
    links: Link[];
  };
  highlights: Highlight[];
  caseStudies: CaseStudy[];
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  /**
   * Extra phrases that count as evidence for a skill when the skill's own name
   * never appears verbatim ("Mentoring" is proven by "Mentored engineers…").
   * Matched as word prefixes, case-insensitively.
   */
  skillAliases: Record<string, string[]>;
  education: Education[];
  certifications: Certification[];
  spokenLanguages: SpokenLanguage[];
};

export const resume: Resume = {
  profile: {
    name: 'Vance Richiel Baritugo',
    shortName: 'Vance Baritugo',
    headline: 'Lead Full Stack Engineer',
    location: 'Mandaue City, Cebu, Philippines',
    email: 'vancebaritugo@gmail.com',
    pitch:
      'Full Stack Engineer with 6+ years building scalable web apps, leading engineering ' +
      'teams, and architecting cloud-native systems — from embedded IoT roots to modern ' +
      'DevOps-driven web platforms.',
    summary: [
      "Hello! I'm a Full Stack Engineer with over 6 years of experience building scalable web applications, leading engineering teams, and architecting cloud-native solutions. My journey began with embedded systems and IoT, and has evolved into specializing in modern web technologies, DevOps automation, and cloud infrastructure.",
      "I'm passionate about solving complex technical challenges, mentoring developers, and writing clean, maintainable code. Currently, I lead a team of engineers at Radiant Global Logistics, Inc., where I architect and maintain Angular-based logistics platforms while collaborating with cross-functional teams across the Philippines and the United States.",
      "My expertise spans the full stack—from designing RESTful APIs and GraphQL services to building responsive frontends with Angular and React. I'm deeply invested in DevOps practices, having implemented CI/CD pipelines, infrastructure as code, and automated deployments using AWS, Docker, Kubernetes, and GitHub Actions. I've also worked extensively with data engineering, building ETL pipelines with Snowflake, Apache Spark, and integrating multiple enterprise-grade APIs.",
      "Beyond professional work, I'm an avid tinkerer and lifelong learner. I build IoT projects with Raspberry Pi, experiment with home automation systems, and run a K3S Minecraft server cluster just for fun. I believe in continuous learning and contributing to open source communities.",
      'I aspire to be one of the best engineers in the technology field and to inspire and influence the people I meet along the way.',
    ].join('\n\n'),
    available: true,
    links: [
      {
        label: 'GitHub',
        href: 'https://github.com/vancebaritugo',
        handle: '@vancebaritugo',
        icon: 'github',
      },
      {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/vance-richiel-baritugo/',
        handle: 'in/vance-richiel-baritugo',
        icon: 'linkedin',
      },
    ],
  },

  highlights: [
    { value: '6+', label: 'years shipping production software' },
    { value: '70%', label: 'faster ramp-up for new engineers' },
    { value: '200%+', label: 'build and data-pipeline speed-ups' },
    { value: '$500K+', label: 'revenue enabled by integrations I built' },
  ],

  // TODO: Vance — these are drafted strictly from the experience bullets below.
  // Add the details only you know: what the old setup cost, the trade-offs you
  // weighed, what you would do differently. Keep client names out.
  caseStudies: [
    {
      slug: 'payments-pci',
      title: 'Moving payments off legacy middleware, under a PCI deadline',
      company: 'Radiant Global Logistics, Inc.',
      period: '2025 — Present',
      summary:
        'Led the move of payment processing onto containerized AWS services while directing ' +
        'PCI DSS SAQ A compliance for a new CyberSource checkout.',
      metric: { value: 'SAQ A', label: 'PCI DSS compliance, delivered ahead of deadline' },
      challenge:
        'Payment processing ran on legacy middleware, and a new CyberSource Unified Checkout ' +
        'integration had to meet PCI DSS SAQ A before a major industry deadline — across ' +
        'portals the team was actively shipping.',
      approach: [
        'Containerized the payment services and moved them onto AWS ECS Fargate.',
        'Designed the delivery pipeline: GitHub Actions building to Amazon ECR, with centralized logging.',
        'Implemented a Content Security Policy and remediated sensitive data-handling findings.',
        'Documented the audit evidence, so compliance could be shown rather than claimed.',
      ],
      outcome: [
        'Compliance work delivered ahead of the industry deadline.',
        'Payments now run on containerized, pipeline-deployed services instead of legacy middleware.',
      ],
      role: 'Directed the compliance effort and led the infrastructure migration.',
      tech: ['AWS ECS Fargate', 'Amazon ECR', 'GitHub Actions', 'CyberSource', 'CSP'],
    },
    {
      slug: 'onboarding',
      title: 'Cutting new-engineer ramp-up time by more than 70%',
      company: 'Radiant Global Logistics, Inc.',
      period: '2025 — Present',
      summary:
        'Turned how the team works into wikis, developer guides and architecture docs, so new ' +
        'engineers could contribute sooner.',
      metric: { value: '70%+', label: 'less time for a new engineer to ramp up' },
      challenge:
        'The team runs several Angular portals at once, alongside QA, UI/UX, DevOps and ' +
        'business stakeholders spread across the Philippines and the United States. Getting a ' +
        'new engineer productive across all of it took time.',
      approach: [
        'Built and maintained internal wikis and developer guides.',
        'Wrote technical documentation for APIs, architecture decisions and deployment processes.',
        'Paired the docs with mentoring and code reviews to raise shared code-quality standards.',
      ],
      outcome: [
        'New-engineer ramp-up time cut by over 70%.',
        'Smoother collaboration across geographically distributed teams.',
      ],
      role: 'Built and maintained the knowledge base as team lead.',
      tech: ['Technical Writing', 'Knowledge Base', 'Mentoring', 'Angular'],
    },
    {
      slug: 'spark-pipeline',
      title: 'Stabilizing an undocumented big-data pipeline',
      company: 'MediaJel',
      period: '2021 — 2023',
      summary:
        'Took over a Python, Scala and Apache Spark stack with no documentation or guidance, ' +
        'then made it faster and easier to extend.',
      metric: { value: '200%+', label: 'big-data pipeline performance gain' },
      challenge:
        'The data pipeline ran on an unfamiliar Python, Scala and Apache Spark stack, with no ' +
        'documentation and no prior guidance — while e-commerce integrations were processed ' +
        'largely by hand.',
      approach: [
        'Explored and stabilized the stack from first principles.',
        "Designed a workflow and debugging path for new Node.js and Spark jobs that fit the company's microservice architecture.",
        'Automated e-commerce platform integrations.',
      ],
      outcome: [
        'Pipeline performance improved by over 200%.',
        'Integration processing time cut by at least 85%.',
        'Integrations helped generate over $500,000 in revenue.',
      ],
      role: 'Solutions Engineer: stabilized the pipeline and automated the integrations.',
      tech: ['Apache Spark', 'Scala', 'Python', 'Node.js'],
    },
  ],

  experience: [
    {
      company: 'Radiant Global Logistics, Inc.',
      role: 'Lead Full Stack Engineer',
      start: '2025-01',
      end: 'Present',
      location: 'Renton, Washington, United States',
      summary:
        "Own the architecture, delivery and reliability of the company's core Angular " +
        'application suite, from PCI-compliant payment integrations to enterprise-scale ' +
        'platform migrations.',
      bullets: [
        'Led a team of 3 engineers across multiple concurrent Angular portals, driving sprint planning, code reviews, and release management in a 2-week Agile cycle while maintaining high delivery quality and system reliability.',
        'Directed PCI DSS SAQ A compliance efforts for a CyberSource Unified Checkout payment integration, including CSP implementation, audit evidence documentation, and remediation of sensitive data-handling findings ahead of a major industry deadline.',
        'Led migration of payment processing infrastructure from legacy middleware to containerized services on AWS ECS Fargate, including CI/CD pipeline design via GitHub Actions, ECR, and centralized logging.',
        'Built automated end-to-end testing coverage using Playwright integrated with Qase for test case management, improving release confidence and reducing regression risk across portal deployments.',
        "Integrated AI-assisted development workflows (Claude Code) into the team's engineering practices, streamlining code review, documentation, and release automation.",
        'Authored technical documentation for APIs, architecture decisions, and deployment processes, improving onboarding efficiency and cross-team collaboration.',
        'Mentored engineers and facilitated code reviews, fostering a culture of continuous improvement and raising internal code quality standards.',
        'Built and maintained internal wikis and developer guides, cutting new-engineer ramp-up time by over 70%.',
        'Collaborated cross-functionally with QA, UI/UX, DevOps, and business stakeholders across geographically distributed teams to translate product requirements into technical milestones.',
      ],
      key: [1, 2, 7],
      tech: [
        'Angular',
        'TypeScript',
        'AWS ECS Fargate',
        'GitHub Actions',
        'Amazon ECR',
        'Playwright',
        'Qase',
        'CyberSource',
      ],
    },
    {
      company: 'Accenture',
      role: 'Advanced App Engineering Sr. Analyst',
      start: '2023-07',
      end: '2025-01',
      location: 'Cebu City, Philippines',
      bullets: [
        'Led a software engineering team to analyze legacy code and develop new features and APIs for a prominent live-streaming gaming platform.',
        'Collaborated with cross-functional teams to streamline deployment processes, implementing automation strategies that increased operational efficiency.',
        'Contributed as a core member of the DevOps team managing infrastructure for a leading telecommunications company in the United States.',
        'Enhanced an automation tool to drastically reduce build and deployment duration, achieving efficiency gains exceeding 200%.',
      ],
      key: [0, 3],
      tech: [],
    },
    {
      company: 'MediaJel',
      role: 'Solutions Engineer',
      start: '2021-03',
      end: '2023-01',
      location: 'Walnut Creek, California, United States',
      summary:
        'Connected enterprise-grade APIs and client e-commerce stores to the ad platform, ' +
        'tracking user activity and transactions so campaigns could target the shoppers ' +
        'most interested in each client’s products.',
      bullets: [
        'Integrated multiple e-commerce platforms (Shopify, WooCommerce, Lightspeed eCommerce, Ecwid, iHeartJane, Dutchie and more), helping generate over $500,000 in revenue through out-of-the-box solutions.',
        'Reduced e-commerce platform integration processing time by at least 85% through automation.',
        'Explored and stabilized an unfamiliar, undocumented Python, Scala, and Apache Spark tech stack with no prior guidance, improving big data pipeline performance by over 200%.',
        "Improved developer productivity and tech stack capability by designing a workflow and debugging path for new Node.js and Apache Spark jobs that fit the company's microservice architecture.",
        'Personally supported 100+ clients directly, translating technical issues into business solutions on live client calls.',
        'Built and maintained ETL pipelines into the Snowflake data warehouse for Snowplow tracker data, enriching what was collected and adding encryption to the tracking protocol.',
      ],
      key: [0, 1, 2],
      tech: ['Python', 'Scala', 'Apache Spark', 'Node.js', 'Snowflake', 'Snowplow'],
    },
    {
      company: 'Advanced World Solutions',
      role: 'Research & Development Engineer',
      start: '2020-01',
      end: '2021-07',
      location: 'Cebu City, Philippines',
      bullets: [
        'Developed and integrated several existing projects with Amazon Alexa via AWS Lambda, expanding marketable products and services.',
        'Participated in bug fixing and optimization of a critical embedded software development project for multi-function printers.',
        'Led software testing to recover a delayed project, identifying critical recovery points.',
      ],
      key: [0],
      tech: ['AWS Lambda', 'Amazon Alexa', 'Embedded C'],
    },
    {
      company: 'Watchdog Automation Sales and Services',
      role: 'Intern',
      start: '2018-10',
      end: '2019-04',
      location: 'Lapu-Lapu, Central Visayas, Philippines',
      summary:
        'An automation firm specializing in programmable logic controllers (PLC) and SCADA ' +
        'systems across multiple vendors.',
      bullets: [
        'Designed and integrated PLCs to operate over a secured network, expanding market reach.',
        'Developed a website enabling secure remote control of client PLCs.',
        'Improved telecommunications within the company, making client handling smoother.',
      ],
      key: [0],
      tech: ['PLC Programming', 'Networking'],
    },
  ],

  projects: [
    {
      name: 'WandEnhancer',
      blurb:
        'Open-source interoperability tool that extends local client-side configuration ' +
        'for the Wand desktop app — a .NET patcher plus a remote web panel that drives ' +
        'the client from your phone over LAN.',
      role: 'Creator & maintainer',
      tech: ['C#', '.NET', 'Preact', 'TypeScript', 'Vite', 'WebSockets'],
      links: { repo: 'https://github.com/vancebaritugo/Wand-Enhancer' },
      featured: true,
    },
    {
      name: 'K3s Homelab & IoT Workshop',
      blurb:
        'A self-hosted K3s Kubernetes cluster on a Raspberry Pi cluster, managed with ' +
        'Rancher — including a Minecraft server cluster — alongside IoT builds and home ' +
        'automation experiments. Where infrastructure ideas get tried before they meet ' +
        'production.',
      role: 'Personal project',
      tech: ['K3s', 'Kubernetes', 'Rancher', 'Docker', 'Raspberry Pi', 'Linux'],
      links: {},
    },
    {
      name: 'Embedded & IoT Builds',
      blurb:
        'Where it started: an automatic water refill station using ultrasonic sensors and ' +
        'a Fujitsu F2MC-16LX microcontroller, IR obstacle detection, a switchable ' +
        '5V/9V/12V power supply, a Raspberry Pi 3 network-attached storage box, smart-switch ' +
        'home automation with Amazon Alexa, and the electrical design and self-installation ' +
        'of a home solar panel system.',
      role: 'Personal projects · 2016 — 2019',
      tech: ['Microcontrollers', 'Ultrasonic & IR sensors', 'Raspberry Pi', 'Amazon Alexa'],
      links: {},
    },
  ],

  skills: [
    {
      group: 'Languages',
      items: [
        'TypeScript',
        'JavaScript',
        'Python',
        'Java',
        'Scala',
        'C#',
        'C++',
        'C',
        'Embedded C',
      ],
    },
    {
      group: 'Frameworks',
      items: [
        'Angular',
        'Angular Material',
        'React',
        'Node.js',
        'Express.js',
        'GraphQL',
        'Ant Design',
      ],
    },
    {
      group: 'Databases',
      items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Prisma', 'Redis'],
    },
    {
      group: 'Big Data & ETL',
      items: [
        'Apache Spark',
        'Apache Airflow',
        'Apache Kafka',
        'Snowflake',
        'MuleSoft',
        'Kibana',
        'Jupyter',
        'Snowplow',
      ],
    },
    {
      group: 'Cloud (AWS)',
      items: [
        'Lambda',
        'S3',
        'EC2',
        'ECS Fargate',
        'ECR',
        'RDS',
        'SQS',
        'CloudWatch',
        'CloudFormation',
        'ELB',
        'ELK',
      ],
    },
    {
      group: 'CI/CD & Build',
      items: ['GitHub Actions', 'CircleCI', 'Maven', 'sbt', 'Webpack', 'Parcel'],
    },
    {
      group: 'Containers & Networking',
      items: ['Kubernetes', 'K3s', 'Rancher', 'Docker', 'Nginx', 'Ngrok'],
    },
    {
      group: 'Embedded & IoT',
      items: [
        'Raspberry Pi',
        'Microcontrollers',
        'PLC Programming',
        'Amazon Alexa',
        'Home Automation',
      ],
    },
    {
      group: 'Testing & Quality',
      items: ['Playwright', 'Cypress', 'Selenium', 'Jasmine', 'Karma', 'Qase'],
    },
    {
      group: 'Platforms',
      items: ['Linux (Ubuntu, Debian, Arch)', 'Windows', 'Git'],
    },
    {
      group: 'Leadership',
      items: [
        'System Architecture',
        'Technical Writing',
        'Knowledge Base Creation',
        'SDLC',
        'Design Patterns',
        'Mentoring',
      ],
    },
  ],

  skillAliases: {
    Kubernetes: ['K3s'],
    Mentoring: ['mentor'],
    'Technical Writing': ['technical documentation', 'developer guides'],
    'Knowledge Base Creation': ['wiki'],
    'System Architecture': ['architecture decisions', 'pipeline design'],
    SDLC: ['release management', 'sprint planning'],
    Lambda: ['AWS Lambda'],
    Microcontrollers: ['microcontroller'],
    'PLC Programming': ['PLC'],
  },

  education: [
    {
      school: 'University of San Carlos',
      degree: 'BS',
      field: 'Computer Engineering',
      start: '2014',
      end: '2019',
      location: 'Cebu City, Philippines',
    },
  ],

  // TODO: Vance — add the year each was issued (and a credential link if you have one).
  certifications: [
    { name: 'Cisco Certified Network Associate Routing and Switching (CCNA)', issuer: 'Cisco' },
    { name: 'Cisco Certified Network Associate Security (CCNA)', issuer: 'Cisco' },
  ],

  spokenLanguages: [
    { name: 'English', level: 'Native or bilingual' },
    { name: 'Filipino', level: 'Native or bilingual' },
    { name: 'Cebuano', level: 'Native or bilingual' },
    { name: 'Japanese', level: 'Elementary' },
  ],
};

/* -------------------------------------------------------------------------- */
/* Derived helpers                                                            */
/* -------------------------------------------------------------------------- */

/** `2023-04` -> `Apr 2023`. Passes through anything it can't parse. */
export function formatPeriod(value: string): string {
  if (value === 'Present') return 'Present';
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return value;
  const [, year, month] = match;
  const date = new Date(Number(year), Number(month) - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatRange(start: string, end: string): string {
  return `${formatPeriod(start)} — ${formatPeriod(end)}`;
}

/** Section list, shared by the nav, the command palette and the skip target. */
/** `Radiant Global Logistics, Inc.` -> `radiant-global-logistics-inc`. Used for in-page anchors. */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const sections = [
  { id: 'about', label: 'About' },
  { id: 'work', label: 'Case studies' },
  { id: 'experience', label: 'Experience' },
  { id: 'skills', label: 'Skills' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
] as const;
