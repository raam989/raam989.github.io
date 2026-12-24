import { releaseData } from '../../lib/release-data';

export async function GET() {
  return Response.json(Object.fromEntries(await releaseData()));
}
