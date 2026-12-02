const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Exclude native build directories from Metro file crawling (avoids OneDrive reparse-point EINVAL on Windows).
const existingBlockList = config.resolver.blockList;
const nativeBuildBlock = /[\\/]android[\\/].*/;

config.resolver.blockList = Array.isArray(existingBlockList)
  ? [...existingBlockList, nativeBuildBlock]
  : existingBlockList
    ? [existingBlockList, nativeBuildBlock]
    : [nativeBuildBlock];

module.exports = config;
