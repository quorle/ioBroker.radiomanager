"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deviceRoot = deviceRoot;
exports.isTuneIn = isTuneIn;
function deviceRoot(id) {
    return /^(alexa2\.\d+\.Echo-Devices\.[^.]+)\.Music-Provider\.TuneIn$/.exec(id)?.[1];
}
function isTuneIn(provider) {
    return /tune\s*in/i.test(provider);
}
