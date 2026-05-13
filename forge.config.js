const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');
const path = require('node:path');

module.exports = {
  packagerConfig: {
    asar: true,
    icon: './assets/icon',
    name: 'Misfit Profile Manager',
    appBundleId: 'com.modularmisfits.misfit-profile-manager',
    appCategoryType: 'public.app-category.developer-tools',
  },
  rebuildConfig: {},
  makers: [
    // ── macOS ──────────────────────────────────────────────
    {
      name: '@electron-forge/maker-zip',
      platforms: ['darwin'],
    },

    // ── Windows: Squirrel installer (.exe setup) ───────────
    {
      name: '@electron-forge/maker-squirrel',
      platforms: ['win32'],
      config: {
        name: 'MisfitProfileManager',
        title: 'Misfit Profile Manager',
        description: 'Desktop manager for ~/.zshrc aliases and shortcuts',
        authors: 'Modular Misfits',
        exe: 'MisfitProfileManager.exe',
        iconUrl: 'https://raw.githubusercontent.com/Solutions78/misfit-profile-manager/main/assets/icon.ico',
        setupIcon: './assets/icon.ico',
        loadingGif: undefined,
        noMsi: true,
      },
    },

    // ── Windows: WiX .msi installer ───────────────────────
    {
      name: '@electron-forge/maker-wix',
      platforms: ['win32'],
      config: {
        name: 'Misfit Profile Manager',
        manufacturer: 'Modular Misfits',
        description: 'Desktop manager for ~/.zshrc aliases and shortcuts',
        version: '1.0.0',
        icon: path.resolve('./assets/icon.ico'),
        language: 1033,
        ui: {
          chooseDirectory: true,
        },
      },
    },

    // ── Linux ──────────────────────────────────────────────
    {
      name: '@electron-forge/maker-deb',
      platforms: ['linux'],
      config: {
        options: {
          name: 'misfit-profile-manager',
          productName: 'Misfit Profile Manager',
          genericName: 'Shell Profile Manager',
          description: 'Desktop manager for shell aliases and shortcuts',
          maintainer: 'Modular Misfits',
          homepage: 'https://github.com/Solutions78/misfit-profile-manager',
          icon: './assets/icon.png',
          categories: ['Development', 'Utility'],
          section: 'utils',
        },
      },
    },
    {
      name: '@electron-forge/maker-rpm',
      platforms: ['linux'],
      config: {
        options: {
          name: 'misfit-profile-manager',
          productName: 'Misfit Profile Manager',
          description: 'Desktop manager for shell aliases and shortcuts',
          maintainer: 'Modular Misfits',
          homepage: 'https://github.com/Solutions78/misfit-profile-manager',
          icon: './assets/icon.png',
          categories: ['Development', 'Utility'],
        },
      },
    },
  ],
  plugins: [
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {},
    },
    {
      name: '@electron-forge/plugin-webpack',
      config: {
        mainConfig: './webpack.main.config.js',
        renderer: {
          config: './webpack.renderer.config.js',
          entryPoints: [
            {
              html: './src/index.html',
              js: './src/renderer.js',
              name: 'main_window',
              preload: {
                js: './src/preload.js',
              },
            },
          ],
        },
      },
    },
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};
