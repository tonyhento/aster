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
    // Apenas marca como inativo — os dados continuam no banco e o login.php
    // deve checar is_active para reativar automaticamente (ver nota abaixo).
    $stmt = $pdo->prepare("UPDATE users SET is_active = FALSE WHERE id = :user_id");
    $stmt->bindParam(":user_id", $data->user_id);
    $stmt->execute();

    echo json_encode(["status" => "success", "message" => "Conta desativada com sucesso."]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}

/*
 * NOTA: para a conta reativar sozinha no próximo login, adicione em login.php,
 * logo após confirmar a senha com password_verify():
 *
 *     if (!$user['is_active']) {
 *         $reactivate = $pdo->prepare("UPDATE users SET is_active = TRUE WHERE id = :id");
 *         $reactivate->bindParam(":id", $user['id']);
 *         $reactivate->execute();
 *     }
 */
?>