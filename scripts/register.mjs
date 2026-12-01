#!/usr/bin/env node
/**
 * Register a plugin, or a new version of one, from its release zip.
 *
 *   node scripts/register.mjs <zip-url> [--repository <url>] [--license <spdx>] [--category <name> ...]
 *                                       [--from-package <path/to/package.json>]
 *
 * Downloads the zip, copies its manifest.json (and icon, if it declares one)
 * into plugins/<id>/, writes the zip's address into plugins/<id>/plugin.json and
 * regenerates index.json. For a plugin registered before, everything else in
 * plugin.json is kept; for a new one, --repository defaults to the GitHub
 * repository the zip is released from, and licence and categories must be
 * filled in before the pull request passes.
 *
 * --from-package takes licence, categories, keywords, homepage, studioVersion
 * and localized listing from a plugin source's package.json (the `narraleaf`
 * block), the way the registry read them when it held sources. The
 * Official-Plugins release workflow registers with it.
 *
 * Then commit plugins/<id>/ and index.json and open a pull request to master.
 */

import fs from "node:fs";
import path from "node:path";
import { checkPackage, downloadPackage, openPackage } from "./lib/packages.mjs";
import {
    buildIndex,
    indexPath,
    isSafeRelativeEntry,
    isValidPluginId,
    listPluginDirs,
    loadRegistration,
    registrationDir,
    REGISTRATION_FILE,
    readJson,
    writeJson,
} from "./lib/plugins.mjs";

const argv = process.argv.slice(2);
function flag(name) {
    const at = argv.indexOf(name);
    return at >= 0 ? argv[at + 1] : undefined;
}
function flags(name) {
    return argv.flatMap((arg, i) => (arg === name && argv[i + 1] ? [argv[i + 1]] : []));
}
const valueFlags = new Set(["--repository", "--license", "--category", "--from-package"]);
const url = argv.find((arg, i) => !arg.startsWith("--") && !valueFlags.has(argv[i - 1]));

if (!url) {
    console.error("Usage: node scripts/register.mjs <zip-url> [--repository <url>] [--license <spdx>] [--category <name> ...] [--from-package <package.json>]");
    process.exit(1);
}

/** https://github.com/<owner>/<repo>/releases/download/... -> https://github.com/<owner>/<repo> */
function repositoryFromDownload(download) {
    const match = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/releases\/download\//.exec(download);
    return match ? `https://github.com/${match[1]}/${match[2]}` : "";
}

console.log(`Downloading ${url}`);
const pkg = openPackage(await downloadPackage(url));
const { id, entries, manifestBytes, manifest } = pkg;
if (!isValidPluginId(id)) {
    console.error(`The zip's top-level folder ${JSON.stringify(id)} is not a valid plugin id (publisher.plugin-name).`);
    process.exit(1);
}

const dir = registrationDir(id);
const registrationPath = path.join(dir, REGISTRATION_FILE);
const existing = fs.existsSync(registrationPath) ? readJson(registrationPath) : null;
const previousManifest = fs.existsSync(path.join(dir, "manifest.json")) ? readJson(path.join(dir, "manifest.json")) : null;

fs.mkdirSync(dir, { recursive: true });

// A renamed or dropped icon would otherwise linger beside the new one.
const previousIcon = typeof previousManifest?.icon === "string" ? previousManifest.icon.trim() : "";
const icon = typeof manifest.icon === "string" ? manifest.icon.trim() : "";
if (previousIcon && previousIcon !== icon && isSafeRelativeEntry(previousIcon)) {
    fs.rmSync(path.join(dir, ...previousIcon.split(/[\\/]+/)), { force: true });
}

fs.writeFileSync(path.join(dir, "manifest.json"), manifestBytes);
if (icon) {
    if (!isSafeRelativeEntry(icon)) {
        console.error(`manifest.json declares an unsafe icon path: ${icon}`);
        process.exit(1);
    }
    const bytes = entries.get(`${id}/${icon.split(/[\\/]+/).filter(Boolean).join("/")}`);
    if (bytes) {
        const target = path.join(dir, ...icon.split(/[\\/]+/));
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, bytes);
    }
}

const registration = existing
    ? { ...existing, download: url }
    : {
        $schema: "../../schema/registration.schema.json",
        repository: "",
        download: url,
        license: "",
        categories: [],
        keywords: [],
    };
const repository = flag("--repository") ?? (existing ? undefined : repositoryFromDownload(url));
if (repository) {
    registration.repository = repository;
}
if (flag("--from-package")) {
    const source = readJson(path.resolve(flag("--from-package")));
    const meta = source.narraleaf ?? {};
    if (source.license) {
        registration.license = source.license;
    }
    if (Array.isArray(meta.categories)) {
        registration.categories = meta.categories;
    }
    registration.keywords = Array.isArray(source.keywords) ? source.keywords : [];
    for (const [key, value] of [["homepage", source.homepage], ["studioVersion", meta.studioVersion], ["locales", meta.locales]]) {
        if (value === undefined) {
            delete registration[key];
        } else {
            registration[key] = value;
        }
    }
}
if (flag("--license")) {
    registration.license = flag("--license");
}
if (flags("--category").length) {
    registration.categories = flags("--category");
}
writeJson(registrationPath, registration);

const problems = checkPackage(pkg, { id, dir });
const loaded = listPluginDirs().map(dirName => loadRegistration(dirName));
const mine = loaded.find(plugin => plugin.dirName === id);

console.log("");
console.log(`${existing ? "Updated" : "Registered"} ${id}@${manifest.version} in plugins/${id}/`);
if (previousManifest && previousManifest.version === manifest.version) {
    console.log(`  note: the registered version was already ${manifest.version}; a published version cannot change, so bump it if the zip changed.`);
}
for (const problem of [...problems, ...(mine && !mine.ok ? mine.errors : [])]) {
    console.log(`  - ${problem}`);
}

if (loaded.every(plugin => plugin.ok)) {
    writeJson(indexPath, buildIndex(loaded));
    console.log("Regenerated index.json.");
    console.log("");
    console.log(`Next: commit plugins/${id}/ and index.json, and open a pull request to master.`);
} else {
    console.log("");
    console.log(`Fix the problems above in plugins/${id}/${REGISTRATION_FILE}, then run: node scripts/generate-index.mjs`);
    process.exitCode = 1;
}
