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

$userId = $_POST['user_id'] ?? null;

if (empty($userId)) {
    echo json_encode(["status" => "error", "message" => "user_id é obrigatório."]);
    exit;
}

if (!isset($_FILES['avatar']) || $_FILES['avatar']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(["status" => "error", "message" => "Nenhuma imagem válida foi enviada."]);
    exit;
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
$maxSizeBytes = 5 * 1024 * 1024; // 5MB

$fileType = $_FILES['avatar']['type'];
$fileSize = $_FILES['avatar']['size'];

if (!in_array($fileType, $allowedTypes)) {
    echo json_encode(["status" => "error", "message" => "Formato inválido. Use JPG, PNG ou WEBP."]);
    exit;
}

if ($fileSize > $maxSizeBytes) {
    echo json_encode(["status" => "error", "message" => "A imagem deve ter no máximo 5MB."]);
    exit;
}

// Pasta física onde as imagens ficam salvas — ajuste o caminho conforme sua hospedagem.
// Esta pasta precisa existir e ter permissão de escrita (chmod 755 ou 775).
$uploadDir = __DIR__ . '/../../uploads/avatars/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$extension = pathinfo($_FILES['avatar']['name'], PATHINFO_EXTENSION);
$fileName = 'user_' . $userId . '_' . time() . '.' . $extension;
$destination = $uploadDir . $fileName;

if (!move_uploaded_file($_FILES['avatar']['tmp_name'], $destination)) {
    echo json_encode(["status" => "error", "message" => "Falha ao salvar a imagem no servidor."]);
    exit;
}

// URL pública que o React vai usar na tag <img>.
// Ajuste o domínio/caminho conforme como seu Apache/Nginx serve a pasta "uploads".
$publicUrl = "http://localhost/aster/aster-backend/uploads/avatars/" . $fileName;

try {
    $stmt = $pdo->prepare("UPDATE users SET avatar_url = :avatar_url WHERE id = :user_id");
    $stmt->bindParam(":avatar_url", $publicUrl);
    $stmt->bindParam(":user_id", $userId);
    $stmt->execute();

    echo json_encode([
        "status" => "success",
        "message" => "Foto de perfil atualizada!",
        "avatar_url" => $publicUrl
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro ao salvar no banco: " . $e->getMessage()]);
}
?>