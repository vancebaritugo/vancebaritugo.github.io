/**
 * The four case studies. Each one feeds the "Selected work" panel on the home
 * page (`card`) and its own page at /work/<slug>.
 *
 * Diagrams are kept generic on purpose: no hostnames, domains, server or
 * database names, customer brands or ports. Keep it that way when editing.
 *
 * Anything marked `draft` was written as a starting point and should be
 * rewritten in Vance's own words. Drafts render normally in production; in
 * `pnpm dev` they carry a "Draft" tag so they're easy to find.
 */
import { a, card, cx, cy, lab, type Arrow, type Diagram } from '../lib/diagram';

export type Token = string | { t: string; tone: 'dim' | 'ac' | 'tag' | 'attr' };
/** One line of a code block: plain text, or tokens with a tone. */
export type CodeLine = string | Token[];

export type Extra =
  | {
      kind: 'timeline';
      title: string;
      kicker: string;
      draft?: boolean;
      stages: { when: string; title: string; body: string }[];
      note?: string;
    }
  | { kind: 'snippet' }
  | { kind: 'terminal' };

export type CaseStudy = {
  slug: string;
  no: string;
  /** Short name for "Next: …" links and the terminal. */
  navLabel: string;
  sideProject?: boolean;
  inProgress?: boolean;
  company: string;
  period: string;
  title: string;
  /** Shorter title for the next-case card, when the full one is long. */
  cardTitle?: string;
  metric: string;
  metricLabel: string;
  /** The home page panel. */
  card: {
    short: string;
    metricLabel: string;
    challenge: string;
    approach: string[];
    tech: string[];
  };
  fields: [string, string][];
  stack: string[];
  problem: string;
  diagramTitle: string;
  /** Labels for the two diagram states. */
  toggle: [before: string, after: string];
  before: Diagram;
  after: Diagram;
  steps: string[];
  extra?: Extra;
  outcomeTitle?: string;
  outcomes: string[];
  tradeoffs: { title: string; body: string }[];
  /** Trade-offs are a draft to rewrite. */
  tradeoffsDraft?: boolean;
};

const RADIANT = 'Radiant Global Logistics';
const TEAM =
  'Lead of a 4-person engineering team (3 report to me), working with QA, DevOps and business stakeholders';

/* --------------------------------------------------------------- 01 payments */

