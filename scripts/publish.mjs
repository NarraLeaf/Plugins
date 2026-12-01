#!/usr/bin/env node
/**
 * Publish every registered version this repository has not published yet.
 *
 * Runs on master after a merge (.github/workflows/publish.yml). For each
 * plugins/<id>/ whose `<id>@<version>` release is missing, it downloads the zip
 * the registration names, checks it exactly as the pull request's CI did, and
 * republishes it as this repository's release - tagged at the merged commit,
 * so the icon the index points at (raw, at that tag) is the reviewed copy.
 * The index only ever points at these copies, never at the author's release.
 *
 * Needs GITHUB_TOKEN (contents: write) and GITHUB_SHA. Re-running is safe:
 * what is already published is left alone. --dry-run downloads and checks
 * everything but creates nothing (GITHUB_SHA is then optional).
 */

import {
    checkPackage,
    downloadPackage,
    findRegistryRelease,
    openPackage,
    REGISTRY_REPOSITORY,
    sha256,
} from "./lib/packages.mjs";
import { listPluginDirs, loadRegistration, releaseAssetName, releaseTag } from "./lib/plugins.mjs";

const dryRun = process.argv.includes("--dry-run");
const token = process.env.GITHUB_TOKEN;
const commit = process.env.GITHUB_SHA || (dryRun ? "HEAD" : "");
if (!token || !commit) {
    console.error("publish.mjs needs GITHUB_TOKEN and GITHUB_SHA.");
    process.exit(1);
}

const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "narraleaf-plugin-registry",
};

async function api(method, url, body, extraHeaders = {}) {
    const response = await fetch(url, {
        method,
        headers: { ...headers, ...extraHeaders },
        body,
    });
    if (!response.ok) {
        throw new Error(`${method} ${url} answered ${response.status}: ${await response.text()}`);
    }
    return response.json();
}

async function uploadAsset(release, name, bytes) {
    const base = release.upload_url.replace(/\{.*\}$/, "");
    return api("POST", `${base}?name=${encodeURIComponent(name)}`, bytes, { "Content-Type": "application/zip" });
}

let failed = 0;
let published = 0;

for (const id of listPluginDirs()) {
    const plugin = loadRegistration(id);
    if (!plugin.ok) {
        failed += 1;
        console.error(`${id}: registration is invalid`);
        plugin.errors.forEach(error => console.error(`  - ${error}`));
        continue;
    }
    const { manifest, registration } = plugin;
    const tag = releaseTag(id, manifest.version);
    const assetName = releaseAssetName(id, manifest.version);

    try {
        const existing = await findRegistryRelease(id, manifest.version);
        if (existing?.asset) {
            console.log(`${tag}: already published`);
            continue;
        }

        const bytes = await downloadPackage(registration.download);
        const errors = checkPackage(openPackage(bytes), { id, dir: plugin.dir });
        if (errors.length) {
            throw new Error(errors.join("\n  - "));
        }

        if (dryRun) {
            console.log(`${tag}: would publish (${bytes.length} bytes, sha256 ${sha256(bytes)})`);
            continue;
        }
        const release = existing?.release ?? await api("POST", `https://api.github.com/repos/${REGISTRY_REPOSITORY}/releases`, JSON.stringify({
            tag_name: tag,
            target_commitish: commit,
            name: `${id} ${manifest.version}`,
            body: [
                `**${id}** v${manifest.version}`,
                "",
                "Install it from NarraLeaf Studio's plugin store, or download",
                `\`${assetName}\`, unzip it, then open **Launcher → Plugins → Install from folder**`,
                `and select the unzipped \`${id}\` folder.`,
                "",
                `Source: ${registration.repository}`,
                `Republished from: ${registration.download}`,
                `SHA-256: \`${sha256(bytes)}\``,
            ].join("\n"),
        }));
        await uploadAsset(release, assetName, bytes);
        published += 1;
        console.log(`${tag}: published (${bytes.length} bytes, sha256 ${sha256(bytes)})`);
    } catch (error) {
        failed += 1;
        console.error(`${tag}: not published\n  - ${error.message}`);
    }
}

console.log("");
console.log(`Published ${published} release(s).`);
if (failed) {
    console.error(`${failed} plugin(s) could not be published.`);
    process.exit(1);
}
