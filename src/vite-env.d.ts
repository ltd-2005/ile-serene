/// <reference types="vite/client" />
declare module 'virtual:media' { const files: string[]; export default files; /** changes whenever a photo is added, removed or replaced */ export const hash: string; }
