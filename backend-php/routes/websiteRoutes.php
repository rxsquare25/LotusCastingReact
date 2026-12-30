<?php

require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../controllers/dashboard/DoAllController.php';
require_once __DIR__ . '/../controllers/website/WebsiteController.php';
require_once __DIR__ . '/../controllers/website/OrderController.php';
require_once __DIR__ . '/../controllers/website/EnquiryController.php';
require_once __DIR__ . '/../controllers/website/CartWishlistPaymentController.php';

function registerWebsiteRoutes(Router $router, string $prefix): void
{
    $router->post("$prefix/doAll", [DoAllController::class, 'doAll']);

    $router->get("$prefix/auth/profile", [WebsiteController::class, 'getProfile'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->put("$prefix/auth/profile", [WebsiteController::class, 'updateProfile'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/user/addresses", [WebsiteController::class, 'getUserAddresses'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->get("$prefix/gst", [WebsiteController::class, 'getGstSettings']);
    $router->post("$prefix/payment/initiate", [CartWishlistPaymentController::class, 'initiatePayment'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->get("$prefix/categories", [WebsiteController::class, 'getCategories']);
    $router->get("$prefix/categories/images", [WebsiteController::class, 'getCategoryImages']);
    $router->get("$prefix/categories/with-genders", [WebsiteController::class, 'getCategoriesWithGenders']);

    $router->get("$prefix/products/counts", [WebsiteController::class, 'getAllProductCounts']);
    $router->get("$prefix/collections/dropdown", [WebsiteController::class, 'getCollectionsDropdownData']);
    $router->get("$prefix/more-jewellery/dropdown", [WebsiteController::class, 'getMoreJewelleryData']);
    $router->get("$prefix/feature-options", [WebsiteController::class, 'getFeatureOptions']);

    $router->get("$prefix/products/:category", [WebsiteController::class, 'getProductsByCategory']);
    $router->post("$prefix/products/by-category", [WebsiteController::class, 'getProductsByCategory']);

    $router->post("$prefix/search/products", [WebsiteController::class, 'searchProductsAndCategories']);
    $router->post("$prefix/search/products1", [WebsiteController::class, 'searchProducts']);
    $router->post("$prefix/search/simple", [WebsiteController::class, 'searchProducts']);
    $router->post("$prefix/search/results", [WebsiteController::class, 'searchProductsAndCategories']);

    $router->post("$prefix/products/direct/order", [WebsiteController::class, 'createDirectOrder'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->post("$prefix/products/direct/enquiry", [WebsiteController::class, 'submitDirectEnquiry'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/products/direct/orders", [WebsiteController::class, 'getDirectOrders'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->get("$prefix/products/:category/:id/variants", [WebsiteController::class, 'getProductVariants'], [[AuthMiddleware::class, 'optionalAuth']]);
    $router->get("$prefix/products/:category/:id", [WebsiteController::class, 'getProductBySlug'], [[AuthMiddleware::class, 'optionalAuth']]);

    $router->post("$prefix/products/get-variant-price", [WebsiteController::class, 'getVariantPrice']);
    $router->post("$prefix/products/get-variant-files", [WebsiteController::class, 'getVariantFiles']);
    $router->get("$prefix/attributes/metal-diamond-options", [WebsiteController::class, 'getAllMetalDiamondOptions']);

    $router->get("$prefix/customer/dashboard", function (Request $req) {
        Response::json(['success' => true, 'message' => 'Welcome to customer dashboard', 'data' => $req->user]);
    }, [[AuthMiddleware::class, 'authenticateWeb'], [AuthMiddleware::class, 'isCustomer']]);

    $router->get("$prefix/vendor/dashboard", function (Request $req) {
        Response::json(['success' => true, 'message' => 'Welcome to vendor dashboard', 'data' => $req->user]);
    }, [[AuthMiddleware::class, 'authenticateWeb'], [AuthMiddleware::class, 'isVendor']]);

    $router->post("$prefix/orders/create", [OrderController::class, 'createOrder'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/orders/my-orders", [OrderController::class, 'getUserOrders'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/orders/download/:filePricingId", [OrderController::class, 'downloadFile'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/orders/:order_id", [OrderController::class, 'getOrderDetails'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->post("$prefix/enquiries/submit", [EnquiryController::class, 'submitEnquiry'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/enquiries/my-enquiries", [EnquiryController::class, 'getUserEnquiries'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/enquiries/:enquiry_id", [EnquiryController::class, 'getEnquiryDetails'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->get("$prefix/cart", [CartWishlistPaymentController::class, 'getCart'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->get("$prefix/cart/items", [CartWishlistPaymentController::class, 'getCart'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->post("$prefix/cart/add", [CartWishlistPaymentController::class, 'addToCart'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->delete("$prefix/cart/remove", [CartWishlistPaymentController::class, 'removeFromCart'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->delete("$prefix/cart/:id", [CartWishlistPaymentController::class, 'removeFromCart'], [[AuthMiddleware::class, 'authenticateWeb']]);

    $router->get("$prefix/wishlist", [CartWishlistPaymentController::class, 'getWishlist'], [[AuthMiddleware::class, 'authenticateWeb']]);
    $router->post("$prefix/wishlist/toggle", [CartWishlistPaymentController::class, 'toggleWishlist'], [[AuthMiddleware::class, 'authenticateWeb']]);
}
