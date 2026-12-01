/**
 * The registration format and the package checks. Run with
 * `node --test scripts/lib/*.test.mjs`.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { checkPackage, diffPermissions, openPackage } from "./packages.mjs";
import { PLUGIN_CATEGORIES, REGISTRATION_KEYS, repoRoot, validateRegistration } from "./plugins.mjs";
import { createZip, readZip } from "./zip.mjs";

const schema = JSON.parse(fs.readFileSync(path.join(repoRoot, "schema", "registration.schema.json"), "utf-8"));

const valid = {
    repository: "https://github.com/someone/plugin",
    download: "https://github.com/someone/plugin/releases/download/v1.0.0/someone.plugin-1.0.0.zip",
    license: "MIT",
    categories: ["blueprint"],
};

test("the registration schema and the validator agree on keys and categories", () => {
    assert.deepEqual(Object.keys(schema.properties).sort(), [...REGISTRATION_KEYS].sort());
    assert.deepEqual(schema.properties.categories.items.enum, PLUGIN_CATEGORIES);
    assert.equal(schema.additionalProperties, false);
});

test("a minimal registration is valid", () => {
    assert.deepEqual(validateRegistration(valid), []);
});

test("a registration refuses unknown keys, http addresses and empty categories", () => {
    assert.match(validateRegistration({ ...valid, version: "1.0.0" }).join("\n"), /unknown key "version"/);
    assert.match(validateRegistration({ ...valid, download: "http://example.com/x.zip" }).join("\n"), /download/);
    assert.match(validateRegistration({ ...valid, categories: [] }).join("\n"), /categories/);
    assert.match(validateRegistration({ ...valid, categories: ["games"] }).join("\n"), /unknown category/);
    assert.match(validateRegistration({ ...valid, locales: { "zh-CN": { title: "x" } } }).join("\n"), /locales/);
});

test("readZip returns what createZip wrote", () => {
    const files = [
        { name: "a.b/manifest.json", data: Buffer.from("{}") },
        { name: "a.b/dist/main.js", data: Buffer.alloc(70_000, 1) },
    ];
    const entries = readZip(createZip(files));
    assert.deepEqual([...entries.keys()], files.map(file => file.name));
    assert.ok(entries.get("a.b/dist/main.js").equals(files[1].data));
});

function manifestFor(id, extra = {}) {
    return {
        manifestVersion: 2,
        id,
        name: "Test",
        version: "1.0.0",
        entries: { studio: "main.js" },
        permissions: [],
        ...extra,
    };
}

test("a package must be one folder named after the id", () => {
    const zip = createZip([{ name: "manifest.json", data: Buffer.from("{}") }]);
    assert.throws(() => openPackage(zip), /exactly one top-level folder/);
    const traversal = createZip([{ name: "a.b/../evil", data: Buffer.from("") }]);
    assert.throws(() => openPackage(traversal), /unsafe path/);
});

test("checkPackage wants the committed manifest to be the zip's, byte for byte", t => {
    const id = "someone.plugin";
    const manifestBytes = Buffer.from(`${JSON.stringify(manifestFor(id), null, 2)}\n`);
    const zip = createZip([
        { name: `${id}/manifest.json`, data: manifestBytes },
        { name: `${id}/main.js`, data: Buffer.from("export {}") },
    ]);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "registry-test-"));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

    fs.writeFileSync(path.join(dir, "manifest.json"), manifestBytes);
    assert.deepEqual(checkPackage(openPackage(zip), { id, dir }), []);

    fs.writeFileSync(path.join(dir, "manifest.json"), Buffer.concat([manifestBytes, Buffer.from(" ")]));
    assert.match(checkPackage(openPackage(zip), { id, dir }).join("\n"), /byte-for-byte/);

    const missingEntry = createZip([{ name: `${id}/manifest.json`, data: manifestBytes }]);
    fs.writeFileSync(path.join(dir, "manifest.json"), manifestBytes);
    assert.match(checkPackage(openPackage(missingEntry), { id, dir }).join("\n"), /missing main\.js/);

    assert.match(checkPackage(openPackage(zip), { id: "other.plugin", dir }).join("\n"), /not other\.plugin/);
});

test("diffPermissions compares entries regardless of key order", () => {
    const before = { permissions: [{ kind: "api", capability: "net" }] };
    const after = { permissions: [{ capability: "net", kind: "api" }, { kind: "filesystem", path: "x" }] };
    const { added, removed } = diffPermissions(before, after);
    assert.equal(added.length, 1);
    assert.equal(added[0].kind, "filesystem");
    assert.equal(removed.length, 0);
});