const payments: CaseStudy = {
  slug: 'payments',
  no: '01',
  navLabel: 'payments',
  inProgress: true,
  company: RADIANT,
  period: '2025 — Present',
  title: 'Rebuilding payments before the old checkout is switched off',
  metric: 'PHP → Node',
  metricLabel: 'rewriting vulnerable payment middleware ahead of the provider’s July 2027 cut-off',
  card: {
    short: 'Rebuilding payments before the old checkout is switched off',
    metricLabel: 'rewrite underway, ahead of the July 2027 cut-off',
    challenge:
      'Payments run through PHP middleware on an ageing EC2 instance, a vulnerable codebase that is hard to patch. The payment provider is also retiring the checkout the portal uses (Secure Acceptance) in favour of Unified Checkout, with a cut-off of July 1, 2027.',
    approach: [
      'Moving the portal to CyberSource Unified Checkout, embedded as a sealed iframe.',
      'Rewriting the PHP middleware as a Node.js payment API that logs every result, scrubbed.',
      'Running it on AWS ECS Fargate, shipped by GitHub Actions → Amazon ECR.',
      'Then cutting over and retiring the old server, staying in PCI DSS SAQ A scope.',
    ],
    tech: ['Node.js', 'ECS Fargate', 'Amazon ECR', 'GitHub Actions', 'CyberSource'],
  },
  fields: [
    ['My role', 'Leading the checkout migration and the rewrite of the payment middleware.'],
    ['Team', TEAM],
    ['Scope', 'Payment processing for the customer-facing payment portal'],
  ],
  stack: [
    'Node.js',
    'Angular',
    'ECS Fargate',
    'Amazon ECR',
    'GitHub Actions',
    'CyberSource Unified Checkout',
  ],
  problem:
    'Two problems arrived at once. Payments ran through PHP middleware on an ageing EC2 instance: a vulnerable codebase that was hard to patch and harder to change. And the payment provider was retiring the checkout the portal used (CyberSource Secure Acceptance) in favour of Unified Checkout. If we missed the cut-off, customers could no longer pay. The provider later extended that cut-off to July 1, 2027, which gives us room to do the rewrite properly instead of rushing it.',
  diagramTitle: 'The architecture',
  toggle: ['Current', 'Target'],
  after: {
    description:
      'Target: the customer’s browser loads the Angular portal, which runs in private subnets, and verifies the account through the payment API. The portal embeds the provider’s checkout as a sealed iframe: card details are entered inside it and go straight to the provider, and only a signed success or failure result comes back out. The portal records that result through the payment API, a Node.js service running as containers on ECS Fargate, which looks up the account, stores the signed result with sensitive data scrubbed, and emails the customer a receipt, logging each one sent.',
    caption:
      'Target: the provider’s checkout is embedded in the portal as a sealed iframe. Card details are entered inside it and go straight to the provider; only a signed success or failure result comes out. That keeps the portal in PCI DSS SAQ A scope. The API stores each signed result with sensitive data scrubbed, and logs every receipt email. The PHP middleware is replaced by a Node.js payment API running as containers on ECS Fargate in private subnets, deployed by a GitHub Actions pipeline.',
    zone: { x: 368, y: 166, w: 616, h: 304, label: 'our cloud · private subnets' },
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([cx(0), 274], [cx(0), cy(2)], [390, cy(2)]),
      {
        points: [
          [470, 190],
          [470, 104],
        ],
        head: false,
        dashed: true,
      },
      a([530, 104], [530, 190]),
      a([cx(1), 274], [cx(1), 360]),
      a([610, cy(2)], [760, cy(2)]),
      a([590, 360], [590, 318], [cx(2), 318], [cx(2), 274]),
    ],
    cards: [
      card(0, 1, 'Customer browser'),
      card(1, 0, 'Embedded checkout', 'provider iframe · sealed', 'ext', 'card data stays inside'),
      card(1, 1, 'Portal front end', 'Angular · hosts the iframe'),
      card(1, 2, 'Payment API', 'Node.js · ECS Fargate', 'hero'),
      card(2, 2, 'Internal database', 'accounts · scrubbed payment log'),
      card(2, 1, 'Email notifications', 'receipts, each one logged'),
    ],
    labels: [
      lab(252, 210, 126, '1 load portal'),
      lab(142, 312, 120, '2 verify\naccount', 'left'),
      lab(330, 128, 132, '3 pay inside\nthe iframe', 'right'),
      lab(542, 128, 200, '4 signed result\nonly', 'left'),
      lab(512, 300, 70, '5 record', 'left'),
      lab(616, 362, 138, 'look up ·\nlog result'),
      lab(640, 296, 200, '6 email receipt', 'left'),
    ],
  },
  before: {
    description:
      'Current: the customer’s browser loads the Angular portal, which hands off to the provider’s old hosted checkout and gets the result back, then records it through legacy PHP middleware on an ageing, vulnerable server, which uses the internal database and an email relay. The provider is switching the old checkout off.',
    caption:
      'Current: payments run through PHP middleware on an ageing EC2 instance, and the provider is retiring the hosted checkout the portal depends on.',
    zone: { x: 368, y: 166, w: 616, h: 304, label: 'our servers' },
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([470, 190], [470, 104]),
      a([530, 104], [530, 190]),
      a([cx(1), 274], [cx(1), 360]),
      a([610, cy(2)], [760, cy(2)]),
      a([590, 360], [590, 318], [cx(2), 318], [cx(2), 274]),
    ],
    cards: [
      card(0, 1, 'Customer browser'),
      card(1, 0, 'Hosted checkout', 'old version · being retired'),
      card(1, 1, 'Portal front end', 'Angular'),
      card(1, 2, 'Legacy middleware', 'PHP · ageing server · vulnerable', 'legacy'),
      card(2, 2, 'Internal database'),
      card(2, 1, 'Email relay'),
      card(0, 2, 'Sunset deadline', 'old checkout switched off: no move, no payments', 'warn'),
    ],
    labels: [
      lab(252, 210, 126, 'load portal'),
      lab(372, 136, 90, 'hand-off', 'right'),
      lab(542, 136, 120, 'result', 'left'),
      lab(512, 300, 70, 'record', 'left'),
      lab(622, 380, 126, 'read/write'),
      lab(640, 296, 200, 'email receipt', 'left'),
    ],
  },
  steps: [
    'Moving the portal from Secure Acceptance to Unified Checkout, embedded as a sealed iframe.',
    'Rewriting the PHP middleware as a Node.js payment API that records every signed result, scrubbed of sensitive data, and logs each receipt email.',
    'Running it as containers on AWS ECS Fargate in private subnets, shipped by a GitHub Actions → Amazon ECR pipeline.',
    'Planning the cut-over, after which the old server and its vulnerable code are decommissioned.',
  ],
  outcomeTitle: 'Where it stands',
  outcomes: [
    'Underway, ahead of the provider’s July 1, 2027 cut-off for the old checkout.',
    'Card data stays inside the provider’s sealed iframe, keeping the portal in PCI DSS SAQ A scope.',
    'Once cut over, the vulnerable PHP server is retired, not just patched.',
    'Every payment result is logged, scrubbed, so the team can confirm a payment went through without seeing card details.',
  ],
  tradeoffsDraft: true,
  tradeoffs: [
    {
      title: 'Rewrite, not patch',
      body: 'Patching would have kept a codebase nobody wanted to touch on a server we couldn’t easily rebuild. The checkout change meant re-testing the whole payment flow anyway, so rewriting at the same time cost little extra and removed the risk for good. Node.js matched what the team already writes every day, and Fargate left no servers to patch.',
    },
    {
      title: 'Visibility without card data',
      body: 'SAQ A means card details never reach us, so by design we can’t see inside a transaction. Instead the API stores the signed result the provider sends back, scrubbed of anything sensitive, plus a log of every receipt email. That is enough to answer “did my payment go through?” without widening our PCI scope.',
    },
    {
      title: 'What I’d do differently',
      body: 'Push to retire the PHP server on its own merits, earlier. Its security risk alone justified the rewrite, but it took the provider’s sunset to get it prioritised. Legacy risk shouldn’t wait for an outside deadline.',
    },
  ],
};

