/**
 * Cloudflare Pages Function: /api/geo
 * Zero-quota Edge IP Geolocation endpoint using Cloudflare's native `request.cf.country`
 * and `CF-IPCountry` header to suggest the visitor's preferred UI language (ZH | EN | JP | ID)
 * on first visit before they manually pick a language.
 */

interface CfProperties {
  country?: string;
  timezone?: string;
}

interface PagesContext {
  request: Request & { cf?: CfProperties };
}

type UiLang = 'ZH' | 'EN' | 'JP' | 'ID';

function mapCountryToLang(countryCode: string): UiLang | null {
  const cc = countryCode.trim().toUpperCase();
  if (!cc || cc === 'XX' || cc === 'T1') return null;
  if (cc === 'JP') return 'JP';
  if (cc === 'ID') return 'ID';
  if (cc === 'TW' || cc === 'HK' || cc === 'MO' || cc === 'CN') return 'ZH';
  return 'EN';
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const cfCountry =
    context.request.cf?.country ||
    context.request.headers.get('CF-IPCountry') ||
    '';
  const country = cfCountry.trim().toUpperCase();
  const suggestedLang = mapCountryToLang(country);

  return new Response(
    JSON.stringify({
      ok: true,
      country: country || null,
      suggestedLang,
      timezone: context.request.cf?.timezone || null,
    }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        Vary: 'CF-IPCountry',
      },
    }
  );
}
