<?php
// Headers obrigatórios para não dar erro de CORS quando conectarmos o React futuramente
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

// Recebe os dados do formulário
$data = json_decode(file_get_contents("php://input"));

if (!empty($data->username) && !empty($data->email) && !empty($data->password)) {
    
    try {
        // Criptografa a senha por segurança
        $password_hash = password_hash($data->password, PASSWORD_BCRYPT);

        // Prepara a query SQL
        $query = "INSERT INTO users (username, email, password_hash) VALUES (:username, :email, :password_hash)";
        $stmt = $pdo->prepare($query);

        $stmt->bindParam(":username", $data->username);
        $stmt->bindParam(":email", $data->email);
        $stmt->bindParam(":password_hash", $password_hash);

        if ($stmt->execute()) {
            echo json_encode(["status" => "success", "message" => "Usuário criado com sucesso!"]);
        }

    } catch (PDOException $e) {
        if ($e->getCode() == 23505) { 
            echo json_encode(["status" => "error", "message" => "Este nome de usuário ou e-mail já está cadastrado."]);
        } else {
            echo json_encode(["status" => "error", "message" => "Erro ao cadastrar: " . $e->getMessage()]);
        }
    }
} else {
    echo json_encode(["status" => "error", "message" => "Por favor, preencha todos os campos."]);
}
?>