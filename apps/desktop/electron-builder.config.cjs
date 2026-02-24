/**
 * electron-builder configuration for HeyWorkly.
 * Builds for macOS (DMG + ZIP), Windows (NSIS), and Linux (AppImage + deb).
 *
 * Usage:
 *   pnpm --filter @heyworkly/desktop build:prod
 *   npx electron-builder --config electron-builder.config.js
 */
module.exports = {
  appId: 'com.heyworkly.desktop',
  productName: 'HeyWorkly',
  copyright: 'Copyright © 2026 HeyWorkly',

  directories: {
    output: 'release/${version}',
    buildResources: 'build',
  },

  files: [
    'out/**/*',
    'assets/**/*',
    'node_modules/**/*',
    '!node_modules/.cache',
  ],

  extraResources: [
    { from: '../../skills', to: 'skills', filter: ['**/*'] },
    { from: 'assets/templates', to: 'templates', filter: ['**/*'] },
  ],

  mac: {
    category: 'public.app-category.productivity',
    icon: 'build/icon.png',
    target: [
      { target: 'dmg', arch: ['arm64'] },
    ],
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
    notarize: false,
  },

  dmg: {
    contents: [
      { x: 130, y: 220 },
      { x: 410, y: 220, type: 'link', path: '/Applications' },
    ],
  },

  win: {
    icon: 'build/icon.png',
    target: [
      { target: 'nsis', arch: ['x64'] },
    ],
  },

  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'HeyWorkly',
  },

  linux: {
    target: [
      { target: 'AppImage', arch: ['x64'] },
      { target: 'deb', arch: ['x64'] },
    ],
    category: 'Utility',
    maintainer: 'hello@heyworkly.com',
  },

  publish: {
    provider: 'github',
    owner: 'AK-LIFESTAR',
    repo: 'Heyworkly',
    releaseType: 'release',
  },

  asar: true,
};
