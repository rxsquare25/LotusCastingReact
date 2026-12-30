<?php

class DashboardController
{
    public function login(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $password = (string)($req->body['password'] ?? '');
        $rows = executeQuery('SELECT * FROM users WHERE email = ? AND is_deleted = 0 LIMIT 1', [$email]);
        if (empty($rows) || !password_verify($password, $rows[0]['password'] ?? '')) {
            Response::error('Invalid credentials', 401);
        }
        $user = $rows[0];
        $token = JwtHelper::encode([
            'id' => $user['id'],
            'email' => $user['email'],
            'role' => $user['role'] ?? 'admin',
            'vendor_id' => $user['vendor_id'] ?? $user['id'],
        ], env('JWT_SECRET', 'your-secret-key'));
        unset($user['password']);
        Response::json(['success' => true, 'token' => $token, 'user' => $user]);
    }

    public function verifyToken(Request $req): void
    {
        Response::json(['success' => true, 'user' => $req->user]);
    }

    public function getAttributes(Request $req): void
    {
        $rows = executeQuery('SELECT * FROM attributes WHERE is_deleted = 0 ORDER BY id ASC');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getGstSettings(Request $req): void
    {
        $rows = executeQuery('SELECT * FROM gst_settings WHERE is_deleted = 0 ORDER BY id DESC LIMIT 1');
        Response::json(['success' => true, 'data' => $rows[0] ?? ['gst_percentage' => 3]]);
    }

    public function updateGstSettings(Request $req): void
    {
        $gst = $req->body['gst_percentage'] ?? 3;
        executeQuery('UPDATE gst_settings SET gst_percentage = ? WHERE is_deleted = 0', [$gst]);
        Response::json(['success' => true, 'message' => 'GST settings updated']);
    }

    public function getProductVariants(Request $req): void
    {
        $productId = $req->params['product_id'] ?? 0;
        $rows = executeQuery('SELECT * FROM product_variants WHERE product_id = ? AND is_deleted = 0', [$productId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getProductsByCategory(Request $req): void
    {
        $categoryIds = $req->body['category_ids'] ?? [];
        if (!is_array($categoryIds) || empty($categoryIds)) {
            Response::error('category_ids array is required', 400);
        }
        $placeholders = implode(',', array_fill(0, count($categoryIds), '?'));
        $sql = "SELECT p.*, u.full_name AS vendor_name, u.email AS vendor_email
                FROM products p
                LEFT JOIN users u ON p.vendor_id = u.id
                WHERE p.category_id IN ($placeholders) AND p.is_deleted = 0";
        $rows = executeQuery($sql, $categoryIds);
        Response::json(['success' => true, 'data' => $rows]);
    }
}
