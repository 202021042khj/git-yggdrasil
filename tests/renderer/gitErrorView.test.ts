// git 실패 안내 화면의 내용: 코드별 문구 · 복사할 명령 · 버전 줄
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { gitErrorView } from "@/components/pages/main/sections/shell/gitErrorUtils";
import { setLocale } from "@shared/i18n/i18n";

afterEach(() => setLocale("ko"));

test("Xcode 라이선스: git 전체 문제 · 라이선스 동의 명령", () => {
  const v = gitErrorView({ code: "XCODE_LICENSE", detail: "You have not agreed to the Xcode license agreements.", path: "/r" });
  assert.equal(v.env, true);
  assert.deepEqual(v.commands, ["sudo xcodebuild -license accept"]);
  assert.match(v.title, /Xcode/);
});

test("dubious ownership: 폴더 경로가 들어간 safe.directory 명령 (실행은 하지 않는다)", () => {
  setLocale("en");
  const v = gitErrorView({ code: "DUBIOUS_OWNERSHIP", detail: "", path: "/Volumes/ext/my repo" });
  assert.equal(v.env, false);
  assert.deepEqual(v.commands, ['git config --global --add safe.directory "/Volumes/ext/my repo"']);
  assert.match(v.fix, /won't run it/);
});

test("낡은 git 은 버전 줄을 보여 주고, 모르는 오류는 명령이 없다", () => {
  assert.match(gitErrorView({ code: "GIT_TOO_OLD", detail: "", path: "", version: "2.20.1" }).version ?? "", /2\.20\.1.*2\.38\.0/);
  const u = gitErrorView({ code: "UNKNOWN", detail: "boom", path: "/r" });
  assert.deepEqual(u.commands, []);
  assert.equal(u.version, null);
});
