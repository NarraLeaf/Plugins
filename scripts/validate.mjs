#!/usr/bin/env node
/**
 * Validate every registration under plugins/ (and the starter under template/).
 *
 * Offline: checks plugin.json, and the copied manifest.json against a port of
 * Studio's own validator, so a plugin that passes here is one Studio will
 * accept at install time. Whether the copies match the release zip is checked
 * by scripts/verify-packages.mjs, which downloads it.
 *
 * Usage: node scripts/validate.mjs [pluginId ...]
 */

import fs from "node:fs";
import path from "node:path";
import {
    listPluginDirs,
    loadRegistration,
    loadSourcePlugin,
    repoRoot,
    templateDir,
} from "./lib/plugins.mjs";

const only = process.argv.slice(2);
const failures = [];
let checked = 0;

function report(label, result) {
    checked += 1;
    if (result.ok) {
        console.log(`  ok    ${label}`);
        return;
    }
    failures.push({ label, errors: result.errors });
    console.log(`  FAIL  ${label}`);
    for (const error of result.errors) {
        console.log(`          - ${error}`);
    }
}

const dirs = only.length ? only : listPluginDirs();

console.log(`Validating ${dirs.length} registration(s) under plugins/`);
for (const dirName of dirs) {
    report(`plugins/${dirName}`, loadRegistration(dirName));
}

// The starter is not indexed, but every author's repository begins as a copy of
// it - an unvalidated template rots silently and every new plugin inherits the rot.
if (!only.length && fs.existsSync(path.join(templateDir, "manifest.json"))) {
    console.log("Validating template/");
    report("template", loadSourcePlugin(path.basename(templateDir), { root: repoRoot }));
}

console.log("");
if (failures.length) {
    console.error(`${failures.length} of ${checked} package(s) failed validation.`);
    process.exit(1);
}
console.log(`All ${checked} package(s) valid.`);
