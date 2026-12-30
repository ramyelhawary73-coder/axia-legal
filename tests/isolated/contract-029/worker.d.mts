export function makeConverter(script:string):{(model:object):Promise<{docx:string;pdf:string}>;prepare():void};