/* ------------------------------------------------------------- 02 onboarding */

const onboarding: CaseStudy = {
  slug: 'onboarding',
  no: '02',
  navLabel: 'onboarding',
  company: RADIANT,
  period: '2025 — Present',
  title: 'Zero to documented: an onboarding path for the next engineer',
  metric: 'Day 1',
  metricLabel: 'new engineers start from a written path, not from zero — I started from zero',
  card: {
    short: 'Zero to documented: an onboarding path',
    metricLabel: 'new engineers start from a written path, not from zero',
    challenge:
      'When I joined there was no documentation, no architecture diagrams and no onboarding process, and I knew none of the stack. Every new engineer after me would have had to reverse-engineer it the same way.',
    approach: [
      'Mapped every portal, API, database and integration as diagrams in Confluence.',
      'Wrote the setup guide I wish I’d had.',
      'Turned it into an onboarding path, with a feedback loop back into the docs.',
    ],
    tech: ['Confluence', 'Architecture diagrams', 'Technical writing', 'Mentoring'],
  },
  fields: [
    ['My role', 'Team lead: mapped the stack, wrote the docs and designed the onboarding path.'],
    ['Team', TEAM],
    ['Scope', 'Angular portals, Node.js APIs, AWS infrastructure and third-party integrations'],
  ],
  stack: ['Confluence', 'Architecture diagrams', 'Technical writing', 'Mentoring'],
  problem:
    'When I joined there was no documentation, no architecture diagrams and no onboarding process — and I knew none of the stack. Everything I learned came from reading the code and asking around. Every new engineer after me would have had to do the same, so I wrote down what I learned as I went.',
  diagramTitle: 'Where the knowledge lived',
  toggle: ['Before', 'After'],
  after: {
    description:
      'After: a new engineer starts on a written onboarding path. Confluence docs with diagrams of the stack and integrations explain the system, a setup guide gets them running locally, and the path leads to a first pull request with a checklist and a reviewer. Anything that confused them goes back into the docs.',
    caption:
      'After: the system is mapped in Confluence, with diagrams of the stack, the technologies and the integrations. A setup guide gets a new engineer running locally, and a written onboarding path takes them to a first pull request. What confused them goes back into the docs.',
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([610, cy(1)], [760, cy(1)]),
      a([cx(1), 104], [cx(1), 190]),
      a([cx(1), 360], [cx(1), 274]),
      a([cx(2), 190], [cx(2), 104]),
    ],
    cards: [
      card(0, 1, 'New engineer', 'day 1'),
      card(1, 0, 'Confluence space', 'system map · stack · integrations'),
      card(1, 1, 'Onboarding path', 'access → run it → learn it → ship', 'hero'),
      card(1, 2, 'Setup guide', 'accounts · tools · run it locally'),
      card(2, 1, 'First PR', 'checklist + a reviewer'),
      card(2, 0, 'Feedback loop', 'what confused you goes back in the docs', 'ext'),
    ],
    labels: [
      lab(252, 210, 126, 'starts here'),
      lab(512, 136, 120, 'explains', 'left'),
      lab(512, 300, 120, 'gets running', 'left'),
      lab(622, 210, 126, 'ships'),
      lab(882, 136, 110, 'feeds back\ninto docs', 'left'),
    ],
  },
  before: {
    description:
      'Before: a new engineer had no documentation, no architecture diagrams and no onboarding process. The code itself was the only source of truth, and a first contribution came only after reverse-engineering the stack.',
    caption:
      'Before: no docs, no diagrams and no process. The code was the only source of truth, and every new engineer would have had to reverse-engineer the stack the way I did.',
    arrows: [a([240, cy(1)], [390, cy(1)]), a([610, cy(1)], [760, cy(1)])],
    cards: [
      card(0, 1, 'New engineer', 'day 1'),
      card(1, 0, 'Documentation', 'none', 'none'),
      card(1, 1, 'The code itself', 'the only source of truth', 'legacy'),
      card(1, 2, 'Onboarding process', 'none', 'none'),
      card(2, 0, 'Architecture diagrams', 'none', 'none'),
      card(2, 1, 'First contribution', 'after reverse-engineering the stack'),
    ],
    labels: [lab(252, 210, 126, 'reads'), lab(622, 210, 126, 'eventually')],
  },
  steps: [
    'Mapped the stack from scratch: every portal, API, database and integration, drawn as diagrams in Confluence.',
    'Wrote the setup guide I wish I’d had: accounts, tools, environment and running everything locally.',
    'Documented the technologies and third-party integrations, and how deploys and releases work.',
    'Turned it into an onboarding path, with a buddy, a starter ticket and a feedback loop back into the docs.',
  ],
  extra: {
    kind: 'timeline',
    title: 'The onboarding path',
    kicker: 'A new engineer’s first month',
    draft: true,
    stages: [
      {
        when: 'Day 1',
        title: 'Access and the big picture',
        body: 'Accounts for source control, the cloud console, the issue tracker and Confluence. Read the system map: what each portal and API does, and who uses it.',
      },
      {
        when: 'Days 2–3',
        title: 'Run it locally',
        body: 'Clone the portals and APIs, follow the setup guide for environment and tools, and run one full flow end to end, including a test payment in the provider’s sandbox.',
      },
      {
        when: 'Week 1',
        title: 'Learn the map',
        body: 'Walk the architecture diagrams with a buddy: how a request travels from portal to API to database, and which integrations sit on the edges. Shadow a deploy through the pipeline.',
      },
      {
        when: 'Week 2',
        title: 'First pull request',
        body: 'A scoped starter ticket, the PR checklist (tests, lint, screenshots), and a review with a senior engineer.',
      },
      {
        when: 'Weeks 3–4',
        title: 'Ship to production',
        body: 'Own a ticket through QA and staging to a production release, using the release and rollback runbooks.',
      },
      {
        when: 'Day 30',
        title: 'Close the loop',
        body: 'A check-in: anything that was confusing or missing gets written back into the docs, so the next person has it easier.',
      },
    ],
  },
  outcomes: [
    'New engineers start from a written path instead of reverse-engineering the stack.',
    'Knowledge of the system lives in shared docs and diagrams, not in one person’s head.',
    'The docs get better with every hire, through the feedback loop.',
  ],
  tradeoffsDraft: true,
  tradeoffs: [
    {
      title: 'Docs that stay current',
      body: 'Docs go stale when updating them is a separate chore. The rule: a change that alters how something works isn’t done until the page describing it is updated in the same ticket or pull request.',
    },
    {
      title: 'What to write first',
      body: 'With nothing written down, I started with what a newcomer hits first: getting access and running things locally, then the system map. Deep dives on each integration came later, written while I worked on them.',
    },
    {
      title: 'What I’d do differently',
      body: 'Start writing on day one instead of once I understood things. My first-week questions were exactly the ones the next person would have, and some I’d already forgotten by the time I started documenting.',
    },
  ],
};

