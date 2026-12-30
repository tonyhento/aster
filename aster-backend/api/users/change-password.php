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

if (empty($data->user_id) || empty($data->old_password) || empty($data->new_password)) {
    echo json_encode(["status" => "error", "message" => "Preencha todos os campos."]);
    exit;
}

if (strlen($data->new_password) < 8) {
    echo json_encode(["status" => "error", "message" => "A nova senha precisa ter no mínimo 8 caracteres."]);
    exit;
}

try {
    // Busca o hash atual da senha
    $stmt = $pdo->prepare("SELECT password_hash FROM users WHERE id = :user_id");
    $stmt->bindParam(":user_id", $data->user_id);
    $stmt->execute();
    $user = $stmt->fetch();

    if (!$user) {
        echo json_encode(["status" => "error", "message" => "Usuário não encontrado."]);
        exit;
    }

    // Confere se a "Senha Antiga" digitada bate com o hash salvo
    if (!password_verify($data->old_password, $user['password_hash'])) {
        echo json_encode(["status" => "error", "message" => "Senha antiga incorreta."]);
        exit;
    }

    // Gera o novo hash e atualiza
    $newHash = password_hash($data->new_password, PASSWORD_BCRYPT);
    $update = $pdo->prepare("UPDATE users SET password_hash = :password_hash WHERE id = :user_id");
    $update->bindParam(":password_hash", $newHash);
    $update->bindParam(":user_id", $data->user_id);
    $update->execute();

    echo json_encode(["status" => "success", "message" => "Senha alterada com sucesso!"]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
}
?>