import { Color, Mesh, MeshStandardMaterial, Vector2, type Object3D } from 'three';

import { getShopItemById } from '@/features/shop/catalog/shop-catalog';
import type { ShopItemId } from '@/features/economy/economy-types';

import type { VehicleConfiguration } from './configuration';
import { createRearLights } from './rear-lights';
import type { VehicleId } from './vehicle-catalog';

type BodyPart = 'body' | 'trim' | 'undertray' | 'window';

type RimRegion = {
  center: Vector2;
  plane: 'xy' | 'yz';
  radius: number;
  maskStart: number;
  maskEnd: number;
};

type SurfaceProfile = {
  bodyPart?: BodyPart;
  rim: boolean;
  rimRegion?: RimRegion;
};

type CustomizedSurface = {
  mesh: Mesh;
  source: MeshStandardMaterial;
  material: MeshStandardMaterial;
  bodyTint: Color;
  rimTint: Color;
  bodyRoughness: { value: number };
  bodyMetalness: { value: number };
  bodyColorEnabled: { value: number };
  rimColorEnabled: { value: number };
  finishEnabled: { value: number };
  profile: SurfaceProfile;
};

type CustomizedMaterial = Omit<CustomizedSurface, 'mesh'>;

const sportsBody = new Set(['root16', 'root10', 'root3', 'root20']);
const sportsTrim = new Set(['root1', 'root6', 'root13']);
const sportsWindowEdges = new Set(['root7', 'root11']);
const sportsWheels = new Set(['root0', 'root17', 'root2', 'root14']);

const vehicleSurfaces: Record<VehicleId, {
  body: ReadonlySet<string>;
  wheels: ReadonlySet<string>;
}> = {
  sports: {
    body: sportsBody,
    wheels: sportsWheels,
  },
  explorer: {
    body: new Set(['root5', 'root15']),
    wheels: new Set(['root2', 'root3', 'root7', 'root12', 'root13']),
  },
  messenger: {
    body: new Set(['root8', 'root5']),
    wheels: new Set(['root2', 'root14', 'root4', 'root13']),
  },
};

const normalizeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');

function findMeshByNormalizedName(scene: Object3D, name: string) {
  let match: Mesh | undefined;
  scene.traverse((object) => {
    if (!match && object instanceof Mesh && normalizeName(object.name) === name) {
      match = object;
    }
  });
  return match;
}

function getRimRegion(
  mesh: Mesh,
  plane: RimRegion['plane'],
  maskStart: number,
  maskEnd: number,
): RimRegion | undefined {
  const positions = mesh.geometry.getAttribute('position');
  if (!positions) {
    console.warn('[vehicle-appearance] No se puede aplicar la máscara del rin sin datos de posición.', {
      meshName: mesh.name,
    });
    return undefined;
  }

  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox;
  if (!bounds) {
    console.warn('[vehicle-appearance] No se puede aplicar la máscara del rin sin límites geométricos.', {
      meshName: mesh.name,
    });
    return undefined;
  }

  const firstAxis = plane === 'xy' ? 'x' : 'y';
  const secondAxis = plane === 'xy' ? 'y' : 'z';
  const center = new Vector2(
    (bounds.min[firstAxis] + bounds.max[firstAxis]) / 2,
    (bounds.min[secondAxis] + bounds.max[secondAxis]) / 2,
  );
  let radius = 0;
  for (let index = 0; index < positions.count; index += 1) {
    const firstPosition = plane === 'xy' ? positions.getX(index) : positions.getY(index);
    const secondPosition = plane === 'xy' ? positions.getY(index) : positions.getZ(index);
    radius = Math.max(
      radius,
      Math.hypot(firstPosition - center.x, secondPosition - center.y),
    );
  }
  if (!Number.isFinite(radius) || radius <= 0) {
    console.warn('[vehicle-appearance] No se puede aplicar la máscara del rin por dimensiones inválidas.', {
      meshName: mesh.name,
    });
    return undefined;
  }

  return { center, plane, radius, maskStart, maskEnd };
}

