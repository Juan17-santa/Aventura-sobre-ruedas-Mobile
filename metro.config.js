const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts = [...new Set([...config.resolver.assetExts, 'glb'])];

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three' && (platform === 'android' || platform === 'ios')) {
    // Fiber's require() would select Three's Node-only CommonJS warning path.
    return context.resolveRequest({ ...context, isESMImport: true }, moduleName, platform);
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
