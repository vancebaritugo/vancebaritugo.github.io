/**
 * Skill evidence: for every skill listed on the page, find where it was
 * actually used — which role bullet, project or case study names it.
 *
 * Runs at build time only. The result is static markup, so the "click a skill
 * to see the proof" panel costs no runtime matching and works from the HTML.
 */
import { resume, slugify } from '../data/resume';

export type Segment = { text: string; match: boolean };

export type Evidence = {
  /** Where it was used: "Lead Full Stack Engineer · Radiant Global Logistics, Inc." */
  source: string;
  href: string;
  /** The sentence that proves it, split so the matched term can be marked. */
  snippet: Segment[] | null;
};

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build one regex for a skill.
 *
 * The skill's own name must match as a whole token — `Java` must not light up
 * on "JavaScript", `C` must not match "C#" or "C++", `React` must not match
 * "Preact". Aliases match as word prefixes, so `mentor` covers "Mentored" (and the whole word is marked).
 */
function matcher(skill: string): RegExp {
  const name = skill.replace(/\s*\(.*\)\s*$/, '').trim();
  const parts = [`(?<![\\w#+.])${escape(name)}(?![\\w#+])`];
  for (const alias of resume.skillAliases[skill] ?? []) {
    parts.push(`(?<![\\w])${escape(alias)}\\w*`);
  }
  return new RegExp(parts.join('|'), 'gi');
}

function split(text: string, pattern: RegExp): Segment[] {
  const segments: Segment[] = [];
  // matchAll starts from the regex's lastIndex, which a prior .test() moved.
  pattern.lastIndex = 0;
  let last = 0;
  for (const found of text.matchAll(pattern)) {
    const index = found.index ?? 0;
    if (index > last) segments.push({ text: text.slice(last, index), match: false });
    segments.push({ text: found[0], match: true });
    last = index + found[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return segments;
}

const test = (pattern: RegExp, text: string) => {
  pattern.lastIndex = 0;
  return pattern.test(text);
};

/** At most this many bullets per source, so one role cannot flood the panel. */
const PER_SOURCE = 2;

export function evidenceFor(skill: string): Evidence[] {
  const pattern = matcher(skill);
  const found: Evidence[] = [];

  for (const study of resume.caseStudies) {
    const text = [study.title, study.summary, ...study.approach, ...study.tech].join(' ');
    if (!test(pattern, text)) continue;
    const sentence = [study.summary, ...study.approach].find((line) => test(pattern, line));
    found.push({
      source: `Case study · ${study.title}`,
      href: `#case-${study.slug}`,
      snippet: sentence ? split(sentence, pattern) : null,
    });
  }

  for (const job of resume.experience) {
    const source = `${job.role} · ${job.company}`;
    const href = `#exp-${slugify(job.company)}`;
    const bullets = job.bullets.filter((bullet) => test(pattern, bullet)).slice(0, PER_SOURCE);
    if (bullets.length) {
      bullets.forEach((bullet) => found.push({ source, href, snippet: split(bullet, pattern) }));
    } else if (job.tech.some((item) => test(pattern, item))) {
      found.push({ source, href, snippet: null });
    }
  }

  for (const project of resume.projects) {
    const source = `Project · ${project.name}`;
    const href = `#proj-${slugify(project.name)}`;
    if (test(pattern, project.blurb)) {
      found.push({ source, href, snippet: split(project.blurb, pattern) });
    } else if (project.tech.some((item) => test(pattern, item))) {
      found.push({ source, href, snippet: null });
    }
  }

  return found;
}
