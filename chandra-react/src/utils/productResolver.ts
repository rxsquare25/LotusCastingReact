import { DoAllNoAu } from '../api/auth';

let variantToProdIdMap = new Map<number, number>();
let imageToProdIdMap = new Map<string, number>();
let nameImageToProdIdMap = new Map<string, number>();
let idMappingPromise: Promise<any> | null = null;

export const getProductIdMaps = async () => {
  if (variantToProdIdMap.size > 0 && imageToProdIdMap.size > 0) {
    return { variantToProdIdMap, imageToProdIdMap, nameImageToProdIdMap };
  }
  if (idMappingPromise) return idMappingPromise;

  idMappingPromise = (async () => {
    try {
      const [varRes, prodRes] = await Promise.all([
        DoAllNoAu({ action: 'get', table: 'product_variants', where: { is_deleted: 0 } }).catch(() => null),
        DoAllNoAu({ action: 'get', table: 'products', where: { is_deleted: 0 } }).catch(() => null),
      ]);

      if (varRes?.data) {
        const varList = Array.isArray(varRes.data)
          ? varRes.data
          : varRes.data.variants || varRes.data.data || [];
        varList.forEach((v: any) => {
          if (v.id && v.product_id) {
            variantToProdIdMap.set(Number(v.id), Number(v.product_id));
          }
        });
      }

      if (prodRes?.data) {
        const prodList = Array.isArray(prodRes.data)
          ? prodRes.data
          : prodRes.data.products || prodRes.data.data || [];
        prodList.forEach((p: any) => {
          const pId = Number(p.id);
          if (!pId) return;
          let details = p.product_details;
          if (typeof details === 'string') {
            try { details = JSON.parse(details); } catch {}
          }
          const imgs = details?.images || p.images || [];
          if (Array.isArray(imgs)) {
            imgs.forEach((img: string) => {
              if (img && !String(img).includes('no_img') && !String(img).includes('fallback')) {
                imageToProdIdMap.set(String(img), pId);
              }
            });
          }
          if (p.name && Array.isArray(imgs) && imgs.length > 0) {
            const firstImg = imgs[0];
            if (firstImg && !String(firstImg).includes('no_img') && !String(firstImg).includes('fallback')) {
              nameImageToProdIdMap.set(`${p.name.trim().toLowerCase()}:::${firstImg}`, pId);
            }
          }
        });
      }
    } catch (err) {
      console.warn('Error building product ID mapping:', err);
    } finally {
      idMappingPromise = null;
    }
    return { variantToProdIdMap, imageToProdIdMap, nameImageToProdIdMap };
  })();

  return idMappingPromise;
};

export const resolveProductId = (product: any, maps: any = null): number | null => {
  if (!product) return null;
  if (product.productId && Number(product.productId) > 0) return Number(product.productId);
  if (product.product_id && Number(product.product_id) > 0) return Number(product.product_id);

  if (!product.is_variant && !product.variant_id) {
    if (typeof product.id === 'number' && product.id > 0) return product.id;
    if (typeof product.id === 'string' && /^\d+$/.test(product.id.trim()) && Number(product.id) > 0) {
      return Number(product.id);
    }
  }

  const varMap: Map<number, number> = maps?.variantToProdIdMap || variantToProdIdMap;
  const rawVariantId = Number(product.variant_id || (product.is_variant ? product.id : null));
  if (rawVariantId && varMap?.has(rawVariantId)) return varMap.get(rawVariantId) || null;

  if (Array.isArray(product.variants)) {
    for (const v of product.variants) {
      if (v.product_id && Number(v.product_id) > 0) return Number(v.product_id);
      const vId = Number(v.variant_id || v.id);
      if (vId && varMap?.has(vId)) return varMap.get(vId) || null;
    }
  }

  if (typeof product.id === 'number' && product.id > 0) return product.id;
  if (typeof product.id === 'string' && /^\d+$/.test(product.id.trim()) && Number(product.id) > 0) {
    return Number(product.id);
  }

  const imgMap: Map<string, number> = maps?.imageToProdIdMap || imageToProdIdMap;
  const nameImgMap: Map<string, number> = maps?.nameImageToProdIdMap || nameImageToProdIdMap;
  const imgs = Array.isArray(product.images) ? product.images : product.image ? [product.image] : [];

  if (product.name && imgs.length > 0) {
    const key = `${product.name.trim().toLowerCase()}:::${imgs[0]}`;
    if (nameImgMap?.has(key)) return nameImgMap.get(key) || null;
  }

  for (const img of imgs) {
    if (img && !String(img).includes('no_img') && !String(img).includes('fallback') && imgMap?.has(String(img))) {
      return imgMap.get(String(img)) || null;
    }
  }

  return null;
};

