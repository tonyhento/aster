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

$postId = $_GET['post_id'] ?? null;
$userId = $_GET['user_id'] ?? null;

if (empty($postId) || empty($userId)) {
    echo json_encode(["status" => "error", "message" => "post_id e user_id são obrigatórios."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT
            c.id, c.name,
            EXISTS(
                SELECT 1 FROM saved_posts sp
                WHERE sp.collection_id = c.id AND sp.post_id = :post_id
            ) AS contains_post
        FROM collections c
        WHERE c.user_id = :user_id
        ORDER BY c.created_at ASC
    ");
    $stmt->bindParam(":post_id", $postId);
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $collections = array_map(function ($row) {
        return [
            "id" => (int) $row['id'],
            "name" => $row['name'],
            "contains_post" => $row['contains_post'] === 't' || $row['contains_post'] === true,
        ];
    }, $rows);

    echo json_encode(["status" => "success", "collections" => $collections]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
