import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderMail, providerTemplate } from "./render.mjs";

for (const [kind, file] of Object.entries({confirmation:"invite",recovery:"recovery",welcome:"welcome",security:"password_changed"})) {
  test(kind + " has five localized, accessible variants and a current provider artifact", async () => {
    const subjects = new Set();
    for (const lang of ["en","fr","es","ar","de"]) {
      const {html,subject} = renderMail(kind,lang,true);
      assert.ok(html.includes('lang="'+lang+'" dir="'+(lang === "ar" ? "rtl" : "ltr")+'"'));
      assert.ok(html.includes("contact@fakturas.com"));
      assert.ok(html.includes("<h1"));
      assert.ok(!html.includes(".Email"));
      subjects.add(subject);
      if (kind === "recovery" || kind === "confirmation") assert.ok(html.includes("#token_hash={{ .TokenHash }}"));
      else assert.ok(!html.includes(".TokenHash"));
    }
    assert.equal(subjects.size,5);
    assert.equal(await readFile(new URL("../../staging/auth-mail/"+file+".html",import.meta.url),"utf8"),providerTemplate(kind,true));
  });
}
