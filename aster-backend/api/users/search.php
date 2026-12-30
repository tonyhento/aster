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

$query = trim($_GET['q'] ?? '');
$viewerId = $_GET['viewer_id'] ?? null;

if ($query === '') {
    echo json_encode(["status" => "success", "users" => []]);
    exit;
}

try {
    $sql = "
        SELECT
            u.id, u.username, u.name, u.avatar_url,
            EXISTS(
                SELECT 1 FROM follows f
                WHERE f.follower_id = :viewer_id AND f.following_id = u.id
            ) AS is_following
        FROM users u
        WHERE u.is_active = true
          AND (u.username ILIKE :pattern OR u.name ILIKE :pattern)
          AND u.id != COALESCE(:viewer_id2, -1)
        ORDER BY u.username ASC
        LIMIT 10
    ";
    $stmt = $pdo->prepare($sql);
    $pattern = '%' . $query . '%';
    $stmt->bindParam(":pattern", $pattern);
    $stmt->bindParam(":viewer_id", $viewerId);
    $stmt->bindParam(":viewer_id2", $viewerId);
    $stmt->execute();
    $rows = $stmt->fetchAll();

    $users = array_map(function ($row) {
        return [
            "id" => (int) $row['id'],
            "username" => $row['username'],
            "name" => $row['name'],
            "avatar_url" => $row['avatar_url'],
            "is_following" => $row['is_following'] === 't' || $row['is_following'] === true,
        ];
    }, $rows);

    echo json_encode(["status" => "success", "users" => $users]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
