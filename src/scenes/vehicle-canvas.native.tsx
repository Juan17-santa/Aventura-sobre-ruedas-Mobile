import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { PerspectiveCamera, type Group } from 'three';

import { originalConfiguration, type VehicleConfiguration } from '@/vehicles/configuration';
import { createVehicleAppearance } from '@/vehicles/vehicle-appearance';

import { frameVehicle } from './vehicle-framing';
import { retainVehicleResources, type Vehicle } from './vehicle-session.native';

export type FrameTiming = { viewportMs: number; submitMs: number };

const garageCamera = { position: [2.8, 1.4, 3.3] as [number, number, number], fov: 42 };

export function GarageFraming({ vehicle, rotation, orbit = false }: { vehicle: Vehicle; rotation: number; orbit?: boolean }) {
  const { width, height } = useThree((state) => state.size);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    frameVehicle(camera, width, height, vehicle.scene, vehicle.bounds, rotation, orbit);
    invalidate();
  }, [camera, width, height, invalidate, orbit, rotation, vehicle]);

  return null;
}

function FirstFrame({ onReady }: { onReady: (submitMs: number) => void }) {
  const callback = useRef<number | undefined>(undefined);

  useFrame(({ gl, scene, camera }) => {
    const start = performance.now();
    gl.render(scene, camera);
    const submitMs = performance.now() - start;
    if (callback.current === undefined) {
      callback.current = requestAnimationFrame(() => onReady(submitMs));
    }
  }, 1);

  useEffect(() => () => {
    if (callback.current !== undefined) cancelAnimationFrame(callback.current);
  }, []);

  return null;
}

export function VehicleCanvas({
  children,
  onReady,
}: {
  children: ReactNode;
  onReady: (timing: FrameTiming) => void;
}) {
  const [startedAt] = useState(() => performance.now());
  const [framed, setFramed] = useState(false);

  return (
    <Canvas frameloop="demand" camera={garageCamera}>
      <ambientLight intensity={1.1} color="#ffe6ce" />
      <directionalLight position={[3, 5, 2]} intensity={2.6} color="#ffdda8" />
      <directionalLight position={[-3, 2, -4]} intensity={1.8} color="#d5e4ff" />
      {children}
      {!framed && (
        <FirstFrame onReady={(submitMs) => {
          setFramed(true);
          onReady({ viewportMs: performance.now() - startedAt, submitMs });
        }} />
      )}
    </Canvas>
  );
}

export function VehicleInstance({
  vehicle,
  rotation = 0,
  shadow = false,
  configuration = originalConfiguration,
  rotationControl,
}: {
  vehicle: Vehicle;
  rotation?: number;
  shadow?: boolean;
  configuration?: VehicleConfiguration;
  rotationControl?: RefObject<((angle: number) => void) | null>;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((state) => state.invalidate);
  const appearance = useMemo(
    () => createVehicleAppearance(vehicle.scene, vehicle.id),
    [vehicle],
  );

  useLayoutEffect(() => {
    appearance.update(configuration);
    invalidate();
  }, [appearance, configuration, invalidate]);
  useLayoutEffect(() => {
    const releaseVehicle = retainVehicleResources(vehicle);
    return () => {
      appearance.dispose();
      releaseVehicle();
    };
  }, [appearance, vehicle]);
  useLayoutEffect(() => {
    if (!rotationControl) return;
    rotationControl.current = (angle) => {
      if (group.current) group.current.rotation.y = angle;
      invalidate();
    };
    return () => { rotationControl.current = null; };
  }, [invalidate, rotationControl]);
  const centerOffset = useMemo(() => vehicle.bounds.center.clone().negate(), [vehicle]);
  const scale = 1 / vehicle.bounds.radius;
  const level = (vehicle.box.min.y - vehicle.bounds.center.y) * scale;
  const width = (vehicle.box.max.x - vehicle.box.min.x) * scale;
  const length = (vehicle.box.max.z - vehicle.box.min.z) * scale;

  return (
    <group ref={group} rotation={[0, rotation, 0]}>
      {shadow && (
        <>
          {[0.58, 0.52, 0.46, 0.40, 0.34].map((size, index) => (
            <mesh
              key={size}
              position={[0, level - 0.012 + index * 0.001, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[width * size, length * size, 1]}>
              <circleGeometry args={[1, 32]} />
              <meshBasicMaterial color="#110c09" transparent opacity={0.13} depthWrite={false} />
            </mesh>
          ))}
        </>
      )}
      <group scale={scale}>
        <group position={centerOffset}>
          <primitive object={appearance.instance} dispose={null} />
        </group>
      </group>
    </group>
  );
}
