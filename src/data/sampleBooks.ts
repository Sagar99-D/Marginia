import type { CoverKey, HighlightColor } from '../types/library';

export interface SampleBookSeed {
  title: string;
  author: string;
  topic: string;
  yearRead: number;
  coverKey: CoverKey;
  summary: string;
  keyPoints: string[];
  initialHighlights: Array<{
    quote: string;
    color: HighlightColor;
    note: string;
  }>;
}

export const SAMPLE_BOOKS: SampleBookSeed[] = [
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    topic: 'Habits',
    yearRead: 2025,
    coverKey: 'habits',
    summary:
      'Meaningful personal change rarely comes from a single dramatic breakthrough. Instead, it emerges from the compounding power of tiny, almost imperceptible improvements repeated every day. Getting just one percent better each day builds a quiet trajectory that only becomes obvious months or years later, when the gap between small habits and drift grows unmistakable.\n\nThe deeper shift behind lasting habits is moving from outcome-based goals to identity-based habits. Goals describe a result you hope to attain, whereas systems describe the daily processes that lead to those results. Every action you repeat becomes a quiet vote for the type of person you wish to become.\n\nTo make a habit stick, James Clear organizes behavior around four practical laws: make it obvious by shaping your environment, make it attractive by pairing hard tasks with immediate rewards, make it easy by lowering friction down to two minutes, and make it satisfying by tracking visible progress.',
    keyPoints: [
      'Small 1% daily improvements compound dramatically over months and years.',
      'Focus on repeatable systems rather than obsessing solely over distant goals.',
      'Every repeated action casts a quiet vote for your long-term identity.',
      'Redesign your environment so good cues are obvious and bad cues stay invisible.',
      'Use the Two-Minute Rule to lower activation energy when starting a new habit.',
    ],
    initialHighlights: [
      {
        quote: 'Every action you repeat becomes a quiet vote for the type of person you wish to become.',
        color: 'amber',
        note: 'Core reminder when motivation dips: focus on showing up, even briefly.',
      },
      {
        quote: 'Goals describe a result you hope to attain, whereas systems describe the daily processes that lead to those results.',
        color: 'mint',
        note: 'Revisit whenever planning quarterly priorities.',
      },
    ],
  },
  {
    title: 'Thinking in Systems',
    author: 'Donella H. Meadows',
    topic: 'Systems',
    yearRead: 2025,
    coverKey: 'systems',
    summary:
      'A system is more than a collection of parts; it is an interconnected set of elements coherently organized to achieve a purpose. Understanding the world through systems means looking past isolated events to uncover the hidden feedback loops, stocks, and flows that quietly steer long-term behavior.\n\nStocks represent accumulations we can observe at any moment, such as water in a bathtub, trust in a team, or cash in a reserve. Flows are the rates that fill or drain those stocks over time. When feedback loops contain delays, even smart people routinely overcorrect and create oscillations they never intended.\n\nMeadows reminds us that the most powerful places to intervene in a complex system are often counterintuitive. Tweaking surface numbers rarely solves structural problems. Far higher leverage comes from improving information flows, clarifying rules, and questioning the underlying mindset or goal that guides the entire system.',
    keyPoints: [
      'Events are merely the surface ripples of underlying system structure.',
      'Stocks change slowly; delays between action and feedback cause overcorrection.',
      'Balancing loops seek stability, while reinforcing loops drive runaway growth or collapse.',
      'Information transparency is often a higher-leverage fix than tweaking raw numbers.',
    ],
    initialHighlights: [
      {
        quote: 'When feedback loops contain delays, even smart people routinely overcorrect and create oscillations they never intended.',
        color: 'sky',
        note: 'Applies to hiring cycles, habit expectations, and product metrics.',
      },
    ],
  },
  {
    title: 'The Creative Act',
    author: 'Rick Rubin',
    topic: 'Creativity',
    yearRead: 2026,
    coverKey: 'craft',
    summary:
      'Creativity is not a rare trait reserved for painters or musicians; it is a way of paying close attention to the world. By slowing down and removing habitual filters, anyone can notice subtle patterns, tensions, and curiosities hiding inside ordinary daily experience.\n\nSeparating the act of making from the act of judging protects fragile ideas during their earliest stages. When an idea is just beginning to take shape, premature criticism crushes possibility before it can reveal what it wants to become. Give yourself permission to explore widely before narrowing down and refining.\n\nConsistency turns fleeting inspiration into lasting craft. Treat your work like a quiet daily practice rather than waiting for a sudden thunderbolt. When you feel stuck, step back, change the scale of your attention, or return to the simple question of what genuinely moves you.',
    keyPoints: [
      'Creativity begins with noticing what others walk past without questioning.',
      'Separate idea generation from editing so criticism never arrives too early.',
      'Treat creative work as a consistent practice, not a passive wait for mood.',
      'The smallest honest detail often carries more weight than forced perfection.',
    ],
    initialHighlights: [
      {
        quote: 'Separating the act of making from the act of judging protects fragile ideas during their earliest stages.',
        color: 'rose',
        note: 'Draft freely first; edit only the next day.',
      },
    ],
  },
  {
    title: 'The Lessons of History',
    author: 'Will & Ariel Durant',
    topic: 'History',
    yearRead: 2024,
    coverKey: 'ideas',
    summary:
      'Distilled from decades spent writing The Story of Civilization, Will and Ariel Durant trace the recurring patterns of geography, biology, economics, and human character across centuries. While technology transforms at astonishing speed, fundamental human desires, rivalries, and social cycles remain surprisingly recognizable.\n\nProgress is neither automatic nor permanent; it is the fragile inheritance of institutions, education, and civic patience accumulated over generations. Every society constantly negotiates the tension between freedom and equality, innovation and tradition, individual ambition and shared responsibility.\n\nReading history does not grant crystal-ball predictions, yet it offers perspective and calm. Knowing how earlier generations navigated upheaval encourages humility, sharpens skepticism toward dramatic slogans, and reminds us that durable solutions tend to be built incrementally.',
    keyPoints: [
      'Technology evolves rapidly, while underlying human nature changes slowly.',
      'Civilization is a fragile inheritance maintained by education and trust.',
      'Freedom and equality remain in perpetual tension that requires balance.',
      'Historical perspective replaces panic with long-term judgment and humility.',
    ],
    initialHighlights: [
      {
        quote: 'Progress is neither automatic nor permanent; it is the fragile inheritance of institutions, education, and civic patience accumulated over generations.',
        color: 'amber',
        note: 'Good anchor quote on why steady stewardship matters.',
      },
    ],
  },
];
