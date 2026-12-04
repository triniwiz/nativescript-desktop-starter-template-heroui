// dominative 0.1.4 points `types` at an index.d.ts it doesn't ship.
declare module 'dominative' {
  export const document: any;
  export const scope: Record<string, any>;
  export function registerElement(name: string, viewClass: any): void;
  export function makeView(viewClass: any, options?: any): any;
  export function aliasTagName(transform: (tag: string) => string): void;
}
