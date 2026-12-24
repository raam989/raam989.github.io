import { existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import type { Loader } from 'astro/loaders';


/** Image paths in the raw (not yet validated) data of a project, keyed by field name. */
function imageFields(data: Record<string, unknown>): [string, unknown][] {
  const screenshots = Array.isArray(data.screenshots) ? data.screenshots : [];
  return [
    ['icon', data.icon],
    ['cover', data.cover],
    ...screenshots.map((shot, index): [string, unknown] => [`screenshots[${index}].file`, shot?.file]),
  ];
}

function assertImagesExist(id: string, data: Record<string, unknown>, filePath: string): void {
  const problems = imageFields(data)
    .filter((field): field is [string, string] => typeof field[1] === 'string')
    .filter(([, path]) => !existsSync(resolve(dirname(filePath), path)))
    .map(([field, path]) => `${id} / ${basename(filePath)}: ${field}: image not found: ${path}`);
  if (problems.length > 0) throw new Error(problems.join('\n'));
}

export function withImageCheck(loader: Loader): Loader {
  return {
    name: loader.name,
    load: async (context) => {
      context.store.clear();
      await loader.load({
        ...context,
        parseData: (entry) => {
          if (entry.filePath) assertImagesExist(entry.id, entry.data, entry.filePath);
          return context.parseData(entry);
        },
      });
    },
  };
}
