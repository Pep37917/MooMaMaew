// Dumps the frontend prototype's hand-written data to JSON so the backend can
// seed a dev database with exactly what the screens used to show.
//   node backend/scripts/export_prototype.mjs > backend/content/fixtures/prototype.json
import { WORDS } from "../../src/data/words.js";
import { CLUSTERS } from "../../src/data/clusters.js";

const words = Object.values(WORDS).map(({ pct, stats, note, dictionaries, userSyns, ...content }) => content);
const clusters = CLUSTERS.map(({ id, name, icon, accent, words }) => ({ id, name, icon, accent, words }));
process.stdout.write(JSON.stringify({ words, clusters }, null, 1) + "\n");