/* --------------------------------------------------- 03 one-line integration */

const oneLine: CaseStudy = {
  slug: 'one-line-integration',
  no: '03',
  navLabel: 'one-line integration',
  company: 'MediaJel',
  period: '2021 — 2023',
  title: 'From ‘send us your login’ to one line of code',
  metric: '1 line',
  metricLabel: 'to connect a client’s store, replacing shared logins and hand-wired tags',
  card: {
    short: 'From shared logins to one line of code',
    metricLabel: 'to connect a client’s store',
    challenge:
      'Tracking shopper events meant getting into each client’s store: either they sent us their admin login, or we wired every event by hand in their tag manager. Downstream sat a Spark and Scala pipeline whose author had long gone.',
    approach: [
      'Replaced it with one script tag served from a CDN, with adapters for 8+ e-commerce platforms.',
      'Learned the undocumented Spark and Scala enrichment pipeline and designed a debugging path for new jobs.',
      'Integration time cut by 85%+, helping generate $500K+.',
    ],
    tech: ['JavaScript', 'Amazon S3', 'Apache Spark', 'Scala', 'Snowflake'],
  },
  fields: [
    [
      'My role',
      'Solutions Engineer: built the one-line integration and kept the data pipeline running.',
    ],
    ['Scope', '100+ client stores across 8+ e-commerce platforms'],
  ],
  stack: [
    'JavaScript',
    'Amazon S3 + CDN',
    'Snowplow',
    'Apache Spark',
    'Scala',
    'Snowflake',
    'Kibana',
  ],
  problem:
    'To track what shoppers did — page views, scrolls, cart adds and removals, checkouts — we had to get into each client’s store. Either the client sent us their admin login, which is a bad security practice, or we added tracking code event by event through their tag manager. Every new store meant starting again. Downstream, the events landed in a sophisticated Spark and Scala enrichment pipeline whose author had left long before, and nobody fully understood it.',
  diagramTitle: 'How a store got connected',
  toggle: ['Before', 'After'],
  after: {
    description:
      'After: the client pastes one script tag into their store. The tracker script, served from a CDN, loads the adapter for the store’s e-commerce platform from a query parameter, then sends page views, scrolls, cart changes and checkouts to an event collector. Apache Spark jobs written in Scala and scheduled as DAGs turn the raw events into structured, related tables in Snowflake, with logs in Kibana.',
    caption:
      'After: the client pastes one script tag. The script loads from a CDN, picks the adapter for the store’s platform from a query parameter, and sends shopper events to our collector. Spark jobs in Scala, scheduled as DAGs, turn the raw events into structured, related tables in Snowflake, with logs in Kibana.',
    zone: { x: 368, y: 6, w: 616, h: 464, label: 'our platform' },
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([cx(1), 190], [cx(1), 104]),
      a([cx(1), 274], [cx(1), 360]),
      a([610, cy(2)], [760, cy(2)]),
      a([cx(2), 360], [cx(2), 274]),
    ],
    cards: [
      card(0, 1, 'Client’s store', 'pastes one line'),
      card(1, 0, 'Platform adapters', '8+ e-commerce platforms'),
      card(1, 1, 'Tracker script', 'CDN (S3) · ?platform=…', 'hero'),
      card(1, 2, 'Event collector', 'views · scrolls · cart · checkout'),
      card(2, 2, 'Spark enrichment', 'Scala · DAG-scheduled · logs to Kibana'),
      card(2, 1, 'Snowflake', 'structured, related tables'),
    ],
    labels: [
      lab(252, 210, 126, '1 line'),
      lab(512, 136, 140, 'loads the\nright adapter', 'left'),
      lab(512, 300, 120, 'events', 'left'),
      lab(622, 380, 126, 'raw events'),
      lab(882, 300, 110, 'structured', 'left'),
    ],
  },
  before: {
    description:
      'Before: to connect a store, clients handed over their store admin login or tag-manager access, and an engineer wired every tracking event by hand, one store at a time, into a data pipeline nobody fully understood.',
    caption:
      'Before: clients handed over store logins or tag-manager access, and every event on every store was wired by hand, feeding a pipeline nobody fully understood.',
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([cx(0), 190], [cx(0), cy(0)], [390, cy(0)]),
      a([cx(1), 104], [cx(1), 190]),
      a([cx(1), 274], [cx(1), 360]),
      a([610, cy(2)], [760, cy(2)]),
    ],
    cards: [
      card(0, 1, 'Client’s store'),
      card(1, 0, 'Shared passwords', 'client store logins in our hands', 'warn'),
      card(1, 1, 'Our engineer, by hand', 'one store at a time', 'legacy'),
      card(1, 2, 'Custom tags', 'per event, per store, via tag manager'),
      card(2, 2, 'Data pipeline', 'undocumented · author long gone'),
      card(2, 0, 'Every new store', 'start again from scratch', 'none'),
    ],
    labels: [
      lab(150, 40, 230, 'sends admin login', 'left'),
      lab(252, 210, 126, 'or GTM access'),
      lab(512, 136, 120, 'logs in', 'left'),
      lab(512, 300, 140, 'wires each event', 'left'),
      lab(622, 380, 126, 'events'),
    ],
  },
  steps: [
    'Replaced shared logins and hand-wired tags with one script tag, served from Amazon S3 through a CDN.',
    'Built platform adapters, chosen by a query parameter, that capture shopper events on 8+ e-commerce platforms.',
    'Learned the undocumented Spark and Scala enrichment pipeline, and designed a workflow and debugging path for new jobs.',
    'Kept the ETL into Snowflake running: raw events in, structured and related tables out, with logs in Kibana and encryption added to the tracking protocol.',
  ],
  extra: { kind: 'snippet' },
  outcomes: [
    'Integration time cut by at least 85%.',
    'Clients no longer share passwords: connecting a store needs no access to its admin.',
    'Integrations helped generate over $500,000 in revenue.',
  ],
  tradeoffsDraft: true,
  tradeoffs: [
    {
      title: 'One script, many platforms',
      body: 'Every platform keeps carts and checkouts differently. A small shared core (sending, batching, retrying events) with everything platform-specific in its own adapter meant adding a platform couldn’t break the others.',
    },
    {
      title: 'Inheriting the pipeline',
      body: 'With no author to ask, I traced one event from collection to the warehouse, wrote down each stage as I understood it, and checked the Kibana logs to confirm what each job actually did rather than what I assumed.',
    },
    {
      title: 'What I’d do differently',
      body: 'Version the script from the start. Every store loads the same URL, so a bad release reaches every client at once; pinned versions and a staged rollout would have made changes safer.',
    },
  ],
};

