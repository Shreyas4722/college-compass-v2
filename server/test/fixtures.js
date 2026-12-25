// A(0,0) - B(east) - C(north of B), plus a long detour A - D - C. Made up for tests.
export const gridNetwork = {
  nodes: { A: [77.709, 12.73], B: [77.71, 12.73], C: [77.71, 12.731], D: [77.707, 12.732] },
  edges: [
    { a: 'A', b: 'B', kind: 'service', name: 'Main Road' },
    { a: 'B', b: 'C', kind: 'footway' },
    { a: 'A', b: 'D', kind: 'footway' },
    { a: 'D', b: 'C', kind: 'footway' },
  ],
}