function getSurfaceProfile(
  vehicleId: VehicleId,
  name: string,
  mesh: Mesh,
  scene: Object3D,
): SurfaceProfile | undefined {
  if (vehicleId === 'sports') {
    const bodyPart: BodyPart | undefined = sportsBody.has(name)
      ? 'body'
      : sportsWindowEdges.has(name)
        ? 'window'
        : sportsTrim.has(name)
          ? name === 'root1' ? 'undertray' : 'trim'
          : undefined;
    const rim = sportsWheels.has(name);
    return bodyPart || rim ? { bodyPart, rim } : undefined;
  }

  const surfaces = vehicleSurfaces[vehicleId];
  const bodyPart = surfaces.body.has(name) ? 'body' : undefined;
  const rim = surfaces.wheels.has(name);
  if (!bodyPart && !rim) return undefined;
  if (!rim) return { bodyPart, rim: false };

  if (vehicleId === 'explorer') {
    const plane = name === 'root7' ? 'xy' : 'yz';
    const reference = name === 'root12'
      ? findMeshByNormalizedName(scene, 'root3')
      : mesh;
    if (!reference) {
      console.warn('[vehicle-appearance] No se encontró la referencia geométrica del rin del Explorador; se conserva el material original.', {
        meshName: mesh.name,
        referenceName: 'root3',
      });
      return undefined;
    }
    const rimRegion = getRimRegion(reference, plane, 1.01, 1.08);
    if (!rimRegion) return undefined;
    return {
      bodyPart,
      rim,
      rimRegion,
    };
  }

  const rimRegion = getRimRegion(mesh, 'yz', 0.80, 0.86);
  if (!rimRegion) return undefined;
  return {
    bodyPart,
    rim,
    rimRegion,
  };
}

function createPaintMask(paintKey: 'red' | 'yellow' | 'blue') {
  if (paintKey === 'red') {
    return `smoothstep(0.15, 0.40, (diffuseColor.r - max(diffuseColor.g, diffuseColor.b)) / max(diffuseColor.r, 0.018))
      * smoothstep(0.010, 0.037, diffuseColor.r)`;
  }

  if (paintKey === 'yellow') {
    return `smoothstep(0.09, 0.36, (min(diffuseColor.r, diffuseColor.g) - diffuseColor.b) / max(max(diffuseColor.r, diffuseColor.g), 0.018))
      * smoothstep(0.010, 0.055, min(diffuseColor.r, diffuseColor.g))`;
  }

  return `smoothstep(0.10, 0.40, (diffuseColor.b - max(diffuseColor.r, diffuseColor.g)) / max(diffuseColor.b, 0.018))
    * smoothstep(0.010, 0.055, diffuseColor.b)`;
}

const paintMasks: Record<VehicleId, string> = {
  sports: createPaintMask('red'),
  explorer: createPaintMask('yellow'),
  messenger: createPaintMask('blue'),
};

