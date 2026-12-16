export type CorexTab = 'overview' | 'capabilities' | 'workspace' | 'customize';

export type CorexAccentKey = 'cyan-violet' | 'electric-cyan' | 'royal-violet';

export interface CorexCapability {
  id: string;
  index: string;
  title: string;
  summary: string;
  metricValue: string;
  metricUnit: string;
  category: string;
  span: 'wide' | 'standard';
  accent: 'cyan' | 'violet';
}

export interface CorexModuleItem {
  id: string;
  name: string;
  description: string;
  domain: 'Automation' | 'Speed' | 'Security';
  enabled: boolean;
  latencyLabel: string;
}

export interface CorexBrandSettings {
  appName: string;
  tagline: string;
  accent: CorexAccentKey;
}

export const DEFAULT_COREX_BRAND: CorexBrandSettings = {
  appName: 'Corex',
  tagline: 'Smart. Fast. Built for Impact.',
  accent: 'cyan-violet',
};

export const COREX_ACCENTS: Record<
  CorexAccentKey,
  {
    label: string;
    primaryHex: string;
    secondaryHex: string;
    gradientText: string;
    buttonBg: string;
    glowRgba: string;
  }
> = {
  'cyan-violet': {
    label: 'Cyan & Violet',
    primaryHex: '#22D3EE',
    secondaryHex: '#8B5CF6',
    gradientText: 'from-white via-[#E0F2FE] to-[#22D3EE]',
    buttonBg: 'bg-gradient-to-r from-[#06B6D4] to-[#7C3AED] hover:brightness-110',
    glowRgba: 'rgba(34, 211, 238, 0.42)',
  },
  'electric-cyan': {
    label: 'Electric Cyan',
    primaryHex: '#22D3EE',
    secondaryHex: '#38BDF8',
    gradientText: 'from-white via-[#CFFAFE] to-[#22D3EE]',
    buttonBg: 'bg-[#0891B2] hover:bg-[#06B6D4]',
    glowRgba: 'rgba(34, 211, 238, 0.48)',
  },
  'royal-violet': {
    label: 'Obsidian Violet',
    primaryHex: '#A78BFA',
    secondaryHex: '#8B5CF6',
    gradientText: 'from-white via-[#EDE9FE] to-[#A78BFA]',
    buttonBg: 'bg-[#7C3AED] hover:bg-[#8B5CF6]',
    glowRgba: 'rgba(139, 92, 246, 0.48)',
  },
};

export const COREX_NAV_ITEMS: { id: CorexTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'customize', label: 'Customize' },
];

export const COREX_HERO_CONTENT = {
  kicker: 'Corex Platform · Precision Architecture',
  headline: 'Built for clarity at full velocity.',
  description:
    'A focused dark-studio workspace that brings automated workflows, instant search, and adaptive modules together in one responsive shell.',
  primaryCta: 'Open Workspace',
  secondaryCta: 'Replay Intro',
  metrics: [
    { label: 'Frame Target', value: '60 fps' },
    { label: 'Response Budget', value: '< 12 ms' },
    { label: 'Architecture', value: 'Modular' },
  ],
};

export const COREX_CAPABILITIES: CorexCapability[] = [
  {
    id: 'adaptive-workflows',
    index: '01.',
    title: 'Adaptive Workflow Engine',
    summary:
      'Compose multi-step triggers and automated pipelines inside clean, isolated modules without touching core shell code.',
    metricValue: '4.2x',
    metricUnit: 'faster execution',
    category: 'Automation',
    span: 'wide',
    accent: 'cyan',
  },
  {
    id: 'compositor-motion',
    index: '02.',
    title: '60fps Motion Pipeline',
    summary:
      'Every transition, shader mist layer, and spring entrance runs strictly on GPU-composited transforms and opacity.',
    metricValue: '0.7s',
    metricUnit: 'header reveal',
    category: 'Performance',
    span: 'standard',
    accent: 'violet',
  },
  {
    id: 'responsive-shell',
    index: '03.',
    title: 'Desktop & Touch Ergonomics',
    summary:
      'Expands across widescreen command grids on desktop while locking thumb-zone navigation within reach on mobile.',
    metricValue: '44px+',
    metricUnit: 'touch targets',
    category: 'Responsive',
    span: 'standard',
    accent: 'cyan',
  },
  {
    id: 'custom-architecture',
    index: '04.',
    title: 'Config-Driven Sections',
    summary:
      'Swap brand titles, accent palettes, navigation tabs, and feature modules directly from one centralized configuration file.',
    metricValue: '100%',
    metricUnit: 'modular',
    category: 'Extensibility',
    span: 'wide',
    accent: 'violet',
  },
];

export const INITIAL_COREX_MODULES: CorexModuleItem[] = [
  {
    id: 'mod-flow',
    name: 'Smart Task Router',
    description: 'Automatically prioritizes incoming triggers based on latency and user context.',
    domain: 'Automation',
    enabled: true,
    latencyLabel: '8 ms avg',
  },
  {
    id: 'mod-cache',
    name: 'Edge State Sync',
    description: 'Synchronizes workspace state instantaneously across desktop and mobile sessions.',
    domain: 'Speed',
    enabled: true,
    latencyLabel: '4 ms avg',
  },
  {
    id: 'mod-guard',
    name: 'Zero-Trust Perimeter',
    description: 'Validates payload schemas and enforces strict boundary checks before execution.',
    domain: 'Security',
    enabled: true,
    latencyLabel: '2 ms check',
  },
  {
    id: 'mod-batch',
    name: 'Parallel Queue Runner',
    description: 'Batches background jobs smoothly without blocking frame rendering or user input.',
    domain: 'Speed',
    enabled: false,
    latencyLabel: '11 ms avg',
  },
];
