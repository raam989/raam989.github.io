import type { APIRoute } from 'astro';
import { loadProjects, type Project } from '../../lib/projects';
import { socialImage } from '../../lib/social-image';

export async function getStaticPaths() {
  const { apps } = await loadProjects();
  return apps.map((project) => ({ params: { id: project.id }, props: { project } }));
}

export const GET: APIRoute<{ project: Project }> = async ({ props }) =>
  new Response(new Uint8Array(await socialImage(props.project)), { headers: { 'content-type': 'image/jpeg' } });
