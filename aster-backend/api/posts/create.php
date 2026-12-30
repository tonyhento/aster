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
$description = trim($_POST['description'] ?? '');

if (empty($userId)) {
    echo json_encode(["status" => "error", "message" => "user_id é obrigatório."]);
    exit;
}

if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(["status" => "error", "message" => "Nenhuma imagem válida foi enviada."]);
    exit;
}

$allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
$maxSizeBytes = 8 * 1024 * 1024; // 8MB

$fileType = $_FILES['photo']['type'];
$fileSize = $_FILES['photo']['size'];

if (!in_array($fileType, $allowedTypes)) {
    echo json_encode(["status" => "error", "message" => "Formato inválido. Use JPG, PNG, WEBP ou GIF."]);
    exit;
}

if ($fileSize > $maxSizeBytes) {
    echo json_encode(["status" => "error", "message" => "A imagem deve ter no máximo 8MB."]);
    exit;
}

if (mb_strlen($description) > 2200) {
    echo json_encode(["status" => "error", "message" => "A descrição deve ter no máximo 2200 caracteres."]);
    exit;
}

// Pasta física onde as fotos dos posts ficam salvas.
$uploadDir = __DIR__ . '/../../uploads/posts/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$extension = pathinfo($_FILES['photo']['name'], PATHINFO_EXTENSION);
$fileName = 'post_' . $userId . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $extension;
$destination = $uploadDir . $fileName;

if (!move_uploaded_file($_FILES['photo']['tmp_name'], $destination)) {
    echo json_encode(["status" => "error", "message" => "Falha ao salvar a imagem no servidor."]);
    exit;
}

// URL pública que o React vai usar na tag <img>.
$publicUrl = "http://localhost/aster/aster-backend/uploads/posts/" . $fileName;

try {
    // Grava o horário em UTC explicitamente — o servidor Postgres está configurado
    // com um timezone local (ex: America/Cuiaba), então não podemos confiar no
    // CURRENT_TIMESTAMP padrão da coluna para ter um valor em UTC.
    $createdAtUtc = gmdate('Y-m-d H:i:s');

    $stmt = $pdo->prepare("INSERT INTO posts (user_id, photo_url, description, created_at) VALUES (:user_id, :photo_url, :description, :created_at) RETURNING id, user_id, photo_url, description, created_at");
    $stmt->bindParam(":user_id", $userId);
    $stmt->bindParam(":photo_url", $publicUrl);
    $stmt->bindParam(":description", $description);
    $stmt->bindParam(":created_at", $createdAtUtc);
    $stmt->execute();
    $post = $stmt->fetch();

    // Busca dados do autor para já devolver o post pronto para renderizar no feed
    $stmtUser = $pdo->prepare("SELECT username, name, avatar_url FROM users WHERE id = :user_id");
    $stmtUser->bindParam(":user_id", $userId);
    $stmtUser->execute();
    $author = $stmtUser->fetch();

    echo json_encode([
        "status" => "success",
        "message" => "Post publicado com sucesso!",
        "post" => [
            "id" => (int) $post['id'],
            "user_id" => (int) $post['user_id'],
            "photo_url" => $post['photo_url'],
            "description" => $post['description'],
            "created_at" => $post['created_at'],
            "username" => $author['username'] ?? null,
            "name" => $author['name'] ?? null,
            "avatar_url" => $author['avatar_url'] ?? null,
            "likes_count" => 0,
            "comments_count" => 0,
            "liked_by_me" => false,
            "saved_by_me" => false
        ]
    ]);

} catch (PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Erro ao salvar no banco: " . $e->getMessage()]);
}
?>
