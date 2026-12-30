import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import FileSelectionModal, { FileOption } from '../components/FileSelectionModal';
import AddressSelectionModal from '../components/AddressSelectionModal';
import ProductUI from '../components/ProductUI';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';
import { fetchGstSettings, getTaxRateForFile } from '../utils/gst';
import { parseProductImages } from '../utils/productResolver';

const initRazorpay = () =>
  new Promise<void>((resolve, reject) => {
    if ((window as any).Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay script'));
    document.body.appendChild(script);
  });

const ProductDetailPage: React.FC = () => {
  const { category = 'all', id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;
  const website = runtimeConfig.website.toLowerCase();

  const [productData, setProductData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gstSettings, setGstSettings] = useState<any>({});

  // Variant selections
  const [selectedMetalId, setSelectedMetalId] = useState<number | null>(null);
  const [selectedDiamondId, setSelectedDiamondId] = useState<number | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [selectedWeightId, setSelectedWeightId] = useState<number | null>(null);
  const [selectedProductTypes, setSelectedProductTypes] = useState<string[]>([]);
  const [autoSelectedStlFile, setAutoSelectedStlFile] = useState(true);

  const [showCustomizationModal, setShowCustomizationModal] = useState(false);
  const [customTab, setCustomTab] = useState('all');
  const [showFileModal, setShowFileModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [userAddresses, setUserAddresses] = useState<any[]>([]);
  const [isInCart, setIsInCart] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const effectiveId = id || searchParams.get('id') || '';

  useEffect(() => {
    fetchGstSettings().then((s) => setGstSettings(s));
  }, []);

  const fetchProductDetail = useCallback(async () => {
    if (!effectiveId) return;
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token') || localStorage.getItem('authToken');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const encodedCategory = encodeURIComponent(category);
      const encodedId = encodeURIComponent(effectiveId);

      const [productResult, variantsResult] = await Promise.all([
        fetch(`${backendBase}products/${encodedCategory}/${encodedId}`, { headers }).then((r) => r.json()),
        fetch(`${backendBase}products/${encodedCategory}/${encodedId}/variants`, { headers })
          .then((r) => (r.ok ? r.json() : { success: false }))
          .catch(() => ({ success: false })),
      ]);

      if (!productResult?.success || !productResult.product) {
        throw new Error(productResult?.message || 'Product not found');
      }

      const product = productResult.product;
      const variantsObj = variantsResult?.success ? variantsResult.data || variantsResult : { structure: {}, variants: [] };
      const variantStructure = product.variantStructure || variantsObj.structure || {};
      const productVariantsList: any[] = productResult.variants || variantsObj.variants || [];
      const allMetals = productResult.metals || product.metals || [];
      const allDiamonds = productResult.diamonds || product.diamonds || [];
      const allWeights = productResult.weights || product.weights || [];

      let directPrice: number | null = null;
      let hasDirectPrice = false;
      if (product.product_details) {
        try {
          const det =
            typeof product.product_details === 'string'
              ? JSON.parse(product.product_details)
              : product.product_details;
          if (det?.price) {
            directPrice = parseFloat(det.price);
            hasDirectPrice = true;
          }
        } catch {}
      }
      if (!hasDirectPrice && product.price > 0 && !product.metal_id && !product.style_id) {
        directPrice = parseFloat(product.price);
        hasDirectPrice = true;
      }
      if (productVariantsList.length > 0) hasDirectPrice = false;

      const linkedMetalIds = new Set<number>();
      const linkedDiamondIds = new Set<number>();
      const linkedWeightIds = new Set<number>();

      if (!hasDirectPrice) {
        productVariantsList.forEach((v) => {
          if (v.metal_option_id) linkedMetalIds.add(Number(v.metal_option_id));
          if (v.diamond_option_id) linkedDiamondIds.add(Number(v.diamond_option_id));
          if (v.weight_option_id && Number(v.weight_option_id) > 0) linkedWeightIds.add(Number(v.weight_option_id));
        });
      }

      const isHiddenVariant =
        website === 'lotusjewel' &&
        product.lotusjewel_direct_price > 0 &&
        Number(product.is_hide_lotusjewel_direct_price) === 1;

      let images: string[] = parseProductImages(product.images);
      if (images.length === 0 && product.product_details) {
        try {
          const det =
            typeof product.product_details === 'string'
              ? JSON.parse(product.product_details)
              : product.product_details;
          if (det?.images) images = parseProductImages(det.images);
        } catch {}
      }
      if (images.length === 0 && productVariantsList.length > 0) {
        productVariantsList.forEach((v) => {
          parseProductImages(v.variant_images).forEach((img) => {
            if (!images.includes(img)) images.push(img);
          });
        });
      }

      const normalizedVariants = productVariantsList.map((v) => ({
        ...v,
        id: v.variant_id || v.id,
        files: Array.isArray(v.files)
          ? v.files.map((f: any) => ({
              ...f,
              stl_file_description: f.stl_file_description || f.stl_description || f.description,
              cam_product_description: f.cam_product_description || f.cam_description || f.description,
              rubber_mold_description: f.rubber_mold_description || f.description,
            }))
          : [],
      }));

      const builtData = {
        id: product.id || product.slug,
        slug: product.slug || product.id,
        productId: product.productId || product.id,
        title: product.name || 'Product Name',
        category: product.category || category,
        category_slug: product.category_slug || category,
        images,
        price: isHiddenVariant
          ? product.lotusjewel_direct_price
          : hasDirectPrice
          ? directPrice
          : productResult.finalPrice || productResult.endProductPrice || product.price || 0,
        originalPrice: hasDirectPrice ? directPrice : productResult.endProductPrice || product.originalPrice || 0,
        rating: product.rating || 4.5,
        reviews: product.reviews || 0,
        description: product.description || 'Fine crafted jewellery design.',
        hasVariants: !isHiddenVariant && !hasDirectPrice && normalizedVariants.length > 0,
        isDirectProduct: isHiddenVariant || hasDirectPrice,
        variantStructure: {
          hasMetalChoice: !hasDirectPrice && Boolean(variantStructure.hasMetalChoice),
          hasDiamondChoice: !hasDirectPrice && Boolean(variantStructure.hasDiamondChoice),
          hasSizeChoice: !hasDirectPrice && variantStructure.hasSizeChoice !== false,
          hasWeightChoice: !hasDirectPrice && Boolean(variantStructure.hasWeightChoice),
        },
        variants: normalizedVariants,
        sizes: (variantStructure.sizes || product.sizes || []).map((s: any) => ({
          id: s.id,
          label: s.label || s.name || 'Size',
          value: s.value || s.label || 'Size',
          available: s.available !== false,
        })),
        metals: allMetals.map((m: any) => ({
          id: m.id,
          name: m.name || m.label,
          label: m.label || m.name,
          available: linkedMetalIds.has(Number(m.id)),
        })),
        diamonds: allDiamonds.map((d: any) => ({
          id: d.id,
          name: d.name || d.label,
          label: d.label || d.name,
          available: linkedDiamondIds.has(Number(d.id)),
        })),
        weights: allWeights.map((w: any) => ({
          id: w.id,
          name: w.name || w.label,
          label: w.label || w.name,
          available: linkedWeightIds.has(Number(w.id)),
        })),
      };

      setProductData(builtData);

      // Initialize default variant selection
      const defaultVar =
        normalizedVariants.find((v) => v.files?.some((f: any) => f.file_type === 'stl_file' && f.price > 0)) ||
        normalizedVariants[0];
      if (defaultVar) {
        if (defaultVar.metal_option_id) setSelectedMetalId(Number(defaultVar.metal_option_id));
        if (defaultVar.diamond_option_id) setSelectedDiamondId(Number(defaultVar.diamond_option_id));
        if (defaultVar.size_option_id && builtData.sizes.length > 0) setSelectedSizeId(Number(defaultVar.size_option_id));
        if (defaultVar.weight_option_id) setSelectedWeightId(Number(defaultVar.weight_option_id));
        if (defaultVar.files?.some((f: any) => f.file_type === 'stl_file')) {
          setSelectedProductTypes(['stl_file']);
          setAutoSelectedStlFile(true);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [backendBase, category, effectiveId, website]);

  useEffect(() => {
    fetchProductDetail();
  }, [fetchProductDetail]);

  const currentVariant = useMemo(() => {
    if (!productData?.variants?.length) return null;
    return (
      productData.variants.find((v: any) => {
        const metalMatch = !selectedMetalId || Number(v.metal_option_id) === Number(selectedMetalId);
        const diamondMatch = !selectedDiamondId || Number(v.diamond_option_id) === Number(selectedDiamondId);
        const sizeMatch = !selectedSizeId || Number(v.size_option_id) === Number(selectedSizeId);
        const weightMatch = !selectedWeightId || Number(v.weight_option_id) === Number(selectedWeightId);
        return metalMatch && diamondMatch && sizeMatch && weightMatch;
      }) ||
      productData.variants.find((v: any) => {
        const metalMatch = !selectedMetalId || Number(v.metal_option_id) === Number(selectedMetalId);
        const diamondMatch = !selectedDiamondId || Number(v.diamond_option_id) === Number(selectedDiamondId);
        return metalMatch && diamondMatch;
      }) ||
      productData.variants[0]
    );
  }, [productData, selectedMetalId, selectedDiamondId, selectedSizeId, selectedWeightId]);

  const displayImages = useMemo(() => {
    if (!productData) return [];
    const vImgs = parseProductImages(currentVariant?.variant_images);
    if (vImgs.length > 0) return vImgs;
    return productData.images?.length > 0 ? productData.images : ['/products/fallbackimage.jpg'];
  }, [productData, currentVariant]);

  const formatImg = (path: string) => {
    if (!path) return '/products/fallbackimage.jpg';
    if (path.startsWith('http') || path.startsWith('/products/') || path.startsWith('/fallback/')) return path;
    return `${IMG_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const selectedMetal = productData?.metals?.find((m: any) => Number(m.id) === Number(selectedMetalId))?.name || '';
  const selectedDiamond =
    productData?.diamonds?.find((d: any) => Number(d.id) === Number(selectedDiamondId))?.label || '';
  const selectedSize = productData?.sizes?.find((s: any) => Number(s.id) === Number(selectedSizeId))?.label || '';
  const selectedWeight =
    productData?.weights?.find((w: any) => Number(w.id) === Number(selectedWeightId))?.name || '';

  const isMadeToOrder = useMemo(() => {
    if (!productData || productData.isDirectProduct) return false;
    const m = productData.metals?.find((x: any) => Number(x.id) === Number(selectedMetalId));
    if (m && !m.available) return true;
    const d = productData.diamonds?.find((x: any) => Number(x.id) === Number(selectedDiamondId));
    if (d && !d.available) return true;
    const w = productData.weights?.find((x: any) => Number(x.id) === Number(selectedWeightId));
    if (w && !w.available) return true;
    return false;
  }, [productData, selectedMetalId, selectedDiamondId, selectedWeightId]);

  const fileOptions: FileOption[] = useMemo(() => {
    const files = currentVariant?.files || [];
    const configMap: Record<string, { name: string; desc: string; features: string[]; exclusive?: boolean }> = {
      stl_file: {
        name: 'STL File',
        desc: 'High-resolution 3D printable file format.',
        features: ['Instant Download', '3D Printable', 'Universal Format'],
      },
      cam_product: {
        name: 'CAM Product',
        desc: 'Computer-aided manufacturing file optimized for CNC machining.',
        features: ['CAM Ready', 'CNC Compatible', 'Production Ready'],
      },
      rubber_mold: {
        name: 'Rubber Mold',
        desc: 'Custom rubber mold created for high-volume wax injection.',
        features: ['Physical Product', 'Durable Material', 'Custom Made'],
        exclusive: true,
      },
      casting_model: {
        name: 'Casting Model',
        desc: 'Metal casting pattern (Made to Order)',
        features: ['Investment Casting', 'High Detail', 'Custom Made'],
        exclusive: true,
      },
      finished_product: {
        name: 'Finished Product',
        desc: 'Ready-to-ship complete product (Made to Order)',
        features: ['Complete Product', 'Ready to Ship', 'Quality Assured'],
        exclusive: true,
      },
    };
    return files.map((f: any) => {
      const cfg: { name: string; desc: string; features: string[]; exclusive?: boolean } = configMap[
        f.file_type
      ] || { name: String(f.file_type), desc: 'Product file', features: [] };
      const dynamicDesc =
        f.file_type === 'stl_file'
          ? f.stl_file_description
          : f.file_type === 'cam_product'
          ? f.cam_product_description
          : f.file_type === 'rubber_mold'
          ? f.rubber_mold_description
          : null;
      return {
        id: f.file_type,
        name: cfg.name,
        description: dynamicDesc || cfg.desc,
        features: cfg.features,
        price: f.price ?? null,
        exclusive: cfg.exclusive,
        type: f.price != null ? 'direct_buy' : 'enquiry_only',
      };
    });
  }, [currentVariant]);

  const priceInfo = useMemo(() => {
    if (!productData) return { base: 0, gst: 0, total: 0 };
    if (productData.isDirectProduct) {
      const base = parseFloat(productData.price || 0);
      const rate = getTaxRateForFile('direct_product', gstSettings);
      const gst = Math.round((base * rate) / 100);
      return { base: Math.round(base), gst, total: Math.round(base + gst) };
    }
    if (isMadeToOrder || !currentVariant) return { base: 0, gst: 0, total: 0 };

    let base = 0;
    let gst = 0;
    const filesToUse =
      selectedProductTypes.length > 0 && !autoSelectedStlFile ? selectedProductTypes : ['stl_file'];

    filesToUse.forEach((fType) => {
      const f = currentVariant.files?.find((x: any) => x.file_type === fType);
      if (f?.price) {
        const p = parseFloat(f.price);
        base += p;
        gst += (p * getTaxRateForFile(fType, gstSettings)) / 100;
      }
    });

    if (base === 0 && currentVariant.end_product_price) {
      base = parseFloat(currentVariant.end_product_price);
    }

    return { base: Math.round(base), gst: Math.round(gst), total: Math.round(base + gst) };
  }, [productData, gstSettings, isMadeToOrder, currentVariant, selectedProductTypes, autoSelectedStlFile]);

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('authToken');
  const getUser = () => {
    try {
      const s = localStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    const token = getToken();
    if (!token || !productData) return;
    fetch(`${backendBase}cart/items`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((res) => {
        if (res?.success && Array.isArray(res.data?.items)) {
          setIsInCart(
            res.data.items.some(
              (item: any) => item.product_slug === productData.id && item.variant_id === currentVariant?.id
            )
          );
        }
      })
      .catch(() => {});
  }, [backendBase, productData, currentVariant?.id]);

  const submitEnquiry = async () => {
    const user = getUser();
    const token = getToken();
    if (!user || !token) {
      navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}&action=enquiry`);
      return;
    }
    if (productData.isDirectProduct || !currentVariant) {
      const res = await fetch(`${backendBase}products/direct/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ product_id: productData.productId }),
      }).then((r) => r.json());
      if (res.success) showToast('Enquiry Submitted!', `Enquiry #${res.enquiryId} submitted.`, 'success');
      else showToast('Error', res.message || 'Failed to submit enquiry', 'error');
      return;
    }
    const res = await fetch(`${backendBase}enquiries/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        product_id: productData.productId,
        variant_id: currentVariant.id,
        selected_files: selectedProductTypes.map((f) => ({ file_type: f })),
        made_to_order_metal: selectedMetal || null,
        made_to_order_diamond: selectedDiamond || null,
        selected_size_id: selectedSizeId,
        selected_weight_id: selectedWeightId,
        selected_weight_name: selectedWeight || null,
        selected_size_name: selectedSize || null,
      }),
    }).then((r) => r.json());
    if (res.success) {
      showToast('Enquiry Submitted!', `Enquiry #${res.enquiryId} submitted successfully!`, 'success');
    } else {
      showToast('Error', res.message || 'Failed to submit enquiry', 'error');
    }
  };

  const handleAddToCart = async () => {
    if (isInCart) {
      showToast('Already in Cart', 'This product is already in your cart', 'info');
      return;
    }
    const token = getToken();
    if (!token) {
      navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}&action=add_to_cart`);
      return;
    }
    setIsAddingToCart(true);
    try {
      const stlFile = currentVariant?.files?.find((f: any) => f.file_type === 'stl_file');
      const payload = productData.isDirectProduct
        ? {
            product_id: Number(productData.productId),
            product_slug: productData.id,
            product_name: productData.title,
            product_image: productData.images?.[0] || '',
            category_name: productData.category,
            category_slug: productData.category?.toLowerCase().replace(/\s+/g, '-'),
            price: productData.price,
            file_price: productData.price,
            is_direct_product: true,
          }
        : {
            product_id: Number(productData.productId),
            product_slug: productData.id,
            variant_id: currentVariant?.id,
            product_name: productData.title,
            product_image: productData.images?.[0] || '',
            category_name: productData.category,
            category_slug: productData.category?.toLowerCase().replace(/\s+/g, '-'),
            metal_option_id: selectedMetalId,
            metal_name: selectedMetal,
            diamond_option_id: selectedDiamondId,
            diamond_name: selectedDiamond,
            size_option_id: selectedSizeId,
            size_name: selectedSize,
            weight_option_id: selectedWeightId,
            weight_name: selectedWeight,
            file_type: 'stl_file',
            file_price: stlFile?.price || productData.price,
          };

      const res = await fetch(`${backendBase}cart/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      }).then((r) => r.json());

      if (res.success) {
        setIsInCart(true);
        showToast('Added to Cart', `${productData.title} added to cart!`, 'success');
        window.dispatchEvent(new CustomEvent('cart-updated'));
      } else {
        showToast('Error', res.message || 'Failed to add to cart', 'error');
      }
    } finally {
      setIsAddingToCart(false);
    }
  };

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const token = getToken();
      const res = await fetch(`${backendBase}user/addresses`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json());
      setUserAddresses(res?.success && res?.data?.addresses ? res.data.addresses : []);
    } catch {
      setUserAddresses([]);
    } finally {
      setLoadingAddresses(false);
    }
  };

  const processPayment = async (shippingAddress: any = null) => {
    const token = getToken();
    const user = getUser();
    if (!token) return;

    const amount = priceInfo.total;
    if (amount <= 0) {
      showToast('Error', 'Invalid payment amount', 'error');
      return;
    }

    await initRazorpay();
    const initRes = await fetch(`${backendBase}payment/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount }),
    }).then((r) => r.json());

    if (!initRes.success) {
      showToast('Payment Error', initRes.message || 'Failed to initiate payment', 'error');
      return;
    }

    const rzp = new (window as any).Razorpay({
      key: runtimeConfig.razorpayKeyId,
      amount: initRes.order.amount,
      currency: 'INR',
      order_id: initRes.order.id,
      name: 'Chandra Jewellery',
      description: productData.title,
      handler: async (response: any) => {
        if (productData.isDirectProduct || !productData.hasVariants) {
          const dRes = await fetch(`${backendBase}products/direct/order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: productData.productId,
              payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              amount,
              address: shippingAddress,
              address_id: shippingAddress?.id,
              product_images: displayImages,
              product_name: productData.title,
              product_slug: productData.slug,
            }),
          }).then((r) => r.json());
          if (dRes.success) {
            navigate(
              `/purchase-success?order_id=${dRes.orderId}&payment_id=${response.razorpay_payment_id}&amount=${amount}&product=${encodeURIComponent(productData.title)}`
            );
          }
          return;
        }

        const variantId = currentVariant?.id;
        const filesToProcess = selectedProductTypes.filter((f) => ['stl_file', 'cam_product', 'rubber_mold'].includes(f));
        const stlFiles = filesToProcess.filter((f) => f === 'stl_file');
        const physicalFiles = filesToProcess.filter((f) => f !== 'stl_file');
        let successOrderId: any = null;

        if (stlFiles.length > 0) {
          const pricingData = await Promise.all(
            stlFiles.map(async (ft) => {
              const fObj = currentVariant?.files?.find((x: any) => x.file_type === ft);
              const pr = await fetch(`${backendBase}products/get-file-pricing-id`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ variant_id: variantId, file_type: ft }),
              }).then((r) => r.json()).catch(() => null);
              return {
                file_pricing_id: pr?.file_pricing_id || ft,
                file_type: ft,
                price: fObj?.price || 0,
                stl_file_link: pr?.stl_file_link || null,
              };
            })
          );
          const oRes = await fetch(`${backendBase}orders/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: productData.productId,
              variant_id: variantId,
              selected_files: pricingData,
              address: shippingAddress,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              product_images: displayImages,
              product_name: productData.title,
              product_slug: productData.slug,
            }),
          }).then((r) => r.json());
          if (oRes.success) successOrderId = oRes.orderId || oRes.id;
        }

        for (const ft of physicalFiles) {
          const fObj = currentVariant?.files?.find((x: any) => x.file_type === ft);
          const cRes = await fetch(`${backendBase}cam-orders/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: productData.productId,
              variant_id: variantId,
              selected_file_type: ft,
              file_price: fObj?.price || 0,
              address: shippingAddress,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              product_images: displayImages,
              product_name: productData.title,
              product_slug: productData.slug,
            }),
          }).then((r) => r.json());
          if (cRes.success && !successOrderId) successOrderId = cRes.orderId || cRes.id;
        }

        navigate(
          `/purchase-success?order_id=${successOrderId || ''}&payment_id=${response.razorpay_payment_id}&amount=${amount}&product=${encodeURIComponent(productData.title)}`
        );
      },
      prefill: {
        name: shippingAddress?.full_name || user?.full_name || 'Customer',
        email: user?.email || '',
        contact: shippingAddress?.contact_number || user?.contact_number || '',
      },
      theme: { color: '#16a34a' },
    });
    rzp.open();
  };

  const handleDirectBuy = async () => {
    if (website === 'lotusjewel' || isMadeToOrder) {
      await submitEnquiry();
      return;
    }
    setAutoSelectedStlFile(false);
    if (fileOptions.length > 0) {
      setShowFileModal(true);
    } else {
      const token = getToken();
      if (!token) {
        navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}&action=purchase`);
        return;
      }
      await fetchAddresses();
      setShowAddressModal(true);
    }
  };

  const handleProceedFromFileModal = async () => {
    setShowFileModal(false);
    const token = getToken();
    if (!token) {
      navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}&action=purchase`);
      return;
    }
    const hasEnquiry = selectedProductTypes.some((id) => ['casting_model', 'finished_product'].includes(id));
    if (hasEnquiry || website === 'lotusjewel') {
      await submitEnquiry();
      return;
    }
    const isPhysical = selectedProductTypes.some((f) => ['cam_product', 'rubber_mold'].includes(f));
    if (isPhysical) {
      await fetchAddresses();
      setShowAddressModal(true);
    } else {
      await processPayment(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-xl text-gray-500">Loading product...</p>
      </div>
    );
  }
  if (error || !productData) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-xl text-red-500">{error || 'Product not found'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto px-4 sm:px-6 lg:px-8 py-2 lg:py-4 max-w-7xl">
      {/* Breadcrumb */}
      <div className="hidden lg:block text-xs text-gray-500 mb-4">
        <Link to="/" className="hover:text-gray-700">Home</Link>
        <span className="mx-1">&gt;</span>
        <Link to={`/products/${category}`} className="hover:text-gray-700 capitalize">{category}</Link>
        <span className="mx-1">&gt;</span>
        <span className="text-gray-900 font-medium">{productData.title}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-10">
        {/* Left Image Gallery */}
        <div className="lg:w-2/3 w-full">
          <div className="hidden lg:block">
            {displayImages.length === 1 ? (
              <div className="bg-white rounded-2xl p-4">
                <img src={formatImg(displayImages[0])} alt={productData.title} className="w-full h-96 object-contain rounded-lg" />
              </div>
            ) : displayImages.length === 2 ? (
              <div className="grid grid-cols-2 gap-4">
                {displayImages.map((img: string, idx: number) => (
                  <div key={idx} className="bg-white rounded-2xl p-4">
                    <img src={formatImg(img)} alt={`${productData.title} ${idx + 1}`} className="w-full h-80 object-contain rounded-lg" />
                  </div>
                ))}
              </div>
            ) : displayImages.length === 3 ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 bg-white rounded-2xl p-4">
                  <img src={formatImg(displayImages[0])} alt={productData.title} className="w-full h-80 object-contain rounded-lg" />
                </div>
                {displayImages.slice(1).map((img: string, idx: number) => (
                  <div key={idx} className="bg-white rounded-2xl p-4">
                    <img src={formatImg(img)} alt={`${productData.title} ${idx + 2}`} className="w-full h-64 object-contain rounded-lg" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {displayImages.map((img: string, idx: number) => (
                  <div key={idx} className="bg-white rounded-2xl p-4">
                    <img src={formatImg(img)} alt={`${productData.title} ${idx + 1}`} className="w-full h-64 object-contain rounded-lg" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:hidden overflow-x-auto flex gap-4 snap-x snap-mandatory pb-4">
            {displayImages.map((img: string, idx: number) => (
              <div key={idx} className="flex-shrink-0 w-full snap-center bg-white rounded-2xl p-4">
                <img src={formatImg(img)} alt={`${productData.title} ${idx + 1}`} className="w-full h-80 object-contain rounded-lg" />
              </div>
            ))}
          </div>
        </div>

        {/* Right Details Panel */}
        <div className="lg:w-1/3 flex flex-col pb-20 lg:pb-0">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <span key={s}>{s <= productData.rating ? '★' : '☆'}</span>
              ))}
            </div>
            <span className="text-gray-500 text-xs">{productData.reviews} Ratings</span>
          </div>

          <div className="mb-3">
            {isMadeToOrder ? (
              <span className="text-xl font-bold text-amber-600">Made to Order</span>
            ) : (
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-2xl font-bold text-gray-900">₹{priceInfo.total.toLocaleString()}</span>
                {priceInfo.gst > 0 && (
                  <span className="text-xs text-gray-500 font-medium">
                    (₹{priceInfo.base.toLocaleString()} + ₹{priceInfo.gst.toLocaleString()} GST)
                  </span>
                )}
              </div>
            )}
            {isMadeToOrder && <p className="text-amber-600 text-xs font-medium mt-1">Custom order - Enquiry required</p>}
          </div>

          <h1 className="text-base font-semibold text-gray-700 mb-3 leading-tight">{productData.title}</h1>
          {productData.description && <p className="text-gray-600 text-sm mb-4">{productData.description}</p>}

          {/* Customization Bar */}
          {productData.hasVariants && (
            <div className="mb-6">
              <div className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm flex flex-nowrap divide-x divide-gray-200">
                {productData.variantStructure.hasMetalChoice && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTab('metal');
                      setShowCustomizationModal(true);
                    }}
                    className="text-center hover:bg-gray-50 p-2 lg:p-3 flex-1 min-w-0 truncate"
                  >
                    <div className="text-xs text-gray-500 mb-0.5">Metal</div>
                    <div className="font-semibold text-xs truncate">{selectedMetal ? selectedMetal.split(' ')[0] : '-'}</div>
                  </button>
                )}
                {productData.variantStructure.hasDiamondChoice && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTab('diamond');
                      setShowCustomizationModal(true);
                    }}
                    className="text-center hover:bg-gray-50 p-2 lg:p-3 flex-1 min-w-0 truncate"
                  >
                    <div className="text-xs text-gray-500 mb-0.5">Diamond</div>
                    <div className="font-semibold text-xs truncate">{selectedDiamond || '-'}</div>
                  </button>
                )}
                {productData.variantStructure.hasSizeChoice && productData.sizes?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTab('size');
                      setShowCustomizationModal(true);
                    }}
                    className="text-center hover:bg-gray-50 p-2 lg:p-3 flex-1 min-w-0 truncate"
                  >
                    <div className="text-xs text-gray-500 mb-0.5">Size</div>
                    <div className="font-semibold text-xs truncate">{selectedSize || 'Select'}</div>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCustomTab('all');
                    setShowCustomizationModal(true);
                  }}
                  className="text-center bg-yellow-400 hover:bg-yellow-500 p-2 lg:p-3 flex-shrink-0 px-3 lg:px-4"
                >
                  <div className="text-xs text-gray-800 font-semibold whitespace-nowrap">CUSTOMIZE</div>
                </button>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="hidden lg:block mb-6">
            {isMadeToOrder ? (
              <button
                type="button"
                onClick={submitEnquiry}
                className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-semibold py-2.5 px-3 rounded-xl"
              >
                {website === 'lotusjewel' ? 'ENQUIRE THIS PRODUCT' : 'ORDER THIS PRODUCT'}
              </button>
            ) : (
              <div className="flex flex-wrap gap-2">
                {website !== 'lotusjewel' && (
                  <button
                    type="button"
                    disabled={isAddingToCart || isInCart}
                    onClick={handleAddToCart}
                    className={`flex-1 py-2.5 px-3 rounded-xl font-semibold text-white ${
                      isInCart ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
                    }`}
                  >
                    {isInCart ? 'IN CART' : isAddingToCart ? 'ADDING...' : 'ADD TO CART'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDirectBuy}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-3 rounded-xl shadow-md"
                >
                  {website === 'lotusjewel' ? 'ENQUIRE' : 'BUY NOW'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ProductUI (Specs, Selection Summary, Reviews) */}
      <ProductUI
        productData={productData}
        selectedMetal={selectedMetal}
        selectedDiamond={selectedDiamond}
        selectedSize={selectedSize}
        selectedWeight={selectedWeight}
        selectedFiles={selectedProductTypes.map((id) => {
          const o = fileOptions.find((x) => x.id === id);
          return { id, name: o?.name || id, price: o?.price };
        })}
        totalPrice={priceInfo.total}
        showSelectionCard={!isMadeToOrder}
      />

      {/* Mobile Fixed Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 z-40 flex gap-2">
        {website !== 'lotusjewel' && !isMadeToOrder && (
          <button
            type="button"
            disabled={isAddingToCart || isInCart}
            onClick={handleAddToCart}
            className={`flex-1 py-3 rounded-lg font-semibold text-sm text-white ${
              isInCart ? 'bg-gray-400' : 'bg-blue-600'
            }`}
          >
            {isInCart ? 'IN CART' : 'CART'}
          </button>
        )}
        <button
          type="button"
          onClick={isMadeToOrder ? submitEnquiry : handleDirectBuy}
          className="flex-1 bg-green-600 text-white font-semibold py-3 rounded-lg text-sm"
        >
          {website === 'lotusjewel' || isMadeToOrder ? 'ENQUIRE' : 'BUY NOW'}
        </button>
      </div>

      {/* Customization Modal */}
      {showCustomizationModal && (
        <div
          className="fixed inset-0 bg-black/50 z-50 flex justify-end items-end lg:items-stretch"
          onClick={() => setShowCustomizationModal(false)}
        >
          <div
            className="w-full lg:max-w-md bg-white rounded-t-3xl lg:rounded-none shadow-2xl overflow-y-auto max-h-[85vh] lg:max-h-full flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-gradient-to-r from-green-500 to-green-600 text-white p-4 z-10 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Customize Product</h2>
                <p className="text-green-100 text-xs">Choose your preferred options</p>
              </div>
              <button type="button" onClick={() => setShowCustomizationModal(false)} className="w-8 h-8 bg-white/20 rounded-full">
                ✕
              </button>
            </div>

            <div className="p-4 space-y-6 flex-1">
              {productData.variantStructure.hasMetalChoice && (customTab === 'all' || customTab === 'metal') && (
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-3">Choice of Metal</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {productData.metals.map((metal: any) => (
                      <button
                        key={metal.id}
                        type="button"
                        onClick={() => setSelectedMetalId(Number(metal.id))}
                        className={`p-3 border-2 rounded-xl text-center ${
                          Number(selectedMetalId) === Number(metal.id)
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="font-semibold text-xs text-gray-900 truncate">{metal.name}</div>
                        <div className={`text-xs mt-1 ${metal.available ? 'text-green-600' : 'text-yellow-600'}`}>
                          {metal.available ? 'In Stock!' : 'Made to Order'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {productData.variantStructure.hasDiamondChoice && (customTab === 'all' || customTab === 'diamond') && (
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-3">Diamond Quality</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {productData.diamonds.map((diamond: any) => (
                      <button
                        key={diamond.id}
                        type="button"
                        onClick={() => setSelectedDiamondId(Number(diamond.id))}
                        className={`p-3 border-2 rounded-xl text-center ${
                          Number(selectedDiamondId) === Number(diamond.id)
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="font-semibold text-xs text-gray-900 truncate">{diamond.label || diamond.name}</div>
                        <div className={`text-xs mt-1 ${diamond.available ? 'text-green-600' : 'text-yellow-600'}`}>
                          {diamond.available ? 'In Stock!' : 'Made to Order'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {productData.variantStructure.hasSizeChoice && productData.sizes?.length > 0 && (customTab === 'all' || customTab === 'size') && (
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-3">Select Size</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {productData.sizes.map((size: any) => (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => setSelectedSizeId(Number(size.id))}
                        className={`p-3 border-2 rounded-xl text-center ${
                          Number(selectedSizeId) === Number(size.id)
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="font-bold text-sm text-gray-900">{size.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {productData.variantStructure.hasWeightChoice && productData.weights?.length > 0 && (customTab === 'all' || customTab === 'weight') && (
                <div>
                  <h3 className="text-base font-bold text-gray-900 mb-3">Choice of Weight</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {productData.weights.map((weight: any) => (
                      <button
                        key={weight.id}
                        type="button"
                        onClick={() => setSelectedWeightId(Number(weight.id))}
                        className={`p-3 border-2 rounded-xl text-center ${
                          Number(selectedWeightId) === Number(weight.id)
                            ? 'border-green-500 bg-green-50'
                            : 'border-gray-200 bg-white'
                        }`}
                      >
                        <div className="font-semibold text-xs text-gray-900">{weight.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-white border-t p-4">
              <button
                type="button"
                onClick={() => {
                  setShowCustomizationModal(false);
                  if (fileOptions.length > 0 && !isMadeToOrder && website !== 'lotusjewel') {
                    setShowFileModal(true);
                  }
                }}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl"
              >
                CONFIRM CUSTOMISATION
              </button>
            </div>
          </div>
        </div>
      )}

      {/* File Selection Modal */}
      <FileSelectionModal
        show={showFileModal}
        gstSettings={gstSettings}
        fileOptions={fileOptions}
        selectedFiles={selectedProductTypes}
        productTitle={productData.title}
        productImage={formatImg(displayImages[0])}
        selectedMetal={selectedMetal}
        selectedDiamond={selectedDiamond}
        selectedSize={selectedSize}
        totalPrice={priceInfo.total}
        onClose={() => setShowFileModal(false)}
        onToggleFile={(fileId) => {
          setAutoSelectedStlFile(false);
          const enquiryFiles = ['casting_model', 'finished_product'];
          const purchaseFiles = ['stl_file', 'cam_product', 'rubber_mold'];
          setSelectedProductTypes((prev) => {
            let next = [...prev];
            if (enquiryFiles.includes(fileId)) next = next.filter((id) => enquiryFiles.includes(id));
            else if (purchaseFiles.includes(fileId)) next = next.filter((id) => purchaseFiles.includes(id));
            return next.includes(fileId) ? next.filter((id) => id !== fileId) : [...next, fileId];
          });
        }}
        onProceed={handleProceedFromFileModal}
        onAddToCart={async () => {
          const token = getToken();
          if (!token) {
            navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}`);
            return;
          }
          const purchaseFiles = selectedProductTypes.filter((t) => ['stl_file', 'cam_product', 'rubber_mold'].includes(t));
          let added = 0;
          for (const ft of purchaseFiles) {
            const opt = fileOptions.find((o) => o.id === ft);
            if (!opt) continue;
            const res = await fetch(`${backendBase}cart/add`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                product_id: productData.productId,
                product_slug: productData.id,
                variant_id: currentVariant?.id,
                product_name: productData.title,
                product_image: productData.images?.[0] || '',
                category_name: productData.category,
                category_slug: productData.category?.toLowerCase().replace(/\s+/g, '-'),
                metal_option_id: selectedMetalId,
                metal_name: selectedMetal,
                diamond_option_id: selectedDiamondId,
                diamond_name: selectedDiamond,
                size_option_id: selectedSizeId,
                size_name: selectedSize,
                weight_option_id: selectedWeightId,
                weight_name: selectedWeight,
                file_type: ft,
                file_price: opt.price,
              }),
            }).then((r) => r.json());
            if (res.success) added++;
          }
          setShowFileModal(false);
          if (added > 0) {
            showToast('Added to Cart', `${added} item(s) added!`, 'success');
            window.dispatchEvent(new CustomEvent('cart-updated'));
          }
        }}
      />

      {/* Address Modal */}
      <AddressSelectionModal
        show={showAddressModal}
        loading={loadingAddresses}
        addresses={userAddresses}
        onClose={() => setShowAddressModal(false)}
        onProceed={(addr) => {
          setShowAddressModal(false);
          processPayment(addr);
        }}
      />
    </div>
  );
};

export default ProductDetailPage;
