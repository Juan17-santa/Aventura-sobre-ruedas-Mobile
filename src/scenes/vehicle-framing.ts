import { Mesh, PerspectiveCamera, Vector3, type Object3D, type Sphere } from 'three';

const vertical = new Vector3(0, 1, 0);
// The projected boxes include empty space around the silhouette.
const targetWidth = 0.92;
const maxHeight = 0.78;
const compositionY = -0.13;

export function frameVehicle(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  scene: Object3D,
  bounds: Sphere,
  rotation: number,
  orbit = false,
) {
  if (width <= 0 || height <= 0) return;

  camera.clearViewOffset();
  camera.aspect = width / height;
  camera.zoom = 1;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();

  const corner = new Vector3();
  let left = Infinity;
  let right = -Infinity;
  let bottom = Infinity;
  let top = -Infinity;
  let orbitRadius = 0;
  let orbitBottom = Infinity;
  let orbitTop = -Infinity;
  function project() {
    corner.project(camera);
    left = Math.min(left, corner.x);
    right = Math.max(right, corner.x);
    bottom = Math.min(bottom, corner.y);
    top = Math.max(top, corner.y);
  }
  scene.traverseVisible((object) => {
    const box = object instanceof Mesh ? object.geometry.boundingBox : null;
    if (!box || box.isEmpty()) return;
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          corner.set(x, y, z).applyMatrix4(object.matrixWorld).sub(bounds.center)
            .divideScalar(bounds.radius);
          if (orbit) {
            orbitRadius = Math.max(orbitRadius, Math.hypot(corner.x, corner.z));
            orbitBottom = Math.min(orbitBottom, corner.y);
            orbitTop = Math.max(orbitTop, corner.y);
          } else {
            corner.applyAxisAngle(vertical, rotation);
            project();
          }
        }
      }
    }
  });
  if (orbitRadius > 0) {
    for (let index = 0; index < 32; index++) {
      const angle = index * Math.PI / 16;
      for (const y of [orbitBottom, orbitTop]) {
        corner.set(Math.cos(angle) * orbitRadius, y, Math.sin(angle) * orbitRadius);
        project();
      }
    }
  }

  if (!(left < right && bottom < top)) return;
  const zoom = Math.min(2 * targetWidth / (right - left), 2 * (orbit ? 0.70 : maxHeight) / (top - bottom));
  camera.zoom = zoom;
  const centerX = (left + right) * zoom / 2;
  const centerY = (bottom + top) * zoom / 2;
  const centerOnScreen = orbit ? -0.26 : compositionY;
  camera.setViewOffset(width, height, centerX * width / 2, (centerOnScreen - centerY) * height / 2, width, height);
}
