/** The request's JSON body, or an empty object when it has none. */
export async function parseBody(req: Request): Promise<any> {
    try {
        return await req.json()
    } catch {
        return {}
    }
}
