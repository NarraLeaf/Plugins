#!/usr/bin/env node
/**
 * Download each registered zip and check it against plugins/<id>/.
 *
 *   node scripts/verify-packages.mjs [pluginId ...]
 *   node scripts/verify-packages.mjs --changed-from <git-ref>
 *
 * For every plugin checked:
 *   - the zip is one folder named after the id, with a valid manifest;
 *   - plugins/<id>/manifest.json and the icon are byte-for-byte the zip's;
 *   - every file the manifest declares (entries, icon, agent guide, sidecar
 *     binaries with their digests) is in the zip;
 *   - if this repository already published that version, the zip is the very
 *     file it published - a published version never changes.
 *
 * With --changed-from, only registrations changed since that ref are checked,
 * and the permission changes against it are listed (also into the job summary
 * when run in GitHub Actions), so a review can see at a glance whether an
 * update asks for more than the version before it.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import {
    checkPackage,
    diffPermissions,
    downloadPackage,
    downloadRegistryAsset,
    findRegistryRelease,
    openPackage,
    sha256,
} from "./lib/packages.mjs";
import { listPluginDirs, loadRegistration, releaseTag } from "./lib/plugins.mjs";

const argv = process.argv.slice(2);
const fromAt = argv.indexOf("--changed-from");
const changedFrom = fromAt >= 0 ? argv[fromAt + 1] : undefined;
const named = argv.filter((arg, i) => !arg.startsWith("--") && argv[i - 1] !== "--changed-from");

function git(args) {
    return execFileSync("git", args, { encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
}

function baseManifest(id) {
    if (!changedFrom) {
        return null;
    }
    try {
        return JSON.parse(git(["show", `${changedFrom}:plugins/${id}/manifest.json`]));
    } catch {
        return null;
    }
}

let ids;
if (named.length) {
    ids = named;
} else if (changedFrom) {
    const changed = git(["diff", "--name-only", `${changedFrom}...HEAD`, "--", "plugins/"])
        .split("\n")
        .map(line => line.split("/")[1])
        .filter(Boolean);
    ids = [...new Set(changed)].filter(id => listPluginDirs().includes(id)).sort();
} else {
    ids = listPluginDirs();
}

if (!ids.length) {
    console.log("No registrations to check.");
    process.exit(0);
}

const summary = [];
let failed = 0;

for (const id of ids) {
    const plugin = loadRegistration(id);
    console.log(`\n${id}`);
    if (!plugin.ok) {
        failed += 1;
        console.log("  FAIL  registration is invalid (node scripts/validate.mjs)");
        plugin.errors.forEach(error => console.log(`          - ${error}`));
        summary.push(`### ❌ ${id}\n\n${plugin.errors.map(error => `- ${error}`).join("\n")}`);
        continue;
    }
    const { manifest, registration } = plugin;
    const tag = releaseTag(id, manifest.version);
    const errors = [];
    let digest = "";
    let publishedNote = "";

    try {
        const bytes = await downloadPackage(registration.download);
        digest = sha256(bytes);
        errors.push(...checkPackage(openPackage(bytes), { id, dir: plugin.dir }));

        const published = await findRegistryRelease(id, manifest.version);
        if (published?.asset) {
            const existing = await downloadRegistryAsset(published.asset);
            if (sha256(existing) !== digest) {
                errors.push(`${tag} is already published here with different contents - a published version never changes, so bump the version`);
            } else {
                publishedNote = `already published as ${tag}`;
            }
        } else if (published) {
            publishedNote = `release ${tag} exists without its zip; publish.mjs will attach it`;
        } else {
            publishedNote = `will be published as ${tag} when merged`;
        }
    } catch (error) {
        errors.push(error.message);
    }

    const before = baseManifest(id);
    const { added, removed } = diffPermissions(before, manifest);
    const lines = [];
    if (changedFrom) {
        lines.push(before ? `Update ${before.version} → ${manifest.version}` : `New plugin, ${manifest.version}`);
        if (!before) {
            lines.push(`Permissions: ${(manifest.permissions ?? []).length ? "" : "none"}`);
            (manifest.permissions ?? []).forEach(item => lines.push(`  - ${JSON.stringify(item)}`));
        } else if (added.length || removed.length) {
            lines.push("Permission changes:");
            added.forEach(item => lines.push(`  + ${JSON.stringify(item)}`));
            removed.forEach(item => lines.push(`  - ${JSON.stringify(item)}`));
        } else {
            lines.push("Permissions unchanged");
        }
    }
    if (digest) {
        lines.push(`SHA-256 ${digest}`);
    }
    if (publishedNote) {
        lines.push(publishedNote);
    }

    lines.forEach(line => console.log(`  ${line}`));
    if (errors.length) {
        failed += 1;
        console.log("  FAIL");
        errors.forEach(error => console.log(`          - ${error}`));
    } else {
        console.log("  ok");
    }
    summary.push([
        `### ${errors.length ? "❌" : "✅"} ${id}@${manifest.version}`,
        "",
        `Source: ${registration.repository}  `,
        `Package: ${registration.download}`,
        "",
        "```diff",
        ...lines,
        ...errors.map(error => `! ${error}`),
        "```",
    ].join("\n"));
}

if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Plugin packages\n\n${summary.join("\n\n")}\n`);
}

console.log("");
if (failed) {
    console.error(`${failed} of ${ids.length} package(s) failed.`);
    process.exit(1);
}
console.log(`All ${ids.length} package(s) match their registrations.`);
