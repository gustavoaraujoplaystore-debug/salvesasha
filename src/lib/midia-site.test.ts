import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("Campaign and product images resolve to local media", () => {
  const pages = ["index", "checkout", "donate", "donate2", "donate3"].map(
    name => readFileSync("src/routes/" + name + ".tsx", "utf8")
  );
  const source = [...pages, readFileSync("src/lib/ofertas-campanhas.ts", "utf8")].join("\n");
  assert.doesNotMatch(source, /\.asset\.json|__l5e/);
  assert.match(pages[2]!, /\/media\/scarlett\.webp/);
  const paths = new Set(source.match(/\/media\/[\w-]+\.(?:svg|webp)/g));
  for (const product of ["devocional", "caixinha"]) paths.add("/media/" + product + "-mini.webp");
  for (const path of paths) {
    const data = readFileSync("public" + path);
    if (path.endsWith(".svg")) assert.match(data.toString(), /<svg\b/);
    else assert.equal(data.toString("ascii", 8, 12), "WEBP", path);
    if (path.endsWith("-mini.webp")) assert.ok(data.length < 20000, path);
  }
});

test("Gallery coverage includes full photos, thumbnails and story images", () => {
  for (const [route, name, count, story] of [
    ["donate", "scarlett", 9, 3],
    ["donate2", "betty", 9, 0],
    ["donate3", "shamila", 3, 2],
  ] as const) {
    const page = readFileSync("src/routes/" + route + ".tsx", "utf8");
    const photos = Array.from(page.matchAll(/imagem: \{ url: "([^"]+)"/g), match => match[1]!);
    assert.equal(new Set(photos).size, count);
    for (const path of photos) {
      assert.ok(path.startsWith("/media/" + name));
      if (route !== "donate3") assert.ok(page.includes(path.replace(".webp", "-mini.webp")));
    }
    assert.equal(page.split('src="/media/' + name).length - 1, story);
  }
});
