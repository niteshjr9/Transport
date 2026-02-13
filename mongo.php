<?php

// mongo.php - shared MongoDB connection and collections

require __DIR__ . '/vendor/autoload.php';

use MongoDB\Client;

$mongoUri = getenv('MONGO_URI') ?: 'mongodb://127.0.0.1:27017';

// top-level client + db for use in api.php and optional pages
$client = new Client($mongoUri);
$db     = $client->selectDatabase('transportation_rtd');

// Collections
$userProfiles    = $db->userProfiles;
$transportOrders = $db->transportOrders;

// Ensure compound index on (userId, status) for analytics and filtering
$transportOrders->createIndex(['userId' => 1, 'status' => 1]);

