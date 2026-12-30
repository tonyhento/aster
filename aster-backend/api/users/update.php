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

// Monta a query dinamicamente de acordo com os campos que vieram no corpo da requisição.
// Isso permite usar o mesmo endpoint tanto para a aba "Em Geral" (username, email)
// quanto para a aba "Editar Perfil" (name, username, bio).
$fields = [];
$params = [":user_id" => $data->user_id];

if (isset($data->username)) {
    $fields[] = "username = :username";
    $params[":username"] = $data->username;
}
if (isset($data->email)) {
    $fields[] = "email = :email";
    $params[":email"] = $data->email;
}
if (isset($data->name)) {
    $fields[] = "name = :name";
    $params[":name"] = $data->name;
}
if (isset($data->bio)) {
    $fields[] = "bio = :bio";
    $params[":bio"] = $data->bio;
}

if (empty($fields)) {
    echo json_encode(["status" => "error", "message" => "Nenhum campo para atualizar foi enviado."]);
    exit;
}

try {
    $query = "UPDATE users SET " . implode(", ", $fields) . " WHERE id = :user_id";
    $stmt = $pdo->prepare($query);
    $stmt->execute($params);

    // Retorna o usuário atualizado para o front poder refletir na tela sem precisar de outro fetch
    $stmtUser = $pdo->prepare("SELECT id, username, email, name, bio, avatar_url FROM users WHERE id = :user_id");
    $stmtUser->bindParam(":user_id", $data->user_id);
    $stmtUser->execute();
    $updatedUser = $stmtUser->fetch();

    echo json_encode([
        "status" => "success",
        "message" => "Perfil atualizado com sucesso!",
        "user" => $updatedUser
    ]);

} catch (PDOException $e) {
    if ($e->getCode() == 23505) {
        echo json_encode(["status" => "error", "message" => "Este nome de usuário ou e-mail já está em uso."]);
    } else {
        echo json_encode(["status" => "error", "message" => "Erro ao atualizar: " . $e->getMessage()]);
    }
}
?>