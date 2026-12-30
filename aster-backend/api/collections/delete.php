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
$collectionId = $data->collection_id ?? null;

if (empty($userId) || empty($collectionId)) {
    echo json_encode(["status" => "error", "message" => "user_id e collection_id são obrigatórios."]);
    exit;
}

try {
    $stmt = $pdo->prepare("DELETE FROM collections WHERE id = :collection_id AND user_id = :user_id");
    $stmt->bindParam(":collection_id", $collectionId);
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        echo json_encode(["status" => "error", "message" => "Coleção não encontrada ou você não tem permissão para excluí-la."]);
        exit;
    }

    echo json_encode(["status" => "success", "message" => "Coleção excluída com sucesso."]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>
