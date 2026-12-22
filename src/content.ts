export type RoleKey = 'writer' | 'designer' | 'researcher' | 'assistant' | 'coach';

export type DoodleKind =
  | RoleKey
  | 'lawyer'
  | 'accountant'
  | 'support'
  | 'teacher'
  | 'coder'
  | 'marketer';

export interface Role {
  key: RoleKey;
  /** Capitalised name used in headings and the giant role word. */
  label: string;
  /** Lowercase name used in the "Make him a" bar. */
  word: string;
  /** Hero + 3D palette. */
  color: string;
  colorDark: string;
  colorLight: string;
  wordColor: string;
  tint: string;
  tintStrong: string;
  ink: string;
  kicker: string;
  title: string;
  description: string;
  tags: string[];
}

export const AUTHOR = 'Vikas Katta';
export const EMAIL = 'asdfnewbie@gmail.com';
export const PHONE = '9515621751';
export const MAILTO = `mailto:${EMAIL}?subject=Get%20Jeq`;

export const LOGIN_PATH = '/login';
export const DOWNLOAD_PATH = '/download';
/** Set this to the real Windows 11 installer URL when it ships; empty keeps the download button disabled. */
export const DOWNLOAD_URL = '';

export const SOCIALS = [
  { id: 'linkedin', label: 'LinkedIn', handle: 'vikas-katta', href: 'https://www.linkedin.com/in/vikas-katta-a7b56b329/' },
  { id: 'x', label: 'X', handle: '@zer00iiii', href: 'https://x.com/zer00iiii' },
  { id: 'instagram', label: 'Instagram', handle: '@v1ky.pnl', href: 'https://www.instagram.com/v1ky.pnl/' },
] as const;

/** Keeps a typed role short, lowercase and safe to render. */
export function normalizeRole(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9 '-]/g, '')
    .replace(/^['-]+|['-]+$/g, '')
    .slice(0, 16)
    .trim();
}

export const ROLES: Role[] = [
  {
    key: 'writer',
    label: 'Writer',
    word: 'writer',
    color: '#ff6a5c',
    colorDark: '#b83733',
    colorLight: '#ffb39b',
    wordColor: '#fff7e2',
    tint: '#ffe7df',
    tintStrong: '#ffc9bb',
    ink: '#4a1813',
    kicker: 'As a writer',
    title: 'Sounds like you, only tidier.',
    description:
      'Hand him a pile of notes, a rough draft or a blank page. He shapes it into something clear, keeps your voice, and shows you what he changed.',
    tags: ['First drafts', 'Tight edits', 'Tone that fits'],
  },
  {
    key: 'designer',
    label: 'Designer',
    word: 'designer',
    color: '#8c6bff',
    colorDark: '#5433c4',
    colorLight: '#c2adff',
    wordColor: '#ffe8a3',
    tint: '#ece5ff',
    tintStrong: '#d5c8ff',
    ink: '#2a185e',
    kicker: 'As a designer',
    title: 'Makes it look like it belongs together.',
    description:
      'He turns a plain brief into a clean layout, picks colours that get along, and explains every choice so you can push back.',
    tags: ['Layouts', 'Colour & type', 'Honest critique'],
  },
  {
    key: 'researcher',
    label: 'Researcher',
    word: 'researcher',
    color: '#2f8fe8',
    colorDark: '#0f5fae',
    colorLight: '#8bc8ff',
    wordColor: '#fff7e2',
    tint: '#ddeeff',
    tintStrong: '#b8dcff',
    ink: '#0d2b54',
    kicker: 'As a researcher',
    title: 'Reads the long version so you don’t have to.',
    description:
      'He digs through reports, PDFs and open tabs, keeps the receipts attached, and tells you plainly when the evidence is thin.',
    tags: ['Source-backed briefs', 'Comparisons', 'Fine-print checks'],
  },
  {
    key: 'assistant',
    label: 'Assistant',
    word: 'assistant',
    color: '#16b58a',
    colorDark: '#08775d',
    colorLight: '#7fe5c8',
    wordColor: '#fff7e2',
    tint: '#d8f5ec',
    tintStrong: '#aee9d8',
    ink: '#0b382e',
    kicker: 'As an assistant',
    title: 'Keeps the day moving without taking over.',
    description:
      'He plans your morning, drafts the replies you have been avoiding, and stops to ask before anything sends, spends or deletes.',
    tags: ['Inbox drafts', 'Weekly plans', 'Gentle nudges'],
  },
  {
    key: 'coach',
    label: 'Coach',
    word: 'coach',
    color: '#ff5b98',
    colorDark: '#bd2b68',
    colorLight: '#ffa6c7',
    wordColor: '#fff7e2',
    tint: '#ffe2ee',
    tintStrong: '#ffc2d9',
    ink: '#4c1230',
    kicker: 'As a coach',
    title: 'One next step, not a whole lecture.',
    description:
      'He breaks a big goal into something you can do this week, remembers what you tried, and tells you the truth without making it heavy.',
    tags: ['Practice plans', 'Useful feedback', 'Check-ins'],
  },
];

