import { mkdtemp,mkdir,writeFile,copyFile,rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(here,'../../..');
const fixture=await mkdtemp(path.join(here,'.storage-typecheck-'));
const files=['src/app/api/documents/[id]/download/route.ts','src/app/api/platform/control/route.ts','src/components/office-backup-panel.tsx',
 'src/lib/api/workspace.ts','src/lib/api/errors.ts','src/lib/api/platform.ts','src/lib/supabase/server.ts','src/lib/supabase/config.ts',
 'src/lib/platform-control.ts','src/lib/control-center.ts','src/lib/api/validation.ts','src/lib/document-download-name.ts','src/lib/office-backup.ts'];
const stubs={
 'src/lib/supabase/mock-db.ts':'export const createMockSupabaseServerClient=():unknown=>({});',
 'src/components/axia-feedback.tsx':'export function useAxiaFeedback(){return {askConfirmation:async(_text:string)=>true};}',
 'src/fixture-types.d.ts':'declare module "*.module.css" {const styles:Record<string,string>;export default styles;} declare module "lucide-react" {export const Archive: import("react").ComponentType<{size?:number;"aria-hidden"?:boolean|string}>;}'
};
try{
 for(const file of files){const dest=path.join(fixture,file);await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(root,file),dest);}
 for(const [file,content] of Object.entries(stubs)){const dest=path.join(fixture,file);await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,content);}
 await writeFile(path.join(fixture,'tsconfig.json'),JSON.stringify({compilerOptions:{target:'ES2022',lib:['ESNext','DOM','DOM.Iterable'],module:'ESNext',moduleResolution:'bundler',jsx:'react-jsx',strict:true,noEmit:true,skipLibCheck:true,esModuleInterop:true,paths:{'@/*':['./src/*']}},include:['src/**/*.ts','src/**/*.tsx']},null,2));
 execFileSync(path.join(here,'node_modules/.bin/tsc'),['-p',path.join(fixture,'tsconfig.json')],{stdio:'inherit'});
 console.log('PASS scoped strict TypeScript compilation for document and support streams with pinned SDK/Next/React types');
}finally{await rm(fixture,{recursive:true,force:true});}
