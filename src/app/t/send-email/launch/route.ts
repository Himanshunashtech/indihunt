import { NextRequest } from 'next/server';
import { apiSuccessSecure, apiFailure } from '@/lib/api/response';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const { to, productName, productSlug, makerName } = await req.json();

    if (!to || !productName) {
      return apiFailure('Missing required fields (to, productName)', 400);
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return apiFailure('Email service not configured', 500);
    }

    const safeSlug = encodeURIComponent(
      String(productSlug || String(productName).toLowerCase().replace(/[^a-z0-9]+/g, '-'))
    );
    const productUrl = `https://indihunt.in/products/${safeSlug}`;
    const createAdUrl = 'https://indihunt.in/advertise';
    const firstName = String(makerName || 'there').split(' ')[0];
    const safeFirstName = escapeHtml(firstName);
    const safeProductName = escapeHtml(productName);
    const safeProductUrl = escapeHtml(productUrl);

    const plainTextContent = `Hi ${firstName},

${productName} is now scheduled on IndiHunt.

Here's your product page:
${productUrl}

If you'd like extra visibility on launch day, you can look into featured placement here:
${createAdUrl}

Congrats on the launch!

Best,
IndiHunt Team`;

    const htmlContent = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  </head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; font-size: 15px; color: #1a1a1a; line-height: 1.6; margin: 0; padding: 0; background-color: #ffffff;">
    <div style="max-width: 560px; margin: 0 auto; padding: 32px 20px;">
      <p style="margin: 0 0 16px 0;">Hi ${safeFirstName},</p>
      <p style="margin: 0 0 16px 0;">${safeProductName} is now scheduled on IndiHunt.</p>
      <p style="margin: 0 0 16px 0;">Here's your product page: <a href="${safeProductUrl}" style="color: #2563eb;">${safeProductUrl}</a></p>
      <p style="margin: 0 0 16px 0;">If you'd like extra visibility on launch day, you can look into featured placement here: <a href="${createAdUrl}" style="color: #2563eb;">${createAdUrl}</a></p>
      <p style="margin: 0 0 24px 0;">Congrats on the launch!</p>
      <p style="margin: 0; color: #666666;">Best,<br />IndiHunt Team</p>
    </div>
  </body>
</html>`;

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'IndiHunt <team@indihunt.in>';
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject: `Your product ${productName} is now live on IndiHunt!`,
        text: plainTextContent,
        html: htmlContent,
      }),
    });

    const resendData = await resendRes.json();
    if (!resendRes.ok) {
      return apiFailure(resendData?.message || 'Failed to send email via Resend', 500);
    }

    return apiSuccessSecure({ id: resendData.id });
  } catch (err: any) {
    return apiFailure(err?.message || 'Error processing email sending request', 500);
  }
}
