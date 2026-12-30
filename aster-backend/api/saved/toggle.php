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
$collectionId = $data->collection_id ?? null;

if (empty($userId) || empty($postId) || empty($collectionId)) {
    echo json_encode(["status" => "error", "message" => "user_id, post_id e collection_id são obrigatórios."]);
    exit;
}

try {
    // A coleção precisa pertencer a quem está salvando
    $ownerStmt = $pdo->prepare("SELECT id FROM collections WHERE id = :collection_id AND user_id = :user_id");
    $ownerStmt->bindParam(":collection_id", $collectionId);
    $ownerStmt->bindParam(":user_id", $userId);
    $ownerStmt->execute();
    if (!$ownerStmt->fetch()) {
        echo json_encode(["status" => "error", "message" => "Coleção não encontrada ou você não tem permissão sobre ela."]);
        exit;
    }

    $checkStmt = $pdo->prepare("SELECT 1 FROM saved_posts WHERE collection_id = :collection_id AND post_id = :post_id");
    $checkStmt->bindParam(":collection_id", $collectionId);
    $checkStmt->bindParam(":post_id", $postId);
    $checkStmt->execute();
    $alreadySaved = (bool) $checkStmt->fetch();

    if ($alreadySaved) {
        $stmt = $pdo->prepare("DELETE FROM saved_posts WHERE collection_id = :collection_id AND post_id = :post_id");
        $stmt->bindParam(":collection_id", $collectionId);
        $stmt->bindParam(":post_id", $postId);
        $stmt->execute();
        $nowSaved = false;
    } else {
        $stmt = $pdo->prepare("INSERT INTO saved_posts (collection_id, post_id) VALUES (:collection_id, :post_id)");
        $stmt->bindParam(":collection_id", $collectionId);
        $stmt->bindParam(":post_id", $postId);
        $stmt->execute();
        $nowSaved = true;
    }

    // saved_by_me global (post está em QUALQUER coleção do usuário)
    $anyStmt = $pdo->prepare("
        SELECT EXISTS(
            SELECT 1 FROM saved_posts sp
            JOIN collections c ON c.id = sp.collection_id
            WHERE c.user_id = :user_id AND sp.post_id = :post_id
        ) AS saved_anywhere
    ");
    $anyStmt->bindParam(":user_id", $userId);
    $anyStmt->bindParam(":post_id", $postId);
    $anyStmt->execute();
    $savedAnywhere = $anyStmt->fetch()['saved_anywhere'];

    echo json_encode([
        "status" => "success",
        "saved_in_collection" => $nowSaved,
        "saved_by_me" => $savedAnywhere === 't' || $savedAnywhere === true,
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
