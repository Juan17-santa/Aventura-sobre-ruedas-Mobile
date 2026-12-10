import { Color, Mesh, MeshStandardMaterial, type Object3D } from 'three';

import { paints, rims, type VehicleConfiguration } from './configuration';
import { createRearLights } from './rear-lights';

import type { VehicleId } from './vehicle-catalog';

const body = new Set(['root16', 'root10', 'root3', 'root20']);
const trim = new Set(['root1', 'root6', 'root13']);
// The window atlas includes painted pillars and borders alongside the neutral glass.
const windowEdges = new Set(['root7', 'root11']);
const wheels = new Set(['root0', 'root17', 'root2', 'root14']);
const normalizeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

function createMaskedMaterial(source: MeshStandardMaterial, part: 'body' | 'trim' | 'undertray' | 'window' | 'rim') {
  const material = source.clone();
  const tint = { value: new Color() };

  material.customProgramCacheKey = () => 'mobile-vehicle-' + part;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.workshopTint = tint;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 workshopPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nworkshopPosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 workshopTint;\nvarying vec3 workshopPosition;')
      .replace('#include <map_fragment>', `
        #include <map_fragment>
        float tone = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float red = diffuseColor.r;
        float chroma = red - max(diffuseColor.g, diffuseColor.b);
        float paintPixels = smoothstep(0.15, ${part === 'rim' ? '0.48' : '0.40'}, chroma / max(red, 0.018))
          * smoothstep(0.010, ${part === 'rim' ? '0.044' : '0.037'}, red);
        float x = abs(workshopPosition.x), y = workshopPosition.y, z = workshopPosition.z;
        ${part === 'rim' ? `
          float mask = (1.0 - paintPixels) * smoothstep(0.055, 0.24, tone);
          vec3 tintColor = workshopTint * clamp(tone * 2.1, 0.13, 1.12);
        ` : part === 'window' ? `
          // Only red pigment in this material belongs to the painted borders.
          float mask = paintPixels * smoothstep(0.018, 0.046, tone);
          vec3 tintColor = workshopTint * clamp(pow(tone / 0.16, 0.47), 0.24, 1.16);
        ` : `
          float frontGrille = (1.0 - smoothstep(0.150, 0.198, x))
            * smoothstep(0.080, 0.101, y) * (1.0 - smoothstep(0.161, 0.181, y))
            * smoothstep(0.42, 0.67, z);
          float rearGrille = (1.0 - smoothstep(0.151, 0.211, x))
            * (1.0 - smoothstep(0.135, 0.175, y)) * (1.0 - smoothstep(-0.72, -0.50, z));
          // The separate black grille meshes stay intact. Allow bright painted lips
          // in the old front opening exclusion while protecting deep recesses.
          float frontRecess = frontGrille * (1.0 - smoothstep(0.014, 0.030, tone));
          float frontLip = smoothstep(0.64, 0.79, z) * smoothstep(0.014, 0.032, tone);
          float mask = paintPixels * (1.0 - max(frontRecess, rearGrille));
          ${part === 'undertray'
          ? 'mask *= max(frontLip, max(smoothstep(0.325, 0.362, x), smoothstep(0.875, 0.929, abs(z))));'
          : part === 'trim' ? 'mask *= max(frontLip, smoothstep(0.151, 0.191, y));' : ''}
          vec3 tintColor = workshopTint * clamp(pow(tone / 0.16, 0.47), 0.24, 1.16);
        `}
        ${part !== 'rim' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(tone), sqrt(mask) * (1.0 - mask));' : ''}
        diffuseColor.rgb = mix(diffuseColor.rgb, tintColor, mask);
      `);
  };

  return { material, tint: tint.value };
}

export function createVehicleAppearance(
  scene: Object3D,
  vehicleId: VehicleId = 'sports',
) {
  const instance = scene.clone();

  if (vehicleId !== 'sports') {
    return {
      instance,
      update(_config: VehicleConfiguration) {
        // Personalización pendiente para este vehículo.
      },
      dispose() {
        // Los recursos originales pertenecen al cargador.
      },
    };
  }
  const surfaces: ({ mesh: Mesh; source: MeshStandardMaterial; isRim: boolean } & ReturnType<typeof createMaskedMaterial>)[] = [];

  instance.traverse((object) => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) return;
    const name = normalizeName(object.name);
    const isRim = wheels.has(name);
    const part = isRim ? 'rim' : body.has(name) ? 'body' : windowEdges.has(name) ? 'window'
      : trim.has(name) ? (name === 'root1' ? 'undertray' : 'trim') : null;
    if (part) surfaces.push({ mesh: object, source: object.material, ...createMaskedMaterial(object.material, part), isRim });
  });

  const rearLights = createRearLights();
  instance.add(rearLights.group);

  return {
    instance,
    update(config: VehicleConfiguration) {
      const paint = paints.find((option) => option.id === config.paint);
      const rim = rims.find((option) => option.id === config.rims);
      for (const surface of surfaces) {
        const option = surface.isRim ? rim : paint;
        const customized = option && option.id !== 'original';
        if (customized) surface.tint.set(option.color);
        surface.mesh.material = customized ? surface.material : surface.source;
      }
    },
    dispose() {
      rearLights.dispose();
      for (const { material } of surfaces) material.dispose();
    },
  };
}
