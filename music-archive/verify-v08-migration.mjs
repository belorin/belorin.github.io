// One-time PR migration check against immutable pre-migration Git snapshot.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {loadFileCatalog} from "./catalog-fs.mjs";
const base=process.argv[2];if(!base)throw Error("Baseline SHA required");
const original=JSON.parse(execFileSync("git",["show",base+":music-archive/data/catalog.json"],{encoding:"utf8",maxBuffer:16*1024*1024}));
const restored=await loadFileCatalog();
assert.deepStrictEqual(restored,original);
const python=JSON.parse(execFileSync("python3",["-c","import json,sys;sys.path.insert(0,'music-archive');from catalog_loader import load_catalog;print(json.dumps(load_catalog('music-archive/data'),ensure_ascii=False))"],{encoding:"utf8",maxBuffer:16*1024*1024}));
assert.deepStrictEqual(python,original);
console.log("Migration exact field/array-order equivalence: JS and Python, "+original.concerts.length+" concerts");
