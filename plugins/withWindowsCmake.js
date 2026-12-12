/**
 * Local Windows development only.
 * The CMake 3.22.1 bundled by default ships Ninja 1.10, which cannot create
 * paths longer than 260 characters, and react-native-worklets' object paths
 * exceed that (they embed the project path twice). Ninja >= 1.12 (CMake 3.31.6
 * from the Android SDK) handles long paths when Windows LongPathsEnabled = 1.
 *
 * On Windows, if that CMake exists in the Android SDK, point AGP at it through
 * android/local.properties. No effect on macOS/Linux or EAS cloud builds.
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';

module.exports = function withWindowsCmake(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      if (process.platform !== 'win32') return cfg;
      const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
      if (!sdk) return cfg;
      const cmakeDir = path.join(sdk, 'cmake', CMAKE_VERSION);
      if (!fs.existsSync(path.join(cmakeDir, 'bin', 'ninja.exe'))) return cfg;

      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const line = `cmake.dir=${cmakeDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:')}`;
      const next = existing.split(/\r?\n/).filter((l) => l && !l.startsWith('cmake.dir='));
      next.push(line);
      fs.writeFileSync(file, next.join('\n') + '\n');
      return cfg;
    },
  ]);
};
