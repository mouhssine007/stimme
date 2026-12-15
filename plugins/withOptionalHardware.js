const { withAndroidManifest } = require('expo/config-plugins');

// Portrait is a preferred layout. Recording is optional, and pointer input works
// on devices with Android's emulated touch support.
const optional = ['screen.portrait', 'microphone', 'touchscreen'].map(
  feature => 'android.hardware.' + feature,
);

function applyFeatures(manifest) {
  manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
  const other = (manifest['uses-feature'] ?? []).filter(
    feature => !optional.includes(feature.$['android:name']),
  );
  // The manifest merger ORs required flags by default. Keep the app's
  // declaration even when a lower-priority library requires the feature.
  manifest['uses-feature'] = other.concat(optional.map(name => ({
    $: { 'android:name': name, 'android:required': 'false', 'tools:node': 'replace' },
  })));
  return manifest;
}

module.exports = function withOptionalHardware(config) {
  return withAndroidManifest(config, mod => {
    applyFeatures(mod.modResults.manifest);
    return mod;
  });
};
module.exports.applyFeatures = applyFeatures;
