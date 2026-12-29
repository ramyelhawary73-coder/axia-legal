import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const source=ts.transpileModule(fs.readFileSync("src/lib/auth-captcha.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {getAuthCaptchaConfig,authCaptchaToken}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
const dummy="1x00000000000000000000AA",real="0xAXIAfixturePublicKey";
test("default disabled does not validate or forward stale tokens",()=>{
 assert.deepEqual(getAuthCaptchaConfig({}),{required:false});
 assert.deepEqual(authCaptchaToken("stale",{required:false}),{ok:true});
});
test("required real sitekey and explicit isolated dummy; production rejects dummy even with test flag",()=>{
 const env={AXIA_AUTH_CAPTCHA_ENABLED:"1"};
 assert.deepEqual(getAuthCaptchaConfig(env),{required:true,siteKey:null});
 assert.deepEqual(getAuthCaptchaConfig({...env,AXIA_AUTH_CAPTCHA_SITE_KEY:real}),{required:true,siteKey:real});
 assert.deepEqual(getAuthCaptchaConfig({...env,AXIA_AUTH_CAPTCHA_SITE_KEY:dummy,AXIA_AUTH_CAPTCHA_TEST_MODE:"1",VERCEL_ENV:"production"}),{required:true,siteKey:null});
 assert.deepEqual(getAuthCaptchaConfig({...env,AXIA_AUTH_CAPTCHA_SITE_KEY:dummy,AXIA_AUTH_CAPTCHA_TEST_MODE:"1",VERCEL_ENV:"preview"}),{required:true,siteKey:dummy});
 assert.deepEqual(getAuthCaptchaConfig({...env,AXIA_AUTH_CAPTCHA_SITE_KEY:"<script>"}),{required:true,siteKey:null});
});
test("required malformed/missing/oversize denied, one opaque token passed",()=>{
 const cfg={required:true,siteKey:dummy};
 for(const v of [null,undefined,[],{},"","a b","abc\n","x".repeat(2049)])assert.deepEqual(authCaptchaToken(v,cfg),{ok:false});
 assert.deepEqual(authCaptchaToken("fixture-token",cfg),{ok:true,token:"fixture-token"});
 assert.deepEqual(authCaptchaToken("fixture-token",{required:true,siteKey:null}),{ok:false});
});
