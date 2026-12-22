import { test } from "node:test";
import assert from "node:assert/strict";
import { MongoClient, ObjectId } from "mongodb";
import { createApp } from "./app.js";
import { once } from "node:events";

test("application lifecycle with isolated MongoDB collection", async (t) => {
  const client = new MongoClient(
    process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/shortlist_test",
    { serverSelectionTimeoutMS: 4000 },
  );
  await client.connect();
  const rows = client.db().collection("test_" + new ObjectId());
  const server = createApp(rows).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    try {
      await rows.drop();
    } finally {
      await client.close();
    }
  });
  const url = "http://127.0.0.1:" + server.address().port + "/api/applications";
  async function call(method, status, data, id = "") {
    const res = await fetch(url + id, {
      method,
      headers: { "Content-Type": "application/json" },
      body: typeof data === "string" ? data : JSON.stringify(data),
    });
    assert.equal(res.status, status);
    if (status !== 204) {
      const body = await res.json();
      if (status >= 400) assert.ok(body.error);
      return body;
    }
  }
  const data = {
    company: " Pine ",
    role: "Developer",
    stage: "Applied",
    applied: "2026-11-20",
  };
  await t.test("reject invalid writes", async () => {
    for (const patch of [
      { role: " " },
      { applied: "2026-02-30" },
      { stage: "invalid" },
      { extra: true },
    ])
      await call("POST", 400, { ...data, ...patch });
    await call("POST", 400, "{");
    await call("DELETE", 400, undefined, "/bad");
    assert.equal(await rows.countDocuments(), 0);
  });
  const row = await call("POST", 201, data);
  const id = "/" + row._id;
  await t.test("trim and persist", async () => {
    assert.equal(row.company, "Pine");
    assert.deepEqual(await call("GET", 200), [row]);
  });
  await t.test("edit stage and verify directly", async () => {
    await call("PUT", 200, { ...data, stage: "Interview" }, id);
    assert.equal((await rows.findOne()).stage, "Interview");
  });
  await t.test("delete and handle stale IDs", async () => {
    await call("DELETE", 204, undefined, id);
    await call("DELETE", 404, undefined, id);
    await call("PUT", 404, data, id);
    assert.deepEqual(await call("GET", 200), []);
  });
});
