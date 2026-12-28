export function deviceRoot(id: string): string | undefined {
    return /^(alexa2\.\d+\.Echo-Devices\.[^.]+)\.Music-Provider\.TuneIn$/.exec(id)?.[1];
}
export function isTuneIn(provider: string): boolean {
    return /tune\s*in/i.test(provider);
}
