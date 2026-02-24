/**
 * macOS notarization script for electron-builder afterSign hook.
 * Requires APPLE_ID, APPLE_ID_PASSWORD, and APPLE_TEAM_ID env vars.
 */
exports.default = async function notarize(context) {
  const { electronPlatformName, appOutDir } = context;
  if (electronPlatformName !== 'darwin') return;

  const appName = context.packager.appInfo.productFilename;
  const appPath = `${appOutDir}/${appName}.app`;

  if (!process.env.APPLE_ID || !process.env.APPLE_ID_PASSWORD) {
    console.log('Skipping notarization: APPLE_ID or APPLE_ID_PASSWORD not set');
    return;
  }

  console.log(`Notarizing ${appPath}...`);

  try {
    const { notarize: doNotarize } = require('@electron/notarize');
    await doNotarize({
      appPath,
      appleId: process.env.APPLE_ID,
      appleIdPassword: process.env.APPLE_ID_PASSWORD,
      teamId: process.env.APPLE_TEAM_ID,
    });
    console.log('Notarization complete');
  } catch (error) {
    console.error('Notarization failed:', error);
  }
};