export const formatProductSlug = (product: any, explicitId: number | string | null = null): string => {
  if (!product) return 'product';
  const prodId = explicitId || resolveProductId(product) || product.productId || product.product_id || product.id;
  const rawName = product.name || product.title || product.slug || 'product';
  let baseSlug = String(rawName)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  if (prodId && /^\d+$/.test(String(prodId))) {
    const strProdId = String(prodId);
    if (baseSlug.endsWith(`-${strProdId}`)) return baseSlug;
    baseSlug = baseSlug.replace(/-\d+$/, '');
    return `${baseSlug}-${strProdId}`;
  }

  return baseSlug || 'product';
};

export const extractTargetIdFromSlug = (slugOrId: string | number | null): string | null => {
  if (!slugOrId) return null;
  const str = String(slugOrId).trim();
  if (/^\d+$/.test(str)) return str;
  if (str.includes('-')) {
    const parts = str.split('-');
    const lastPart = parts[parts.length - 1];
    if (/^\d+$/.test(lastPart)) return lastPart;
  }
  return str;
};

export const parseProductImages = (imgs: any): string[] => {
  if (!imgs) return [];
  if (Array.isArray(imgs)) return imgs;
  if (typeof imgs === 'string') {
    try {
      if (imgs.startsWith('[') || imgs.startsWith('{')) {
        const parsed = JSON.parse(imgs);
        return Array.isArray(parsed) ? parsed : [imgs];
      }
      return [imgs];
    } catch {
      return [imgs];
    }
  }
  return [];
};

let allStylesCache: any[] = [];
let activeStylesCache: any[] = [];
let styleIdToNameMap = new Map<string, string>();
let deletedStyleNamesSet = new Set<string>();
let stylesPromise: Promise<any> | null = null;

export const getStylesMap = async () => {
  if (styleIdToNameMap.size > 0 && activeStylesCache.length > 0) {
    return { allStylesCache, activeStylesCache, styleIdToNameMap, deletedStyleNamesSet };
  }
  if (stylesPromise) return stylesPromise;

  stylesPromise = (async () => {
    try {
      const res = await DoAllNoAu({ action: 'get', table: 'by_style' }).catch(() => null);
      if (res?.data) {
        const list = Array.isArray(res.data) ? res.data : res.data.data || [];
        allStylesCache = list;
        styleIdToNameMap.clear();
        deletedStyleNamesSet.clear();
        const activeNames = new Set<string>();
        activeStylesCache = [];

        list.forEach((s: any) => {
          if (!s) return;
          const isDel =
            s.is_deleted === 1 || s.is_deleted === '1' || s.is_deleted === true || s.deleted_at || s.status === 'deleted';
          const name = String(s.name || s.title || '').trim();
          if (s.id !== undefined && name) styleIdToNameMap.set(String(s.id), name);
          if (!isDel && name) {
            activeNames.add(name.toLowerCase());
            activeStylesCache.push(s);
          }
        });

        list.forEach((s: any) => {
          if (!s) return;
          const isDel =
            s.is_deleted === 1 || s.is_deleted === '1' || s.is_deleted === true || s.deleted_at || s.status === 'deleted';
          const name = String(s.name || s.title || '').trim().toLowerCase();
          if (isDel && name && !activeNames.has(name)) deletedStyleNamesSet.add(name);
        });
      }
    } catch (e) {
      console.warn('Error fetching styles:', e);
    } finally {
      stylesPromise = null;
    }
    return { allStylesCache, activeStylesCache, styleIdToNameMap, deletedStyleNamesSet };
  })();

  return stylesPromise;
};

