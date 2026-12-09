import { NextRequest } from 'next/server';
import { apiSuccess, apiFailure } from '@/lib/api/response';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  return apiSuccess({ status: 'ok', service: 'dodo-checkout-api' });
}

export async function HEAD() {
  return new Response(null, { status: 200 });
}

export async function POST(req: NextRequest | Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();
    if (authErr || !user) {
      return apiFailure('Unauthorized', 401);
    }

    const {
      campaignId,
      amount,
      name,
      userName,
      customerName,
      userEmail,
      productId,
      headline,
      description,
      cta_text,
      daily_limit,
      cpm_rate,
      target_impressions,
      destination_url,
    } = await req.json();

    const effectiveUserId = user.id;
    const effectiveEmail = user.email || userEmail || '';

    const DODO_CHECKOUT_LINK = process.env.NEXT_PUBLIC_DODO_CHECKOUT_LINK || process.env.DODO_CHECKOUT_LINK;
    const DODO_PAYMENTS_API_KEY = process.env.DODO_PAYMENTS_API_KEY;
    const DODO_PRODUCT_ID = process.env.DODO_PRODUCT_ID;

    const envSetting = (process.env.DODO_ENVIRONMENT || 'test').trim().toLowerCase();
    const isLive =
      envSetting === 'live' ||
      envSetting === 'live_mode' ||
      envSetting === 'production' ||
      envSetting === 'prod';

    const baseUrl = isLive ? 'https://live.dodopayments.com' : 'https://test.dodopayments.com';

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
    const siteUrl = configuredSiteUrl && /^https?:\/\//i.test(configuredSiteUrl)
      ? configuredSiteUrl
      : 'https://indihunt.in';

    const returnParams = new URLSearchParams({
      payment_status: 'success',
      gateway: 'dodo',
      campaign_id: String(campaignId || ''),
      product_id: String(productId || ''),
      user_id: effectiveUserId,
      amount: String(amount || 1199),
    });
    const returnUrl = `${siteUrl}/?${returnParams.toString()}`;

    const actualCustomerName = customerName || userName || (effectiveEmail ? effectiveEmail.split('@')[0] : 'IndiHunt Maker');
    const actualCampaignName = name || 'Sponsored Ad Campaign';

    if (DODO_CHECKOUT_LINK) {
      const checkoutUrl = new URL(DODO_CHECKOUT_LINK);
      if (effectiveEmail) checkoutUrl.searchParams.set('email', effectiveEmail);
      if (actualCustomerName) checkoutUrl.searchParams.set('fullName', actualCustomerName);
      if (campaignId) checkoutUrl.searchParams.set('metadata[campaignId]', campaignId);
      if (productId) checkoutUrl.searchParams.set('metadata[productId]', productId);
      checkoutUrl.searchParams.set('metadata[userId]', effectiveUserId);
      checkoutUrl.searchParams.set('redirect_url', returnUrl);

      return apiSuccess({ url: checkoutUrl.toString(), provider: 'dodo', campaignId });
    }

    if (DODO_PAYMENTS_API_KEY) {
      const sessionPayload: any = {
        customer: {
          email: effectiveEmail || 'maker@indihunt.in',
          name: actualCustomerName,
        },
        return_url: returnUrl,
        metadata: {
          campaignId: campaignId || '',
          productId: productId || '',
          userId: effectiveUserId,
          userEmail: effectiveEmail,
          name: actualCampaignName,
          headline: headline || '',
          description: description || '',
          cta_text: cta_text || 'Visit Product',
          daily_limit: String(daily_limit || 10),
          cpm_rate: String(cpm_rate || 10.0),
          target_impressions: String(target_impressions || 119900),
          destination_url: destination_url || '',
          amount: String(amount || 1199),
          platform: 'indihunt',
          type: 'ad_campaign_billboard',
        },
      };

      if (DODO_PRODUCT_ID) {
        sessionPayload.product_cart = [
          {
            product_id: DODO_PRODUCT_ID,
            quantity: 1,
            amount: (amount || 1199) * 100,
          },
        ];
      }

      try {
        const checkoutRes = await fetch(`${baseUrl}/checkouts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${DODO_PAYMENTS_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(sessionPayload),
        });

        const rawText = await checkoutRes.text();
        let sessionData: any = {};
        try {
          sessionData = JSON.parse(rawText);
        } catch { }

        if (checkoutRes.ok && (sessionData.checkout_url || sessionData.url || sessionData.payment_link)) {
          return apiSuccess({
            url: sessionData.checkout_url || sessionData.url || sessionData.payment_link,
            provider: 'dodo',
            campaignId,
          });
        }
      } catch { }

      try {
        const legacyRes = await fetch(`${baseUrl}/payments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${DODO_PAYMENTS_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            billing: sessionPayload.customer,
            payment_link: true,
            return_url: returnUrl,
            metadata: sessionPayload.metadata,
            product_cart: sessionPayload.product_cart,
          }),
        });

        const legacyText = await legacyRes.text();
        let legacyData: any = {};
        try {
          legacyData = JSON.parse(legacyText);
        } catch { }

        if (legacyRes.ok && (legacyData.payment_link || legacyData.url || legacyData.checkout_url)) {
          return apiSuccess({
            url: legacyData.payment_link || legacyData.url || legacyData.checkout_url,
            provider: 'dodo',
            campaignId,
          });
        }
      } catch { }
    }

    const fallbackUrl = `${siteUrl}/?payment_status=success&campaign_id=${campaignId || 'test'}&test_paid=true&gateway=dodo`;
    return apiSuccess({
      url: fallbackUrl,
      mode: 'test_sandbox',
      provider: 'dodo',
      campaignId,
    });
  } catch (error: any) {
    return apiFailure(error?.message || 'Failed to create checkout session', 500);
  }
}
