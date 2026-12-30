import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import ProductFilter, { ActiveFiltersState } from '../components/ProductFilter';
import FileSelectionModal, { FileOption } from '../components/FileSelectionModal';
import AddressSelectionModal from '../components/AddressSelectionModal';
import { runtimeConfig } from '../config/runtime';
import { useToast } from '../context/ToastContext';
import { fetchGstSettings, getTaxRateForFile } from '../utils/gst';
import { formatProductSlug, isProductMatchingMetal, isProductMatchingStyle, resolveProductId } from '../utils/productResolver';

const filterPills = [
  { id: 'all', label: 'All' },
  { id: 'fast-delivery', label: 'Fast Delivery' },
  { id: 'new-arrivals', label: 'New In' },
];

const sortOptions = [
  'Featured',
  'Latest',
  'Discount',
  'Price: Low to High',
  'Price: High to Low',
  'Customer Rating',
];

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

const ProductsPage: React.FC = () => {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const IMG_URL = runtimeConfig.imgURL.replace(/\/$/, '');
  const backendBase = runtimeConfig.backendBase.endsWith('/')
    ? runtimeConfig.backendBase
    : `${runtimeConfig.backendBase}/`;
  const website = runtimeConfig.website.toLowerCase();
  const currentMode: 'product' | 'design' = website === 'lotusjewel' ? 'product' : 'design';

  const currentCategory = category && category !== 'all' ? category : null;
  const routeType = currentCategory ? 'categoryListing' : 'allProducts';

  const querySearch = searchParams.get('search') || searchParams.get('q') || '';
  const queryStyle = searchParams.get('style') || '';
  const queryMetal = searchParams.get('metal') || '';
  const queryFeatured = searchParams.get('featured') || '';
  const queryGender = searchParams.get('gender') || '';

  const [products, setProducts] = useState<any[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const [showMobileSort, setShowMobileSort] = useState(false);
  const [selectedPill, setSelectedPill] = useState('all');
  const [selectedSort, setSelectedSort] = useState('Featured');
  const [displayedProductCount, setDisplayedProductCount] = useState(25);
  const [gstSettings, setGstSettings] = useState<any>({});

  const [sidebarFilters, setSidebarFilters] = useState<ActiveFiltersState>({
    productTypes: [],
    featured: [],
    styles: [],
    metals: [],
  });

  // File Selection Modal & Address Modal state
  const [showFileModal, setShowFileModal] = useState(false);
  const [fileModalProduct, setFileModalProduct] = useState<any>(null);
  const [fileOptions, setFileOptions] = useState<FileOption[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);

  const [showAddressModal, setShowAddressModal] = useState(false);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [userAddresses, setUserAddresses] = useState<any[]>([]);
  const [pendingPhysicalMode, setPendingPhysicalMode] = useState<'cam' | 'direct' | null>(null);
  const [directBuyProduct, setDirectBuyProduct] = useState<any>(null);

  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchGstSettings().then((s) => setGstSettings(s));
  }, []);

  const processProductPricing = useCallback(
    (product: any) => {
      if (
        website === 'lotusjewel' &&
        product.lotusjewel_direct_price > 0 &&
        Number(product.is_hide_lotusjewel_direct_price) === 1
      ) {
        let firstVariantImage: string | null = null;
        if (product.variants?.[0]?.variant_images) {
          try {
            const vImgs =
              typeof product.variants[0].variant_images === 'string'
                ? JSON.parse(product.variants[0].variant_images)
                : product.variants[0].variant_images;
            if (Array.isArray(vImgs) && vImgs.length > 0) firstVariantImage = vImgs[0];
          } catch {}
        }
        const finalImages = firstVariantImage
          ? [firstVariantImage]
          : product.images?.length > 0
          ? [product.images[0]]
          : [];
        return {
          ...product,
          price: product.lotusjewel_direct_price,
          images: finalImages,
          hideVariants: true,
          isDirectProduct: true,
        };
      }

      let displayPrice = product.price || 0;
      let isDirect = false;

      if (product.product_details) {
        try {
          const details =
            typeof product.product_details === 'string'
              ? JSON.parse(product.product_details)
              : product.product_details;
          if (details?.price) {
            displayPrice = parseFloat(details.price);
            isDirect = true;
          }
        } catch {}
      } else if (product.price > 0 && !product.metal_id && !product.style_id) {
        displayPrice = parseFloat(product.price);
        isDirect = true;
      }

      if (!isDirect && Array.isArray(product.variants) && product.variants.length > 0) {
        const hasStlWithPrice = (v: any) =>
          Array.isArray(v.files) && v.files.some((f: any) => f.file_type === 'stl_file' && f.price);
        const priority =
          product.variants.find(
            (v: any) => v.metal_option_id && v.diamond_option_id && v.size_option_id && hasStlWithPrice(v)
          ) ||
          product.variants.find((v: any) => hasStlWithPrice(v));

        if (priority) {
          const stl = priority.files.find((f: any) => f.file_type === 'stl_file');
          if (stl?.price) displayPrice = parseFloat(stl.price);
        } else {
          const withPrice = product.variants.find((v: any) => v.end_product_price);
          if (withPrice) displayPrice = parseFloat(withPrice.end_product_price);
        }
      }

      let finalImages: string[] = Array.isArray(product.images) ? [...product.images] : [];
      if (product.product_details) {
        try {
          const details =
            typeof product.product_details === 'string'
              ? JSON.parse(product.product_details)
              : product.product_details;
          if (details?.images && finalImages.length === 0) finalImages = [...details.images];
        } catch {}
      }
      if (finalImages.length === 0 && Array.isArray(product.variants)) {
        product.variants.forEach((v: any) => {
          if (v.variant_images) {
            try {
              const vImgs =
                typeof v.variant_images === 'string' ? JSON.parse(v.variant_images) : v.variant_images;
              if (Array.isArray(vImgs)) {
                vImgs.forEach((img: string) => {
                  if (img && !finalImages.includes(img)) finalImages.push(img);
                });
              }
            } catch {}
          }
        });
      }

      return {
        ...product,
        price: displayPrice,
        images: finalImages,
        isDirectProduct: isDirect,
      };
    },
    [website]
  );

  const fetchProducts = useCallback(async () => {
    try {
      setIsLoadingProducts(true);

      if (querySearch && !currentCategory) {
        const res = await fetch(`${backendBase}search/results`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: querySearch }),
        }).then((r) => r.json());
        if (res?.success && Array.isArray(res.data)) {
          setProducts(res.data.map(processProductPricing));
          return;
        }
      }

      const qs = new URLSearchParams();
      if (querySearch) qs.append('search', querySearch);
      if (queryStyle) qs.append('style', queryStyle);
      if (queryMetal) qs.append('metal', queryMetal);
      if (queryGender) qs.append('gender', queryGender);
      const qStr = qs.toString() ? `?${qs.toString()}` : '';

      if (!currentCategory) {
        const catsRes = await fetch(`${backendBase}categories/`).then((r) => r.json());
        if (catsRes?.success && Array.isArray(catsRes.data)) {
          const allResults = await Promise.all(
            catsRes.data.map((cat: any) => {
              const slug = cat.slug || cat.title.toLowerCase().replace(/\s+/g, '-');
              return fetch(`${backendBase}products/${slug}${qStr}`)
                .then((r) => r.json())
                .catch(() => ({ success: false }));
            })
          );
          const combined = allResults
            .filter((r) => r?.success && Array.isArray(r.data))
            .flatMap((r) => r.data)
            .map(processProductPricing);
          setProducts(combined);
          return;
        }
      }

      const url = `${backendBase}products/${currentCategory || 'all'}${qStr}`;
      const res = await fetch(url).then((r) => r.json());
      if (res?.success && Array.isArray(res.data)) {
        setProducts(res.data.map(processProductPricing));
      } else {
        setProducts([]);
      }
    } catch {
      setProducts([]);
    } finally {
      setIsLoadingProducts(false);
    }
  }, [backendBase, currentCategory, querySearch, queryStyle, queryMetal, queryGender, processProductPricing]);

  useEffect(() => {
    fetchProducts();
    setDisplayedProductCount(25);
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (sidebarFilters.productTypes.length > 0) {
      list = list.filter((p) =>
        sidebarFilters.productTypes.some((catName) => {
          const pCat = (p.category || '').toLowerCase().trim();
          const fCat = catName.toLowerCase().trim();
          return pCat === fCat || pCat.includes(fCat) || fCat.includes(pCat);
        })
      );
    }

    if (sidebarFilters.featured.length > 0) {
      list = list.filter((p) => {
        const pFeat: string[] = Array.isArray(p.featured) ? p.featured : [];
        return sidebarFilters.featured.some(
          (f) =>
            pFeat.some((pf) => String(pf).toLowerCase() === f.toLowerCase()) ||
            (f.toLowerCase().includes('bestseller') && p.badge === 'BESTSELLER') ||
            (f.toLowerCase().includes('new') && (p.isNew || p.badge === 'NEW'))
        );
      });
    }

    if (sidebarFilters.styles.length > 0) {
      list = list.filter((p) => sidebarFilters.styles.some((s) => isProductMatchingStyle(p, s)));
    }

    if (sidebarFilters.metals.length > 0) {
      list = list.filter((p) => sidebarFilters.metals.some((m) => isProductMatchingMetal(p, m)));
    }

    if (selectedPill === 'fast-delivery') {
      list = list.filter((p) => p.fastDelivery === true);
    } else if (selectedPill === 'new-arrivals') {
      list = list.filter((p) => p.isNew === true || p.badge === 'NEW');
    }

    switch (selectedSort) {
      case 'Latest':
        return list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
      case 'Discount':
        return list.sort((a, b) => (b.discount || 0) - (a.discount || 0));
      case 'Price: Low to High':
        return list.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
      case 'Price: High to Low':
        return list.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
      case 'Customer Rating':
        return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      default:
        return list.sort((a, b) => {
          if (a.badge === 'BESTSELLER' && b.badge !== 'BESTSELLER') return -1;
          if (a.badge !== 'BESTSELLER' && b.badge === 'BESTSELLER') return 1;
          return 0;
        });
    }
  }, [products, sidebarFilters, selectedPill, selectedSort]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, displayedProductCount),
    [filteredProducts, displayedProductCount]
  );

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && displayedProductCount < filteredProducts.length) {
          setDisplayedProductCount((prev) => prev + 25);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [displayedProductCount, filteredProducts.length]);

  const activeTags = useMemo(() => {
    const tags: string[] = [];
    if (querySearch) tags.push(`Search: "${querySearch}"`);
    if (queryStyle) tags.push(`Style: ${queryStyle}`);
    if (queryMetal) tags.push(`Metal: ${queryMetal}`);
    if (queryFeatured) tags.push(`Featured: ${queryFeatured}`);
    if (queryGender) tags.push(`Gender: ${queryGender}`);
    sidebarFilters.productTypes.forEach((t) => tags.push(`Type: ${t}`));
    return tags;
  }, [querySearch, queryStyle, queryMetal, queryFeatured, queryGender, sidebarFilters.productTypes]);

  const removeActiveTag = (tag: string) => {
    const next = new URLSearchParams(searchParams);
    if (tag.startsWith('Search:')) next.delete('search');
    if (tag.startsWith('Style:')) next.delete('style');
    if (tag.startsWith('Metal:')) next.delete('metal');
    if (tag.startsWith('Featured:')) next.delete('featured');
    if (tag.startsWith('Gender:')) next.delete('gender');
    setSearchParams(next);
  };

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('authToken');
  const getUser = () => {
    try {
      const s = localStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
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

  const handleProductNavigate = (product: any) => {
    const catSlug = String(product.category_slug || product.category || 'all')
      .toLowerCase()
      .replace(/\s+/g, '-');
    const prodId = resolveProductId(product) || product.productId || product.id;
    const pSlug = formatProductSlug(product, prodId);
    navigate(`/products/${catSlug}/${pSlug}${prodId ? `?id=${prodId}` : ''}`);
  };

  const resolveNumericProductId = async (product: any): Promise<number | null> => {
    if (product.productId && !isNaN(Number(product.productId))) return Number(product.productId);
    if (product.id && !isNaN(Number(product.id))) return Number(product.id);
    try {
      const token = getToken();
      const catSlug = String(product.category || 'all').toLowerCase().replace(/\s+/g, '-');
      const pSlug = product.slug || product.id;
      const res = await fetch(`${backendBase}products/${catSlug}/${pSlug}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }).then((r) => r.json());
      return res?.product?.productId || res?.product?.id || null;
    } catch {
      return null;
    }
  };

  const handleBuyClick = async (product: any) => {
    const user = getUser();
    const token = getToken();
    if (!user || !token) {
      localStorage.setItem(
        'pendingPurchase',
        JSON.stringify({
          productId: product.id || product.slug,
          productTitle: product.name,
          productImage: product.images?.[0] || '',
          category: product.category,
          price: product.price || 0,
          timestamp: Date.now(),
        })
      );
      navigate(`/Login/login?redirect=${encodeURIComponent(window.location.pathname)}&action=purchase`);
      return;
    }

    if (website === 'lotusjewel') {
      const numericId = await resolveNumericProductId(product);
      if (product.isDirectProduct || !product.variants?.length) {
        const res = await fetch(`${backendBase}products/direct/enquiry`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ product_id: numericId }),
        }).then((r) => r.json());
        if (res.success) showToast('Enquiry Submitted!', `Enquiry #${res.enquiryId} submitted.`, 'success');
        else showToast('Error', res.message || 'Failed to submit enquiry', 'error');
      } else {
        const res = await fetch(`${backendBase}enquiries/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            product_id: numericId,
            variant_id: product.variants[0]?.id || product.variants[0]?.variant_id,
            selected_files: [],
            enquiry_type: 'product_customer_enquiry',
            customer_type: 'product',
          }),
        }).then((r) => r.json());
        if (res.success) showToast('Enquiry Submitted!', `Enquiry #${res.enquiryId} submitted.`, 'success');
        else showToast('Error', res.message || 'Failed to submit enquiry', 'error');
      }
      return;
    }

    const firstVariant = product.variants?.find((v: any) => v.files?.length > 0) || product.variants?.[0];
    if (firstVariant?.files?.length > 0) {
      const opts: FileOption[] = firstVariant.files.map((file: any) => {
        const map: Record<string, { name: string; desc: string; features: string[]; exclusive?: boolean }> = {
          stl_file: {
            name: 'STL File',
            desc: file.stl_file_description || 'High-resolution 3D printable file format.',
            features: ['Instant Download', '3D Printable', 'Editable'],
          },
          cam_product: {
            name: 'CAM Product',
            desc: file.cam_product_description || 'Computer-aided manufacturing file optimized for CNC machining.',
            features: ['CNC Ready', 'Production File'],
          },
          rubber_mold: {
            name: 'Rubber Mold',
            desc: file.rubber_mold_description || 'Custom rubber mold for high-volume wax injection.',
            features: ['Production Ready', 'Durable Material'],
            exclusive: true,
          },
          casting_model: {
            name: 'Casting Model',
            desc: 'Precision casting model - Enquiry required',
            features: ['High Precision', 'Enquiry Only'],
            exclusive: true,
          },
          finished_product: {
            name: 'Finished Product',
            desc: 'Complete finished jewelry piece',
            features: ['Ready to Wear', 'Enquiry Only'],
            exclusive: true,
          },
        };
        const cfg: { name: string; desc: string; features: string[]; exclusive?: boolean } = map[
          file.file_type
        ] || { name: String(file.file_type), desc: 'Product file', features: [] };
        return {
          id: file.file_type,
          name: cfg.name,
          description: cfg.desc,
          features: cfg.features,
          price: file.price || null,
          exclusive: cfg.exclusive,
          type: file.price ? 'direct_buy' : 'enquiry_only',
        };
      });

      setFileModalProduct(product);
      setFileOptions(opts);
      setSelectedFiles([]);
      setShowFileModal(true);
      return;
    }

    // Direct product purchase
    setDirectBuyProduct(product);
    setPendingPhysicalMode('direct');
    await fetchAddresses();
    setShowAddressModal(true);
  };

  const handleToggleFile = (fileId: string) => {
    const enquiryFiles = ['casting_model', 'finished_product'];
    const purchaseFiles = ['stl_file', 'cam_product', 'rubber_mold'];
    const isEnquiry = enquiryFiles.includes(fileId);
    const isPurchase = purchaseFiles.includes(fileId);

    setSelectedFiles((prev) => {
      let next = [...prev];
      if (isEnquiry && prev.some((id) => purchaseFiles.includes(id))) next = [];
      if (isPurchase && prev.some((id) => enquiryFiles.includes(id))) next = [];
      return next.includes(fileId) ? next.filter((id) => id !== fileId) : [...next, fileId];
    });
  };

  const processFilesPayment = async (shippingAddress: any = null) => {
    const token = getToken();
    const user = getUser();
    if (!token || !fileModalProduct) return;

    let subtotal = 0;
    let totalTax = 0;
    selectedFiles.forEach((fId) => {
      const opt = fileOptions.find((o) => o.id === fId);
      if (opt?.price) {
        const p = Number(opt.price);
        subtotal += p;
        totalTax += (p * getTaxRateForFile(fId, gstSettings)) / 100;
      }
    });
    const paymentAmount = Math.round(subtotal + totalTax);
    if (paymentAmount <= 0) return;

    const numericProductId = await resolveNumericProductId(fileModalProduct);
    const variantId = fileModalProduct.variants?.[0]?.id || fileModalProduct.variants?.[0]?.variant_id;
    if (!numericProductId || !variantId) {
      showToast('Error', 'Product configuration missing', 'error');
      return;
    }

    await initRazorpay();
    const initRes = await fetch(`${backendBase}payment/initiate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ amount: paymentAmount }),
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
      description: `${fileModalProduct.name} - ${selectedFiles.length} file(s)`,
      handler: async (response: any) => {
        const filePricingData = await Promise.all(
          selectedFiles.map(async (fType) => {
            const opt = fileOptions.find((o) => o.id === fType);
            try {
              const pRes = await fetch(`${backendBase}products/get-file-pricing-id`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ variant_id: variantId, file_type: fType }),
              }).then((r) => r.json());
              return {
                file_pricing_id: pRes?.file_pricing_id || fType,
                file_type: fType,
                price: opt?.price || 0,
                stl_file_link: pRes?.stl_file_link || null,
              };
            } catch {
              return { file_pricing_id: fType, file_type: fType, price: opt?.price || 0 };
            }
          })
        );

        const stlFiles = filePricingData.filter((f) => f.file_type === 'stl_file');
        const physicalFiles = filePricingData.filter((f) => f.file_type !== 'stl_file');
        let successOrderId: any = null;

        if (stlFiles.length > 0) {
          const oRes = await fetch(`${backendBase}orders/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: numericProductId,
              variant_id: variantId,
              selected_files: stlFiles,
              address: shippingAddress,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              product_images: fileModalProduct.images || [],
              product_name: fileModalProduct.name || '',
              product_slug: fileModalProduct.slug || fileModalProduct.id || '',
            }),
          }).then((r) => r.json());
          if (oRes.success) successOrderId = oRes.orderId || oRes.id;
        }

        for (const f of physicalFiles) {
          const cRes = await fetch(`${backendBase}cam-orders/create`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: numericProductId,
              variant_id: variantId,
              selected_file_type: f.file_type,
              file_price: f.price,
              address: shippingAddress,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              product_images: fileModalProduct.images || [],
              product_name: fileModalProduct.name || '',
              product_slug: fileModalProduct.slug || fileModalProduct.id || '',
            }),
          }).then((r) => r.json());
          if (cRes.success && !successOrderId) successOrderId = cRes.orderId || cRes.id;
        }

        navigate(
          `/purchase-success?order_id=${successOrderId || ''}&payment_id=${response.razorpay_payment_id}&amount=${paymentAmount}&product=${encodeURIComponent(fileModalProduct.name || 'Product')}`
        );
      },
      prefill: {
        name: user?.full_name || user?.name || 'Customer',
        email: user?.email || '',
        contact: user?.contact_number || user?.phone || '',
      },
      theme: { color: '#16a34a' },
    });
    rzp.open();
  };

  const handleFileModalProceed = async () => {
    setShowFileModal(false);
    const token = getToken();
    const hasEnquiry = selectedFiles.some((id) => ['casting_model', 'finished_product'].includes(id));

    if (hasEnquiry || website === 'lotusjewel') {
      const numericId = await resolveNumericProductId(fileModalProduct);
      const variantId = fileModalProduct.variants?.[0]?.id || fileModalProduct.variants?.[0]?.variant_id;
      const res = await fetch(`${backendBase}enquiries/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          product_id: numericId,
          variant_id: variantId,
          selected_files: selectedFiles.map((f) => ({ file_type: f })),
          enquiry_type: 'product_enquiry',
        }),
      }).then((r) => r.json());
      if (res.success) showToast('Enquiry Submitted!', `Enquiry #${res.enquiryId} submitted.`, 'success');
      else showToast('Error', res.message || 'Enquiry failed', 'error');
      return;
    }

    const isPhysical = selectedFiles.some((f) => ['cam_product', 'rubber_mold'].includes(f));
    if (isPhysical) {
      setPendingPhysicalMode('cam');
      await fetchAddresses();
      setShowAddressModal(true);
    } else {
      await processFilesPayment(null);
    }
  };

  const handleAddToCartFromModal = async () => {
    const token = getToken();
    const purchaseFiles = selectedFiles.filter((t) => ['stl_file', 'cam_product', 'rubber_mold'].includes(t));
    if (!purchaseFiles.length || !fileModalProduct) return;

    const numericId = await resolveNumericProductId(fileModalProduct);
    const variant = fileModalProduct.variants?.[0];
    const variantId = variant?.id || variant?.variant_id;
    let count = 0;

    for (const fileType of purchaseFiles) {
      const opt = fileOptions.find((o) => o.id === fileType);
      if (!opt) continue;
      const res = await fetch(`${backendBase}cart/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          product_id: numericId,
          product_slug: fileModalProduct.slug || fileModalProduct.id,
          variant_id: variantId,
          product_name: fileModalProduct.name,
          product_image: fileModalProduct.images?.[0] || '',
          category_name: fileModalProduct.category,
          category_slug: fileModalProduct.category?.toLowerCase().replace(/\s+/g, '-'),
          file_type: fileType,
          file_price: opt.price,
        }),
      }).then((r) => r.json());
      if (res.success) count++;
    }

    setShowFileModal(false);
    if (count > 0) {
      showToast('Added to Cart', `${count} item(s) added successfully`, 'success');
      window.dispatchEvent(new CustomEvent('cart-updated'));
    }
  };

  const handleAddressProceed = async (address: any) => {
    setShowAddressModal(false);
    if (pendingPhysicalMode === 'cam') {
      await processFilesPayment(address);
    } else if (pendingPhysicalMode === 'direct' && directBuyProduct) {
      const token = getToken();
      const user = getUser();
      let paymentAmount = Number(directBuyProduct.price || 0);
      const rate = getTaxRateForFile('direct_product', gstSettings);
      if (rate > 0) paymentAmount = Math.round(paymentAmount + (paymentAmount * rate) / 100);
      const numericId = await resolveNumericProductId(directBuyProduct);

      await initRazorpay();
      const initRes = await fetch(`${backendBase}payment/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ amount: paymentAmount }),
      }).then((r) => r.json());
      if (!initRes.success) return;

      const rzp = new (window as any).Razorpay({
        key: runtimeConfig.razorpayKeyId,
        amount: initRes.order.amount,
        currency: 'INR',
        order_id: initRes.order.id,
        name: 'SRI CHANDRA JEWEL CRAFTS',
        description: directBuyProduct.name,
        handler: async (resp: any) => {
          const oRes = await fetch(`${backendBase}products/direct/order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              product_id: numericId,
              payment_id: resp.razorpay_payment_id,
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_signature: resp.razorpay_signature,
              amount: paymentAmount,
              address,
              address_id: address.id,
            }),
          }).then((r) => r.json());
          if (oRes.success) {
            navigate(
              `/purchase-success?order_id=${oRes.orderId}&payment_id=${resp.razorpay_payment_id}&amount=${paymentAmount}&product=${encodeURIComponent(directBuyProduct.name)}`
            );
          }
        },
        prefill: {
          name: address?.full_name || user?.full_name || 'Customer',
          email: user?.email || '',
          contact: address?.contact_number || user?.contact_number || '',
        },
        theme: { color: '#16a34a' },
      });
      rzp.open();
    }
  };

  const displayTitle = querySearch
    ? `Search results for "${querySearch}"`
    : currentCategory
    ? currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1).replace(/-/g, ' ')
    : 'All Products';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb & Title Section */}
      <div className="bg-gradient-to-b from-green-50 to-white border-b border-gray-200 relative z-10">
        <div className="container mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center gap-1.5 text-[10px] md:text-xs text-gray-600 mb-1.5 md:mb-2">
            <Link to="/" className="hover:text-green-600">Home</Link>
            <span>&gt;</span>
            {routeType === 'allProducts' ? (
              <span className="text-gray-900 font-medium">All Products</span>
            ) : (
              <>
                <Link to="/products" className="hover:text-green-600">Products</Link>
                <span>&gt;</span>
                <span className="text-gray-900 font-medium">{displayTitle}</span>
              </>
            )}
          </div>

          <h1 className="text-base md:text-lg lg:text-xl font-bold text-gray-900">
            {displayTitle}{' '}
            <span className="text-xs md:text-sm lg:text-base text-gray-600 font-normal">
              {filteredProducts.length} Designs
            </span>
          </h1>
        </div>
      </div>

      {/* Sticky Filter Pills */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 md:gap-3 py-3 md:py-4 overflow-x-auto scrollbar-hide">
            {filterPills.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setSelectedPill(pill.id);
                  setDisplayedProductCount(25);
                }}
                className={`px-3 py-1.5 md:px-4 md:py-2 rounded-full text-xs md:text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                  selectedPill === pill.id
                    ? 'bg-green-600 text-white'
                    : 'bg-green-50 text-gray-700 hover:bg-green-100 border border-green-200'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-4 md:py-6">
        <div className="flex gap-4 md:gap-6">
          {/* Sidebar Filters */}
          <div className="hidden lg:block lg:w-64 flex-shrink-0">
            <ProductFilter
              showMobileFilters={showMobileFilters}
              products={products}
              onClose={() => setShowMobileFilters(false)}
              onFiltersChanged={setSidebarFilters}
            />
          </div>

          {/* Mobile Filter instance */}
          <div className="lg:hidden">
            <ProductFilter
              showMobileFilters={showMobileFilters}
              products={products}
              onClose={() => setShowMobileFilters(false)}
              onFiltersChanged={setSidebarFilters}
            />
          </div>

          {/* Product Grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4 md:mb-6 flex-wrap gap-3 md:gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                {activeTags.length > 0 && (
                  <span className="text-xs md:text-sm font-medium text-gray-700">Filters:</span>
                )}
                {activeTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 md:px-3 bg-gray-200 rounded-full text-xs md:text-sm flex items-center gap-2"
                  >
                    {tag}
                    <button type="button" onClick={() => removeActiveTag(tag)} className="hover:text-red-600">
                      ✕
                    </button>
                  </span>
                ))}
              </div>

              {/* Sort Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSortMenu((p) => !p)}
                  className="hidden md:flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 border border-gray-300 rounded-lg hover:border-gray-400"
                >
                  <span className="text-xs md:text-sm font-medium">Sort: {selectedSort}</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showSortMenu && (
                  <div className="hidden md:block absolute right-0 top-full mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                    {sortOptions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSelectedSort(option);
                          setShowSortMenu(false);
                        }}
                        className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-50 ${
                          selectedSort === option ? 'text-green-600 font-medium bg-green-50' : 'text-gray-700'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowMobileSort(true)}
                  className="md:hidden flex items-center gap-2 px-3 py-1.5 border border-gray-300 rounded-lg"
                >
                  <span className="text-xs font-medium">Sort: {selectedSort}</span>
                </button>
              </div>
            </div>

            {isLoadingProducts ? (
              <div className="flex justify-center items-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-16">
                <h3 className="text-xl font-semibold text-gray-700 mb-2">No Products Found</h3>
                <p className="text-gray-500 mb-6">We couldn&apos;t find any products matching your filters.</p>
                <Link to="/products" className="inline-block px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700">
                  Explore All Products
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-3 md:gap-4">
                {visibleProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id || idx}
                    product={product}
                    currentMode={currentMode}
                    gstSettings={gstSettings}
                    onClick={handleProductNavigate}
                    onBuyClick={handleBuyClick}
                  />
                ))}
              </div>
            )}

            <div ref={loadMoreRef} className="h-16" />
          </div>
        </div>
      </div>

      {/* Mobile Bottom Filter / Sort Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 z-40 flex gap-2">
        <button
          type="button"
          onClick={() => setShowMobileFilters(true)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-green-600 text-green-600 rounded-lg font-medium text-xs"
        >
          FILTER
        </button>
        <button
          type="button"
          onClick={() => setShowMobileSort(true)}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-green-600 text-green-600 rounded-lg font-medium text-xs"
        >
          SORT
        </button>
      </div>

      {/* Mobile Sort Modal */}
      {showMobileSort && (
        <div className="fixed inset-0 z-[100] lg:hidden" onClick={() => setShowMobileSort(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-gray-200 px-4 py-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Sort By</h3>
              <button type="button" onClick={() => setShowMobileSort(false)} className="p-2 text-gray-500">
                ✕
              </button>
            </div>
            <div className="py-2">
              {sortOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setSelectedSort(opt);
                    setShowMobileSort(false);
                  }}
                  className={`w-full text-left px-4 py-3.5 text-base flex items-center justify-between ${
                    selectedSort === opt ? 'text-green-600 bg-green-50 font-medium' : 'text-gray-700'
                  }`}
                >
                  <span>{opt}</span>
                  {selectedSort === opt && <span>✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* File Selection Modal */}
      <FileSelectionModal
        show={showFileModal}
        gstSettings={gstSettings}
        fileOptions={fileOptions}
        selectedFiles={selectedFiles}
        productTitle={fileModalProduct?.name || ''}
        productImage={
          fileModalProduct?.images?.[0]
            ? `${IMG_URL}${fileModalProduct.images[0].startsWith('/') ? '' : '/'}${fileModalProduct.images[0]}`
            : ''
        }
        totalPrice={Number(fileModalProduct?.price || 0)}
        onClose={() => setShowFileModal(false)}
        onToggleFile={handleToggleFile}
        onProceed={handleFileModalProceed}
        onAddToCart={handleAddToCartFromModal}
      />

      {/* Address Modal */}
      <AddressSelectionModal
        show={showAddressModal}
        loading={loadingAddresses}
        addresses={userAddresses}
        onClose={() => setShowAddressModal(false)}
        onProceed={handleAddressProceed}
      />
    </div>
  );
};

export default ProductsPage;