export const getDeletedStyleNamesSet = () => deletedStyleNamesSet;

export const getProductStyleValues = (product: any, customStyleMap: Map<string, string> | null = null): string[] => {
  if (!product) return [];
  if (product.is_deleted === 1 || product.is_deleted === '1' || product.is_deleted === true || product.status === 'deleted') {
    return [];
  }
  const map = customStyleMap || styleIdToNameMap;
  const names = new Set<string>();

  const sid = product.style_id !== undefined && product.style_id !== null ? String(product.style_id) : null;
  if (sid && map.has(sid)) names.add(map.get(sid)!);

  if (product.style) {
    if (Array.isArray(product.style)) product.style.forEach((s: any) => s && names.add(String(s).trim()));
    else names.add(String(product.style).trim());
  }
  if (product.style_name) names.add(String(product.style_name).trim());

  if (product.product_details) {
    let details = product.product_details;
    if (typeof details === 'string') {
      try { details = JSON.parse(details); } catch {}
    }
    if (details && typeof details === 'object') {
      const dsid = details.style_id !== undefined && details.style_id !== null ? String(details.style_id) : null;
      if (dsid && map.has(dsid)) names.add(map.get(dsid)!);
      if (details.style) {
        if (Array.isArray(details.style)) details.style.forEach((s: any) => s && names.add(String(s).trim()));
        else names.add(String(details.style).trim());
      }
      if (details.style_name) names.add(String(details.style_name).trim());
    }
  }

  const valid: string[] = [];
  names.forEach((name) => {
    if (!name || /^\d+$/.test(name.trim())) return;
    if (deletedStyleNamesSet.has(name.toLowerCase().trim())) return;
    valid.push(name.trim());
  });
  return valid;
};

export const isProductMatchingStyle = (product: any, styleTerm: string): boolean => {
  if (!product || !styleTerm) return false;
  if (product.is_deleted === 1 || product.is_deleted === '1' || product.is_deleted === true || product.status === 'deleted') {
    return false;
  }
  const sLower = String(styleTerm).toLowerCase().trim();
  if (deletedStyleNamesSet.has(sLower)) return false;
  const cleanTerm = sLower.replace(/[-\s_]+/g, '');

  const pStyles = getProductStyleValues(product);
  if (
    pStyles.some((s) => {
      const sL = s.toLowerCase().trim();
      return sL === sLower || sL.replace(/[-\s_]+/g, '') === cleanTerm;
    })
  ) {
    return true;
  }

  const pName = (product.name || product.title || '').trim();
  if (pName && sLower.length >= 3) {
    const escaped = sLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
    if (regex.test(pName)) return true;
  }
  return false;
};

let allMetalsCache: any[] = [];
let activeMetalsCache: any[] = [];
let attributeOptionIdToNameMap = new Map<string, string>();
let bmsIdToNameMap = new Map<string, string>();
let deletedMetalNamesSet = new Set<string>();
let metalsPromise: Promise<any> | null = null;

