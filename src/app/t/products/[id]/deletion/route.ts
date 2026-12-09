import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';

export const dynamic = 'force-dynamic';

async function verifyProductDeletionAccess(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  productId: string,
  userId: string
) {
  const { data: product } = await supabase
    .from('products')
    .select('id, maker_id')
    .eq('id', productId)
    .maybeSingle();

  if (!product) {
    return apiFailure('Product not found', 404);
  }

  if (product.maker_id === userId) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (profile?.role === 'admin') {
    return null;
  }

  return apiFailure('Forbidden', 403);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { id: productId } = await params;
    const accessErr = await verifyProductDeletionAccess(supabase, productId, user.id);
    if (accessErr) return accessErr;

    const body = await request.json().catch(() => ({}));
    const { reason } = body;

    const scheduledDate = new Date();
    scheduledDate.setDate(scheduledDate.getDate() + 7);

    const { error } = await supabase
      .from('products')
      .update({
        scheduled_deletion_date: scheduledDate.toISOString(),
        deletion_reason: reason || null,
        deleted_by: user.id
      })
      .eq('id', productId);

    if (error) {
      return apiFailure(error.message, 500);
    }

    return apiSuccessSecure({
      success: true,
      scheduled_deletion_date: scheduledDate.toISOString()
    });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to schedule product deletion', 500);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { id: productId } = await params;
    const accessErr = await verifyProductDeletionAccess(supabase, productId, user.id);
    if (accessErr) return accessErr;

    const { error } = await supabase
      .from('products')
      .update({
        scheduled_deletion_date: null,
        deletion_reason: null,
        deleted_by: null
      })
      .eq('id', productId);

    if (error) {
      return apiFailure(error.message, 500);
    }

    return apiSuccessSecure({ success: true, cancelled: true });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to cancel product deletion', 500);
  }
}
