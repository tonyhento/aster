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
$commentId = $data->comment_id ?? null;

if (empty($userId) || empty($commentId)) {
    echo json_encode(["status" => "error", "message" => "user_id e comment_id são obrigatórios."]);
    exit;
}

try {
    // Busca o comentário e o dono do post ao qual ele pertence
    $stmt = $pdo->prepare("
        SELECT c.id, c.user_id AS comment_owner_id, c.post_id, p.user_id AS post_owner_id
        FROM comments c
        JOIN posts p ON p.id = c.post_id
        WHERE c.id = :comment_id
    ");
    $stmt->bindParam(":comment_id", $commentId);
    $stmt->execute();
    $comment = $stmt->fetch();

    if (!$comment) {
        echo json_encode(["status" => "error", "message" => "Comentário não encontrado."]);
        exit;
    }

    $isCommentOwner = (int) $comment['comment_owner_id'] === (int) $userId;
    $isPostOwner = (int) $comment['post_owner_id'] === (int) $userId;

    if (!$isCommentOwner && !$isPostOwner) {
        echo json_encode(["status" => "error", "message" => "Você não tem permissão para excluir este comentário."]);
        exit;
    }

    $deleteStmt = $pdo->prepare("DELETE FROM comments WHERE id = :comment_id");
    $deleteStmt->bindParam(":comment_id", $commentId);
    $deleteStmt->execute();

    echo json_encode([
        "status" => "success",
        "message" => "Comentário excluído com sucesso.",
        "post_id" => (int) $comment['post_id'],
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