export const getMetalsMap = async () => {
  if (attributeOptionIdToNameMap.size > 0 && bmsIdToNameMap.size > 0 && activeMetalsCache.length > 0) {
    return { allMetalsCache, activeMetalsCache, attributeOptionIdToNameMap, bmsIdToNameMap, deletedMetalNamesSet };
  }
  if (metalsPromise) return metalsPromise;

  metalsPromise = (async () => {
    try {
      const [bmsRes, attrOptRes] = await Promise.all([
        DoAllNoAu({ action: 'get', table: 'by_metal_and_stone' }).catch(() => null),
        DoAllNoAu({ action: 'get', table: 'attribute_options' }).catch(() => null),
      ]);

      bmsIdToNameMap.clear();
      attributeOptionIdToNameMap.clear();
      deletedMetalNamesSet.clear();
      activeMetalsCache = [];
      allMetalsCache = [];
      const activeNames = new Set<string>();

      if (attrOptRes?.data) {
        const aoList = Array.isArray(attrOptRes.data) ? attrOptRes.data : attrOptRes.data.data || [];
        aoList.forEach((item: any) => {
          if (!item) return;
          const isDel =
            item.is_deleted === 1 || item.is_deleted === '1' || item.is_deleted === true || item.deleted_at || item.status === 'deleted';
          const name = String(item.option_name || item.name || item.title || '').trim();
          if (item.id !== undefined && name) attributeOptionIdToNameMap.set(String(item.id), name);
          if (!isDel && name) activeNames.add(name.toLowerCase());
        });
      }

      if (bmsRes?.data) {
        const bmsList = Array.isArray(bmsRes.data) ? bmsRes.data : bmsRes.data.data || [];
        bmsList.forEach((item: any) => {
          if (!item) return;
          const isDel =
            item.is_deleted === 1 || item.is_deleted === '1' || item.is_deleted === true || item.deleted_at || item.status === 'deleted';
          const name = String(item.name || item.title || item.option_name || '').trim();
          if (item.id !== undefined && name) bmsIdToNameMap.set(String(item.id), name);
          if (!isDel && name) {
            activeNames.add(name.toLowerCase());
            activeMetalsCache.push(item);
          }
          allMetalsCache.push(item);
        });

        bmsList.forEach((item: any) => {
          if (!item) return;
          const isDel =
            item.is_deleted === 1 || item.is_deleted === '1' || item.is_deleted === true || item.deleted_at || item.status === 'deleted';
          const name = String(item.name || item.title || item.option_name || '').trim().toLowerCase();
          if (isDel && name && !activeNames.has(name)) deletedMetalNamesSet.add(name);
        });
      }
    } catch (e) {
      console.warn('Error fetching metals:', e);
    } finally {
      metalsPromise = null;
    }
    return { allMetalsCache, activeMetalsCache, attributeOptionIdToNameMap, bmsIdToNameMap, deletedMetalNamesSet };
  })();

  return metalsPromise;
};

export const getDeletedMetalNamesSet = () => deletedMetalNamesSet;

