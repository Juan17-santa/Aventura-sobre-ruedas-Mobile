import { StyleSheet, View } from 'react-native';

import type { SceneryProfile } from '@/features/adventure/scenery-profiles';

export function ChapterLandscape({
  scenery,
  height = 120,
}: {
  scenery: SceneryProfile;
  height?: number;
}) {
  const isSnow = scenery.kind === 'snow';
  const isDesert = scenery.kind === 'desert';
  const isCoast = scenery.kind === 'coast';
  const isDestination = scenery.kind === 'destination';

  return (
    <View
      style={[
        styles.frame,
        { height, backgroundColor: scenery.skyHorizon },
      ]}
      accessible
      accessibilityLabel={`Paisaje: ${scenery.kind}`}
    >
      <View style={[styles.sky, { backgroundColor: scenery.skyTop }]} />
      <View style={[styles.sun, { backgroundColor: scenery.sunColor }]} />
      <View
        style={[
          styles.ridge,
          styles.ridgeFar,
          {
            backgroundColor: scenery.ridgeColors[0],
            height: height * (isDesert || isSnow ? 0.63 : 0.45),
          },
        ]}
      />
      <View
        style={[
          styles.ridge,
          styles.ridgeNear,
          {
            backgroundColor: scenery.ridgeColors[1],
            height: height * (isDesert || isSnow ? 0.5 : 0.37),
          },
        ]}
      />
      {isSnow && (
        <>
          <View style={[styles.snowCap, { left: '12%', bottom: height * 0.46 }]} />
          <View style={[styles.snowCap, { left: '69%', bottom: height * 0.41 }]} />
        </>
      )}
      {isCoast && <View style={[styles.sea, { backgroundColor: scenery.waterColor }]} />}
      {isDestination && (
        <View style={[styles.waterfall, { backgroundColor: scenery.waterColor }]} />
      )}
      <View style={[styles.ground, { backgroundColor: scenery.terrainCover }]} />
      {isDesert ? (
        <>
          <Cactus left="18%" bottom={height * 0.16} scale={0.9} color={scenery.terrainCover} />
          <Cactus left="78%" bottom={height * 0.15} scale={0.7} color={scenery.terrainCover} />
        </>
      ) : (
        <>
          <Pine left="12%" bottom={height * 0.12} scale={0.9} color={scenery.vegetation === 'snow-pine' ? '#e5f1f3' : scenery.terrainCover} />
          <Pine left="73%" bottom={height * 0.1} scale={0.72} color={scenery.vegetation === 'snow-pine' ? '#e5f1f3' : scenery.terrainCover} />
          {isCoast && <Pine left="86%" bottom={height * 0.16} scale={0.56} color="#477d69" />}
        </>
      )}
      <View style={[styles.road, { backgroundColor: scenery.roadColor }]} />
      <View style={styles.roadMark} />
    </View>
  );
}

function Pine({
  left,
  bottom,
  scale,
  color,
}: {
  left: `${number}%`;
  bottom: number;
  scale: number;
  color: string;
}) {
  const size = 25 * scale;
  return (
    <View style={[styles.tree, { left, bottom, width: size, height: size * 1.55 }]}>
      <View
        style={[
          styles.treeCanopy,
          {
            borderLeftWidth: size * 0.52,
            borderRightWidth: size * 0.52,
            borderBottomWidth: size * 1.32,
            borderBottomColor: color,
          },
        ]}
      />
      <View style={[styles.treeTrunk, { backgroundColor: '#594136' }]} />
    </View>
  );
}

function Cactus({
  left,
  bottom,
  scale,
  color,
}: {
  left: `${number}%`;
  bottom: number;
  scale: number;
  color: string;
}) {
  return (
    <View style={[styles.cactus, { left, bottom, transform: [{ scale }] }]}>
      <View style={[styles.cactusStem, { backgroundColor: color }]} />
      <View style={[styles.cactusArm, styles.cactusArmLeft, { backgroundColor: color }]} />
      <View style={[styles.cactusArm, styles.cactusArmRight, { backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderRadius: 13,
  },
  sky: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: '48%',
  },
  sun: {
    position: 'absolute',
    top: '12%',
    right: '16%',
    width: 18,
    height: 18,
    borderRadius: 9,
    opacity: 0.9,
  },
  ridge: {
    position: 'absolute',
    left: '-12%',
    width: '124%',
    borderTopLeftRadius: 120,
    borderTopRightRadius: 100,
  },
  ridgeFar: {
    bottom: '30%',
    transform: [{ rotate: '-4deg' }],
  },
  ridgeNear: {
    bottom: '22%',
    left: '-22%',
    width: '150%',
    borderTopLeftRadius: 150,
    borderTopRightRadius: 130,
    transform: [{ rotate: '4deg' }],
  },
  snowCap: {
    position: 'absolute',
    width: 40,
    height: 22,
    borderRadius: 20,
    backgroundColor: '#f5fbfc',
  },
  sea: {
    position: 'absolute',
    right: 0,
    bottom: '23%',
    width: '42%',
    height: '29%',
    borderTopLeftRadius: 28,
    opacity: 0.95,
  },
  waterfall: {
    position: 'absolute',
    left: '49%',
    bottom: '28%',
    width: 12,
    height: '40%',
    borderRadius: 8,
    opacity: 0.9,
  },
  ground: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '38%',
  },
  tree: {
    position: 'absolute',
    alignItems: 'center',
  },
  treeCanopy: {
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderStyle: 'solid',
  },
  treeTrunk: {
    width: 5,
    height: 8,
    marginTop: -1,
  },
  cactus: {
    position: 'absolute',
    width: 18,
    height: 38,
  },
  cactusStem: {
    position: 'absolute',
    bottom: 0,
    left: 6,
    width: 7,
    height: 35,
    borderRadius: 5,
  },
  cactusArm: {
    position: 'absolute',
    width: 5,
    height: 15,
    borderRadius: 4,
  },
  cactusArmLeft: {
    left: 1,
    bottom: 8,
    borderTopWidth: 6,
    borderTopColor: 'transparent',
    transform: [{ rotate: '20deg' }],
  },
  cactusArmRight: {
    right: 1,
    bottom: 14,
    borderTopWidth: 7,
    borderTopColor: 'transparent',
    transform: [{ rotate: '-20deg' }],
  },
  road: {
    position: 'absolute',
    left: '37%',
    bottom: -8,
    width: '26%',
    height: '48%',
    borderTopLeftRadius: 45,
    borderTopRightRadius: 45,
  },
  roadMark: {
    position: 'absolute',
    left: '49.5%',
    bottom: 3,
    width: 2,
    height: '20%',
    backgroundColor: '#fff1ca',
    opacity: 0.86,
  },
});
