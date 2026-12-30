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

$collectionId = $_GET['collection_id'] ?? null;
$userId = $_GET['user_id'] ?? null;

if (empty($collectionId) || empty($userId)) {
    echo json_encode(["status" => "error", "message" => "collection_id e user_id são obrigatórios."]);
    exit;
}

try {
    // Coleções são privadas — só o dono pode ver o conteúdo
    $ownerStmt = $pdo->prepare("SELECT id FROM collections WHERE id = :collection_id AND user_id = :user_id");
    $ownerStmt->bindParam(":collection_id", $collectionId);
    $ownerStmt->bindParam(":user_id", $userId);
    $ownerStmt->execute();
    if (!$ownerStmt->fetch()) {
        echo json_encode(["status" => "error", "message" => "Coleção não encontrada ou você não tem permissão para vê-la."]);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT
            p.id, p.user_id, p.photo_url, p.description, p.created_at,
            u.username, u.name, u.avatar_url,
            (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
            (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
            EXISTS(SELECT 1 FROM likes ml WHERE ml.post_id = p.id AND ml.user_id = :viewer_id) AS liked_by_me,
            EXISTS(
                SELECT 1 FROM saved_posts sp2
                JOIN collections c2 ON c2.id = sp2.collection_id
                WHERE sp2.post_id = p.id AND c2.user_id = :viewer_id2
            ) AS saved_by_me
        FROM saved_posts sp
        JOIN posts p ON p.id = sp.post_id
        JOIN users u ON u.id = p.user_id
        WHERE sp.collection_id = :collection_id
        ORDER BY sp.created_at DESC
    ");
    $stmt->bindParam(":collection_id", $collectionId);
    $stmt->bindValue(":viewer_id", $userId);
    $stmt->bindValue(":viewer_id2", $userId);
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

    echo json_encode(["status" => "success", "posts" => $posts]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
