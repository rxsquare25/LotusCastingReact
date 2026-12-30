<?php

require_once __DIR__ . '/env.php';

class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance === null) {
            $host = env('DB_HOST', '127.0.0.1');
            $db = env('DB_NAME', '');
            $user = env('DB_USER', 'root');
            $pass = env('DB_PASSWORD', '');
            $charset = 'utf8mb4';

            $dsn = "mysql:host=$host;dbname=$db;charset=$charset";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ];

            self::$instance = new PDO($dsn, $user, $pass, $options);
            $timezone = env('DB_TIME_ZONE', '+05:30');
            self::$instance->exec("SET time_zone = '$timezone'");
        }

        return self::$instance;
    }
}

function executeQuery(string $query, array $values = []): array
{
    $pdo = Database::getConnection();
    $stmt = $pdo->prepare($query);
    $stmt->execute($values);

    $trimmed = ltrim(strtoupper($query));
    if (str_starts_with($trimmed, 'SELECT') || str_starts_with($trimmed, 'SHOW') || str_starts_with($trimmed, 'DESCRIBE')) {
        return $stmt->fetchAll();
    }

    return [
        'affectedRows' => $stmt->rowCount(),
        'insertId' => $pdo->lastInsertId(),
    ];
}
