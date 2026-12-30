<?php

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class JwtHelper
{
    public static function encode(array $payload, string $secret, int $ttlSeconds = 604800): string
    {
        $now = time();
        $payload['iat'] = $payload['iat'] ?? $now;
        $payload['exp'] = $payload['exp'] ?? ($now + $ttlSeconds);
        return JWT::encode($payload, $secret, 'HS256');
    }

    public static function decode(string $token, string $secret): array
    {
        $decoded = JWT::decode($token, new Key($secret, 'HS256'));
        return json_decode(json_encode($decoded), true);
    }
}

class AuthMiddleware
{
    private static function extractToken(Request $req, string $cookieName = 'token'): ?string
    {
        if (!empty($req->cookies[$cookieName])) {
            return $req->cookies[$cookieName];
        }
        $authHeader = $req->header('authorization', '');
        if ($authHeader !== '') {
            if (stripos($authHeader, 'Bearer ') === 0) {
                return trim(substr($authHeader, 7));
            }
            return trim($authHeader);
        }
        return null;
    }

    public static function authenticateWeb(Request $req): void
    {
        $token = self::extractToken($req, 'token');
        if (!$token) {
            Response::error('Authentication required', 401);
        }

        // 1. Check sessions table first (matches authMiddlewareForWeb.js)
        try {
            $users = executeQuery(
                'SELECT u.id as userId, u.email, u.user_type, u.full_name FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > NOW() LIMIT 1',
                [$token]
            );
            if (!empty($users)) {
                $u = $users[0];
                $u['userType'] = $u['user_type'] ?? 'customer';
                $req->user = $u;
                return;
            }
        } catch (Throwable $e) {
            // Fall through to JWT check if sessions table check fails
        }

        // 2. Fallback to JWT verification
        $secrets = array_filter([
            env('JWT_SECRET', ''),
            env('JWT_SECRET_WEBSITE', ''),
            env('JWT_SECRET_DASHBOARD', ''),
            'your-secret-key',
        ]);
        foreach ($secrets as $secret) {
            try {
                $req->user = JwtHelper::decode($token, $secret);
                return;
            } catch (Throwable $e) {
                continue;
            }
        }

        Response::error('Invalid or expired token', 401);
    }

    public static function optionalAuth(Request $req): void
    {
        $token = self::extractToken($req, 'token');
        if (!$token) {
            $req->user = null;
            return;
        }

        try {
            $users = executeQuery(
                'SELECT u.id as userId, u.email, u.user_type, u.full_name FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > NOW() LIMIT 1',
                [$token]
            );
            if (!empty($users)) {
                $req->user = $users[0];
                return;
            }
        } catch (Throwable $e) {}

        $secrets = array_filter([
            env('JWT_SECRET', ''),
            env('JWT_SECRET_WEBSITE', ''),
            env('JWT_SECRET_DASHBOARD', ''),
            'your-secret-key',
        ]);
        foreach ($secrets as $secret) {
            try {
                $req->user = JwtHelper::decode($token, $secret);
                return;
            } catch (Throwable $e) {
                continue;
            }
        }
        $req->user = null;
    }

    public static function authenticateDash(Request $req): void
    {
        $token = self::extractToken($req, 'vendor_jwt');
        if (!$token) {
            Response::error('Access denied. No token provided.', 401);
        }

        try {
            $secret = env('JWT_SECRET_DASHBOARD', env('JWT_SECRET', 'CHANDRA_DASHBOARD_SECRET_KEY_2024'));
            $req->user = JwtHelper::decode($token, $secret);
        } catch (Throwable $e) {
            Response::error('Invalid token.', 401);
        }
    }

    public static function isCustomer(Request $req): void
    {
        $type = $req->user['userType'] ?? $req->user['user_type'] ?? $req->user['role'] ?? '';
        if ($type !== 'customer') {
            Response::error('Access denied. Customer account required.', 403);
        }
    }

    public static function isVendor(Request $req): void
    {
        $type = $req->user['userType'] ?? $req->user['user_type'] ?? $req->user['role'] ?? '';
        if ($type !== 'vendor') {
            Response::error('Access denied. Vendor account required.', 403);
        }
    }
}
