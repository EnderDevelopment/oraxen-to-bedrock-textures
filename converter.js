/*
 * Oraxen -> GeyserMC texture converter.
 * Reads an Oraxen resource pack (Java Edition), copies item textures into a
 * Bedrock resource pack layout and generates GeyserMC custom-item mappings.
 *
 * Usage: node converter.js <oraxen-pack-folder-or-zip> [-o outputFolder]
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const outIdx = args.indexOf("-o");
const outDir = outIdx >= 0 ? args[outIdx + 1] : "./output";
const input = outIdx >= 0 ? args[0] : args[0];
if (!input) {
  console.error("Usage: node converter.js <oraxen-pack> [-o ./output]");
  process.exit(1);
}

// --- extract if zip -------------------------------------------------------
let srcDir = input;
if (input.toLowerCase().endsWith(".zip")) {
  srcDir = path.join(outDir, "extracted_oraxen_pack");
  fs.mkdirSync(srcDir, { recursive: true });
  if (process.platform === "win32") {
    execSync(`tar -xf "${path.resolve(input)}" -C "${srcDir}"`);
  } else {
    execSync(`unzip -o "${path.resolve(input)}" -d "${srcDir}"`);
  }
}

// --- collect textures -----------------------------------------------------
const texRoot = path.join(srcDir, "assets", "minecraft", "textures");
const texFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.toLowerCase().endsWith(".png")) texFiles.push(full);
  }
}
if (fs.existsSync(texRoot)) walk(texRoot);
if (texFiles.length === 0) {
  console.error("No PNG textures found under assets/minecraft/textures. Is this an Oraxen pack?");
  process.exit(1);
}

// --- read Oraxen item config for custom model data ------------------------
const oraxenItems = [];
const itemsDir = path.join(srcDir, "items");
const ymlFiles = [];
if (fs.existsSync(itemsDir)) {
  walk2(itemsDir, ymlFiles);
}
function walk2(dir, out) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk2(full, out);
    else if (e.name.endsWith(".yml")) out.push(full);
  }
}
for (const f of ymlFiles) {
  const text = fs.readFileSync(f, "utf8");
  const itemBlocks = text.split(/\n(?=\s{2}[A-Za-z0-9_]+:\s*$)/);
  for (const block of itemBlocks) {
    const id = (block.match(/^\s{2}([A-Za-z0-9_]+):\s*$/) || [])[1];
    if (!id) continue;
    const material = (block.match(/material:\s*(\w+)/) || [])[1];
    const cmd = (block.match(/custom_model_data:\s*(\d+)/) || [])[1];
    const texture = (block.match(/texture:\s*([\w\/\-]+)/) || [])[1];
    if (material && cmd) {
      oraxenItems.push({ id, material, cmd: parseInt(cmd), texture });
    }
  }
}

// --- write Bedrock resource pack ------------------------------------------
const rpName = "OraxenConverted_RP";
const rp = path.join(outDir, rpName);
fs.mkdirSync(path.join(rp, "textures", "items"), { recursive: true });

const terrainEntries = {};
const itemEntries = {};

for (const file of texFiles) {
  const rel = path.relative(texRoot, file);
  const base = rel.replace(/\\/g, "/").replace(/\.png$/i, "");
  const safe = base.replace(/\//g, "_");
  const dest = path.join(rp, "textures", "items", `${safe}.png`);
  fs.copyFileSync(file, dest);
  const key = `oraxen.${safe}`;
  terrainEntries[key] = { textures: `textures/items/${safe}` };
  itemEntries[key] = { textures: `textures/items/${safe}` };
}

fs.writeFileSync(
  path.join(rp, "textures", "terrain_texture.json"),
  JSON.stringify({ resource_pack_name: "oraxen", texture_name: "atlas.terrain", padding: 8, num_mip_levels: 4, texture_data: terrainEntries }, null, 2)
);
fs.writeFileSync(
  path.join(rp, "textures", "item_texture.json"),
  JSON.stringify({ resource_pack_name: "oraxen", texture_name: "atlas.items", texture_data: itemEntries }, null, 2)
);

fs.writeFileSync(
  path.join(rp, "manifest.json"),
  JSON.stringify({
    format_version: 2,
    header: {
      name: "Oraxen Converted Textures",
      description: "Item textures converted from an Oraxen pack for use with GeyserMC and Floodgate.",
      uuid: "uuid-placeholder",
      version: [1, 0, 0],
      min_engine_version: [1, 26, 40]
    },
    modules: [
      { type: "resources", uuid: "uuid-placeholder", version: [1, 0, 0] }
    ]
  }, null, 2)
);

// --- Geyser custom item mappings ------------------------------------------
const mappings = oraxenItems.map((it, i) => {
  const texName = it.texture
    ? path.basename(it.texture)
    : path.basename(String(it.id));
  return `  oraxen_${it.id}:
    name: "Oraxen ${it.id}"
    identifier: "geyser_custom:oraxen_${it.id}"
    java_item: "${it.material}"
    custom_model_data: ${it.cmd}
    bedrock_item: "minecraft:paper"
    texture: "textures/items/${texName}"
    render_offsets: null`;
});

fs.writeFileSync(
  path.join(outDir, "custom-item-mappings.yml"),
  `# GeyserMC custom item mappings generated from Oraxen.\n# Place this file's entries under "custom-items" in Geyser's config and reload Geyser.\nitems:\n${mappings.join("\n")}\n`
);

console.log(`Converted ${texFiles.length} textures.`);
console.log(`Found ${oraxenItems.length} Oraxen items with custom model data.`);
console.log(`Bedrock pack: ${rp}`);
console.log(`Geyser mappings: ${path.join(outDir, "custom-item-mappings.yml")}`);