export const getProductMetalAndStoneValues = (product: any): string[] => {
  if (!product) return [];
  if (product.is_deleted === 1 || product.is_deleted === '1' || product.is_deleted === true || product.status === 'deleted') {
    return [];
  }
  const names = new Set<string>();
  const addValue = (v: any) => {
    if (!v) return;
    const str = String(v).trim();
    if (!str || /^\d+$/.test(str)) return;
    const lower = str.toLowerCase();
    if (['null', 'undefined', 'false', 'true'].includes(lower)) return;
    names.add(str);
  };

  if (product.metal_id !== undefined && product.metal_id !== null) {
    addValue(bmsIdToNameMap.get(String(product.metal_id)));
  }
  if (product.metal) {
    if (Array.isArray(product.metal)) product.metal.forEach(addValue);
    else addValue(product.metal);
  }
  if (product.metal_name) addValue(product.metal_name);
  if (Array.isArray(product.metals)) {
    product.metals.forEach((m: any) => {
      if (typeof m === 'object' && m !== null) {
        if (m.name || m.title) addValue(m.name || m.title);
        else if (m.id && bmsIdToNameMap.has(String(m.id))) addValue(bmsIdToNameMap.get(String(m.id)));
      } else addValue(m);
    });
  }

  if (product.diamond_id !== undefined && product.diamond_id !== null) {
    addValue(bmsIdToNameMap.get(String(product.diamond_id)) || attributeOptionIdToNameMap.get(String(product.diamond_id)));
  }
  if (product.diamond) {
    if (Array.isArray(product.diamond)) product.diamond.forEach(addValue);
    else addValue(product.diamond);
  }
  if (product.diamond_name) addValue(product.diamond_name);

  if (Array.isArray(product.variants)) {
    product.variants.forEach((v: any) => {
      if (!v) return;
      if (v.metal_option_id != null) addValue(attributeOptionIdToNameMap.get(String(v.metal_option_id)));
      if (v.metal_id != null) addValue(bmsIdToNameMap.get(String(v.metal_id)) || attributeOptionIdToNameMap.get(String(v.metal_id)));
      if (v.metal_name) addValue(v.metal_name);
      if (v.metal) addValue(v.metal);
      if (v.diamond_option_id != null) addValue(attributeOptionIdToNameMap.get(String(v.diamond_option_id)));
      if (v.diamond_id != null) addValue(bmsIdToNameMap.get(String(v.diamond_id)) || attributeOptionIdToNameMap.get(String(v.diamond_id)));
      if (v.diamond_name) addValue(v.diamond_name);
      if (v.diamond) addValue(v.diamond);
    });
  }

  if (product.product_details) {
    let details = product.product_details;
    if (typeof details === 'string') {
      try { details = JSON.parse(details); } catch {}
    }
    if (details && typeof details === 'object') {
      if (details.metal_id != null) addValue(bmsIdToNameMap.get(String(details.metal_id)));
      if (details.metal) Array.isArray(details.metal) ? details.metal.forEach(addValue) : addValue(details.metal);
      if (details.metal_name) addValue(details.metal_name);
      if (details.metal_type) addValue(details.metal_type);
      if (Array.isArray(details.selectedMetalOptions)) {
        details.selectedMetalOptions.forEach((optId: any) => addValue(attributeOptionIdToNameMap.get(String(optId))));
      }
      if (details.diamond_id != null) addValue(attributeOptionIdToNameMap.get(String(details.diamond_id)));
      if (details.diamond) Array.isArray(details.diamond) ? details.diamond.forEach(addValue) : addValue(details.diamond);
      if (details.diamond_name) addValue(details.diamond_name);
      if (Array.isArray(details.selectedDiamondOptions)) {
        details.selectedDiamondOptions.forEach((optId: any) => addValue(attributeOptionIdToNameMap.get(String(optId))));
      }
    }
  }

  const valid: string[] = [];
  names.forEach((name) => {
    if (!name || /^\d+$/.test(name.trim())) return;
    if (deletedMetalNamesSet.has(name.toLowerCase().trim())) return;
    valid.push(name.trim());
  });
  return valid;
};