export type CrewId =
  | 'scout'
  | 'blueprint'
  | 'forge'
  | 'pixel'
  | 'probe'
  | 'sentinel'
  | 'wrench'
  | 'quill'
  | 'ledger'
  | 'echo';

export interface CrewMember {
  id: CrewId;
  /** Short name shown on the card and the figure label. */
  name: string;
  /** What they do, in two or three words. */
  role: string;
  /** One line, said like a friend would. */
  line: string;
  description: string;
  skills: string[];
  /** Each friend keeps their own colour, the same one used in Team Zero. */
  color: string;
  colorDark: string;
  colorLight: string;
  ink: string;
  tint: string;
  tintStrong: string;
}

/**
 * Team Zero: the ten friends behind Jeq. Each one has a colour, a craft and a
 * jelly of their own. The 3D crew scene and the engine's built-in agent roster
 * (`engine/app/agents/crew.py`) both follow this list.
 */
export const CREW: CrewMember[] = [
  {
    id: 'scout',
    name: 'Scout',
    role: 'Researcher',
    line: 'Goes and looks.',
    description:
      'Reads the repo, the docs and the fine print, then comes back with the answer and the receipts.',
    skills: ['Codebase recon', 'Source-backed briefs', 'Web research'],
    color: '#4cc9f0',
    colorDark: '#0c80a8',
    colorLight: '#a7e7fb',
    ink: '#134453',
    tint: '#def5fc',
    tintStrong: '#a8e6fa',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    role: 'Architect',
    line: 'Draws the map first.',
    description:
      'Works out how a thing should be built before anyone builds it: the shape, the seams and the tradeoff we said yes to.',
    skills: ['System design', 'Data shapes', 'Tradeoffs'],
    color: '#b388eb',
    colorDark: '#6a3fc9',
    colorLight: '#d8c0f7',
    ink: '#2f1353',
    tint: '#ebe0fa',
    tintStrong: '#cdaff4',
  },
  {
    id: 'forge',
    name: 'Forge',
    role: 'Builder',
    line: 'Turns plans into working code.',
    description:
      'Writes the feature, matches the style already in the house, and leaves the build green when he’s done.',
    skills: ['Features', 'Refactors', 'Clean diffs'],
    color: '#f77f00',
    colorDark: '#a85000',
    colorLight: '#ffb15e',
    ink: '#533413',
    tint: '#feeedd',
    tintStrong: '#fdd2a5',
  },
  {
    id: 'pixel',
    name: 'Pixel',
    role: 'Interface',
    line: 'Makes it feel right in the hand.',
    description:
      'Shapes the layout, the states and the motion — including the empty ones nobody remembers to design.',
    skills: ['UI & layout', 'Motion', 'Accessibility'],
    color: '#ff5d8f',
    colorDark: '#c42a5e',
    colorLight: '#ffb8ce',
    ink: '#531327',
    tint: '#fedde7',
    tintStrong: '#fda5c0',
  },
  {
    id: 'probe',
    name: 'Probe',
    role: 'Test engineer',
    line: 'Trusts evidence, not vibes.',
    description:
      'Writes the tests that matter, reproduces the bug first, and tells you plainly what is actually verified.',
    skills: ['Tests & QA', 'Reproductions', 'Edge cases'],
    color: '#06d6a0',
    colorDark: '#04886a',
    colorLight: '#7ff2d4',
    ink: '#135342',
    tint: '#ddfef5',
    tintStrong: '#a5fde6',
  },
  {
    id: 'sentinel',
    name: 'Sentinel',
    role: 'Security',
    line: 'Looks where an attacker would.',
    description:
      'Checks what crosses a boundary, what leaks, and what is trusted too easily — then rates it honestly.',
    skills: ['Threat modelling', 'Security review', 'Secrets hygiene'],
    color: '#ef476f',
    colorDark: '#b01f44',
    colorLight: '#faa2b7',
    ink: '#531322',
    tint: '#fcdee5',
    tintStrong: '#f9a9bc',
  },
  {
    id: 'wrench',
    name: 'Wrench',
    role: 'Debugger',
    line: 'Finds the real cause.',
    description:
      'Keeps going until the mechanism makes sense, then makes the smallest fix that actually holds.',
    skills: ['Debugging', 'Root cause', 'Performance'],
    color: '#ffd166',
    colorDark: '#d99a1a',
    colorLight: '#ffe9b3',
    ink: '#534013',
    tint: '#fef4dd',
    tintStrong: '#fde2a5',
  },
  {
    id: 'quill',
    name: 'Quill',
    role: 'Writer',
    line: 'Says it plainly.',
    description:
      'Turns working code and tangled notes into docs a tired person can follow the first time.',
    skills: ['Docs & READMEs', 'Changelogs', 'Plain language'],
    color: '#ffb4a2',
    colorDark: '#d1644f',
    colorLight: '#ffd6cc',
    ink: '#532013',
    tint: '#fee3dd',
    tintStrong: '#fdb6a5',
  },
  {
    id: 'ledger',
    name: 'Ledger',
    role: 'Tooling',
    line: 'Keeps the build boring.',
    description:
      'Owns the scripts, the pipeline and the versions — and always knows how to undo what he just did.',
    skills: ['Build & CI', 'Scripts', 'Rollbacks'],
    color: '#8ecae6',
    colorDark: '#3d8fb5',
    colorLight: '#c2e4f4',
    ink: '#133e53',
    tint: '#e2f1f9',
    tintStrong: '#b2dcf0',
  },
  {
    id: 'echo',
    name: 'Echo',
    role: 'Reviewer',
    line: 'Tells you the truth, kindly.',
    description:
      'Reads the work like a sharp friend would, then says ship it, fix these three things, or start over.',
    skills: ['Code review', 'Second opinions', 'Fresh eyes'],
    color: '#90be6d',
    colorDark: '#567f38',
    colorLight: '#c5e1b0',
    ink: '#30471f',
    tint: '#ecf4e6',
    tintStrong: '#cee5be',
  },
];

