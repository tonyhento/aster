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

$followerId = $data->follower_id ?? null;
$followingId = $data->following_id ?? null;

if (empty($followerId) || empty($followingId)) {
    echo json_encode(["status" => "error", "message" => "follower_id e following_id são obrigatórios."]);
    exit;
}

if ((int) $followerId === (int) $followingId) {
    echo json_encode(["status" => "error", "message" => "Você não pode seguir a si mesmo."]);
    exit;
}

try {
    $checkStmt = $pdo->prepare("SELECT 1 FROM follows WHERE follower_id = :follower_id AND following_id = :following_id");
    $checkStmt->bindParam(":follower_id", $followerId);
    $checkStmt->bindParam(":following_id", $followingId);
    $checkStmt->execute();
    $alreadyFollowing = (bool) $checkStmt->fetch();

    if ($alreadyFollowing) {
        $stmt = $pdo->prepare("DELETE FROM follows WHERE follower_id = :follower_id AND following_id = :following_id");
        $stmt->bindParam(":follower_id", $followerId);
        $stmt->bindParam(":following_id", $followingId);
        $stmt->execute();
        $nowFollowing = false;
    } else {
        $stmt = $pdo->prepare("INSERT INTO follows (follower_id, following_id) VALUES (:follower_id, :following_id)");
        $stmt->bindParam(":follower_id", $followerId);
        $stmt->bindParam(":following_id", $followingId);
        $stmt->execute();
        $nowFollowing = true;
    }

    $countStmt = $pdo->prepare("SELECT COUNT(*) AS total FROM follows WHERE following_id = :following_id");
    $countStmt->bindParam(":following_id", $followingId);
    $countStmt->execute();
    $followersCount = (int) $countStmt->fetch()['total'];

    echo json_encode([
        "status" => "success",
        "is_following" => $nowFollowing,
        "followers_count" => $followersCount,
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
