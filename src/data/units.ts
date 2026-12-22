// Every part of the controller stands for a craft, never for a client: the crafts stay seven while the
// list of works keeps growing. A work names the craft that carried it (`craft` in clients.ts), and any
// number of works can share one. dx/dy: where the label pins, as a share of the controller's on-screen
// width from the middle of the part; left: the label hangs to the left of the pin.
export type Craft = 'product' | 'art' | 'flow' | 'structure' | 'engineering' | 'interaction' | 'systems';
export const crafts: { id: Craft; name: string; line: string; dx: number; dy: number; left: boolean }[] = [
  { id: 'systems', name: 'Systems', line: 'Who can go where', dx: -0.06, dy: -0.05, left: true },
  { id: 'interaction', name: 'Interaction', line: 'Answers at a touch', dx: 0.27, dy: -0.01, left: false },
  { id: 'product', name: 'Product', line: 'The whole thing in your hand', dx: -0.36, dy: 0.03, left: true },
  { id: 'art', name: 'Art direction', line: 'What the eye goes to', dx: 0.07, dy: -0.02, left: false },
  { id: 'engineering', name: 'Engineering', line: 'What runs underneath', dx: 0.2, dy: 0.1, left: false },
  { id: 'flow', name: 'Flow', line: 'Where it takes you', dx: -0.08, dy: 0.05, left: true },
  { id: 'structure', name: 'Structure', line: 'What holds it together', dx: 0.09, dy: 0.05, left: false },
];
export const craftName = Object.fromEntries(crafts.map((c) => [c.id, c.name])) as Record<Craft, string>;
