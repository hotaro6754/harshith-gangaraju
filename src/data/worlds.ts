// The works page takes the real sites apart. Every layer below was cut from the live public page
// (tools/worlds), so at rest the layers rebuild that page exactly; on scroll they come apart and the
// one thing the site is remembered for stays. `to` is where a layer ends up, as [centre x %, centre y %,
// width %, turn] of a 1440 by 900 page; a layer without `to` flies past the reader and is gone.
import boxes from './worlds.json';
type Box4 = [number, number, number, number]; // x, y, w, h in %
type Pose = [number, number, number, number?];
export interface Layer { id: string; z: number; to?: Pose; m?: Pose; card?: boolean; fill?: [string, Box4] }
export interface World {
  bg: string; ink: string; // page colour and text colour once it is open
  side: 'l' | 'r'; // where the story sits
  set?: string; // which cut of the page is shown first, when it is not the one named after the world
  photo?: boolean; // the site stands on a photograph: the lights come up as it opens
  mock?: { src: string; small: string; at: string }; // the work stands as its mockup instead of its live page
  layers: Layer[];
  alt?: { set: string; bg: string; ink: string; name: string; own: string }; // the same page in its other theme
}
export type Box = { src: string; x: number; y: number; w: number; h: number; pw: number; ph: number };
export const boxOf = (set: string, layer: string) => (boxes as Record<string, Record<string, Box>>)[set]?.[layer];

const paper = '#14130f', ivory = '#f6f1e7';
export const worlds: Record<string, World> = {
  site: {
    bg: '#eae5da', ink: paper, side: 'l', alt: { set: 'siteD', bg: '#0f0e0c', ink: ivory, name: 'Ink', own: 'Paper' },
    layers: [{ id: 'bg', z: 0 }, { id: 'q', z: 2, to: [73, 50, 50, 6], m: [52, 42, 86, 6] }, { id: 'type', z: 3 }, { id: 'ui', z: 4 }],
  },
  cloud: {
    set: 'cloudD', bg: '#0e0d0b', ink: ivory, side: 'r', alt: { set: 'cloud', bg: '#ece8e0', ink: paper, name: 'Light', own: 'Dark' },
    layers: [{ id: 'stack', z: 2, to: [27, 52, 54, -3], m: [54, 46, 98, -3] }, { id: 'type', z: 3 }, { id: 'ui', z: 4 }],
  },
  os: {
    bg: '#f1ede4', ink: paper, side: 'l',
    layers: [
      { id: 'p1', z: 1, to: [60, 36, 22, -13], m: [22, 24, 40, -10] }, { id: 'p2', z: 2, to: [80, 31, 21, 6], m: [70, 18, 38, 7] },
      { id: 'p3', z: 3, to: [66, 71, 21, 5], m: [35, 74, 38, 5] }, { id: 'p4', z: 4, to: [87, 68, 22, 13], m: [80, 70, 40, 12] },
      { id: 'type', z: 5 }, { id: 'ui', z: 6 },
    ],
  },
  panel: {
    set: 'panelL', bg: '#ebe8da', ink: paper, side: 'r', alt: { set: 'panel', bg: '#0c0c0d', ink: ivory, name: 'Dark', own: 'Light' },
    layers: [
      { id: 'side', z: 1 }, { id: 'head', z: 1 }, { id: 'room', z: 2, card: true, to: [26, 25, 50, -4], m: [38, 12, 92, -4] },
      { id: 'cpu', z: 4, card: true, to: [35, 55, 37, 3], m: [60, 62, 66, 3] }, { id: 'mem', z: 3, card: true, to: [12, 63, 21, -7], m: [14, 84, 40, -8] },
      { id: 'disk', z: 5, card: true, to: [19, 85, 23, 4], m: [36, 118, 42, 4] }, { id: 'heat', z: 5, card: true, to: [46, 87, 15, -5], m: [86, 118, 28, -6] },
    ],
  },
  mail: {
    bg: '#0b0c10', ink: ivory, side: 'l',
    layers: [{ id: 'bg', z: 0 }, { id: 'app', z: 2, to: [83, 52, 74, -3], m: [66, 48, 128, -3] }, { id: 'type', z: 3 }, { id: 'ui', z: 4 }],
  },
  toni: {
    bg: '#ec7b50', ink: '#120b08', side: 'l',
    layers: [{ id: 'plate', z: 1, fill: ['#8b8580', [27.3, 26.4, 37.2, 80]], to: [73, 74, 62], m: [54, 58, 122] }, { id: 'word', z: 2 }, { id: 'girl', z: 3, to: [73, 55, 62], m: [54, 34, 88] }, { id: 'type', z: 4 }, { id: 'ui', z: 5 }],
  },
  living: { bg: '#15100c', ink: ivory, side: 'r', photo: true, layers: [{ id: 'bg', z: 0 }, { id: 'type', z: 3 }, { id: 'ui', z: 4 }] },
  bandhan: { bg: '#182a30', ink: ivory, side: 'l', photo: true, layers: [{ id: 'bg', z: 0 }, { id: 'type', z: 3 }, { id: 'ui', z: 4 }] },
  // shown as its mockup, not taken apart
  osb: { bg: '#cfe0f0', ink: paper, side: 'r', mock: { src: '/work/mock/osb.webp', small: '/work/sheet/osb.webp', at: '30% 60%' }, layers: [] },
  avirbhav: {
    bg: '#15060b', ink: '#ffffff', side: 'l', photo: true,
    layers: [
      { id: 'bg', z: 0 }, { id: 'type', z: 3, to: [73, 33, 50, -4], m: [50, 26, 96, -4] }, { id: 'date', z: 3, to: [83, 57, 26, -4], m: [70, 66, 52, -4] },
      { id: 'cta', z: 5, to: [70, 74, 34, 5], m: [38, 102, 66, 5] }, { id: 'tape', z: 4, to: [50, 96, 112], m: [50, 134, 170] }, { id: 'ui', z: 4 },
    ],
  },
  // no page to show: the films carry their own frames, and Zodeck's screens stay private
  films: { bg: '#0a0a0b', ink: ivory, side: 'l', layers: [] },
  zodeck: { bg: '#0c1330', ink: ivory, side: 'l', layers: [] },
};
