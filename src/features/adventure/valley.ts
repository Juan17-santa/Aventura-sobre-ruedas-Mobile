import {
  BackSide, Box3, BoxGeometry, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Object3D, ShaderMaterial, SphereGeometry,
  type Material,
} from 'three';

import { runner } from './runner-config';

const length = runner.segmentLength;
const count = 8;
const period = length * count;
const shoulderWidth = 12;
const decorationEdge = Math.max(shoulderWidth, runner.roadWidth) / 2 + 0.35;
const modular = (value: number, span: number) => ((value % span) + span) % span;
const angular = (z: number) => z * 2 * Math.PI / period;

function terrainHeight(x: number, z: number) {
  const edge = Math.min(1, Math.max(0, (Math.abs(x) - 6) / 17));
  const angle = angular(z);
  const ridge = Math.pow(Math.max(0, Math.sin(angle * 4 + x * 0.16) * 0.46 +
    Math.cos(angle * 7 - x * 0.07) * 0.25 + 0.36), 1.35);
  const foothills = Math.sin(angle * 9 + x * 0.25) * 0.65 + Math.cos(angle * 13 - x * 0.41) * 0.36;
  return -0.09 + edge * (ridge * Math.min(25, Math.abs(x) * 0.49) + foothills - 1.5);
}

