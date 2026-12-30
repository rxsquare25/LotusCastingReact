import { runtimeConfig } from '../config/runtime';

let cachedGstSettings: any = null;
let gstPromise: Promise<any> | null = null;

export const fetchGstSettings = async (): Promise<any> => {
  if (cachedGstSettings) return cachedGstSettings;
  if (gstPromise) return gstPromise;

  const base = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;

  gstPromise = fetch(`${base}gst`)
    .then((res) => res.json())
    .then((data) => {
      if (data.success && data.data) {
        const s = Array.isArray(data.data) ? data.data[0] : data.data;
        cachedGstSettings = s;
        return s;
      }
      return {};
    })
    .catch(() => ({}))
    .finally(() => {
      gstPromise = null;
    });

  return gstPromise;
};

export const isGstEnabledFlag = (val: any): boolean =>
  val === true || val === 1 || val === '1' || val === 'true';

export const getTaxRateForFile = (fileType: string, settings: any): number => {
  if (!settings) return 0;
  if (fileType === 'stl_file' && isGstEnabledFlag(settings.is_stl_gst_enabled))
    return Number(settings.stl_gst_percent || 0);
  if (fileType === 'cam_product' && isGstEnabledFlag(settings.is_cam_gst_enabled))
    return Number(settings.cam_gst_percent || 0);
  if (fileType === 'rubber_mold' && isGstEnabledFlag(settings.is_rubber_mold_gst_enabled))
    return Number(settings.rubber_mold_gst_percent || 0);
  if (fileType === 'casting_model' && isGstEnabledFlag(settings.is_casting_model_gst_enabled))
    return Number(settings.casting_model_gst_percent || 0);
  if (fileType === 'direct_product' && isGstEnabledFlag(settings.is_direct_product_gst_enabled))
    return Number(settings.direct_product_gst_percent || 0);
  return 0;
};

export const buildImageUrl = (path: string | undefined | null, fallback = '/fallback/no_img2.png'): string => {
  if (!path) return fallback;
  const clean = String(path).trim().replace(/^['"\[\]\s]+|['"\[\]\s]+$/g, '');
  if (!clean) return fallback;
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  if (clean.startsWith('/fallback/') || clean.startsWith('/products/') || clean.startsWith('/navbar/') || clean.startsWith('/CategoryCollection/') || clean.startsWith('/icons/') || clean.startsWith('/FeatureSection/')) {
    return clean;
  }
  const base = runtimeConfig.imgURL.replace(/\/$/, '');
  return `${base}${clean.startsWith('/') ? '' : '/'}${clean}`;
};
