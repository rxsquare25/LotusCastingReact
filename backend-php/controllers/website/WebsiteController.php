<?php

class WebsiteController
{
    private function getWebsiteFromRequest(): string
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
        if (str_contains($origin, 'lotuscasting.com') || str_contains($origin, 'localhost:3001')) {
            return 'lotuscasting';
        }
        return 'lotusjewel';
    }

    public function getProfile(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT id, full_name, email, phone, user_type, role, created_at FROM users WHERE id = ? LIMIT 1', [$userId]);
        if (empty($rows)) {
            Response::error('User not found', 404);
        }
        Response::json(['success' => true, 'data' => $rows[0]]);
    }

    public function updateProfile(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $fullName = $req->body['full_name'] ?? null;
        $phone = $req->body['phone'] ?? null;
        executeQuery('UPDATE users SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone) WHERE id = ?', [$fullName, $phone, $userId]);
        Response::json(['success' => true, 'message' => 'Profile updated successfully']);
    }

    public function getUserAddresses(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM user_addresses WHERE user_id = ? AND is_deleted = 0 ORDER BY id DESC', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getGstSettings(Request $req): void
    {
        $rows = executeQuery('SELECT * FROM gst_settings WHERE is_deleted = 0 ORDER BY id DESC LIMIT 1');
        Response::json(['success' => true, 'data' => $rows[0] ?? ['gst_percentage' => 3]]);
    }

    public function getCategories(Request $req): void
    {
        $categories = executeQuery('SELECT * FROM category WHERE is_deleted = 0 ORDER BY id ASC');
        $result = [];

        foreach ($categories as $cat) {
            $styles = executeQuery('SELECT * FROM by_style WHERE category_id = ? AND is_deleted = 0', [$cat['id']]);
            $metals = executeQuery('SELECT * FROM by_metal_and_stone WHERE category_id = ? AND is_deleted = 0', [$cat['id']]);

            $images = [];
            if (!empty($cat['image_url'])) {
                $decoded = is_string($cat['image_url']) ? json_decode($cat['image_url'], true) : $cat['image_url'];
                $images = is_array($decoded) ? $decoded : [$cat['image_url']];
            }
            if (count($images) === 1) {
                $images[] = $images[0];
            }
            if (empty($images)) {
                $images = ['/CategoryCollection/10.jpg', '/CategoryCollection/6.jpg'];
            }

            $result[] = [
                'id' => $cat['id'],
                'title' => $cat['name'],
                'name' => $cat['name'],
                'slug' => $cat['slug'],
                'subSections' => [
                    'By Style' => array_map(fn($s) => $s['name'], $styles),
                    'By Metal & Stone' => array_map(fn($m) => $m['name'], $metals),
                ],
                'images' => $images,
            ];
        }

        Response::json(['success' => true, 'data' => $result]);
    }

    public function getCategoriesWithGenders(Request $req): void
    {
        $categories = executeQuery('SELECT id, name, slug FROM category WHERE is_deleted = 0 ORDER BY id ASC');
        Response::json(['success' => true, 'data' => $categories]);
    }

    public function getCategoryImages(Request $req): void
    {
        $rows = executeQuery('SELECT id, name, slug, image_url, image FROM category WHERE is_deleted = 0 ORDER BY id ASC');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getAllProductCounts(Request $req): void
    {
        $rows = executeQuery('SELECT category_id, COUNT(*) AS count FROM products WHERE is_deleted = 0 AND hide_both = 0 AND status = "approved" GROUP BY category_id');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getCollectionsDropdownData(Request $req): void
    {
        $categories = executeQuery('SELECT id, name, slug, image, image_url FROM category WHERE is_deleted = 0 ORDER BY id ASC');
        foreach ($categories as &$cat) {
            $cat['styles'] = executeQuery('SELECT id, name FROM by_style WHERE category_id = ? AND is_deleted = 0', [$cat['id']]);
            $cat['metals'] = executeQuery('SELECT id, name FROM by_metal_and_stone WHERE category_id = ? AND is_deleted = 0', [$cat['id']]);
        }
        Response::json(['success' => true, 'data' => $categories]);
    }

    public function getMoreJewelleryData(Request $req): void
    {
        $rows = executeQuery('SELECT id, name, slug, image, image_url FROM category WHERE is_deleted = 0 ORDER BY id ASC');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getFeatureOptions(Request $req): void
    {
        $rows = executeQuery('SELECT id, title FROM feature_options WHERE is_deleted = 0 ORDER BY created_at ASC');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getProductsByCategory(Request $req): void
    {
        $category = $req->params['category'] ?? $req->body['category'] ?? $req->query['category'] ?? 'all';
        $categoryIds = $req->body['category_ids'] ?? null;
        $website = $this->getWebsiteFromRequest();
        $hideCol = $website === 'lotuscasting' ? 'p.hide_lotuscasting = 0' : 'p.hide_lotusjewel = 0';

        $sql = "SELECT p.*, c.name AS category_name, c.slug AS category_slug, COALESCE(u.full_name, u.email) AS vendor_name
                FROM products p
                LEFT JOIN category c ON p.category_id = c.id
                LEFT JOIN users u ON p.vendor_id = u.id
                WHERE p.is_deleted = 0 AND p.hide_both = 0 AND p.status = 'approved' AND $hideCol";
        $params = [];

        if (is_array($categoryIds) && !empty($categoryIds)) {
            $placeholders = implode(',', array_fill(0, count($categoryIds), '?'));
            $sql .= " AND p.category_id IN ($placeholders)";
            $params = $categoryIds;
        } elseif ($category !== '' && $category !== 'all') {
            $slug = strtolower(str_replace(' ', '-', $category));
            $catRows = executeQuery(
                'SELECT id FROM category WHERE (slug = ? OR slug = ? OR LOWER(REPLACE(name, " ", "-")) = ?) AND is_deleted = 0 LIMIT 1',
                [$slug, $slug . '-', $slug]
            );
            if (!empty($catRows)) {
                $sql .= ' AND p.category_id = ?';
                $params[] = $catRows[0]['id'];
            }
        }

        $sql .= ' ORDER BY p.id DESC LIMIT 120';
        $rows = executeQuery($sql, $params);

        foreach ($rows as &$row) {
            if (isset($row['product_details']) && is_string($row['product_details'])) {
                $decoded = json_decode($row['product_details'], true);
                if (is_array($decoded)) {
                    $row['product_details'] = $decoded;
                }
            }
        }

        Response::json(['success' => true, 'data' => $rows]);
    }

    public function searchProductsAndCategories(Request $req): void
    {
        $raw = trim((string)($req->body['query'] ?? $req->body['q'] ?? ''));
        $q = '%' . $raw . '%';
        $products = executeQuery('SELECT p.*, c.name AS category, c.slug AS category_slug FROM products p LEFT JOIN category c ON p.category_id = c.id WHERE p.is_deleted = 0 AND p.hide_both = 0 AND (p.name LIKE ? OR p.sku LIKE ?) LIMIT 30', [$q, $q]);
        $categories = executeQuery('SELECT * FROM category WHERE is_deleted = 0 AND name LIKE ? LIMIT 20', [$q]);
        Response::json([
            'success' => true,
            'data' => [
                'query' => $raw,
                'original_query' => $raw,
                'products' => $products,
                'categories' => $categories,
                'metadata' => ['search_type' => 'exact'],
            ],
        ]);
    }

    public function searchProducts(Request $req): void
    {
        $q = '%' . trim((string)($req->body['query'] ?? $req->body['search'] ?? '')) . '%';
        $products = executeQuery('SELECT p.*, c.slug AS category_slug FROM products p LEFT JOIN category c ON p.category_id = c.id WHERE p.is_deleted = 0 AND p.hide_both = 0 AND (p.name LIKE ? OR p.sku LIKE ?) LIMIT 50', [$q, $q]);
        Response::json(['success' => true, 'data' => $products]);
    }

    public function getProductVariants(Request $req): void
    {
        $id = $req->params['id'] ?? 0;
        $variants = executeQuery('SELECT * FROM product_variants WHERE product_id = ? AND is_deleted = 0', [$id]);
        Response::json(['success' => true, 'data' => $variants]);
    }

    public function getProductBySlug(Request $req): void
    {
        $id = $req->params['id'] ?? '';
        $rows = executeQuery('SELECT p.*, c.name AS category_name, c.slug AS category_slug FROM products p LEFT JOIN category c ON p.category_id = c.id WHERE (p.slug = ? OR p.id = ?) AND p.is_deleted = 0 LIMIT 1', [$id, $id]);
        if (empty($rows)) {
            Response::error('Product not found', 404);
        }
        $product = $rows[0];
        if (isset($product['product_details']) && is_string($product['product_details'])) {
            $decoded = json_decode($product['product_details'], true);
            if (is_array($decoded)) {
                $product['product_details'] = $decoded;
            }
        }
        Response::json(['success' => true, 'data' => $product]);
    }

    public function getVariantPrice(Request $req): void
    {
        $variantId = $req->body['variant_id'] ?? null;
        if (!$variantId) {
            Response::error('variant_id is required', 400);
        }
        $rows = executeQuery('SELECT * FROM product_variant_pricing WHERE variant_id = ? AND is_deleted = 0', [$variantId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getVariantFiles(Request $req): void
    {
        $variantId = $req->body['variant_id'] ?? null;
        if (!$variantId) {
            Response::error('variant_id is required', 400);
        }
        $rows = executeQuery('SELECT * FROM product_variant_files WHERE variant_id = ? AND is_deleted = 0', [$variantId]);
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function getAllMetalDiamondOptions(Request $req): void
    {
        $rows = executeQuery('SELECT * FROM attributes WHERE is_deleted = 0 ORDER BY id ASC');
        Response::json(['success' => true, 'data' => $rows]);
    }

    public function createDirectOrder(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $productId = $req->body['product_id'] ?? null;
        $amount = $req->body['amount'] ?? 0;
        $res = executeQuery(
            'INSERT INTO orders (user_id, total_amount, status, order_type, created_at) VALUES (?, ?, "pending", "direct", NOW())',
            [$userId, $amount]
        );
        Response::json(['success' => true, 'order_id' => $res['insertId'], 'product_id' => $productId], 201);
    }

    public function submitDirectEnquiry(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $productId = $req->body['product_id'] ?? null;
        $message = $req->body['message'] ?? '';
        $res = executeQuery(
            'INSERT INTO enquiries (user_id, product_id, message, status, created_at) VALUES (?, ?, ?, "pending", NOW())',
            [$userId, $productId, $message]
        );
        Response::json(['success' => true, 'enquiry_id' => $res['insertId']], 201);
    }

    public function getDirectOrders(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT * FROM orders WHERE user_id = ? AND is_deleted = 0 ORDER BY id DESC', [$userId]);
        Response::json(['success' => true, 'data' => $rows]);
    }
}
