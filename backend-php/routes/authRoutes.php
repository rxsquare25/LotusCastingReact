<?php

require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../controllers/auth/AuthController.php';

function registerAuthRoutes(Router $router, string $prefix): void
{
    $protectedActions = ['verify_auth', 'get_user', 'logout'];

    $handler = function (Request $req) use ($protectedActions) {
        $action = $req->query['action'] ?? '';
        $controller = new AuthController();

        $actions = [
            'register' => [$controller, 'register'],
            'login' => [$controller, 'login'],
            'google_login' => [$controller, 'googleLogin'],
            'sso_login' => [$controller, 'ssoLogin'],
            'send_otp' => [$controller, 'sendOTP'],
            'verify_otp' => [$controller, 'verifyOTP'],
            'forgot_password' => [$controller, 'forgotPassword'],
            'verify_reset_otp' => [$controller, 'verifyResetOTP'],
            'reset_password' => [$controller, 'resetPassword'],
            'verify_auth' => [$controller, 'verifyAuth'],
            'get_user' => [$controller, 'getUser'],
            'logout' => [$controller, 'logout'],
            'update_vendor_profile' => [$controller, 'updateVendorProfile'],
        ];

        if (!$action || !isset($actions[$action])) {
            Response::error('Invalid or missing action', 400);
        }

        if (in_array($action, $protectedActions, true)) {
            AuthMiddleware::authenticateWeb($req);
        }

        call_user_func($actions[$action], $req);
    };

    $router->get($prefix, $handler);
    $router->post($prefix, $handler);
    $router->put($prefix, $handler);
    $router->delete($prefix, $handler);
}
