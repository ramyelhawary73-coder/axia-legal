import { mkdtemp, mkdir, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../..');
const fixture=await mkdtemp(path.join(here,'.typecheck-'));
const files=[
 'next.config.ts','src/lib/api/office-mfa.ts','src/app/api/office-mfa/route.ts','src/components/office-mfa-panel.tsx',
 'src/components/office-mfa-workspace-boundary.tsx','src/app/page.tsx','src/app/invitations/accept/page.tsx',
 'src/lib/api/client-response.ts','src/lib/api/workspace.ts','src/lib/api/platform.ts',
 'src/lib/supabase/server.ts','src/lib/supabase/config.ts','src/lib/staff-invitations.ts','src/lib/platform-control.ts'
];
const stubs={
 'src/lib/supabase/mock-db.ts':'export const createMockSupabaseServerClient = (): unknown => ({});',
 'src/components/axia-brand-logo.tsx':'export function AxiaBrandLogo(){return <div>AXIA</div>;}',
 'src/components/office-workspace.tsx':'export default function OfficeWorkspace(){return <div />;}',
 'src/components/auth-captcha-field.tsx':'export function useAuthCaptcha(_scope:string,_enabled:boolean){return {take:(_form:FormData)=>true,ready:true,field:null};}',
 'src/lib/staff-signup-proof.ts':'export async function buildStaffSignupProof(_email:FormDataEntryValue|null,_token:string|null):Promise<string|null>{return null;}',
 'src/app/invitations/accept/actions.ts':'export async function invitationLogin(_form:FormData):Promise<{error:string|null}>{return {error:null};} export async function invitationLogout():Promise<void>{}'
};
try {
 for(const f of files){const target=path.join(fixture,f);await mkdir(path.dirname(target),{recursive:true});await copyFile(path.join(root,f),target);}
 for(const [f,content] of Object.entries(stubs)){const target=path.join(fixture,f);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,content);}
 await writeFile(path.join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',lib:['ES2022','DOM','DOM.Iterable'],module:'ESNext',moduleResolution:'bundler',jsx:'preserve',strict:true,noEmit:true,skipLibCheck:true,esModuleInterop:true,paths:{'@/*':['./src/*']}},include:['next.config.ts','src/**/*.ts','src/**/*.tsx']},null,2));
 execFileSync(path.join(here,'node_modules/.bin/tsc'),['-p',path.join(fixture,'tsconfig.json')],{stdio:'inherit'});
 console.log('PASS scoped strict TypeScript compilation with pinned app SDK/Next/React types; unrelated components stubbed');
}finally{await rm(fixture,{recursive:true,force:true});}