export const isProductMatchingMetal = (product: any, metalTerm: string): boolean => {
  if (!product || !metalTerm) return false;
  if (product.is_deleted === 1 || product.is_deleted === '1' || product.is_deleted === true || product.status === 'deleted') {
    return false;
  }
  const tLower = String(metalTerm).trim().toLowerCase();
  if (deletedMetalNamesSet.has(tLower)) return false;

  const pMetals = getProductMetalAndStoneValues(product);
  const pName = (product.name || product.title || '').toLowerCase().trim();

  const getKarat = (str: string) => {
    const m = str.match(/\b(24k|22k|18k|14k|10k|9k|24kt|22kt|18kt|14kt|10kt|9kt|24-kt|22-kt|18-kt|14-kt)\b/i);
    return m ? m[1].toLowerCase().replace(/[-t]/g, '') : null;
  };
  const hasColor = (str: string, color: string) =>
    new RegExp(`(^|[^a-zA-Z])${color}([^a-zA-Z]|$)`, 'i').test(str);

  const termKarat = getKarat(tLower);
  const termHasRose = hasColor(tLower, 'rose') || hasColor(tLower, 'pink');
  const termHasWhite = hasColor(tLower, 'white');
  const termHasYellow = hasColor(tLower, 'yellow');
  const termHasPlatinum = hasColor(tLower, 'platinum');
  const termHasDiamond = hasColor(tLower, 'diamond');
  const termHasSilver = hasColor(tLower, 'silver');
  const termHasGold = hasColor(tLower, 'gold');

  if (
    termHasDiamond &&
    (product.has_diamond_choice === true ||
      product.has_diamond_choice === 'TRUE' ||
      product.has_diamond_choice === 'true' ||
      product.has_diamond_choice === 1 ||
      product.has_diamond_choice === '1')
  ) {
    return true;
  }

  for (const m of pMetals) {
    const mLower = m.toLowerCase().trim();
    if (mLower === tLower) return true;
    const mKarat = getKarat(mLower);
    if (termKarat && mKarat && mKarat !== termKarat) continue;

    const mHasRose = hasColor(mLower, 'rose') || hasColor(mLower, 'pink');
    const mHasWhite = hasColor(mLower, 'white');
    const mHasYellow = hasColor(mLower, 'yellow');
    const mHasPlatinum = hasColor(mLower, 'platinum');
    const mHasDiamond = hasColor(mLower, 'diamond');
    const mHasSilver = hasColor(mLower, 'silver');
    const mHasGold = hasColor(mLower, 'gold') || ['24k', '22k', '18k', '14k'].includes(mKarat || '');

    if (termHasRose && !mHasRose) continue;
    if (termHasWhite && !mHasWhite) continue;
    if (termHasYellow && !mHasYellow) continue;
    if (termHasPlatinum && !mHasPlatinum) continue;
    if (termHasDiamond && !mHasDiamond) continue;
    if (termHasSilver && !mHasSilver) continue;

    if (termKarat) {
      if (!mKarat || mKarat === termKarat) {
        if (
          (termHasYellow && mHasYellow) ||
          (termHasWhite && mHasWhite) ||
          (termHasRose && mHasRose) ||
          (termHasPlatinum && mHasPlatinum) ||
          (termHasGold && mHasGold)
        ) {
          return true;
        }
      }
    } else {
      if (termHasRose && mHasRose) return true;
      if (termHasWhite && mHasWhite) return true;
      if (termHasYellow && mHasYellow) return true;
      if (termHasPlatinum && mHasPlatinum) return true;
      if (termHasDiamond && mHasDiamond) return true;
      if (termHasSilver && mHasSilver) return true;
      if (termHasGold && mHasGold) return true;
    }

    if (mLower.replace(/[-\s_]+/g, '') === tLower.replace(/[-\s_]+/g, '')) return true;
  }

  if (pName) {
    const titleKarat = getKarat(pName);
    const titleHasRose = hasColor(pName, 'rose') || hasColor(pName, 'pink');
    const titleHasWhite = hasColor(pName, 'white');
    const titleHasYellow = hasColor(pName, 'yellow');
    const titleHasPlatinum = hasColor(pName, 'platinum');
    const titleHasDiamond = hasColor(pName, 'diamond');
    const titleHasSilver = hasColor(pName, 'silver');
    const titleHasGold = hasColor(pName, 'gold') || ['24k', '22k', '18k', '14k'].includes(titleKarat || '');

    if (termKarat) {
      if (!titleKarat || titleKarat === termKarat) {
        if (termHasRose && titleHasRose) return true;
        if (termHasWhite && titleHasWhite) return true;
        if (termHasYellow && titleHasYellow) return true;
        if (termHasPlatinum && titleHasPlatinum) return true;
        if (!termHasRose && !termHasWhite && !termHasYellow && titleHasGold && titleKarat === termKarat) return true;
      }
    } else {
      if (termHasRose && titleHasRose) return true;
      if (termHasWhite && titleHasWhite) return true;
      if (termHasYellow && titleHasYellow) return true;
      if (termHasPlatinum && titleHasPlatinum) return true;
      if (termHasDiamond && titleHasDiamond) return true;
      if (termHasSilver && titleHasSilver) return true;
      if (termHasGold && titleHasGold) return true;
    }

    if (tLower.length >= 3) {
      const escaped = tLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-zA-Z0-9])${escaped}([^a-zA-Z0-9]|$)`, 'i');
      if (regex.test(pName)) return true;
    }
  }
  return false;
};
