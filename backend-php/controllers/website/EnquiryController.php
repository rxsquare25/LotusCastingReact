<?php

class EnquiryController
{
    public function submitEnquiry(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $subject = $req->body['subject'] ?? 'Product Enquiry';
        $message = $req->body['message'] ?? '';
        $res = executeQuery(
            'INSERT INTO enquiries (user_id, subject, message, status, created_at) VALUES (?, ?, ?, "pending", NOW())',
            [$userId, $subject, $message]
        );
        Response::json(['success' => true, 'enquiry_id' => $res['insertId']], 201);
    }

    public function getUserEnquiries(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM enquiries WHERE user_id = ? AND is_deleted = 0 ORDER BY id DESC', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getEnquiryDetails(Request $req): void
    {
        $id = $req->params['enquiry_id'] ?? 0;
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM enquiries WHERE id = ? AND user_id = ? AND is_deleted = 0 LIMIT 1', [$id, $userId]);
        if (empty($rows)) {
            Response::error('Enquiry not found', 404);
        }
        Response::json(['success' => true, 'data' => $rows[0]]);
    }
}
