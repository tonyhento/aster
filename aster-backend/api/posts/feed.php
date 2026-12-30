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

// Paginação simples (usada para "carregar mais" no futuro)
$limit = isset($_GET['limit']) ? (int) $_GET['limit'] : 20;
$offset = isset($_GET['offset']) ? (int) $_GET['offset'] : 0;
$limit = max(1, min($limit, 50));
$offset = max(0, $offset);

// scope: "explore" (quem você NÃO segue e não é você), "foryou" (só quem você segue), "following" (só quem você segue)
$scope = $_GET['scope'] ?? 'explore';
$viewerId = $_GET['viewer_id'] ?? null;

if (in_array($scope, ['foryou', 'following']) && empty($viewerId)) {
    echo json_encode(["status" => "error", "message" => "viewer_id é obrigatório para este scope."]);
    exit;
}

$scopeCondition = '1=1';
if ($scope === 'foryou' || $scope === 'following') {
    $scopeCondition = "p.user_id IN (SELECT following_id FROM follows WHERE follower_id = :viewer_id)";
} elseif ($scope === 'explore' && !empty($viewerId)) {
    $scopeCondition = "p.user_id != :viewer_id AND p.user_id NOT IN (SELECT following_id FROM follows WHERE follower_id = :viewer_id2)";
}

try {
    $query = "
        SELECT
            p.id, p.user_id, p.photo_url, p.description, p.created_at,
            u.username, u.name, u.avatar_url,
            (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
            EXISTS(SELECT 1 FROM likes ml WHERE ml.post_id = p.id AND ml.user_id = :liked_viewer_id) AS liked_by_me,
            EXISTS(
                SELECT 1 FROM saved_posts sp
                JOIN collections col ON col.id = sp.collection_id
                WHERE sp.post_id = p.id AND col.user_id = :saved_viewer_id
            ) AS saved_by_me
        FROM posts p
        JOIN users u ON u.id = p.user_id
        WHERE u.is_active = true AND $scopeCondition
        ORDER BY p.created_at DESC
        LIMIT :limit OFFSET :offset
    ";
    $stmt = $pdo->prepare($query);
    $stmt->bindParam(":limit", $limit, PDO::PARAM_INT);
    $stmt->bindParam(":offset", $offset, PDO::PARAM_INT);
    $stmt->bindValue(":liked_viewer_id", $viewerId ?: -1);
    $stmt->bindValue(":saved_viewer_id", $viewerId ?: -1);
    if ($scope === 'foryou' || $scope === 'following') {
        $stmt->bindParam(":viewer_id", $viewerId);
    } elseif ($scope === 'explore' && !empty($viewerId)) {
        $stmt->bindParam(":viewer_id", $viewerId);
        $stmt->bindParam(":viewer_id2", $viewerId);
    }
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $posts = array_map(function ($row) {
        return [
            "id" => (int) $row['id'],
            "user_id" => (int) $row['user_id'],
            "photo_url" => $row['photo_url'],
            "description" => $row['description'],
            "created_at" => $row['created_at'],
            "username" => $row['username'],
            "name" => $row['name'],
            "avatar_url" => $row['avatar_url'],
            "likes_count" => (int) $row['likes_count'],
            "comments_count" => (int) $row['comments_count'],
            "liked_by_me" => $row['liked_by_me'] === 't' || $row['liked_by_me'] === true,
            "saved_by_me" => $row['saved_by_me'] === 't' || $row['saved_by_me'] === true,
        ];
    }, $rows);

    echo json_encode([
        "status" => "success",
        "posts" => $posts
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
