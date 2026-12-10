import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Box3, Mesh, MeshStandardMaterial, Sphere, Texture } from 'three';
import type { BufferGeometry, Material, Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vehicleCatalog, type VehicleId, } from '@/vehicles/vehicle-catalog';

function getResources(scene: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      geometries.add(object.geometry);
      for (const material of [object.material].flat()) {
        materials.add(material);
      }
    }
  });
  return { geometries, materials };
}

export function disposeVehicle(scene: Object3D) {
  const { geometries, materials } = getResources(scene);
  const textures = new Set<Texture>();
  for (const material of materials) {
    for (const property of Object.values(material)) {
      if (property instanceof Texture) textures.add(property);
    }
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  for (const geometry of geometries) geometry.dispose();
}

export type VehicleStage = 'asset' | 'read' | 'parse' | 'textures';

export async function loadVehicle(

  vehicleId: VehicleId,
  onStage: (stage: VehicleStage) => void,
) {
  const vehicleAsset = vehicleCatalog[vehicleId].asset;
  const startedAt = performance.now();
  onStage('asset');
  const asset = await Asset.fromModule(vehicleAsset).downloadAsync();
  if (!asset.localUri) throw new Error('No se encontró el archivo GLB en el dispositivo.');
  const assetMs = performance.now() - startedAt;

  onStage('read');
  const readStart = performance.now();
  // Read binary directly. Fiber Native still adapts the embedded textures to Expo GL.
  const bytes = await new File(asset.localUri).arrayBuffer();
  const readMs = performance.now() - readStart;

  onStage('parse');
  let textureStart = 0;
  let textureEnd = 0;
  const loader = new GLTFLoader();
  loader.register((parser) => ({
    name: 'vehicle-texture-timing',
    async loadTexture(index) {
      if (textureStart === 0) {
        textureStart = performance.now();
        textureEnd = textureStart;
        onStage('textures');
      }
      try {
        return await parser.loadTexture(index);
      } finally {
        textureEnd = performance.now();
      }
    },
  }));
  const glbStart = performance.now();
  const { scene } = await loader.parseAsync(bytes, '');
  const glbMs = performance.now() - glbStart;

  const box = new Box3().setFromObject(scene);
  const bounds = box.getBoundingSphere(new Sphere());
  const { materials } = getResources(scene);
  const hasTextures = [...materials].some(
    (material) =>
      material instanceof MeshStandardMaterial &&
      material.map && material.normalMap && material.roughnessMap && material.metalnessMap,
  );

  if (!hasTextures || !Number.isFinite(bounds.radius) || bounds.radius <= 0) {
    disposeVehicle(scene);
    throw new Error(!hasTextures
      ? 'El GLB se abrió, pero faltan texturas del vehículo.'
      : 'No se pudo encuadrar la geometría del vehículo.');
  }

  return {
    id: vehicleId,
    scene,
    box,
    bounds,
    timings: {
      assetMs,
      readMs,
      glbMs,
      textureMs: textureEnd - textureStart,
      preparationMs: performance.now() - startedAt,
    },
  };
}


