/**
 * Downloading a registered plugin's zip and checking it against its
 * registration. Shared by verify-packages.mjs (pull requests), register.mjs
 * (authors) and publish.mjs (master).
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
    isSafeRelativeEntry,
    releaseAssetName,
    releaseTag,
    validatePluginManifest,
} from "./plugins.mjs";
import { readZip } from "./zip.mjs";

/** The largest package the registry will download. A sidecar plugin carries three platforms' binaries. */
export const MAX_PACKAGE_BYTES = 200 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 120_000;

export const REGISTRY_REPOSITORY = process.env.REGISTRY_REPOSITORY || "NarraLeaf/Plugins";

export function sha256(bytes) {
    return crypto.createHash("sha256").update(bytes).digest("hex");
}

function githubHeaders(extra = {}) {
    const headers = { "User-Agent": "narraleaf-plugin-registry", ...extra };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }
    return headers;
}

/** Download a zip into memory, refusing anything over MAX_PACKAGE_BYTES. */
export async function downloadPackage(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
    try {
        const response = await fetch(url, {
            redirect: "follow",
            signal: controller.signal,
            headers: { "User-Agent": "narraleaf-plugin-registry" },
        });
        if (!response.ok) {
            throw new Error(`GET ${url} answered ${response.status} ${response.statusText}`);
        }
        const declared = Number(response.headers.get("content-length") || 0);
        if (declared > MAX_PACKAGE_BYTES) {
            throw new Error(`${url} is ${declared} bytes; the registry accepts up to ${MAX_PACKAGE_BYTES}`);
        }
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > MAX_PACKAGE_BYTES) {
            throw new Error(`${url} is ${bytes.length} bytes; the registry accepts up to ${MAX_PACKAGE_BYTES}`);
        }
        return bytes;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Open a package and return { id, entries, manifestBytes, manifest } or throw.
 * A package is one top-level folder named after the plugin id - what Studio's
 * "Install from folder" is pointed at once unzipped.
 */
export function openPackage(zipBytes) {
    const entries = readZip(zipBytes);
    if (entries.size === 0) {
        throw new Error("the zip is empty");
    }
    const tops = new Set();
    for (const name of entries.keys()) {
        if (!isSafeRelativeEntry(name)) {
            throw new Error(`the zip contains an unsafe path: ${name}`);
        }
        tops.add(name.split("/")[0]);
    }
    if (tops.size !== 1 || [...entries.keys()].some(name => !name.includes("/"))) {
        throw new Error(`the zip must contain exactly one top-level folder named after the plugin id (found: ${[...tops].join(", ")})`);
    }
    const id = [...tops][0];
    const manifestBytes = entries.get(`${id}/manifest.json`);
    if (!manifestBytes) {
        throw new Error(`the zip has no ${id}/manifest.json`);
    }
    let manifest;
    try {
        manifest = JSON.parse(manifestBytes.toString("utf-8"));
    } catch (error) {
        throw new Error(`${id}/manifest.json in the zip is not valid JSON: ${error.message}`);
    }
    return { id, entries, manifestBytes, manifest };
}

function entryKey(id, relative) {
    return `${id}/${relative.split(/[\\/]+/).filter(Boolean).join("/")}`;
}

/**
 * Check a package against its registration directory. Returns a list of
 * problems; an empty list means the zip is exactly what plugins/<id>/ describes.
 */
export function checkPackage(pkg, { id, dir }) {
    const errors = [];
    const { entries, manifestBytes, manifest } = pkg;

    if (pkg.id !== id) {
        return [`the zip's top-level folder is ${pkg.id}, not ${id}`];
    }
    const result = validatePluginManifest(manifest);
    if (!result.ok) {
        return result.errors.map(message => `manifest.json in the zip: ${message}`);
    }
    if (manifest.id !== id) {
        return [`manifest.json in the zip declares id ${manifest.id}, not ${id}`];
    }

    const committedManifest = path.join(dir, "manifest.json");
    if (!fs.existsSync(committedManifest) || !fs.readFileSync(committedManifest).equals(manifestBytes)) {
        errors.push(`plugins/${id}/manifest.json is not byte-for-byte the manifest inside the zip - run node scripts/register.mjs <zip-url> to copy it`);
    }

    for (const target of ["studio", "runtime"]) {
        const entry = manifest.entries?.[target];
        if (typeof entry === "string" && !entries.has(entryKey(id, entry))) {
            errors.push(`the zip is missing ${entry} (declared as entries.${target})`);
        }
    }

    if (typeof manifest.icon === "string" && manifest.icon.trim()) {
        const icon = manifest.icon.trim();
        const zipped = entries.get(entryKey(id, icon));
        const committed = path.join(dir, ...icon.split(/[\\/]+/));
        if (!zipped) {
            errors.push(`the zip is missing ${icon} (declared as icon)`);
        } else if (!fs.existsSync(committed) || !fs.readFileSync(committed).equals(zipped)) {
            errors.push(`plugins/${id}/${icon} is not byte-for-byte the icon inside the zip - run node scripts/register.mjs <zip-url> to copy it`);
        }
    }

    const guide = manifest.contributes?.agentGuide;
    if (typeof guide === "string" && guide.trim() && !entries.has(entryKey(id, guide.trim()))) {
        errors.push(`the zip is missing ${guide.trim()} (declared as contributes.agentGuide)`);
    }

    for (const sidecar of manifest.contributes?.sidecars ?? []) {
        for (const [platformKey, target] of Object.entries(sidecar.targets ?? {})) {
            for (const include of target.include ?? []) {
                const where = `sidecar "${sidecar.id}" target "${platformKey}"`;
                const bytes = entries.get(entryKey(id, include));
                if (!bytes) {
                    errors.push(`${where} declares "${include}", which is not in the zip`);
                    continue;
                }
                const expected = String(target.sha256?.[include] ?? "").toLowerCase();
                if (sha256(bytes) !== expected) {
                    errors.push(`${where}: "${include}" has sha256 ${sha256(bytes)}, not the declared ${expected}`);
                }
            }
        }
    }
    return errors;
}

/** The registry's own release for (id, version), or null when it is not published yet. */
export async function findRegistryRelease(id, version) {
    const tag = releaseTag(id, version);
    const url = `https://api.github.com/repos/${REGISTRY_REPOSITORY}/releases/tags/${encodeURIComponent(tag)}`;
    const response = await fetch(url, { headers: githubHeaders({ Accept: "application/vnd.github+json" }) });
    if (response.status === 404) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`GET ${url} answered ${response.status} ${response.statusText}`);
    }
    const release = await response.json();
    const asset = (release.assets ?? []).find(item => item.name === releaseAssetName(id, version)) ?? null;
    return { release, asset };
}

