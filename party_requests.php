<?php

// api/party_requests.php

require_once __DIR__ . '/bootstrap.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

// For simplicity, use a fixed uid; Firebase Admin verification is disabled.
$uid = 'demo-user';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_input();

    $doc = [
        'firebaseUid' => $uid,
        'productName' => $data['productName'] ?? '',
        'productType' => $data['productType'] ?? '',
        'weightTons' => (float)($data['weightTons'] ?? 0),
        'fromLocation' => $data['fromLocation'] ?? '',
        'toLocation' => $data['toLocation'] ?? '',
        'freightAmount' => (float)($data['freightAmount'] ?? 0),
        'status' => 'Pending',
        'createdAt' => new MongoDB\BSON\UTCDateTime(),
        'updatedAt' => new MongoDB\BSON\UTCDateTime(),
    ];

    try {
        $result = $mongoDb->partyRequests->insertOne($doc);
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
        $cursor = $mongoDb->partyRequests->find(
            ['firebaseUid' => $uid],
            ['sort' => ['createdAt' => -1]]
        );
        $requests = [];
        foreach ($cursor as $doc) {
            $doc['_id'] = (string)$doc['_id'];
            $requests[] = $doc;
        }
        echo json_encode($requests);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Query failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

