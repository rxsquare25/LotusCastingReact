<?php

require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../controllers/dashboard/DoAllController.php';
require_once __DIR__ . '/../controllers/dashboard/DashboardController.php';

function registerDashboardRoutes(Router $router, string $prefix): void
{
    $router->post("$prefix/auth/login", [DashboardController::class, 'login']);
    $router->get("$prefix/auth/verify", [DashboardController::class, 'verifyToken'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->post("$prefix/doAll", [DoAllController::class, 'doAll'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->get("$prefix/attributes", [DashboardController::class, 'getAttributes'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->get("$prefix/gst", [DashboardController::class, 'getGstSettings'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->post("$prefix/gst", [DashboardController::class, 'updateGstSettings'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->get("$prefix/product-variants/:product_id", [DashboardController::class, 'getProductVariants'], [[AuthMiddleware::class, 'authenticateDash']]);
    $router->post("$prefix/products/by-category", [DashboardController::class, 'getProductsByCategory'], [[AuthMiddleware::class, 'authenticateDash']]);
}
