<?php

// api/vehicles.php

require_once __DIR__ . '/bootstrap.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

// For simplicity, use a fixed uid; Firebase Admin verification is disabled.
$uid = 'demo-user';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_input();

    $doc = [
        'firebaseUid' => $uid,
        'vehicleNumber' => $data['vehicleNumber'] ?? '',
        'vehicleType' => $data['vehicleType'] ?? '',
        'capacityTons' => (float)($data['capacityTons'] ?? 0),
        'availabilityStatus' => $data['availabilityStatus'] ?? 'Available',
        'preferredProductType' => $data['preferredProductType'] ?? null,
        'fromLocation' => $data['fromLocation'] ?? null,
        'toLocation' => $data['toLocation'] ?? null,
        'createdAt' => new MongoDB\BSON\UTCDateTime(),
        'updatedAt' => new MongoDB\BSON\UTCDateTime(),
    ];

    try {
        $result = $mongoDb->vehicleOwners->insertOne($doc);
        $doc['_id'] = (string)$result->getInsertedId();
        echo json_encode($doc);
    } catch (Throwable $e) {
        http_response_code(400);
        echo json_encode(['error' => 'Insert failed', 'details' => $e->getMessage()]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $cursor = $mongoDb->vehicleOwners->find(
            ['firebaseUid' => $uid],
            ['sort' => ['createdAt' => -1]]
        );
        $vehicles = [];
        foreach ($cursor as $doc) {
            $doc['_id'] = (string)$doc['_id'];
            $vehicles[] = $doc;
        }
        echo json_encode($vehicles);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Query failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

