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

// Recebe os dados enviados pelo formulário de login
$data = json_decode(file_get_contents("php://input"));

if (!empty($data->email) && !empty($data->password)) {
    
    try {
        // Busca o usuário pelo e-mail informado (agora também trazendo name, bio e avatar_url)
        $query = "SELECT id, username, email, name, bio, avatar_url, password_hash FROM users WHERE email = :email";
        $stmt = $pdo->prepare($query);
        $stmt->bindParam(":email", $data->email);
        $stmt->execute();
        
        $user = $stmt->fetch();

        // Se o usuário existir, vamos checar a senha criptografada
        if ($user && password_verify($data->password, $user['password_hash'])) {
            
            // Aqui em um projeto profissional nós geraríamos um Token (JWT).
            // Por enquanto, vamos retornar os dados básicos de sucesso para o React.
            echo json_encode([
                "status" => "success",
                "message" => "Login realizado com sucesso!",
                "user" => [
                    "id" => $user['id'],
                    "username" => $user['username'],
                    "email" => $user['email'],
                    "name" => $user['name'],
                    "bio" => $user['bio'],
                    "avatar_url" => $user['avatar_url']
                ]
            ]);

        } else {
            // Por segurança, usamos a mesma mensagem para e-mail ou senha errados
            echo json_encode(["status" => "error", "message" => "E-mail ou senha incorretos."]);
        }

    } catch (PDOException $e) {
        echo json_encode(["status" => "error", "message" => "Erro no servidor: " . $e->getMessage()]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "Por favor, preencha todos os campos."]);
}
?>