import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { withImageCheck } from './lib/image-check';
import { projectSchema, textSchema } from './lib/schemas';

const base = './src/content/projects';

const projects = defineCollection({
  loader: withImageCheck(
    glob({
      pattern: ['*/project.yaml', '!_template/**'],
      base,
      generateId: ({ entry }) => entry.split('/')[0],
    }),
  ),
  schema: projectSchema,
});

const projectTexts = defineCollection({
  loader: glob({
    pattern: ['*/*.md', '!_template/**'],
    base,
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: textSchema,
});

export const collections = { projects, projectTexts };
