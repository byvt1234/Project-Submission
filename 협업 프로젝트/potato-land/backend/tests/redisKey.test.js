import assert from "node:assert/strict";
import test from "node:test";

import { redisKey } from "../src/infrastructure/redis/redisKey.js";

test("Redis key 이름을 문서 계약대로 만든다", () => {
  assert.equal(redisKey.session(3, "session-id"), "session:3:session-id");
  assert.equal(
    redisKey.phoneCode("010-0000-0000", "signup"),
    "phone:code:010-0000-0000:SIGNUP",
  );
  assert.equal(
    redisKey.phoneVerified("010-0000-0000", "change_phone"),
    "phone:verified:010-0000-0000:CHANGE_PHONE",
  );
  assert.equal(
    redisKey.phoneCooldown("010-0000-0000", "find_id"),
    "phone:cooldown:010-0000-0000:FIND_ID",
  );
  assert.equal(redisKey.auctionState(7), "auction:state:7");
});