export const CREW_INTRO = {
  eyebrow: 'The crew',
  titleLead: 'Ten friends,',
  titleEm: 'one Jeq.',
  lede: 'Jeq learned his craft from ten friends. Each has a colour, a job and a jelly of his own. Pick one and say hello.',
};

/** Every place the site names a model or provider links to the real thing. */
export interface ModelLink {
  label: string;
  href: string;
}

/** Ordered as shown on the model chips; the linkifier sorts longest-first. */
export const MODEL_LINKS: ModelLink[] = [
  { label: 'Ollama', href: 'https://ollama.com' },
  { label: 'LM Studio', href: 'https://lmstudio.ai' },
  { label: 'OpenAI', href: 'https://openai.com' },
  { label: 'Anthropic', href: 'https://www.anthropic.com' },
  { label: 'Gemini', href: 'https://gemini.google.com' },
  { label: 'OpenAI-compatible', href: 'https://platform.openai.com/docs/api-reference' },
];

export interface DayBlock {
  id: 'lawyer' | 'accountant' | 'support' | 'teacher';
  kind: DoodleKind;
  time: string;
  title: string;
  user: string;
  body: string;
  get: string;
  /** Which side the illustration sits on at desktop width. */
  visual: 'left' | 'right';
}

export const DAY_BLOCKS: DayBlock[] = [
  {
    id: 'lawyer',
    kind: 'lawyer',
    time: '9 am',
    title: 'He turns into a lawyer.',
    user: 'Before I sign this lease, tell me what I’m missing.',
    body: 'He reads all fourteen pages, flags the two clauses that could cost you, and rewrites them in plain English.',
    get: 'A one-page list of what to ask for, with page numbers.',
    visual: 'left',
  },
  {
    id: 'accountant',
    kind: 'accountant',
    time: '11 am',
    title: 'He turns into an accountant.',
    user: 'Did March actually make us money?',
    body: 'He tidies the receipts, checks them against the bank feed, and catches the flour supplier who billed you twice.',
    get: 'One clear number, plus the three things that moved it.',
    visual: 'right',
  },
  {
    id: 'support',
    kind: 'support',
    time: '2 pm',
    title: 'He turns into a support agent.',
    user: 'Can you clear the gluten-free questions out of this morning’s inbox?',
    body: 'He checks the bakery’s own ingredient notes and drafts warm, careful replies about cross-contact — never promising more than you can back up.',
    get: 'Ready-to-send replies, each tagged with the note he used.',
    visual: 'left',
  },
  {
    id: 'teacher',
    kind: 'teacher',
    time: '6 pm',
    title: 'He turns into a teacher.',
    user: 'Fractions still aren’t clicking for my daughter. Can you help?',
    body: 'He cuts a pretend pizza into eighths, lets her get one wrong, and asks the one question that makes it click.',
    get: 'A ten-minute practice plan and three problems she can do on her own.',
    visual: 'right',
  },
];

