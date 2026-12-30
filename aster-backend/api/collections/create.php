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
$name = trim($data->name ?? '');

if (empty($userId) || $name === '') {
    echo json_encode(["status" => "error", "message" => "user_id e name são obrigatórios."]);
    exit;
}

if (mb_strlen($name) > 60) {
    echo json_encode(["status" => "error", "message" => "O nome da coleção deve ter no máximo 60 caracteres."]);
    exit;
}

try {
    $stmt = $pdo->prepare("
        INSERT INTO collections (user_id, name)
        VALUES (:user_id, :name)
        RETURNING id, user_id, name, created_at
    ");
    $stmt->bindParam(":user_id", $userId);
    $stmt->bindParam(":name", $name);
    $stmt->execute();
    $collection = $stmt->fetch();

    echo json_encode([
        "status" => "success",
        "collection" => [
            "id" => (int) $collection['id'],
            "user_id" => (int) $collection['user_id'],
            "name" => $collection['name'],
            "created_at" => $collection['created_at'],
            "posts_count" => 0,
            "cover_photo_url" => null,
        ],
    ]);

} catch (PDOException $e) {
    if ($e->getCode() == 23505) {
        echo json_encode(["status" => "error", "message" => "Você já tem uma coleção com esse nome."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
    }
}
?>
