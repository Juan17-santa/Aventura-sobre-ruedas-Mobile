import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';

const crossSection = [0, 0.065, 0.17, 0.32, 0.5, 0.68, 0.83, 0.935, 1];

// Contour traced on the two recesses of root.16. Each station stores X, the
// lower and upper edges in Y, and shell depths at the fractions above.
// Use the rear-most depth of both sides and mirror the resulting geometry.
const contour = [
  [0.13475, 0.34426, 0.34809, 90589, 90591, 90592, 90586, 90579, 90571, 90563, 90557, 90554],
  [0.13705, 0.33890, 0.34962, 90709, 90710, 90711, 90704, 90684, 90634, 90587, 90551, 90553],
  [0.14241, 0.32972, 0.34993, 90973, 91006, 91038, 91047, 90939, 90695, 90461, 90365, 90326],
  [0.15159, 0.31976, 0.35039, 91523, 91581, 91600, 91462, 90952, 90262, 89700, 89595, 89836],
  [0.16384, 0.31364, 0.35070, 92143, 92143, 91878, 91046, 89940, 89102, 88958, 89023, 89575],
  [0.17916, 0.31027, 0.35085, 92171, 92057, 91190, 89350, 88796, 88573, 88478, 88611, 89217],
  [0.19753, 0.30859, 0.35024, 91485, 91485, 90400, 88468, 88097, 87868, 87774, 87902, 88514],
  [0.21897, 0.30828, 0.34962, 90464, 90427, 89361, 87479, 87149, 86908, 86830, 86942, 87603],
  [0.24041, 0.30828, 0.34901, 89321, 89317, 88216, 86401, 86048, 85822, 85742, 85825, 86400],
  [0.26184, 0.30905, 0.34840, 88034, 87991, 86761, 85157, 84818, 84574, 84486, 84621, 85088],
  [0.28022, 0.31134, 0.34809, 86774, 86559, 85186, 84000, 83658, 83423, 83327, 83446, 83865],
  [0.29706, 0.31594, 0.34763, 85315, 85138, 84686, 83784, 82655, 82264, 82152, 82239, 82554],
  [0.30931, 0.32283, 0.34702, 83524, 83488, 83386, 83117, 82757, 82270, 81827, 81657, 81696],
  [0.31850, 0.33064, 0.34610, 81758, 81715, 81671, 81595, 81437, 81276, 81133, 81033, 80971],
  [0.32462, 0.33814, 0.34488, 80525, 80488, 80388, 80336, 80277, 80214, 80160, 80118, 80091],
  [0.32646, 0.34044, 0.34350, 80192, 80169, 80126, 80056, 79960, 79879, 79818, 79809, 79803],
];

function createLampSurface() {
  const vertices: number[] = [];
  const border: number[] = [];
  const lens: number[] = [];

  for (const [column, [x, bottom, top, ...depths]] of contour.entries()) {
    for (const [row, fraction] of crossSection.entries()) {
      const y = bottom + (top - bottom) * fraction;
      const crown = Math.sin(Math.PI * fraction) * 0.0007;
      vertices.push(x, y, -depths[row] / 100000 - 0.0035 - crown);
      if (row === 0 || column === 0) continue;

      const edge = row === 1 || row === crossSection.length - 1 || column === 1 || column === contour.length - 1;
      const indices = edge ? border : lens;
      const end = column * crossSection.length + row;
      const start = end - crossSection.length - 1;
      indices.push(start, start + 1, end - 1, start + 1, end, end - 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setIndex([...border, ...lens]);
  geometry.addGroup(0, border.length, 0);
  geometry.addGroup(border.length, lens.length, 1);
  geometry.computeVertexNormals();
  return geometry;
}

export function createRearLights() {
  const group = new Group();
  group.name = 'Deportivo rear lights';
  const surface = createLampSurface();
  const housingMaterial = new MeshStandardMaterial({ color: '#241a1d', roughness: 0.48 });
  const lensMaterial = new MeshPhysicalMaterial({
    color: '#9f0a1a',
    roughness: 0.28,
    metalness: 0,
    clearcoat: 0.68,
    clearcoatRoughness: 0.19,
  });

  for (const side of [-1, 1]) {
    const light = new Group();
    light.name = side < 0 ? 'Deportivo rear light negative X' : 'Deportivo rear light positive X';
    light.scale.x = side;
    light.add(new Mesh(surface, [housingMaterial, lensMaterial]));
    group.add(light);
  }

  return {
    group,
    dispose() {
      surface.dispose();
      housingMaterial.dispose();
      lensMaterial.dispose();
    },
  };
}
