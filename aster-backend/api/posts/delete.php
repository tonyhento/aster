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

if (empty($userId) || empty($postId)) {
    echo json_encode(["status" => "error", "message" => "user_id e post_id são obrigatórios."]);
    exit;
}

try {
    // Confirma que o post existe e pertence ao usuário antes de apagar
    $stmt = $pdo->prepare("SELECT photo_url FROM posts WHERE id = :post_id AND user_id = :user_id");
    $stmt->bindParam(":post_id", $postId);
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();
    $post = $stmt->fetch();

    if (!$post) {
        echo json_encode(["status" => "error", "message" => "Post não encontrado ou você não tem permissão para excluí-lo."]);
        exit;
    }

    $deleteStmt = $pdo->prepare("DELETE FROM posts WHERE id = :post_id AND user_id = :user_id");
    $deleteStmt->bindParam(":post_id", $postId);
    $deleteStmt->bindParam(":user_id", $userId);
    $deleteStmt->execute();

    // Remove o arquivo físico da imagem (se ainda existir)
    $uploadDir = __DIR__ . '/../../uploads/posts/';
    $fileName = basename(parse_url($post['photo_url'], PHP_URL_PATH));
    $filePath = $uploadDir . $fileName;
    if (is_file($filePath)) {
        unlink($filePath);
    }

    echo json_encode(["status" => "success", "message" => "Post excluído com sucesso."]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro ao excluir: " . $e->getMessage()]);
}
?>