/** Download a published registry asset (through the API, so it works for drafts and with a token). */
export async function downloadRegistryAsset(asset) {
    const response = await fetch(asset.url, {
        redirect: "follow",
        headers: githubHeaders({ Accept: "application/octet-stream" }),
    });
    if (!response.ok) {
        throw new Error(`downloading ${asset.name} answered ${response.status} ${response.statusText}`);
    }
    return Buffer.from(await response.arrayBuffer());
}

/** Turn a permission entry into a stable string for set comparison. */
export function permissionKey(permission) {
    if (!permission || typeof permission !== "object") {
        return JSON.stringify(permission);
    }
    const sorted = {};
    for (const key of Object.keys(permission).sort()) {
        sorted[key] = permission[key];
    }
    return JSON.stringify(sorted);
}

/** { added, removed } between two manifests' permission lists. */
export function diffPermissions(before, after) {
    const beforeKeys = new Map((before?.permissions ?? []).map(item => [permissionKey(item), item]));
    const afterKeys = new Map((after?.permissions ?? []).map(item => [permissionKey(item), item]));
    return {
        added: [...afterKeys].filter(([key]) => !beforeKeys.has(key)).map(([, item]) => item),
        removed: [...beforeKeys].filter(([key]) => !afterKeys.has(key)).map(([, item]) => item),
    };
}