function createCustomizedMaterial(
  source: MeshStandardMaterial,
  vehicleId: VehicleId,
  profile: SurfaceProfile,
): CustomizedMaterial {
  const material = source.clone();
  const bodyTint = new Color();
  const rimTint = new Color();
  const bodyRoughness = { value: 0.5 };
  const bodyMetalness = { value: 0.0 };
  const bodyColorEnabled = { value: 0 };
  const rimColorEnabled = { value: 0 };
  const finishEnabled = { value: 0 };
  const paintMask = paintMasks[vehicleId];
  const wheelCenter = profile.rimRegion?.center;
  const wheelRadius = profile.rimRegion
    ? { value: profile.rimRegion.radius }
    : undefined;

  material.customProgramCacheKey = () =>
    `mobile-vehicle-${vehicleId}-${profile.bodyPart ?? 'none'}-${profile.rim}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.workshopBodyTint = { value: bodyTint };
    shader.uniforms.workshopRimTint = { value: rimTint };
    shader.uniforms.workshopBodyRoughness = bodyRoughness;
    shader.uniforms.workshopBodyMetalness = bodyMetalness;
    shader.uniforms.workshopBodyColorEnabled = bodyColorEnabled;
    shader.uniforms.workshopRimColorEnabled = rimColorEnabled;
    shader.uniforms.workshopFinishEnabled = finishEnabled;
    if (wheelCenter && wheelRadius) {
      shader.uniforms.workshopWheelCenter = { value: wheelCenter };
      shader.uniforms.workshopWheelRadius = wheelRadius;
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 workshopPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nworkshopPosition = position;');

    let bodyMask = 'float bodyMask = 0.0;';
    if (profile.bodyPart === 'window') {
      bodyMask = 'float bodyMask = paintPixels * smoothstep(0.018, 0.046, tone);';
    } else if (profile.bodyPart) {
      bodyMask = 'float bodyMask = paintPixels;';
      if (vehicleId === 'sports') {
        bodyMask = `
          float x = abs(workshopPosition.x), y = workshopPosition.y, z = workshopPosition.z;
          float frontGrille = (1.0 - smoothstep(0.150, 0.198, x))
            * smoothstep(0.080, 0.101, y) * (1.0 - smoothstep(0.161, 0.181, y))
            * smoothstep(0.42, 0.67, z);
          float rearGrille = (1.0 - smoothstep(0.151, 0.211, x))
            * (1.0 - smoothstep(0.135, 0.175, y)) * (1.0 - smoothstep(-0.72, -0.50, z));
          float frontRecess = frontGrille * (1.0 - smoothstep(0.014, 0.030, tone));
          float frontLip = smoothstep(0.64, 0.79, z) * smoothstep(0.014, 0.032, tone);
          float bodyMask = paintPixels * (1.0 - max(frontRecess, rearGrille));
          ${profile.bodyPart === 'undertray'
            ? 'bodyMask *= max(frontLip, max(smoothstep(0.325, 0.362, x), smoothstep(0.875, 0.929, abs(z))));'
            : profile.bodyPart === 'trim'
              ? 'bodyMask *= max(frontLip, smoothstep(0.151, 0.191, y));'
              : ''}
        `;
      }
    }

    const rimMask = profile.rimRegion
      ? `
        float wheelRadius = length(workshopPosition.${profile.rimRegion.plane} - workshopWheelCenter) / workshopWheelRadius;
        float geometryRimMask = 1.0 - smoothstep(${profile.rimRegion.maskStart}, ${profile.rimRegion.maskEnd}, wheelRadius);
        ${vehicleId === 'messenger'
          ? `
            float rimChroma = (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))
              - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(tone, 0.018);
            float textureRimMask = (1.0 - paintPixels) * smoothstep(0.055, 0.24, tone)
              * (1.0 - smoothstep(0.20, 0.46, rimChroma));
            float rimMask = max(geometryRimMask, textureRimMask);
          `
          : 'float rimMask = geometryRimMask;'}
        vec3 rimColor = workshopRimTint * clamp(tone * 2.1, 0.22, 1.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, rimColor, rimMask * workshopRimColorEnabled);
      `
      : profile.rim
        ? `
          float rimChroma = (max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b))
            - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(tone, 0.018);
          float rimMask = (1.0 - paintPixels) * smoothstep(0.055, 0.24, tone)
            * (1.0 - smoothstep(0.20, 0.46, rimChroma));
          vec3 rimColor = workshopRimTint * clamp(tone * 2.1, 0.13, 1.12);
          diffuseColor.rgb = mix(diffuseColor.rgb, rimColor, rimMask * workshopRimColorEnabled);
        `
        : '';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 workshopBodyTint;
        uniform vec3 workshopRimTint;
        uniform float workshopBodyRoughness;
        uniform float workshopBodyMetalness;
        uniform float workshopBodyColorEnabled;
        uniform float workshopRimColorEnabled;
        uniform float workshopFinishEnabled;
        ${profile.rimRegion ? 'uniform vec2 workshopWheelCenter;\nuniform float workshopWheelRadius;' : ''}
        varying vec3 workshopPosition;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float tone = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float paintPixels = ${paintMask};
        ${bodyMask}
        ${profile.bodyPart
          ? `
            float bodyColorMask = bodyMask * workshopBodyColorEnabled;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(tone), sqrt(bodyColorMask) * (1.0 - bodyColorMask));
            vec3 bodyColor = workshopBodyTint * clamp(pow(tone / 0.16, 0.47), 0.24, 1.16);
            diffuseColor.rgb = mix(diffuseColor.rgb, bodyColor, bodyColorMask);
          `
          : ''}
        ${rimMask}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, workshopBodyRoughness, bodyMask * workshopFinishEnabled);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, workshopBodyMetalness, bodyMask * workshopFinishEnabled);`,
      );
  };

  return {
    source,
    material,
    bodyTint,
    rimTint,
    bodyRoughness,
    bodyMetalness,
    bodyColorEnabled,
    rimColorEnabled,
    finishEnabled,
    profile,
  };
}

