<?php

require_once __DIR__ . '/config/env.php';
require_once __DIR__ . '/config/db.php';
require_once __DIR__ . '/core/Response.php';
require_once __DIR__ . '/core/Request.php';
require_once __DIR__ . '/core/Router.php';

if (file_exists(__DIR__ . '/vendor/autoload.php')) {
    require_once __DIR__ . '/vendor/autoload.php';
}

// CORS headers matching Node.js Express config
$allowedOrigins = [
    'http://localhost:5174',
    'http://localhost:5173',
    'http://apichandra.rxsquare.in',
    'http://localhost:3001',
    'http://localhost:3000',
    'https://chandrajewel.rxsquare.in',
    'https://jeweldashboard.rxsquare.in',
    'https://lotuscasting.com',
    'https://www.lotuscasting.com',
    'https://lotusjewel.in',
    'https://www.lotusjewel.in',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

set_exception_handler(function (Throwable $e) {
    $isDev = env('NODE_ENV', 'production') === 'development';
    $extra = $isDev ? ['stack' => $e->getTraceAsString()] : [];
    Response::error($e->getMessage() ?: 'Something went wrong!', 500, $extra);
});

$req = new Request();
$router = new Router();
$apiVersion = env('API_VERSION', 'v1');

// Health check
$router->get('/health', function (Request $req) use ($apiVersion) {
    Response::json([
        'status' => 'ok',
        'timestamp' => gmdate('c'),
        'version' => $apiVersion,
    ]);
});

// Register route modules
require_once __DIR__ . '/routes/authRoutes.php';
require_once __DIR__ . '/routes/websiteRoutes.php';
require_once __DIR__ . '/routes/dashboardRoutes.php';

registerAuthRoutes($router, "/api/$apiVersion/auth");
registerWebsiteRoutes($router, "/api/$apiVersion/website");
registerDashboardRoutes($router, "/api/$apiVersion/dashboard");

$router->dispatch($req);
