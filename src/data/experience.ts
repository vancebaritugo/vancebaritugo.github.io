/**
 * Work history, newest first. The home page timeline, the full history, the
 * terminal (`cat experience/<id>.md`) and both résumé PDFs read from here.
 */

export type Experience = {
  /** Used by the terminal: `cat experience/<id>.md`. */
  id: string;
  /** One word on the timeline node. */
  stage: string;
  company: string;
  role: string;
  /** `YYYY-MM`. */
  start: string;
  end: string | 'Present';
  location: string;
  /** What the company does, or what the role owned. Optional. */
  summary?: string;
  tech: string[];
  /** The site's full set of highlights. */
  bullets: string[];
  /** Indices into `bullets` kept in recruiter mode and the compact timeline. */
  key: number[];
  /** The résumé's tighter version of this role. */
  resume: {
    /** Grey line under the title: location · main tech. Omit to leave it out. */
    meta?: string;
    bullets: string[];
  };
};

export const experience: Experience[] = [
  {
    id: 'radiant',
    stage: 'Lead',
    company: 'Radiant Global Logistics, Inc.',
    role: 'Lead Full Stack Engineer',
    start: '2025-01',
    end: 'Present',
    location: 'Renton, Washington, US (remote)',
    summary:
      'Own the architecture, delivery and reliability of the company’s core Angular ' +
      'application suite, from PCI-compliant payment integrations to enterprise-scale ' +
      'platform migrations.',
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
    bullets: [
      'Led a team of 3 engineers across concurrent Angular portals — sprint planning, code reviews and release management on a 2-week Agile cycle.',
      'Leading the move from CyberSource Secure Acceptance to Unified Checkout ahead of the provider’s July 2027 cut-off, with card entry in a sealed provider iframe to stay in PCI DSS SAQ A scope.',
      'Rewriting vulnerable legacy PHP payment middleware as a Node.js service on AWS ECS Fargate, with CI/CD via GitHub Actions and Amazon ECR, and scrubbed logging of every payment result.',
      'Built automated end-to-end testing with Playwright and Qase, improving release confidence across portal deployments.',
      'Integrated AI-assisted development (Claude Code) into code review, documentation and release automation.',
      'Authored technical documentation for APIs, architecture decisions and deployment processes.',
      'Mentored engineers and facilitated code reviews, raising internal code-quality standards.',
      'Built the team’s knowledge base from zero: Confluence docs and diagrams of the stack and integrations, plus an onboarding path for new engineers.',
      'Collaborated with QA, UI/UX, DevOps and business stakeholders across distributed teams to turn requirements into milestones.',
    ],
    key: [1, 2, 7],
    resume: {
      meta: 'Renton, Washington, US (remote) · Angular, TypeScript, AWS ECS Fargate, GitHub Actions, Playwright',
      bullets: [
        'Leading the move from CyberSource Secure Acceptance to Unified Checkout ahead of the provider’s July 2027 cut-off, with card entry in a sealed provider iframe to keep the portals in PCI DSS SAQ A scope.',
        'Rewriting vulnerable legacy PHP payment middleware on an ageing EC2 instance as a Node.js service on AWS ECS Fargate, with CI/CD through GitHub Actions and Amazon ECR and scrubbed logging of every payment result.',
        'Built the team’s knowledge base from zero: Confluence docs and architecture diagrams of the stack, technologies and integrations, plus a setup guide and onboarding path for new engineers.',
        'Lead a team of 3 engineers across concurrent Angular portals: sprint planning, code reviews, mentoring and release management on a 2-week Agile cycle.',
        'Built end-to-end test coverage with Playwright and Qase, reducing regression risk across portal releases; brought AI-assisted workflows (Claude Code) into code review, documentation and release automation.',
      ],
    },
  },
  {
    id: 'accenture',
    stage: 'DevOps',
    company: 'Accenture',
    role: 'Advanced App Engineering Sr. Analyst',
    start: '2023-07',
    end: '2025-01',
    location: 'Cebu City, PH',
    tech: ['DevOps', 'Automation', 'Bash'],
    bullets: [
      'Led a software engineering team analyzing legacy code and building new features and APIs for a prominent live-streaming gaming platform.',
      'Streamlined deployment processes with cross-functional teams through automation strategies.',
      'Core member of the DevOps team managing infrastructure for a leading US telecommunications company.',
      'On my own initiative, built an internal Bash ops CLI for the DevOps team: an access-gated shell with a logged command history and commands for server health, config comparison, build copies and server jobs, on a template-based framework that made new commands easy to add, achieving efficiency gains of over 200%.',
    ],
    key: [0, 3],
    resume: {
      meta: 'Cebu City, Philippines · DevOps, build and deployment automation',
      bullets: [
        'On my own initiative, built an internal Bash ops CLI: an access-gated shell with a logged command history and commands for server health, config comparison, build copies and server jobs, on a template-based framework that made new commands easy to add — efficiency gains of over 200%.',
        'Led a software engineering team analyzing legacy code and delivering new features and APIs for a prominent live-streaming gaming platform.',
        'Core member of the DevOps team managing infrastructure for a leading US telecommunications company; streamlined deployments through automation with cross-functional teams.',
      ],
    },
  },
  {
    id: 'mediajel',
    stage: 'Data',
    company: 'MediaJel',
    role: 'Solutions Engineer',
    start: '2021-03',
    end: '2023-01',
    location: 'Walnut Creek, California, US (remote)',
    summary:
      'Connected enterprise-grade APIs and client e-commerce stores to the ad platform, ' +
      'tracking activity and transactions so campaigns could target the most interested shoppers.',
    tech: ['Python', 'Scala', 'Apache Spark', 'Node.js', 'Snowflake', 'Snowplow'],
    bullets: [
      'Integrated multiple e-commerce platforms (Shopify, WooCommerce, Lightspeed, Ecwid, iHeartJane, Dutchie and more), helping generate over $500,000 in revenue.',
      'Reduced e-commerce integration processing time by at least 85% through automation.',
      'Took over an undocumented Spark, Scala and Python enrichment pipeline whose author had left, learning it with no prior guidance and keeping it running.',
      'Designed a workflow and debugging path for new Node.js and Spark jobs that fit the microservice architecture.',
      'Personally supported 100+ clients, translating technical issues into business solutions on live calls.',
      'Built and maintained ETL pipelines into Snowflake for Snowplow tracker data, adding enrichment and encryption.',
    ],
    key: [0, 1, 2],
    resume: {
      meta: 'Walnut Creek, California, US (remote) · Python, Scala, Apache Spark, Node.js, Snowflake',
      bullets: [
        'Integrated e-commerce platforms including Shopify, WooCommerce, Lightspeed, Ecwid, iHeartJane and Dutchie, helping generate over $500,000 in revenue.',
        'Cut integration processing time by at least 85% through automation.',
        'Took over an undocumented Spark, Scala and Python enrichment pipeline whose author had left, learning it with no prior guidance and keeping data flowing into Snowflake.',
        'Built ETL pipelines into Snowflake for Snowplow tracking data, adding enrichment and encryption to the tracking protocol.',
        'Supported 100+ clients directly, translating technical issues into business solutions on live calls.',
      ],
    },
  },
  {
    id: 'aws',
    stage: 'Embedded',
    company: 'Advanced World Solutions',
    role: 'Research & Development Engineer',
    start: '2020-01',
    end: '2021-07',
    location: 'Cebu City, PH',
    tech: ['AWS Lambda', 'Amazon Alexa', 'Embedded C'],
    bullets: [
      'Developed and integrated several existing projects with Amazon Alexa via AWS Lambda, expanding marketable products and services.',
      'Participated in bug fixing and optimization of a critical embedded software project for multi-function printers.',
      'Led software testing to recover a delayed project, identifying critical recovery points.',
    ],
    key: [0],
    resume: {
      meta: 'Cebu City, Philippines · AWS Lambda, Amazon Alexa, Embedded C',
      bullets: [
        'Integrated existing products with Amazon Alexa via AWS Lambda, expanding marketable products and services.',
        'Optimized critical embedded software for multi-function printers, and led the testing that recovered a delayed project.',
      ],
    },
  },
  {
    id: 'watchdog',
    stage: 'PLCs',
    company: 'Watchdog Automation Sales and Services',
    role: 'Intern',
    start: '2018-10',
    end: '2019-04',
    location: 'Lapu-Lapu, Central Visayas, PH',
    summary:
      'An automation firm specializing in programmable logic controllers (PLC) and SCADA ' +
      'systems across multiple vendors.',
    tech: ['PLC Programming', 'Networking'],
    bullets: [
      'Designed and integrated PLCs to operate over a secured network, expanding market reach.',
      'Developed a website enabling secure remote control of client PLCs.',
      'Improved telecommunications within the company, making client handling smoother.',
    ],
    key: [0],
    resume: {
      bullets: [
        'Integrated PLCs to operate over a secured network and built a website for secure remote control of client PLCs.',
      ],
    },
  },
];

