// Types for Deno and npm:/https: imports, so the edge functions type-check under Node.
declare global {
    const Deno: {
        env: { get(key: string): string | undefined }
        serve: (handler: (req) => Promise<Response>) => void
    }
}

declare module 'npm:*'

declare module 'https://deno.land/*'

export {}
