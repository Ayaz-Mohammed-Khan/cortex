/**
 * Subjects: the layer above tracks.
 *
 * Cortex groups its tracks (the top-level folders of `content/`, one per
 * roadmap step) into SUBJECTS such as Data Science or Computer Networking. A
 * subject owns a roadmap; its tracks are exactly the roadmap's spine labels, so
 * membership is derived from data rather than from folder nesting. That keeps
 * every existing lesson URL (`/notes/<track>/<lesson>`) stable and leaves the
 * Obsidian vault's folder layout untouched.
 *
 * A subject with a roadmap gets pages (`/<slug>` and `/<slug>/map`). `live`
 * subjects have lessons. `planned` subjects have none yet: one with a roadmap
 * shows its syllabus with every track marked planned (MLOps, whose track moved
 * out of Data Science); one without a roadmap appears only in the subject menu
 * and on the home page as an honest "what is coming" entry. Nothing is invented.
 *
 * To add a subject: add its roadmap under `src/data/`, add an entry here with
 * `status: 'live'` and its roadmap, then create content folders named after its
 * track labels. Track labels must be unique across subjects.
 */
import { spine, phases } from './roadmap';
import { mlopsSpine, mlopsPhases } from './roadmap-mlops';
import type { Phase, Step } from './roadmap';

export type SubjectStatus = 'live' | 'planned';

export interface Subject {
  /** Short stable key. Also selects the subject hue token `--s-<id>`. */
  id: string;
  /** URL segment of the subject page, e.g. `data-science` -> `/data-science`. */
  slug: string;
  name: string;
  /** One sentence shown under the subject name. */
  blurb: string;
  status: SubjectStatus;
  /** The subject's roadmap. Required for `live` subjects; optional for planned ones. */
  roadmap?: { spine: Step[]; phases: Phase[] };
}

export const SUBJECTS: Subject[] = [
  {
    id: 'ds',
    slug: 'data-science',
    name: 'Data Science',
    blurb:
      'Python, statistics, and machine learning, built up from first principles to models you can defend.',
    status: 'live',
    roadmap: { spine, phases },
  },
  {
    id: 'net',
    slug: 'computer-networking',
    name: 'Computer Networking',
    blurb: 'How data moves between machines, from a single packet to production traffic.',
    status: 'planned',
  },
  {
    id: 'sys',
    slug: 'systems',
    name: 'Systems & OS',
    blurb: 'Processes, memory, files, and the kernel underneath every program you run.',
    status: 'planned',
  },
  {
    id: 'mlo',
    slug: 'mlops',
    name: 'MLOps & Infrastructure',
    blurb: 'Serving, monitoring, and scaling models once they leave the notebook.',
    status: 'planned',
    roadmap: { spine: mlopsSpine, phases: mlopsPhases },
  },
  {
    id: 'sw',
    slug: 'software-design',
    name: 'Software Design',
    blurb: 'APIs, data modeling, testing, and building systems that last.',
    status: 'planned',
  },
];

export const LIVE_SUBJECTS = SUBJECTS.filter((s) => s.status === 'live' && s.roadmap);
/** Subjects that have a roadmap, and so get a subject page and map (live or planned). */
export const ROADMAP_SUBJECTS = SUBJECTS.filter((s) => s.roadmap);

/** The subject whose roadmap lists `trackLabel`, if any. */
export function subjectForTrack(trackLabel: string): Subject | undefined {
  const key = trackLabel.trim().toLowerCase();
  return ROADMAP_SUBJECTS.find((s) =>
    s.roadmap!.spine.some((step) => (step.match ?? step.label).trim().toLowerCase() === key),
  );
}

/** Phase index and phase of a track within its subject's roadmap. */
export function phaseOfTrack(
  subject: Subject,
  trackLabel: string,
): { index: number; phase: Phase } | undefined {
  const phasesList = subject.roadmap?.phases ?? [];
  const index = phasesList.findIndex((p) => p.tracks.includes(trackLabel));
  return index >= 0 ? { index, phase: phasesList[index]! } : undefined;
}

/** 1-based position of a track in its subject's spine (study order). */
export function trackNumber(subject: Subject, trackLabel: string): number {
  const i = subject.roadmap?.spine.findIndex((s) => s.label === trackLabel) ?? -1;
  return i + 1;
}
