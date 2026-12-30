<?php
// Headers obrigatórios para evitar erros de CORS no React
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: GET");
header("Content-Type: application/json; charset=UTF-8");

// Inclui a conexão com o banco
require_once '../../config/db_connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    echo json_encode(["status" => "error", "message" => "Método não permitido."]);
    exit;
}

$userId = $_GET['user_id'] ?? null;

if (empty($userId)) {
    echo json_encode(["status" => "error", "message" => "user_id é obrigatório."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT
            c.id, c.name, c.created_at,
            (SELECT COUNT(*) FROM saved_posts sp WHERE sp.collection_id = c.id) AS posts_count,
            (
                SELECT p.photo_url FROM saved_posts sp
                JOIN posts p ON p.id = sp.post_id
                WHERE sp.collection_id = c.id
                ORDER BY sp.created_at DESC
                LIMIT 1
            ) AS cover_photo_url
        FROM collections c
        WHERE c.user_id = :user_id
        ORDER BY c.created_at ASC
    ");
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $collections = array_map(function ($row) {
        return [
            "id" => (int) $row['id'],
            "name" => $row['name'],
            "created_at" => $row['created_at'],
            "posts_count" => (int) $row['posts_count'],
            "cover_photo_url" => $row['cover_photo_url'],
        ];
    }, $rows);

    echo json_encode(["status" => "success", "collections" => $collections]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