const bodyColorItems = {
  original: 'body-colors:original',
  fallback: '#a82d2c',
} as const;
const originalRimColor = 'rim-colors:original';
const originalPaintFinish = 'paint-finishes:original';

function itemColor(itemId: ShopItemId, fallback: string) {
  const item = getShopItemById(itemId);
  return item?.visual.type === 'swatch' ? item.visual.color : fallback;
}

function finishProperties(finishId: string): { roughness: number; metalness: number } {
  switch (finishId) {
    case 'paint-finishes:glossy':
      return { roughness: 0.2, metalness: 0.08 };
    case 'paint-finishes:matte':
      return { roughness: 0.84, metalness: 0.0 };
    case 'paint-finishes:metallic':
      return { roughness: 0.34, metalness: 0.52 };
    default:
      return { roughness: 0.5, metalness: 0.0 };
  }
}

export function createVehicleAppearance(scene: Object3D, vehicleId: VehicleId = 'sports') {
  const instance = scene.clone();
  const surfaces: CustomizedSurface[] = [];
  const materials = new Map<string, CustomizedMaterial>();

  instance.traverse((object) => {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) return;
    const profile = getSurfaceProfile(
      vehicleId,
      normalizeName(object.name),
      object,
      instance,
    );
    if (!profile) return;

    const source = object.material;
    const rimRegionKey = profile.rimRegion
      ? `:${profile.rimRegion.plane}:${profile.rimRegion.center.x}:${profile.rimRegion.center.y}:${profile.rimRegion.radius}:${profile.rimRegion.maskStart}:${profile.rimRegion.maskEnd}`
      : '';
    const materialKey = `${source.uuid}:${profile.bodyPart ?? 'none'}:${profile.rim}${rimRegionKey}`;
    let customized = materials.get(materialKey);
    if (!customized) {
      customized = createCustomizedMaterial(source, vehicleId, profile);
      materials.set(materialKey, customized);
    }
    surfaces.push({ ...customized, mesh: object });
  });

  const rearLights = vehicleId === 'sports' ? createRearLights() : undefined;
  if (rearLights) instance.add(rearLights.group);

  return {
    instance,
    update(configuration: VehicleConfiguration) {
      const bodyColor = configuration.bodyColor !== bodyColorItems.original;
      const rimColor = configuration.rimColor !== originalRimColor;
      const finish = configuration.paintFinish !== originalPaintFinish;
      const finishValue = finishProperties(configuration.paintFinish);

      for (const surface of surfaces) {
        surface.bodyTint.set(bodyColor
          ? itemColor(configuration.bodyColor, bodyColorItems.fallback)
          : bodyColorItems.fallback);
        surface.rimTint.set(rimColor
          ? itemColor(configuration.rimColor, '#cbd5df')
          : '#cbd5df');
        surface.bodyRoughness.value = finish ? finishValue.roughness : 0.5;
        surface.bodyMetalness.value = finish ? finishValue.metalness : 0.0;
        surface.bodyColorEnabled.value = bodyColor ? 1 : 0;
        surface.rimColorEnabled.value = rimColor ? 1 : 0;
        surface.finishEnabled.value = finish ? 1 : 0;

        const customized =
          (bodyColor || finish) && surface.profile.bodyPart !== undefined ||
          rimColor && surface.profile.rim;
        surface.mesh.material = customized ? surface.material : surface.source;
      }
    },
    dispose() {
      rearLights?.dispose();
      for (const { material } of materials.values()) material.dispose();
    },
  };
}
