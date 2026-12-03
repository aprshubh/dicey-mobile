const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Keep generated native builds and exports out of Metro's OneDrive file crawl.
const existingBlockList = config.resolver.blockList;
const projectPath = path.resolve(__dirname)
  .split(/[\\/]/)
  .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join(String.raw`[\\/]`);
const buildBlock = new RegExp(String.raw`^${projectPath}[\\/](?:android|dist)(?:[\\/]|$)`);

config.resolver.blockList = Array.isArray(existingBlockList)
  ? [...existingBlockList, buildBlock]
  : existingBlockList
    ? [existingBlockList, buildBlock]
    : [buildBlock];

module.exports = config;