export const SPLIT_STEPS = [
  {
    title: 'Give him the whole job.',
    body: 'One sentence is enough. Say what done looks like and when you need it.',
  },
  {
    title: 'He splits into a team.',
    body: 'Scout, Blueprint, Forge and the rest of the crew peel off him, agree on the plan, and work side by side.',
  },
  {
    title: 'They melt back into one.',
    body: 'You get one tidy result - not ten folders and a headache. Anything that sends or spends still waits for your yes.',
  },
];

export const TRUST_CARDS = [
  {
    id: 'work',
    title: 'He shows his work.',
    body: 'Every answer keeps its sources close — file, page or link — so you can check the reasoning yourself.',
  },
  {
    id: 'own',
    title: 'He owns up.',
    body: 'If the evidence is thin, he says so plainly and tells you what he would need to be sure.',
  },
  {
    id: 'forget',
    title: 'He forgets when you ask.',
    body: 'Tell him to drop a memory and it is gone. Local-first means your files stay on your PC; when you pick a cloud model, only what you send leaves it.',
  },
];

export const FAQS = [
  {
    q: 'Can I use him today?',
    a: 'Not as a finished app. Jeq is in active development: the engine foundation and desktop shell are in place, and the Windows 11 installer is still being built. Email us to join the early list and tell us who you would want him to be.',
  },
  {
    q: 'Why is he made of jelly?',
    a: 'Because a good assistant should be one thing that changes shape, not a shelf full of separate bots. Jelly bends, splits and melts back together. So does Jeq.',
  },
  {
    q: 'Why one agent instead of sixteen?',
    a: 'Sixteen bots means sixteen places to repeat yourself, sixteen sets of instructions and sixteen bills. Jeq keeps one memory and one relationship with you. He runs on your Windows PC, connects to the models you already use — local ones like Ollama or LM Studio, or cloud ones with your own key — and picks up the right specialist skill for the job in front of him.',
  },
  {
    q: 'How many can he split into?',
    a: 'For a big job he can fan out into his whole crew - Scout, Blueprint, Forge, Pixel, Probe, Sentinel, Wrench, Quill, Ledger and Echo - then bring the work back as one answer. How many he brings in depends on the job and the model you connect.',
  },
  {
    q: 'What can I do with him here?',
    a: 'This page is a preview of how he will work, not the app itself. Try the roles, click through the approval demo and watch the team split. There is nothing to download yet; the early list is open by email.',
  },
  {
    q: 'How is the page made?',
    a: 'It is hand-built with React, Three.js and Motion. Jeq himself is an original procedural 3D character — no stock art, no copied assets. The site is fully static, and nothing you do here is tracked or sent anywhere.',
  },
];