export function createValley() {
  const root = new Group();
  const geometries: BufferGeometry[] = [];
  const materials: Material[] = [];
  const dummy = new Object3D();
  const bounds = new Box3();
  const addGeometry = <T extends BufferGeometry>(geometry: T) => { geometries.push(geometry); return geometry; };
  const addMaterial = <T extends Material>(material: T) => { materials.push(material); return material; };
  const box = addGeometry(new BoxGeometry());
  const rock = addGeometry(new IcosahedronGeometry(1, 1));
  const pine = addGeometry(new ConeGeometry(1, 1, 7));
  const trunk = addGeometry(new CylinderGeometry(0.7, 1, 1, 5));
  const terrain = addMaterial(new MeshLambertMaterial({ vertexColors: true }));
  const asphalt = addMaterial(new ShaderMaterial({
    uniforms: { fogTint: { value: new Color('#e4a47d') } },
    vertexShader: `
      varying vec3 p;
      varying float depth;
      void main() {
        p = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        depth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 fogTint;
      varying vec3 p;
      varying float depth;
      void main() {
        vec2 grainCell = floor(p.xz * 520.0);
        float grain = fract(sin(dot(grainCell, vec2(12.9898, 78.233))) * 43758.5453);
        float lane = 1.0 - smoothstep(.05,.16,abs(fract((p.x * 10.8 + 4.95) / 3.3)-.5));
        vec3 base = vec3(.113,.102,.103) + (grain-.5)*.021 - lane*.009;
        gl_FragColor = vec4(mix(base, fogTint, smoothstep(46.0,165.0,depth)),1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const shoulder = addMaterial(new MeshLambertMaterial({ color: '#ae8063' }));
  const stripe = addMaterial(new MeshBasicMaterial({ color: '#fff1ca' }));
  const bark = addMaterial(new MeshLambertMaterial({ color: '#594136' }));
  const needles = addMaterial(new MeshLambertMaterial({ color: '#ffffff', flatShading: true }));
  const stone = addMaterial(new MeshLambertMaterial({ color: '#ffffff', flatShading: true }));
  const water = addMaterial(new MeshBasicMaterial({ color: '#a9d8d1', side: DoubleSide }));
  const whiteWater = addMaterial(new MeshBasicMaterial({ color: '#eff7e5', transparent: true, opacity: 0.65 }));
  const sky = addMaterial(new ShaderMaterial({
    side: BackSide, depthWrite: false,
    vertexShader: `
      varying vec3 skyDirection;
      void main() {
        skyDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 skyDirection;
      void main() {
        vec3 dir = normalize(skyDirection);
        vec3 sun = normalize(vec3(-.24,.17,-1.));
        float a = max(0.,dot(dir,sun));
        vec3 sky = mix(vec3(.88,.42,.21), vec3(.16,.13,.28), smoothstep(-.035,.65,dir.y));
        sky += vec3(.38,.19,.06)*pow(a,16.);
        sky = mix(sky,vec3(1.,.88,.63),smoothstep(.99903,.99922,a));
        float bands = sin(dir.y*93.+sin(dir.x*11.)*.9)*sin(dir.x*8.+dir.y*13.);
        sky += vec3(.13,.075,.04)*smoothstep(.4,.88,bands)*smoothstep(.08,.2,dir.y)*(1.-smoothstep(.25,.5,dir.y));
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  }));
  const dome = new Mesh(addGeometry(new SphereGeometry(290, 24, 14)), sky);
  dome.renderOrder = -10;
  root.add(dome);

  function clearRoad(object: Object3D, geometry: BufferGeometry) {
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    if (!geometry.boundingBox) return;
    object.updateMatrix();
    bounds.copy(geometry.boundingBox).applyMatrix4(object.matrix);
    object.position.x += object.position.x < 0
      ? Math.min(0, -decorationEdge - bounds.max.x)
      : Math.max(0, decorationEdge - bounds.min.x);
  }

  function surface(parent: Group, geometry: BufferGeometry, material: Material,
    x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }

  function terrainSection(index: number) {
    const positions: number[] = [];
    const colors: number[] = [];
    const faces: number[] = [];
    const color = new Color();
    const clay = new Color('#b68b64');
    const forest = new Color('#5c6a47');
    const shale = new Color('#746678');
    const xs = [-96,-72,-56,-43,-34,-27,-22,-17,-13,-10,-7,-6,6,7,10,13,17,22,27,34,43,56,72,96];
    for (let row = 0; row <= 16; row++) {
      const z = -row * length / 16;
      const worldZ = z - index * length;
      for (const [column, x] of xs.entries()) {
        const y = terrainHeight(x, worldZ);
        positions.push(x, y, z);
        const shade = Math.cos(angular(worldZ) * 29 + x * 1.7) * 0.075;
        color.copy(clay).lerp(forest, Math.min(1, Math.abs(x - 2) / 23 + shade))
          .lerp(shale, Math.min(0.82, Math.max(0, y * 0.046))).multiplyScalar(1 + shade);
        colors.push(color.r, color.g, color.b);
        if (!row || !column) continue;
        const end = row * xs.length + column;
        faces.push(end - xs.length - 1, end - xs.length, end, end - xs.length - 1, end, end - 1);
      }
    }
    const geometry = addGeometry(new BufferGeometry());
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    return geometry;
  }

  function instances(parent: Group, geometry: BufferGeometry, material: Material, amount: number,
    place: (index: number) => Color | undefined, keepClear = false) {
    const mesh = new InstancedMesh(geometry, material, amount);
    for (let i = 0; i < amount; i++) {
      dummy.rotation.set(0, 0, 0);
      const color = place(i);
      if (keepClear) clearRoad(dummy, geometry);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      if (color) mesh.setColorAt(i, color);
    }
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }

  const falls: { streak: Object3D; top: number; span: number; offset: number }[] = [];
  const sections = Array.from({ length: count }, (_, index) => {
    const group = new Group();
    root.add(group);
    surface(group, terrainSection(index), terrain, 0, 0, 0);
    surface(group, box, shoulder, 0, -0.061, -length / 2, shoulderWidth, 0.10, length);
    surface(group, box, asphalt, 0, -0.026, -length / 2, runner.roadWidth, 0.052, length);
    instances(group, box, stripe, 18, (i) => {
      if (i < 2) {
        dummy.position.set(i ? -5.08 : 5.08, 0.009, -length / 2);
        dummy.scale.set(0.13, 0.012, length);
      } else {
        dummy.position.set(i % 2 ? -1.65 : 1.65, 0.009, -3 - Math.floor((i - 2) / 2) * 6);
        dummy.scale.set(0.11, 0.012, 2.6);
      }
      return undefined;
    });

    let seed = 859 + index * 1531;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const trees = Array.from({ length: 32 }, (_, i) => {
      const offset = 7.2 + Math.pow(random(), 1.65) * 52;
      const z = -random() * length;
      const height = 1.1 + random() * 4.1;
      // The widest tier has radius height * 0.25, regardless of its yaw.
      const x = (i % 2 ? 1 : -1) * Math.max(offset, decorationEdge + height * 0.25);
      return { x, z, y: terrainHeight(x, z - index * length), height,
        tint: new Color().setHSL(0.23 + random() * 0.18, 0.25 + random() * 0.24, 0.19 + random() * 0.16) };
    });
    instances(group, trunk, bark, trees.length, (i) => {
      const { x, z, y, height } = trees[i];
      dummy.position.set(x, y + height * 0.24, z);
      dummy.scale.set(height * 0.055, height * 0.51, height * 0.055);
      return undefined;
    });
    instances(group, pine, needles, trees.length * 3, (i) => {
      const { x, z, y, height, tint } = trees[Math.floor(i / 3)];
      const tier = i % 3;
      dummy.position.set(x, y + height * (0.48 + tier * 0.16), z);
      dummy.scale.set(height * (0.25 - tier * 0.047), height * 0.46, height * (0.23 - tier * 0.039));
      dummy.rotation.y = i * 1.45;
      return tint;
    });
    instances(group, rock, stone, 28, (i) => {
      const side = i % 2 ? -1 : 1;
      const x = side * (6.4 + random() * 42);
      const z = -random() * length;
      const size = 0.16 + Math.pow(random(), 3) * 3.2;
      dummy.position.set(x, 0, z);
      dummy.scale.set(size, size * 0.67, size * 1.4);
      dummy.rotation.set(random() * 0.6, random() * 6.28, random() * 0.65);
      clearRoad(dummy, rock);
      dummy.position.y = terrainHeight(dummy.position.x, z - index * length) + size * 0.19;
      return new Color().setHSL(0.055 + random() * 0.07, 0.13, 0.34 + random() * 0.22);
    });

    if (index === 2 || index === 5) {
      const x = index === 2 ? 15 : -21;
      const z = -21;
      const base = terrainHeight(x, z - index * length);
      const height = index === 2 ? 12 : 16;
      instances(group, rock, stone, 10, (i) => {
        const side = i % 2 ? 1 : -1;
        dummy.position.set(x + side * (1.5 + random() * 2.4), base + height * (0.29 + random() * 0.29), z - 2 - random() * 3);
        dummy.scale.set(1.4 + random() * 2.4, height * (0.25 + random() * 0.22), 2 + random() * 2);
        dummy.rotation.set(0, random(), side * 0.13);
        return new Color(i % 3 ? '#837580' : '#9b8182');
      }, true);
      const curtain = surface(group, box, water, x, base + height / 2, z + 0.32, 2.6, height, 0.13);
      curtain.rotation.z = -0.035;
      clearRoad(curtain, box);
      clearRoad(surface(group, rock, water, x, base + 0.13, z + 1.5, 3.5, 0.16, 2.1), rock);
      for (let i = 0; i < 7; i++) {
        const streak = surface(group, box, whiteWater, x - 0.85 + i * 0.26,
          base + height - (i + 1) * height / 8, z + 0.44, 0.08 + random() * 0.16, 0.85 + random() * 0.9, 0.04);
        clearRoad(streak, box);
        falls.push({ streak, top: base + height - 1.2, span: height - 2.4, offset: i / 7 });
      }
    }
    return group;
  });

  // Ridge silhouettes stay in the distance; the terrain and trees in front recycle.
  const ridgeMaterial = addMaterial(new MeshBasicMaterial({ vertexColors: true }));
  for (let layer = 0; layer < 3; layer++) {
    const positions: number[] = [];
    const colors: number[] = [];
    const faces: number[] = [];
    const top = new Color(['#82687e', '#9a7686', '#b58b91'][layer]);
    const base = new Color('#dfa285');
    for (let i = 0; i <= 90; i++) {
      const x = (i - 45) * 4.1;
      const h = 6 + layer * 8 + Math.abs(Math.sin(i * .147 + layer)) * (11 + layer * 9) +
        Math.abs(Math.sin(i * .338 - layer)) * 7 + Math.sin(i * .94) * 2.3 + Math.sin(i * 2.14) * 1.4;
      const z = -145 - layer * 27 - Math.sin(i * .12) * 12;
      positions.push(x, -7, z, x, h, z);
      colors.push(base.r, base.g, base.b, top.r, top.g, top.b);
      if (i) faces.push(i*2-2, i*2, i*2+1, i*2-2, i*2+1, i*2-1);
    }
    const geometry = addGeometry(new BufferGeometry());
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    geometry.setIndex(faces);
    root.add(new Mesh(geometry, ridgeMaterial));
  }

  return {
    root,
    update(distance: number, reducedMotion: boolean) {
      for (let i = 0; i < sections.length; i++) {
        sections[i].position.z = length + 12 - modular(i * length - distance, period);
      }
      // The first strip covers the space behind the camera while its content wraps.
      for (const { streak, top, span, offset } of falls) {
        streak.position.y = top - modular(offset + (reducedMotion ? 0 : distance * 0.017), 1) * span;
      }
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
      root.traverse((object) => { if (object instanceof InstancedMesh) object.dispose(); });
    },
  };
}
