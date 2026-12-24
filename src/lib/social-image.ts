import sharp from 'sharp';
import type { Project } from './projects';

/** Size that Facebook, Messenger, X and others expect for link previews. */
export const socialSize = { width: 1200, height: 630 } as const;

/** Preview image of the pages that do not belong to one app. */
export const siteImage = '/og.png';

/** Path of the preview image of an app. */
export const socialImagePath = (project: Project) => `/og/${project.id}.jpg`;

const background = '#2a2a2d';
const accent = '#ff9001';
const iconSize = 340;

/** Path of the original file of an image field. */
function originalPath(id: string, image: Project['data']['icon']): string {
  const { fsPath } = image as { fsPath?: string };
  if (!fsPath) throw new Error(`${id}: Astro no longer tells the path of the original image`);
  return fsPath;
}

/** Link preview made of the cover, or of the icon on a plain background. */
export async function socialImage({ id, data: { cover, icon } }: Project): Promise<Buffer> {
  const { width, height } = socialSize;
  const jpeg = { quality: 82, mozjpeg: true };
  if (cover) {
    return sharp(originalPath(id, cover)).resize(width, height, { fit: 'cover' }).flatten({ background }).jpeg(jpeg).toBuffer();
  }
  const picture = await sharp(originalPath(id, icon))
    .resize(iconSize, iconSize, { fit: 'contain', background: '#00000000' })
    .toBuffer();
  const stripe = { create: { width, height: 16, channels: 3, background: accent } } as const;
  return sharp({ create: { width, height, channels: 3, background } })
    .composite([{ input: picture }, { input: stripe, gravity: 'south' }])
    .jpeg(jpeg)
    .toBuffer();
}
