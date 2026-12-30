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
    // Total de posts do usuário
    $stmtPosts = $pdo->prepare("SELECT COUNT(*) AS total FROM posts WHERE user_id = :user_id");
    $stmtPosts->bindParam(":user_id", $userId);
    $stmtPosts->execute();
    $postsCount = $stmtPosts->fetch()['total'];

    // Quantas pessoas seguem esse usuário
    $stmtFollowers = $pdo->prepare("SELECT COUNT(*) AS total FROM follows WHERE following_id = :user_id");
    $stmtFollowers->bindParam(":user_id", $userId);
    $stmtFollowers->execute();
    $followersCount = $stmtFollowers->fetch()['total'];

    // Quantas pessoas esse usuário segue
    $stmtFollowing = $pdo->prepare("SELECT COUNT(*) AS total FROM follows WHERE follower_id = :user_id");
    $stmtFollowing->bindParam(":user_id", $userId);
    $stmtFollowing->execute();
    $followingCount = $stmtFollowing->fetch()['total'];

    echo json_encode([
        "status" => "success",
        "stats" => [
            "posts" => (int) $postsCount,
            "followers" => (int) $followersCount,
            "following" => (int) $followingCount
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>