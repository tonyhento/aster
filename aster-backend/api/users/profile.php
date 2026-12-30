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

$username = $_GET['username'] ?? null;
$viewerId = $_GET['viewer_id'] ?? null;

if (empty($username)) {
    echo json_encode(["status" => "error", "message" => "username é obrigatório."]);
    exit;
}

try {
    $stmt = $pdo->prepare("SELECT id, username, name, bio, avatar_url FROM users WHERE username = :username AND is_active = true");
    $stmt->bindParam(":username", $username);
    $stmt->execute();
    $profileUser = $stmt->fetch();

    if (!$profileUser) {
        echo json_encode(["status" => "error", "message" => "Usuário não encontrado."]);
        exit;
    }

    $userId = $profileUser['id'];

    $stmtPosts = $pdo->prepare("SELECT COUNT(*) AS total FROM posts WHERE user_id = :user_id");
    $stmtPosts->bindParam(":user_id", $userId);
    $stmtPosts->execute();
    $postsCount = $stmtPosts->fetch()['total'];

    $stmtFollowers = $pdo->prepare("SELECT COUNT(*) AS total FROM follows WHERE following_id = :user_id");
    $stmtFollowers->bindParam(":user_id", $userId);
    $stmtFollowers->execute();
    $followersCount = $stmtFollowers->fetch()['total'];

    $stmtFollowing = $pdo->prepare("SELECT COUNT(*) AS total FROM follows WHERE follower_id = :user_id");
    $stmtFollowing->bindParam(":user_id", $userId);
    $stmtFollowing->execute();
    $followingCount = $stmtFollowing->fetch()['total'];

    $isFollowing = false;
    if (!empty($viewerId)) {
        $stmtFollow = $pdo->prepare("SELECT 1 FROM follows WHERE follower_id = :viewer_id AND following_id = :user_id");
        $stmtFollow->bindParam(":viewer_id", $viewerId);
        $stmtFollow->bindParam(":user_id", $userId);
        $stmtFollow->execute();
        $isFollowing = (bool) $stmtFollow->fetch();
    }

    echo json_encode([
        "status" => "success",
        "user" => [
            "id" => (int) $userId,
            "username" => $profileUser['username'],
            "name" => $profileUser['name'],
            "bio" => $profileUser['bio'],
            "avatar_url" => $profileUser['avatar_url'],
        ],
        "stats" => [
            "posts" => (int) $postsCount,
            "followers" => (int) $followersCount,
            "following" => (int) $followingCount,
        ],
        "is_following" => $isFollowing,
        "is_own" => !empty($viewerId) && (int) $viewerId === (int) $userId,
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
