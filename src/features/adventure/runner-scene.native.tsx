import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { Fog, PerspectiveCamera, type Mesh } from 'three';

import { retainVehicleResources, type Vehicle } from '@/scenes/vehicle-session.native';
import type { VehicleConfiguration } from '@/vehicles/configuration';

import { createRoadItems } from './road-items';
import { createRunnerCar } from './runner-car';
import { chaseCamera } from './runner-config';
import type { SceneryProfile } from './scenery-profiles';
import type { RunnerSimulation } from './runner-simulation';
import { createValley } from './valley';

export type Phase = 'intro' | 'loading' | 'countdown' | 'playing' | 'paused' | 'crash' | 'results' | 'error';

type Props = {
  vehicle?: Vehicle;
  configuration: VehicleConfiguration;
  sim: RunnerSimulation;
  scenery?: SceneryProfile;
  phase: Phase;
  livePhase: RefObject<Phase>;
  attempt: number;
  reducedMotion: boolean;
  active: boolean;
  onReady: () => void;
  onTick: () => void;
  onError: () => void;
};

const cameraConfig = { near: 0.17, far: 330 };

function Scenery({ vehicle, configuration, sim, scenery, phase, livePhase, attempt, reducedMotion, active, onReady, onTick, onError }: Props) {
  const valley = useMemo(() => createValley(scenery), [scenery]);
  const items = useMemo(() => createRoadItems(sim), [sim]);
  const car = useMemo(() => vehicle && createRunnerCar(vehicle), [vehicle]);
  const shadow = useRef<Mesh>(null);
  const frame = useRef<number | undefined>(undefined);
  const reportedAttempt = useRef(-1);
  const hasFailed = useRef(false);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => () => valley.dispose(), [valley]);
  useLayoutEffect(() => () => items.dispose(), [items]);
  useLayoutEffect(() => {
    if (!vehicle || !car) return;

    const releaseVehicle = retainVehicleResources(vehicle);
    return () => {
      car.dispose();
      releaseVehicle();
    };
  }, [car, vehicle]);
  useEffect(() => () => { if (frame.current !== undefined) cancelAnimationFrame(frame.current); }, []);
  useLayoutEffect(() => {
    car?.updateAppearance(configuration);
    invalidate();
  }, [car, configuration, invalidate]);
  useLayoutEffect(() => {
    const framing = chaseCamera(size.width / Math.max(1, size.height));
    camera.fov = framing.fov;
    camera.position.y = framing.height;
    camera.position.z = framing.behind;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);
  useLayoutEffect(() => { invalidate(); }, [active, attempt, phase, invalidate]);

  useFrame(({ gl, scene }, delta) => {
    if (hasFailed.current) return;
    try {
      const playing = active && livePhase.current === 'playing';
      if (playing) sim.advance(delta);
      const intro = livePhase.current === 'intro';
      const distance = intro ? 0 : sim.distance;
      valley.update(distance, reducedMotion);
      items.update(reducedMotion, !intro);
      car?.update(sim.x, sim.steering, distance, reducedMotion);
      if (shadow.current) shadow.current.position.x = sim.x;

      const follow = reducedMotion ? 0 : sim.x * 0.20;
      camera.position.x += (follow - camera.position.x) * (playing ? 1 - Math.exp(-delta * 5) : 1);
      camera.lookAt(camera.position.x * 0.55, 1.7, -17);
      gl.render(scene, camera);

      if (playing) onTick();
      if (car && size.width > 0 && size.height > 0 && active &&
          livePhase.current === 'loading' && reportedAttempt.current !== attempt) {
        reportedAttempt.current = attempt;
        frame.current = requestAnimationFrame(onReady);
      }
    } catch (cause: unknown) {
      hasFailed.current = true;
      console.error('Falló el renderizado de la escena de aventura.', cause);
      onError();
    }
  }, 1);

  return (
    <>
      <primitive object={valley.root} dispose={null} />
      <primitive object={items.root} dispose={null} />
      {car && (
        <>
          <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]} scale={[1.09, 2.24, 1]}>
            <circleGeometry args={[1, 24]} />
            <meshBasicMaterial color="#1d1013" transparent opacity={0.37} depthWrite={false} />
          </mesh>
          <primitive object={car.body} dispose={null} />
        </>
      )}
    </>
  );
}

export function RunnerScene(props: Props) {
  const fog = useMemo(
    () => new Fog(
      props.scenery?.fogColor ?? '#e4a47d',
      props.scenery?.fogNear ?? 46,
      props.scenery?.fogFar ?? 166,
    ),
    [props.scenery],
  );

  return (
    <Canvas frameloop={!props.active ? 'never' : props.phase === 'playing' ? 'always' : 'demand'} camera={cameraConfig}>
      <primitive object={fog} attach="fog" />
      <hemisphereLight args={[
        props.scenery?.ambientSky ?? '#ffdab3',
        props.scenery?.ambientGround ?? '#987a86',
        props.scenery?.ambientIntensity ?? 1.65,
      ]} />
      <directionalLight
        position={[-13, 12, -27]}
        intensity={props.scenery?.keyLightIntensity ?? 2.25}
        color={props.scenery?.keyLight ?? '#ffd093'}
      />
      <directionalLight
        position={[4, 6, 8]}
        intensity={0.85}
        color={props.scenery?.fillLight ?? '#d0dcff'}
      />
      <Scenery {...props} />
    </Canvas>
  );
}
