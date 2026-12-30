<?php
// Configurações do Banco de Dados PostgreSQL
$host = "localhost";
$port = "5432"; 
$dbname = "aster";
$user = "postgres"; 
$password = "SUA_SENHA_AQUI";

try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$dbname", $user, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    header('Content-Type: application/json');
    echo json_encode(["status" => "error", "message" => "Erro na conexão: " . $e->getMessage()]);
    exit;
}
?>