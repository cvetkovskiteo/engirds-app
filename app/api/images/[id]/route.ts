import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { readStoredFile } from '@/server/storage';

/** Serves a product photo to its founder only. `?download=1` saves it (to upload to a marketplace). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response('Not found', { status: 404 });
  const { id } = await params;
  const image = await db.productImage.findFirst({ where: { id, product: { founderId: user.id } }, include: { product: true } });
  if (!image) return new Response('Not found', { status: 404 });
  const data = await readStoredFile(image.fileName).catch(() => null);
  if (!data) return new Response('Not found', { status: 404 });
  const download = new URL(request.url).searchParams.get('download') === '1';
  const ext = image.mime.split('/')[1] === 'jpeg' ? 'jpg' : image.mime.split('/')[1];
  const name = `${image.product.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${image.position + 1}.${ext}`;
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': image.mime,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      ...(download ? { 'Content-Disposition': `attachment; filename="${name}"` } : {}),
    },
  });
}
