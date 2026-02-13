<?php

// api/bootstrap.php

require __DIR__ . '/../vendor/autoload.php';

use MongoDB\Client as MongoClient;
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// ----- MongoDB connection -----
try {
    $mongoUri = getenv('MONGO_URI') ?: 'mongodb://127.0.0.1:27017';
    $mongoClient = new MongoClient($mongoUri);
    $mongoDb = $mongoClient->selectDatabase('transportation_rtd');
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'MongoDB connection failed', 'details' => $e->getMessage()]);
    exit;
}

function json_input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

