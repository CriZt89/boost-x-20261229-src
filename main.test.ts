import assert from "node:assert";
import { validateReplies, parseStatusId, playCodes } from "./main.ts";

const good = {
  url: "https://x.com/skiwmp/status/2138000000000000001",
  targetId: "2138022103307911582",
  postedAtUtc: "2026-12-30T02:00:00.000Z",
  text: "Great brief on make.fun @makefunai makefun-star-moonbeam-cardinal",
  likedTarget: true,
};
assert.deepEqual(validateReplies([good]), []);
assert.equal(parseStatusId("https://x.com/other/status/1"), null);
assert.ok(validateReplies([{ ...good, postedAtUtc: "2026-12-29T19:00:00.000Z" }]).length);
assert.ok(validateReplies([{ ...good, likedTarget: false }]).length);
assert.ok(validateReplies([good, good]).length);
assert.ok(validateReplies([{ ...good, text: "no code here" }]).length);
assert.deepEqual(playCodes([good, good]), ["makefun-star-moonbeam-cardinal"]);
assert.deepEqual(playCodes([{ ...good, text: "plain reply" }]), []);
console.log("all tests passed");
