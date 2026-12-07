# Oraxen to Bedrock Texture Converter (Minecraft Bedrock Add-on)

A command-line Node.js tool that converts custom item textures from an Oraxen resource pack (Java Edition, Paper server) into a Minecraft Bedrock Edition resource pack and generates GeyserMC custom item mappings, so Bedrock players connecting through GeyserMC and Floodgate see your Oraxen custom item textures correctly.

## Install

1. Install Node.js 18 or newer on your computer.
2. Download the project from GitHub or the EnderDevelopment marketplace.
3. Place your Oraxen resource pack (folder or zip) next to `converter.js`.

## Use

1. Run the converter from a terminal:

   ```
   node converter.js <path-to-oraxen-pack> -o ./output
   ```

   You can pass a folder path or a `.zip` file of the Oraxen pack.

2. Check the console output: it reports how many PNG textures were converted and how many Oraxen items with custom model data were found.

3. The output folder contains:
   - `OraxenConverted_RP/` – the Bedrock resource pack with all copied item textures under `textures/items/`, plus generated `textures/item_texture.json` and `textures/terrain_texture.json` and a `manifest.json`.
   - `custom-item-mappings.yml` – GeyserMC custom item mappings for every Oraxen item with `custom_model_data`.

4. Zip the `OraxenConverted_RP` folder, rename it with a `.mcaddon` extension, and import it on Bedrock devices (assign the two placeholder UUIDs in `manifest.json` to real unique UUIDs when packing).

5. Copy the entries from `custom-item-mappings.yml` into the `custom-items` section of your GeyserMC configuration (for example `plugins/Geyser-Spigot/`) and reload Geyser.

## Notes

- The converter copies existing PNG textures from your Oraxen pack; it does not generate or redraw images.
- Only item textures are supported. Oraxen armor textures and player-model features are not converted.
- Bedrock renders Java textures through GeyserMC custom items; no Bedrock-side scripts are required.

---

More Minecraft Bedrock add-on projects by EnderDevelopment: https://github.com/EnderDevelopment

Project page: https://dash.enderdevelopment.com/community/556344c0-5baa-44ff-a1d5-7cebc21dfd62?utm_source=github&utm_medium=readme&utm_campaign=auto_publish&utm_content=556344c0-5baa-44ff-a1d5-7cebc21dfd62
