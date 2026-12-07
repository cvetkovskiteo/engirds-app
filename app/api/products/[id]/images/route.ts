import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth/session';
import { MAX_IMAGE_BYTES, MAX_IMAGES, saveFile, sniffImage } from '@/server/storage';

/** Uploads one product photo (JPEG, PNG or WebP, up to 5 MB). Only the product's founder can. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || !user.roles.includes('FOUNDER')) return NextResponse.json({ error: 'Sign in as a founder.' }, { status: 401 });
  const { id } = await params;
  const product = await db.product.findFirst({ where: { id, founderId: user.id }, include: { _count: { select: { images: true } } } });
  if (!product) return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  if (product._count.images >= MAX_IMAGES) return NextResponse.json({ error: `Up to ${MAX_IMAGES} photos per product.` }, { status: 400 });

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No photo received.' }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: 'Photos can be up to 5 MB.' }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) return NextResponse.json({ error: 'Use a JPEG, PNG or WebP photo.' }, { status: 400 });

  const fileName = await saveFile(`products-${product.id}`, type.ext, bytes);
  const image = await db.productImage.create({
    data: { productId: product.id, fileName, mime: type.mime, bytes: bytes.length, position: product._count.images },
  });
  return NextResponse.json({ id: image.id });
}
