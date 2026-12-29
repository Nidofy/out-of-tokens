import {z} from 'zod';

// Configure before constructing any object schema. Zod's capability probe
// otherwise trips script-src even though it catches the resulting EvalError.
if ('document' in globalThis || 'importScripts' in globalThis) z.config({jitless:true});