export const skills: { group: string; items: string }[] = [
  { group: 'Languages', items: 'TypeScript, JavaScript, Python, Scala, Java, C#, C/C++' },
  {
    group: 'Web & APIs',
    items: 'Angular, Angular Material, React, Node.js, Express, GraphQL, REST',
  },
  {
    group: 'Cloud & DevOps',
    items:
      'AWS (ECS Fargate, ECR, Lambda, S3, EC2, RDS, SQS, CloudWatch, CloudFormation), Docker, Kubernetes, GitHub Actions, CircleCI',
  },
  {
    group: 'Data',
    items: 'Apache Spark, Airflow, Kafka, Snowflake, Snowplow, PostgreSQL, MySQL, MongoDB, Redis',
  },
  { group: 'Testing', items: 'Playwright, Cypress, Selenium, Jasmine, Karma, Qase' },
  {
    group: 'Leadership',
    items: 'Team lead, mentoring, code review, technical writing, system architecture',
  },
];

export const education = {
  degree: 'BS Computer Engineering',
  school: 'University of San Carlos, Cebu',
  years: '2014 – 2019',
};

export const certifications = ['Cisco CCNA Routing and Switching', 'Cisco CCNA Security'];

export const languages = ['English, Filipino, Cebuano (native)', 'Japanese (elementary)'];

export const sideProjects = [
  {
    name: 'K3s homelab',
    blurb:
      'Rancher-managed K3s cluster on Raspberry Pis, hosting a Minecraft server cluster; a testbed for infrastructure ideas.',
  },
  {
    name: 'Embedded & IoT builds',
    blurb:
      'Microcontroller water-refill station, Pi NAS, Alexa home automation, and a self-installed home solar system.',
  },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2023-07` → `Jul 2023`. */
export function month(value: string): string {
  if (value === 'Present') return value;
  const [y, m] = value.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** `Jul 2023 — Jan 2025` on the site; pass `'–'` for the résumé's en dash. */
export function period(job: Experience, dash = '—'): string {
  return `${month(job.start)} ${dash} ${month(job.end)}`;
}
