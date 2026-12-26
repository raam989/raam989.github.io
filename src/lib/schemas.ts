import type { SchemaContext } from 'astro:content';
import { z } from 'astro/zod';

const platform = z.enum(['mac', 'windows', 'linux', 'android']);
const webUrl = z.url({ protocol: /^https?$/ });

/** Schema of `project.yaml`: everything about an app that does not depend on the language. */
export function projectSchema({ image }: SchemaContext) {
  return z
    .strictObject({
      name: z.string().min(1),
      kind: z.enum(['desktop', 'mobile', 'web', 'game']),
      status: z.enum(['released', 'beta', 'soon', 'archived']),
      draft: z.boolean().default(false),
      order: z.number(),
      icon: image(),
      cover: image().optional(),
      repo: z
        .string()
        .regex(/^[\w.-]+\/[\w.-]+$/, 'expected "owner/name"')
        .optional(),
      platforms: z.array(platform).default([]),
      planned: z.array(platform).default([]),
      builtWith: z.array(z.string()).default([]),
      license: z.string().optional(),
      languages: z.array(z.string().regex(/^[a-z]{2,3}(-[A-Z]{2})?$/, 'expected a language code like "en"')).default([]),
      downloads: z.strictObject({ include: z.array(z.string()).min(1).optional() }).default({}),
      showDownloads: z.boolean().default(true),
      links: z
        .strictObject({
          open: webUrl.optional(),
          itch: webUrl.optional(),
          steam: webUrl.optional(),
          video: webUrl.optional(),
          rustyard: webUrl.optional(),
        })
        .default({}),
      screenshots: z.array(z.strictObject({ file: image(), id: z.string().min(1) })).default([]),
    })
    .superRefine((project, context) => {
      const fail = (path: (string | number)[], message: string) =>
        context.addIssue({ code: 'custom', path, message });

      project.screenshots.forEach((shot, index) => {
        if (project.screenshots.findIndex((other) => other.id === shot.id) !== index) {
          fail(['screenshots', index, 'id'], `duplicate screenshot id "${shot.id}"`);
        }
      });

      if (project.status === 'soon') return;
      if (project.kind === 'desktop' || project.kind === 'mobile') {
        if (!project.repo) fail(['repo'], `a ${project.kind} app that is not "soon" needs a repo`);
        if (!project.downloads.include) {
          fail(['downloads', 'include'], `a ${project.kind} app that is not "soon" needs downloads.include`);
        }
      }
      if (project.kind === 'web' && !project.links.open) {
        fail(['links', 'open'], 'a web app that is not "soon" needs links.open');
      }
      if (project.kind === 'game' && !project.links.itch && !project.links.steam) {
        fail(['links', 'itch'], 'a game that is not "soon" needs links.itch or links.steam');
      }
    });
}

/** Schema of the front matter in `<lang>.md`: the texts of an app in one language. */
export const textSchema = z.strictObject({
  tagline: z.string().min(1),
  intro: z.string().min(1),
  features: z.array(z.strictObject({ title: z.string().min(1), text: z.string().min(1) })),
  captions: z.record(z.string(), z.string().min(1)).default({}),
  install: z
    .array(
      z.strictObject({
        platform,
        needs: z.string().min(1),
        text: z.string().min(1),
        command: z.string().min(1).optional(),
      }),
    )
    .default([]),
  notes: z.array(z.string().min(1)).default([]),
  news: z.strictObject({ version: z.string().min(1), items: z.array(z.string().min(1)).min(1) }).optional(),
});