/* ------------------------------------------------------------------ 04 ops CLI */

const opsCli: CaseStudy = {
  slug: 'ops-cli',
  no: '04',
  navLabel: 'ops CLI',
  sideProject: true,
  company: 'Accenture',
  period: '2023 — 2025',
  title: 'A terminal inside the terminal: the side project that took the tedium out of ops',
  cardTitle: 'A terminal inside the terminal',
  metric: '200%+',
  metricLabel: 'efficiency gain on the team’s routine ops work',
  card: {
    short: 'A terminal inside the terminal (side project)',
    metricLabel: 'efficiency gain on routine ops work',
    challenge:
      'My job was building and deploying code, monitoring servers and pulling logs, which meant typing commands by hand or waiting on slow web monitoring tools. Nobody asked for a fix, so I built one in my own time.',
    approach: [
      'Built an interactive Bash shell, gated by an allow-list of user IDs, that logs every command.',
      'Shipped commands for server health, config comparisons, build copies and server jobs.',
      'Designed a framework where each verb dispatches to its own scripts, and new ones start from a template.',
    ],
    tech: ['Bash', 'SSH', 'WebLogic'],
  },
  fields: [
    [
      'My role',
      'DevOps engineer. Nobody asked for this tool: I designed and built it in my own time.',
    ],
    ['Team', 'DevOps team managing infrastructure for a leading US telecommunications company'],
    [
      'The day job',
      'Building and deploying code, monitoring servers and pulling logs for the dev team',
    ],
  ],
  stack: ['Bash', 'SSH', 'WebLogic', 'Interactive CLI'],
  problem:
    'My job was simple on paper: build and deploy code, monitor servers, and pull logs for the dev team. In practice that meant doing things by hand in the terminal, or waiting on slow web-based monitoring tools. We had scripts for common jobs, but they were scattered and tedious: find the right one, copy it, tweak it, paste it, repeat. It wasn’t part of my scope to fix that, so I built the fix in my own time.',
  diagramTitle: 'How the work got done',
  toggle: ['Before', 'After'],
  after: {
    description:
      'After: an engineer opens one Bash tool with its own prompt. It checks their user ID against an allow-list, logs every command with who ran it and when, and loads its commands from a framework where each verb dispatches to its own scripts. Commands run over SSH against one server or a whole environment. A new script starts from a template and is registered with one line.',
    caption:
      'After: the team opens one Bash tool with its own prompt. It checks the user ID against an allow-list and logs every command with who ran it and when. Each verb dispatches to its own scripts, which run over SSH against one server or a whole environment, and a new script starts from a template.',
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([cx(1), 190], [cx(1), 104]),
      a([cx(1), 360], [cx(1), 274]),
      a([610, 248], [760, 248]),
      a([610, 206], [690, 206], [690, cy(0)], [760, cy(0)]),
      a([760, cy(2)], [610, cy(2)]),
    ],
    cards: [
      card(0, 1, 'Engineer'),
      card(1, 0, 'Access check', 'allow-listed user IDs · 3 tries'),
      card(1, 1, 'Ops CLI', 'Bash · one prompt for the daily work', 'hero'),
      card(1, 2, 'Command framework', 'verb → dispatcher → script'),
      card(2, 0, 'Command log', 'who ran what, and when'),
      card(2, 1, 'Servers & environments', 'one server or a whole environment'),
      card(2, 2, 'New script', 'copy a template, register one line', 'ext'),
    ],
    labels: [
      lab(252, 210, 126, 'one tool'),
      lab(512, 136, 120, 'checks user', 'left'),
      lab(512, 300, 120, 'loads commands', 'left'),
      lab(622, 252, 126, 'runs over SSH'),
      lab(700, 120, 60, 'logs', 'left'),
      lab(622, 380, 126, 'add'),
    ],
  },
  before: {
    description:
      'Before: to check a server, an engineer waited on slow web monitoring tools; to run a job, they typed commands by hand or found a script, copied it, tweaked it and pasted it into the terminal.',
    caption:
      'Before: the same routine work went through slow web monitoring tools, hand-typed terminal commands, and scripts copied and pasted from wherever they lived.',
    arrows: [
      a([240, cy(1)], [390, cy(1)]),
      a([cx(0), 190], [cx(0), cy(0)], [390, cy(0)]),
      a([cx(0), 274], [cx(0), cy(2)], [390, cy(2)]),
      a([cx(1), 360], [cx(1), 274]),
      a([610, cy(1)], [760, cy(1)]),
      a([610, cy(0)], [cx(2), cy(0)], [cx(2), 190]),
    ],
    cards: [
      card(0, 1, 'Engineer'),
      card(1, 0, 'Web monitoring', 'slow to load', 'legacy'),
      card(1, 1, 'Terminal, by hand', 'type it out every time'),
      card(1, 2, 'Scattered scripts', 'find, copy, tweak, paste', 'legacy'),
      card(2, 1, 'Servers & jobs'),
    ],
    labels: [
      lab(150, 40, 230, 'is it up?', 'left'),
      lab(252, 210, 126, 'commands'),
      lab(142, 312, 120, 'find a\nscript', 'left'),
      lab(512, 300, 120, 'pasted in', 'left'),
      lab(622, 210, 126, 'runs'),
      lab(640, 40, 200, 'polls', 'left'),
    ],
  },
  steps: [
    'In my own time, built an interactive Bash shell with its own prompt and command history, so routine work happened in one place.',
    'Gated it with an allow-list of user IDs, and logged every command with who ran it and when, viewable from inside the tool.',
    'Shipped commands for the daily work: running servers and processes, RAM and disk usage, certificates and data sources, config comparisons that show only the differences, copying builds to staging, and starting, stopping or bouncing servers.',
    'The bigger lift: a framework where each verb dispatches to its own scripts, with shared helpers to target one server or a whole environment, and templates so a new script is a copy, a fill-in and one line to register.',
  ],
  extra: { kind: 'terminal' },
  outcomes: [
    'Efficiency gains of over 200% on routine ops work.',
    'Routine checks from one prompt, instead of waiting on slow web monitoring tools.',
    'Every command logged with who ran it and when.',
    'New scripts start from a template and take one line to register.',
  ],
  tradeoffsDraft: true,
  tradeoffs: [
    {
      title: 'Framework before features',
      body: 'Adding commands one by one would have been faster at first. Building the structure first made every command after it cheaper, and meant anyone could add a command without understanding the whole tool.',
    },
    {
      title: 'Simple auth, on purpose',
      body: 'A plain allow-list of user IDs isn’t strong security, and it didn’t need to be: the tool ran on hosts the team could already reach, and the gate kept it to the team. The command log adds accountability on top.',
    },
    {
      title: 'What I’d do differently',
      body: 'Move the shared boilerplate into one file sooner. Each script still repeats its own setup (paths, colours, log files), so changing it meant touching every script. At a few thousand lines of Bash, I’d also add tests for the shared helpers.',
    },
  ],
};

export const caseStudies: CaseStudy[] = [payments, onboarding, oneLine, opsCli];

/** The case study after this one, wrapping from the last back to the first. */
export function nextOf(cs: CaseStudy): CaseStudy {
  const i = caseStudies.indexOf(cs);
  return caseStudies[(i + 1) % caseStudies.length]!;
}

/** Arrows that carry a moving packet: solid ones, in step order. */
export const flows = (arrows: Arrow[]) => arrows.filter((x) => !x.dashed);
