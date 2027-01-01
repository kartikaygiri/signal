import assert from "node:assert/strict";
import net from "node:net";
import test from "node:test";
import { gzipSync } from "node:zlib";
import http from "node:http";
import { readFeed } from "../lib/read.ts";

/** A server that sends exactly these bytes, one answer per connection. */
async function serve(answers: (Buffer | null)[], run: (url: string, asked: () => number) => Promise<void>) {
  let n = 0;
  const server = net.createServer((s) => { s.on("error", () => {}); s.once("data", () => { const a = answers[Math.min(n++, answers.length - 1)]; if (a) s.end(a); else s.destroy(); }); });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  try { await run(`http://127.0.0.1:${(server.address() as net.AddressInfo).port}/`, () => n); } finally { server.close(); }
}
const answer = (headers: string, body: Buffer) => Buffer.concat([Buffer.from(`HTTP/1.1 200 OK\r\n${headers}Connection: close\r\n\r\n`), body]);
const xml = "<rss><channel>filings</channel></rss>", good = answer("Content-Encoding: gzip\r\n", gzipSync(xml));
// A header that carries on with a space on the next line: "Unexpected whitespace after header value", as BSE caused on 30 and 31 December 2026.
const wrapped = answer("Content-Encoding: gzip\r\nX-Note: one\r\n two\r\n", gzipSync(xml));

test("reads a normal answer", () => serve([good], async (url, asked) => { assert.equal(await readFeed(url), xml); assert.equal(asked(), 1); }));
test("reads an answer with a header wrapped onto a second line", () => serve([wrapped], async (url, asked) => { assert.equal(await readFeed(url), xml); assert.equal(asked(), 1); }));
test("asks once more after a dropped connection", () => serve([null, good], async (url, asked) => { assert.equal(await readFeed(url), xml); assert.equal(asked(), 2); }));
test("gives up after the second failure", () => serve([null], async (url, asked) => { await assert.rejects(readFeed(url)); assert.equal(asked(), 2); }));
test("the strict reader really does refuse that answer", () => serve([wrapped], async (url) => {
  await assert.rejects(new Promise((ok, no) => http.get(url, ok).on("error", no)), /Unexpected whitespace after header value/);
}));
