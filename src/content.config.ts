import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

export const collections = {
	docs: defineCollection({
		loader: docsLoader(),
		schema: docsSchema({
			extend: z.object({
				module: z.string().optional(),
				moduleNumber: z.number().int().positive().optional(),
				moduleCode: z.string().optional(),
				modulePosition: z.number().positive().optional(),
				moduleSlug: z.string().optional(),
				order: z.number().int().positive().optional(),
				level: z.enum(['Inicial', 'Intermedio', 'Avanzado']).optional(),
				duration: z.string().optional(),
				kind: z.enum(['leccion', 'proyecto', 'indice']).default('leccion'),
			}),
		}),
	}),
};
