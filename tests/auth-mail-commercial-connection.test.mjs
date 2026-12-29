import test from "node:test";
import assert from "node:assert/strict";
import {isDedicatedConnection} from "../supabase/functions/axia-auth-mail-commercial/connection-config.mjs";

const direct="postgresql://axia_auth_mail_commercial_client:fixture@db.qshgczulivsxztgrbqew.supabase.co:5432/postgres";
const pool="postgres://axia_auth_mail_commercial_client.qshgczulivsxztgrbqew:fixture@aws-1-eu-west-1.pooler.supabase.com:6543/postgres";
test("commercial connection permits only exact reviewed direct and transaction pooler endpoints",()=>{
  assert.equal(isDedicatedConnection(direct),true);
  assert.equal(isDedicatedConnection(pool),true);
});
test("commercial connection denies wrong pooler/host, user/project, database or port",()=>{
  for(const value of [
    pool.replace("aws-1-eu-west-1","aws-0-eu-west-1"),
    pool.replace("aws-1-eu-west-1","aws-1-us-east-1"),
    pool.replace("pooler.supabase.com","pooler.supabase.com.evil.invalid"),
    direct.replace("qshgczulivsxztgrbqew.supabase.co","other.supabase.co"),
    pool.replace("client.qshgczulivsxztgrbqew","client.otherproject"),
    direct.replace("axia_auth_mail_commercial_client","postgres"),
    pool.replace(":6543",":5432"),direct.replace(":5432",":6543"),
    pool.replace("/postgres","/anotherdb"),pool.replace(":fixture",""),pool.replace("postgres:","https:"),
  ]) assert.equal(isDedicatedConnection(value),false);
});
test("commercial connection denies URL params, fragment, control chars and empty input",()=>{
  for(const value of [pool+"?sslmode=disable",pool+"?",pool+"#fragment",pool+"#"," "+pool,pool+"\n",pool.replace("fixture","fix\tture"),null,undefined,""])
    assert.equal(isDedicatedConnection(value),false);
});
