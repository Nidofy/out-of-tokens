import './csp.js';
import {z} from 'zod';

export const hazardsSchema=z.array(z.strictObject({
    id:z.string().regex(/^[a-z][a-z0-9-]{0,49}$/),
    name:z.string().trim().min(1).max(100),nameEn:z.string().trim().min(1).max(100),
    bounty:z.int().positive().max(300)
})).min(1).max(4).refine(items=>new Set(items.map(h=>h.id)).size===items.length,'duplicate hazard');
