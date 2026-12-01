const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const root = escapeRegex(path.resolve(__dirname));
const extraIgnored = [
  new RegExp(`^${root}[\\\\/]android[\\\\/]\\.c[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]android[\\\\/]app[\\\\/]\\.cxx[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]android[\\\\/]app[\\\\/]build[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]android[\\\\/]build[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]dist[\\\\/].*`),
];

config.resolver = config.resolver || {};
const existingBlockList = config.resolver.blockList;
config.resolver.blockList = Array.isArray(existingBlockList)
  ? [...existingBlockList, ...extraIgnored]
  : existingBlockList
  ? [existingBlockList, ...extraIgnored]
  : extraIgnored;

module.exports = config;
