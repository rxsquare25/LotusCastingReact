<?php

class OrderController
{
    public function createOrder(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $totalAmount = $req->body['total_amount'] ?? 0;
        $paymentId = $req->body['payment_id'] ?? null;
        $res = executeQuery(
            'INSERT INTO orders (user_id, total_amount, payment_id, status, created_at) VALUES (?, ?, ?, "paid", NOW())',
            [$userId, $totalAmount, $paymentId]
        );
        Response::json(['success' => true, 'order_id' => $res['insertId']], 201);
    }

    public function getUserOrders(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM orders WHERE user_id = ? AND is_deleted = 0 ORDER BY id DESC', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getOrderDetails(Request $req): void
    {
        $orderId = $req->params['order_id'] ?? 0;
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM orders WHERE id = ? AND user_id = ? AND is_deleted = 0 LIMIT 1', [$orderId, $userId]);
        if (empty($rows)) {
            Response::error('Order not found', 404);
        }
        Response::json(['success' => true, 'data' => $rows[0]]);
    }

    public function downloadFile(Request $req): void
    {
        $filePricingId = $req->params['filePricingId'] ?? 0;
        $rows = executeQuery('SELECT * FROM product_variant_files WHERE id = ? AND is_deleted = 0 LIMIT 1', [$filePricingId]);
        if (empty($rows)) {
            Response::error('File not found', 404);
        }
        Response::json(['success' => true, 'data' => $rows[0]]);
    }
}
