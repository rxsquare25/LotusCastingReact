<?php

class DoAllController
{
    private function sanitizeColumns(array $obj): bool
    {
        foreach (array_keys($obj) as $key) {
            if (!preg_match('/^[a-zA-Z0-9_]+$/', (string)$key)) {
                return false;
            }
        }
        return true;
    }

    public function doAll(Request $req): void
    {
        $action = $req->body['action'] ?? null;
        $table = $req->body['table'] ?? null;
        $data = $req->body['data'] ?? null;
        $where = $req->body['where'] ?? null;
        $orderBy = $req->body['order_by'] ?? null;

        if (!$table || !$action || !preg_match('/^[a-zA-Z0-9_]+$/', (string)$table)) {
            Response::error('Table and action are required', 400);
        }

        if ($action !== 'get' && $action !== 'soft_delete' && (!is_array($data) || !$this->sanitizeColumns($data))) {
            Response::error('Invalid or missing data', 400);
        }

        switch ($action) {
            case 'insert':
                $cols = array_map(fn($k) => "`$k`", array_keys($data));
                $placeholders = array_fill(0, count($data), '?');
                $sql = "INSERT INTO `$table` (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $placeholders) . ")";
                $result = executeQuery($sql, array_values($data));
                Response::json([
                    'success' => true,
                    'message' => "Record inserted successfully into $table",
                    'insertId' => $result['insertId'] ?? null,
                    'data' => $result,
                ]);
                break;

            case 'update':
                if (!is_array($where) || !$this->sanitizeColumns($where)) {
                    Response::error('Missing or invalid "where" condition', 400);
                }
                $setParts = array_map(fn($k) => "`$k` = ?", array_keys($data));
                $whereParts = array_map(fn($k) => "`$k` = ?", array_keys($where));
                $sql = "UPDATE `$table` SET " . implode(', ', $setParts) . " WHERE " . implode(' AND ', $whereParts);
                $result = executeQuery($sql, array_merge(array_values($data), array_values($where)));
                Response::json([
                    'success' => true,
                    'message' => "Record updated successfully in $table",
                    'affectedRows' => $result['affectedRows'] ?? 0,
                ]);
                break;

            case 'soft_delete':
                if (!is_array($where) || !$this->sanitizeColumns($where)) {
                    Response::error('Missing or invalid "where" condition', 400);
                }
                if ($table === 'users') {
                    Response::error("Soft delete not supported for $table table", 400);
                }
                $whereParts = array_map(fn($k) => "`$k` = ?", array_keys($where));
                $sql = "UPDATE `$table` SET `is_deleted` = 1 WHERE " . implode(' AND ', $whereParts);
                $result = executeQuery($sql, array_values($where));
                Response::json([
                    'success' => true,
                    'message' => "Record soft deleted successfully from $table",
                    'affectedRows' => $result['affectedRows'] ?? 0,
                ]);
                break;

            case 'get':
                $hasIsDeleted = ($table !== 'users');
                $sql = "SELECT * FROM `$table`";
                $params = [];

                if ($hasIsDeleted) {
                    $sql .= " WHERE `is_deleted` = 0";
                }

                if (is_array($where) && $this->sanitizeColumns($where)) {
                    if (array_key_exists('is_deleted', $where)) {
                        unset($where['is_deleted']);
                    }
                    if (!empty($where)) {
                        $whereParts = array_map(fn($k) => "`$k` = ?", array_keys($where));
                        $sql .= ($hasIsDeleted ? ' AND ' : ' WHERE ') . implode(' AND ', $whereParts);
                        $params = array_values($where);
                    }
                }

                if (is_array($orderBy) && $this->sanitizeColumns($orderBy)) {
                    $orderParts = [];
                    foreach ($orderBy as $col => $dir) {
                        $direction = strtoupper((string)$dir) === 'DESC' ? 'DESC' : 'ASC';
                        $orderParts[] = "`$col` $direction";
                    }
                    if (!empty($orderParts)) {
                        $sql .= ' ORDER BY ' . implode(', ', $orderParts);
                    }
                } elseif (is_string($orderBy) && preg_match('/^[a-zA-Z0-9_.\s,]+$/', $orderBy)) {
                    $sql .= " ORDER BY $orderBy";
                }

                $rows = executeQuery($sql, $params);
                Response::json([
                    'success' => true,
                    'data' => $rows,
                    'count' => count($rows),
                ]);
                break;

            default:
                Response::error('Unknown action. Use: insert, update, get, soft_delete', 400);
        }
    }
}
