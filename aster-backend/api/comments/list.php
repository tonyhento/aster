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

if (empty($postId)) {
    echo json_encode(["status" => "error", "message" => "post_id é obrigatório."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        SELECT c.id, c.user_id, c.post_id, c.comment_text, c.created_at,
               u.username, u.name, u.avatar_url
        FROM comments c
        JOIN users u ON u.id = c.user_id
        WHERE c.post_id = :post_id
        ORDER BY c.created_at ASC
    ");
    $stmt->bindParam(":post_id", $postId);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $comments = array_map(function ($row) {
        return [
            "id" => (int) $row['id'],
            "user_id" => (int) $row['user_id'],
            "post_id" => (int) $row['post_id'],
            "comment_text" => $row['comment_text'],
            "created_at" => $row['created_at'],
            "username" => $row['username'],
            "name" => $row['name'],
            "avatar_url" => $row['avatar_url'],
        ];
    }, $rows);

    echo json_encode(["status" => "success", "comments" => $comments]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
