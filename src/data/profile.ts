/**
 * Who, what and how to reach — plus everything on the home page that isn't
 * experience or a case study. The home page, the résumé routes, the OG cards
 * and the JSON-LD all read from here, so a change lands everywhere at once.
 */

export const profile = {
  name: 'Vance Richiel Baritugo',
  shortName: 'Vance Baritugo',
  /** Set huge in the hero, one word per line. */
  nameWords: ['Vance', 'Baritugo'],
  headline: 'Lead Full Stack Engineer',
  location: 'Mandaue City, Cebu, Philippines',
  shortLocation: 'Cebu, PH',
  email: 'vancebaritugo@gmail.com',
  /**
   * The small pill above the name. Kept neutral on purpose: it says where
   * you are, not that you're looking. Set to '' to hide it.
   */
  status: 'Currently at Radiant Global Logistics',
  /** A quiet line under the contact heading; the door is open, no status implied. */
  contactNote: 'Always happy to hear about interesting problems.',
  github: 'https://github.com/vancebaritugo',
  linkedin: 'https://www.linkedin.com/in/vance-richiel-baritugo/',
  /** Hero line under the name: "I build …", cycling through these. */
  builds: ['payment systems', 'data pipelines', 'cloud platforms', 'things with sensors'],
  pitch:
    'Six years from PLCs and microcontrollers to PCI-compliant payments on AWS. ' +
    'Now leading the team behind Radiant Global Logistics’ Angular platforms.',
  /** Meta description and link previews. */
  description:
    'Lead Full Stack Engineer in Cebu, PH. Payment systems, data pipelines and cloud ' +
    'platforms: six years from PLCs and microcontrollers to PCI-compliant payments on AWS.',
  /** Résumé summary paragraph. */
  summary:
    'Full stack engineer with 6+ years building web platforms, payment systems and data ' +
    'pipelines, now leading a team of engineers on a logistics company’s Angular application ' +
    'suite. Started in embedded systems and PLCs; today works across Angular, TypeScript, ' +
    'Node.js and AWS, with a focus on reliable delivery, compliance and developer onboarding.',
  cta: ['Let’s', 'build', 'something', 'that', 'works.'],
} as const;

export type Stat = { pre?: string; value: number; post: string; label: string };

/** Counted up as they scroll into view. Every number is backed by a case study or bullet. */
export const stats: Stat[] = [
  { value: 6, post: '+', label: 'years shipping production software' },
  { value: 85, post: '%', label: 'less time to connect an e-commerce store' },
  { value: 200, post: '%+', label: 'efficiency gain from an ops tool I built' },
  { pre: '$', value: 500, post: 'K+', label: 'revenue enabled by integrations I built' },
];

/** The résumé's impact row: the same claims as `stats`, in print form. */
export const resumeImpact = [
  { v: '8+', l: 'e-commerce platforms integrated' },
  { v: '85%+', l: 'less time to connect an e-commerce store' },
  { v: '200%+', l: 'efficiency gain from an ops tool I built' },
  { v: '$500K+', l: 'revenue enabled by integrations' },
];

/** The two marquee rows under the hero. */
export const stack = {
  big: [
    'Angular',
    'TypeScript',
    'AWS ECS Fargate',
    'Apache Spark',
    'Kubernetes',
    'Playwright',
    'Snowflake',
    'GitHub Actions',
  ],
  small: [
    'Python',
    'Scala',
    'C#',
    'React',
    'Node.js',
    'GraphQL',
    'PostgreSQL',
    'Docker',
    'K3s',
    'Raspberry Pi',
    'Kafka',
    'Airflow',
  ],
};

export type Build = { tag: string; name: string; blurb: string; tech: string };

/** "After hours": things built for the fun of it. */
export const builds: Build[] = [
  {
    tag: 'HOMELAB',
    name: 'K3s on Raspberry Pi',
    blurb:
      'A self-hosted K3s cluster on Raspberry Pis, managed with Rancher and running a Minecraft ' +
      'server cluster. Where infrastructure ideas get tried before they meet production.',
    tech: 'K3s · Kubernetes · Rancher · Docker · Linux',
  },
  {
    tag: 'WHERE IT STARTED · 2016–19',
    name: 'Embedded & IoT',
    blurb:
      'An automatic water-refill station on ultrasonic sensors and a Fujitsu F2MC-16LX ' +
      'microcontroller, IR obstacle detection, a switchable 5/9/12V power supply and a ' +
      'Raspberry Pi 3 NAS.',
    tech: 'Microcontrollers · Ultrasonic & IR sensors · Raspberry Pi',
  },
  {
    tag: 'HOME',
    name: 'Smart home & solar',
    blurb:
      'Smart-switch home automation driven by Amazon Alexa, plus the electrical design and ' +
      'self-installation of a home solar panel system.',
    tech: 'Amazon Alexa · Home automation · Electrical design',
  },
];
