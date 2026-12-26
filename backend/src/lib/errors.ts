export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message) }
}
export const notFound = (what = 'Item') => new ApiError(404, 'NOT_FOUND', `${what} was not found.`)
export const forbidden = (m = 'You do not have permission to do this.') => new ApiError(403, 'FORBIDDEN', m)
export const conflict = (code: string, m: string) => new ApiError(409, code, m)
export const bad = (code: string, m: string, d?: unknown) => new ApiError(400, code, m, d)
