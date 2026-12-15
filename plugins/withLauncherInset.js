const { withFinalizedMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

// The supplied full-bleed icon already has its own frame. Fit it inside
// the adaptive launcher's viewport instead of zooming into the book.
module.exports = function withLauncherInset(config) {
  return withFinalizedMod(config, ['android', async mod => {
    const res = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res');
    const foreground = '@mipmap/ic_launcher_foreground';
    const padded = '@drawable/stimme_launcher_inset';
    await fs.mkdir(path.join(res, 'drawable'), { recursive: true });
    await fs.writeFile(path.join(res, 'drawable/stimme_launcher_inset.xml'),
      `<inset xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="${foreground}" android:inset="19%" />\n`);
    for (const name of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
      const file = path.join(res, 'mipmap-anydpi-v26', name);
      const xml = await fs.readFile(file, 'utf8');
      if (!xml.includes(padded)) {
        if (!xml.includes(foreground)) throw new Error('Unexpected Expo launcher format: ' + name);
        await fs.writeFile(file, xml.replace(foreground, padded));
      }
    }
    return mod;
  }]);
};
