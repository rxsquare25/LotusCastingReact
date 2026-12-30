<?php

class CartWishlistPaymentController
{
    public function getCart(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM cart WHERE user_id = ? AND is_deleted = 0', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function addToCart(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $productId = $req->body['product_id'] ?? null;
        $variantId = $req->body['variant_id'] ?? null;
        $qty = (int)($req->body['quantity'] ?? 1);
        $res = executeQuery(
            'INSERT INTO cart (user_id, product_id, variant_id, quantity, created_at) VALUES (?, ?, ?, ?, NOW())',
            [$userId, $productId, $variantId, $qty]
        );
        Response::json(['success' => true, 'id' => $res['insertId']], 201);
    }

    public function removeFromCart(Request $req): void
    {
        $id = $req->params['id'] ?? $req->body['id'] ?? 0;
        executeQuery('UPDATE cart SET is_deleted = 1 WHERE id = ?', [$id]);
        Response::json(['success' => true, 'message' => 'Removed from cart']);
    }

    public function getWishlist(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM wishlist WHERE user_id = ? AND is_deleted = 0', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function toggleWishlist(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $productId = $req->body['product_id'] ?? null;
        $existing = executeQuery('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ? AND is_deleted = 0', [$userId, $productId]);
        if (!empty($existing)) {
            executeQuery('UPDATE wishlist SET is_deleted = 1 WHERE id = ?', [$existing[0]['id']]);
            Response::json(['success' => true, 'added' => false]);
        }
        $res = executeQuery('INSERT INTO wishlist (user_id, product_id, created_at) VALUES (?, ?, NOW())', [$userId, $productId]);
        Response::json(['success' => true, 'added' => true, 'id' => $res['insertId']]);
    }

    public function initiatePayment(Request $req): void
    {
        $amount = (float)($req->body['amount'] ?? 0);
        $currency = $req->body['currency'] ?? 'INR';
        Response::json([
            'success' => true,
            'order' => [
                'id' => 'order_' . bin2hex(random_bytes(8)),
                'amount' => (int)round($amount * 100),
                'currency' => $currency,
            ],
        ]);
    }
}
