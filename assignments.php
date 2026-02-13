<?php

// api/assignments.php

require_once __DIR__ . '/bootstrap.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

// For simplicity, use a fixed admin uid; Firebase Admin verification is disabled.
$uid = 'demo-admin';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_input();

    $partyId = $data['partyRequestMongoId'] ?? null;
    $vehicleId = $data['vehicleMongoId'] ?? null;
    $freightAmount = (float)($data['freightAmount'] ?? 0);
    $commissionAmount = (float)($data['commissionAmount'] ?? 0);
    $ownerPayableAmount = (float)($data['ownerPayableAmount'] ?? 0);

    if (!$partyId || !$vehicleId) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing partyRequestMongoId or vehicleMongoId']);
        exit;
    }

    try {
        $partyReq = $mongoDb->partyRequests->findOne(
            ['_id' => new MongoDB\BSON\ObjectId($partyId)]
        );
        $vehicle = $mongoDb->vehicleOwners->findOne(
            ['_id' => new MongoDB\BSON\ObjectId($vehicleId)]
        );
        if (!$partyReq || !$vehicle) {
            http_response_code(400);
            echo json_encode(['error' => 'Party request or vehicle not found']);
            exit;
        }

        $assignmentDoc = [
            'partyRequest' => $partyReq['_id'],
            'vehicleOwner' => $vehicle['_id'],
            'adminFirebaseUid' => $uid,
            'freightAmount' => $freightAmount,
            'commissionAmount' => $commissionAmount,
            'ownerPayableAmount' => $ownerPayableAmount,
            'createdAt' => new MongoDB\BSON\UTCDateTime(),
            'updatedAt' => new MongoDB\BSON\UTCDateTime(),
        ];

        $result = $mongoDb->assignments->insertOne($assignmentDoc);
        $assignmentDoc['_id'] = (string)$result->getInsertedId();

        // Update party request & vehicle
        $mongoDb->partyRequests->updateOne(
            ['_id' => $partyReq['_id']],
            ['$set' => [
                'status' => 'Assigned',
                'assignedVehicle' => $vehicle['_id'],
                'updatedAt' => new MongoDB\BSON\UTCDateTime(),
            ]]
        );
        $mongoDb->vehicleOwners->updateOne(
            ['_id' => $vehicle['_id']],
            ['$set' => [
                'availabilityStatus' => 'Not Available',
                'updatedAt' => new MongoDB\BSON\UTCDateTime(),
            ]]
        );

        echo json_encode($assignmentDoc);
    } catch (Throwable $e) {
        http_response_code(400);
        echo json_encode(['error' => 'Insert failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

