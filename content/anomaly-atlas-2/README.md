# Anomaly Atlas 2

The site release stages this companion at `/anomaly-atlas-2/` with the original Atlas. Run `node scripts/build-anomaly-atlas-integration.mjs --check` at the repository root to validate the collection. For a standalone preview, run the following command from the same location and serve the generated directory over HTTP.

```sh
node --input-type=module -e "import { stageAtlas2 } from './scripts/build-anomaly-atlas-2.mjs'; stageAtlas2('/tmp/atlas-preview')"
```

The `book/` directory holds the illustrated manuscript. The four HTML fragments adapt Andrey Pautov’s research from the [pinned Atlas source](https://github.com/anpa1200/anomaly-detection-atlas/tree/2dc5b2bb3ea7b99cab979750cd8cba226582cf3a), including `content/research-source.md`, the statistical taxonomy and the three worked investigations. The archived historical art remains in the publication snapshot. Inline markers such as `<!--F07-->` preserve the placement of original figures. `notes.json` and `examples.json` provide the accompanying explanations for all 220 items. Update those paragraphs when changing example values. The build checks for missing prose, repeated figures and unresolved local anchors.

The article, figure index, reading paths and downloads are static HTML. Search and interactive figures are optional enhancements. Existing `?figure=F07` links resolve to the same passage as `#F07` with JavaScript enabled.

The catalogue holds all 220 IDs, titles and summaries. Seventeen illustrations are in `art/`. The other 203 entries are packed by ID prefix. Each maps an ID to its static SVG, standalone HTML with its controller, and optional compact SVG. The release builds an ES module per interactive example and loads it when opened. Only the staged site needs to be deployed.

To edit a collection, run these commands from this directory, editing the unpacked JSON between commands. Substitute the appropriate prefix or `catalog` for `M`. Commit the compressed file and keep temporary JSON outside the source tree.

```sh
node -e "const fs=require('node:fs'), z=require('node:zlib'); fs.writeFileSync('/tmp/M.json', JSON.stringify(JSON.parse(z.brotliDecompressSync(fs.readFileSync('M.json.br'))),null,2))"
node -e "const fs=require('node:fs'), z=require('node:zlib'); fs.writeFileSync('M.json.br', z.brotliCompressSync(JSON.stringify(JSON.parse(fs.readFileSync('/tmp/M.json')))))"
```
