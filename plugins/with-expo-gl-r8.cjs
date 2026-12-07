const fs = require('node:fs/promises');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

// Expo #51951: the constructor is called by reflection and flush by JNI.
const rules = [
  '-keepclassmembers class expo.modules.gl.GLView {\n' +
    '    public <init>(android.content.Context, expo.modules.kotlin.AppContext);\n}',
  '-keepclassmembers class expo.modules.gl.GLContext {\n' +
    '    public void flush();\n}',
];

module.exports = (config) => withDangerousMod(config, ['android', async (config) => {
  const file = path.join(config.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
  const contents = (await fs.readFile(file, 'utf8')).replace(/\r\n/g, '\n');
  const missing = rules.filter((rule) => !contents.includes(rule));
  if (missing.length > 0) {
    await fs.appendFile(file, `\n\n${missing.join('\n\n')}\n`, 'utf8');
  }
  return config;
}]);
