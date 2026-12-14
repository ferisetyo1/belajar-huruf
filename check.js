// Runnable check: word/emoji tables line up with A-Z and every audio clip exists.
const assert = require("node:assert");
const { readFileSync, existsSync } = require("node:fs");

const src = readFileSync(__dirname + "/game.js", "utf8");
const grab = (name) => {
  const match = src.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);`));
  assert(match, `${name} not found in game.js`);
  return new Function(`return ${match[1]}`)();
};

const WORDS = grab("WORDS");
const ITEMS = grab("ITEMS");
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

assert.equal(WORDS.length, 26, "26 kata");
assert.equal(ITEMS.length, 26, "26 gambar");
WORDS.forEach((word, i) => {
  assert.equal(word[0].toUpperCase(), ABC[i], `kata ${i} harus mulai dengan ${ABC[i]}`);
  assert(ITEMS[i].length, `gambar untuk ${ABC[i]} kosong`);
});

const keys = ["good", "cheer", "bravo", "again", "done", "ask", "match", "star", "select", "trace"];
for (let i = 0; i < 26; i++) keys.push(`l${i}`, `s${i}`, `w${i}`);
for (const voice of ["bimo", "lala"]) for (const key of [voice, ...keys]) {
  const file = `${__dirname}/assets/audio/${voice}/${key}.mp3`;
  assert(existsSync(file), `audio hilang: ${voice}/${key}.mp3`);
}

console.log(`ok — 26 huruf, ${26 * 3 + keys.length} klip × 2 suara`);
assert(existsSync(`${__dirname}/assets/audio/bgm/playtime-bounce.mp3`), "musik latar hilang");
for (const voice of ["bimo", "lala"]) for (const pose of ["idle", "wave", "cheer", "jump", "talk", "uh", "head"]) {
  assert(existsSync(`${__dirname}/assets/sprites/${voice}-${pose}.png`), `sprite hilang: ${voice}-${pose}.png`);
}
