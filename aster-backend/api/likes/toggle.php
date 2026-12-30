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
    $checkStmt = $pdo->prepare("SELECT 1 FROM likes WHERE user_id = :user_id AND post_id = :post_id");
    $checkStmt->bindParam(":user_id", $userId);
    $checkStmt->bindParam(":post_id", $postId);
    $checkStmt->execute();
    $alreadyLiked = (bool) $checkStmt->fetch();

    if ($alreadyLiked) {
        $stmt = $pdo->prepare("DELETE FROM likes WHERE user_id = :user_id AND post_id = :post_id");
        $stmt->bindParam(":user_id", $userId);
        $stmt->bindParam(":post_id", $postId);
        $stmt->execute();
        $nowLiked = false;
    } else {
        $stmt = $pdo->prepare("INSERT INTO likes (user_id, post_id) VALUES (:user_id, :post_id)");
        $stmt->bindParam(":user_id", $userId);
        $stmt->bindParam(":post_id", $postId);
        $stmt->execute();
        $nowLiked = true;
    }

    $countStmt = $pdo->prepare("SELECT COUNT(*) AS total FROM likes WHERE post_id = :post_id");
    $countStmt->bindParam(":post_id", $postId);
    $countStmt->execute();
    $likesCount = (int) $countStmt->fetch()['total'];

    echo json_encode([
        "status" => "success",
        "liked" => $nowLiked,
        "likes_count" => $likesCount,
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
