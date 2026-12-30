<?php
// Headers obrigatórios para evitar erros de CORS no React
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST");
header("Content-Type: application/json; charset=UTF-8");

// Inclui a conexão com o banco
require_once '../../config/db_connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(["status" => "error", "message" => "Método não permitido."]);
    exit;
}

$data = json_decode(file_get_contents("php://input"));

$userId = $data->user_id ?? null;
$postId = $data->post_id ?? null;
$commentText = trim($data->comment_text ?? '');

if (empty($userId) || empty($postId) || $commentText === '') {
    echo json_encode(["status" => "error", "message" => "user_id, post_id e comment_text são obrigatórios."]);
    exit;
}

if (mb_strlen($commentText) > 1000) {
    echo json_encode(["status" => "error", "message" => "O comentário deve ter no máximo 1000 caracteres."]);
    exit;
}

try {
    // Grava o horário em UTC explicitamente (mesmo motivo do posts/create.php:
    // o servidor Postgres usa um timezone local, não UTC).
    $createdAtUtc = gmdate('Y-m-d H:i:s');

    $stmt = $pdo->prepare("
        INSERT INTO comments (user_id, post_id, comment_text, created_at)
        VALUES (:user_id, :post_id, :comment_text, :created_at)
        RETURNING id, user_id, post_id, comment_text, created_at
    ");
    $stmt->bindParam(":user_id", $userId);
    $stmt->bindParam(":post_id", $postId);
    $stmt->bindParam(":comment_text", $commentText);
    $stmt->bindParam(":created_at", $createdAtUtc);
    $stmt->execute();
    $comment = $stmt->fetch();

    $stmtUser = $pdo->prepare("SELECT username, name, avatar_url FROM users WHERE id = :user_id");
    $stmtUser->bindParam(":user_id", $userId);
    $stmtUser->execute();
    $author = $stmtUser->fetch();

    echo json_encode([
        "status" => "success",
        "comment" => [
            "id" => (int) $comment['id'],
            "user_id" => (int) $comment['user_id'],
            "post_id" => (int) $comment['post_id'],
            "comment_text" => $comment['comment_text'],
            "created_at" => $comment['created_at'],
            "username" => $author['username'] ?? null,
            "name" => $author['name'] ?? null,
            "avatar_url" => $author['avatar_url'] ?? null,
        ],
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
