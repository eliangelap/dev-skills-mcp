export class InputError extends Error {}
export class UpstreamError extends Error {
    constructor(readonly code: 'unavailable' | 'invalid-response' | 'truncated') {
        super(code);
    }
}
