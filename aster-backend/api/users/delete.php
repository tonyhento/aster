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

if (empty($data->user_id)) {
    echo json_encode(["status" => "error", "message" => "user_id é obrigatório."]);
    exit;
}

try {
    // Graças ao "ON DELETE CASCADE" nas tabelas posts e follows (ver migration.sql),
    // apagar o usuário já remove automaticamente seus posts e relações de seguir.
    $stmt = $pdo->prepare("DELETE FROM users WHERE id = :user_id");
    $stmt->bindParam(":user_id", $data->user_id);
    $stmt->execute();

    if ($stmt->rowCount() === 0) {
        echo json_encode(["status" => "error", "message" => "Usuário não encontrado."]);
        exit;
    }

    echo json_encode(["status" => "success", "message" => "Conta excluída permanentemente."]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>