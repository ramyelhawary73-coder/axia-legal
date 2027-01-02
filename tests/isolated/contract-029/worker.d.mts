export function makeConverter(script:string):{(model:object):Promise<{docx:string;pdf:string}>;prepare():void};
export const makePool:typeof makeConverter;
export function serverPool():ReturnType<typeof makePool>;
export function preparePool():Promise<void>;
