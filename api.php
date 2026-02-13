<?php

// api.php - single entry point with ?action=...

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require __DIR__ . '/mongo.php';

use MongoDB\BSON\UTCDateTime;
use MongoDB\BSON\ObjectId;
use MongoDB\Driver\Command;
use MongoDB\Driver\Exception\Exception as MongoDriverException;

function json_input(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

$action = $_GET['action'] ?? $_POST['action'] ?? null;
if (!$action) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing action']);
    exit;
}

try {
    global $db, $client, $userProfiles, $transportOrders;

    switch ($action) {
        // ---- USER PROFILE ----
        case 'profile-save': {
            $body   = json_input();
            $userId = $body['userId'] ?? null;
            if (!$userId) {
                throw new RuntimeException('userId required');
            }

            $doc = [
                'userId'    => $userId,
                'name'      => $body['name'] ?? '',
                'email'     => $body['email'] ?? '',
                'phone'     => $body['phone'] ?? '',
                'role'      => $body['role'] ?? 'user',
                'updatedAt' => new UTCDateTime(),
            ];

            $userProfiles->updateOne(
                ['userId' => $userId],
                [
                    '$set'          => $doc,
                    '$setOnInsert'  => ['createdAt' => new UTCDateTime()],
                ],
                ['upsert' => true]
            );

            echo json_encode(['ok' => true]);
            break;
        }

        case 'profile-get': {
            $userId = $_GET['userId'] ?? null;
            if (!$userId) {
                throw new RuntimeException('userId required');
            }
            $profile = $userProfiles->findOne(['userId' => $userId]);
            if (!$profile) {
                echo json_encode(null);
            } else {
                $profile['_id'] = (string) $profile['_id'];
                echo json_encode($profile);
            }
            break;
        }

        // ---- ORDERS CRUD ----
        case 'order-create': {
            $body   = json_input();
            $userId = $body['userId'] ?? null;
            if (!$userId) {
                throw new RuntimeException('userId required');
            }

            $doc = [
                'userId'        => $userId,
                'vehicleNumber' => $body['vehicleNumber'] ?? '',
                'fromLocation'  => $body['fromLocation'] ?? '',
                'toLocation'    => $body['toLocation'] ?? '',
                'productType'   => $body['productType'] ?? '',
                'weightTons'    => (float) ($body['weightTons'] ?? 0),
                'freightAmount' => (float) ($body['freightAmount'] ?? 0),
                'status'        => 'Pending',
                'createdAt'     => new UTCDateTime(),
                'updatedAt'     => new UTCDateTime(),
            ];

            $res          = $transportOrders->insertOne($doc);
            $doc['_id']   = (string) $res->getInsertedId();
            echo json_encode($doc);
            break;
        }

        case 'order-list-user': {
            $userId = $_GET['userId'] ?? null;
            if (!$userId) {
                throw new RuntimeException('userId required');
            }
            $cursor = $transportOrders->find(
                ['userId' => $userId],
                ['sort' => ['createdAt' => -1]]
            );
            $orders = [];
            foreach ($cursor as $o) {
                $o['_id'] = (string) $o['_id'];
                $orders[] = $o;
            }
            echo json_encode($orders);
            break;
        }

        case 'order-list-admin': {
            $status = $_GET['status'] ?? null;
            $filter = [];
            if ($status && $status !== 'All') {
                $filter['status'] = $status;
            }
            $cursor = $transportOrders->find(
                $filter,
                ['sort' => ['createdAt' => -1]]
            );
            $orders = [];
            foreach ($cursor as $o) {
                $o['_id'] = (string) $o['_id'];
                $orders[] = $o;
            }
            echo json_encode($orders);
            break;
        }

        case 'order-update': {
            $body = json_input();
            $id   = $body['id'] ?? null;
            if (!$id) {
                throw new RuntimeException('id required');
            }
            $update = [
                'status'        => $body['status'] ?? 'Pending',
                'freightAmount' => isset($body['freightAmount']) ? (float) $body['freightAmount'] : null,
                'updatedAt'     => new UTCDateTime(),
            ];
            // remove nulls
            $update = array_filter(
                $update,
                static fn($v) => $v !== null
            );

            $transportOrders->updateOne(
                ['_id' => new ObjectId($id)],
                ['$set' => $update]
            );

            echo json_encode(['ok' => true]);
            break;
        }

        case 'order-delete': {
            $body = json_input();
            $id   = $body['id'] ?? null;
            if (!$id) {
                throw new RuntimeException('id required');
            }
            $transportOrders->deleteOne(['_id' => new ObjectId($id)]);
            echo json_encode(['ok' => true]);
            break;
        }

        // ---- ANALYTICS (aggregation) ----
        case 'analytics-summary': {
            $pipeline = [
                ['$match' => ['status' => 'Completed']],
                [
                    '$group' => [
                        '_id'          => '$userId',
                        'totalFreight' => ['$sum' => '$freightAmount'],
                        'orderCount'   => ['$sum' => 1],
                    ],
                ],
            ];
            $cursor = $transportOrders->aggregate($pipeline);
            $rows   = [];
            foreach ($cursor as $row) {
                $rows[] = [
                    'userId'       => $row['_id'],
                    'totalFreight' => $row['totalFreight'],
                    'orderCount'   => $row['orderCount'],
                ];
            }
            echo json_encode($rows);
            break;
        }

        // ---- INDEX EXPLAIN ----
        case 'index-explain': {
            // Use the underlying driver to run an explain on a find query
            /** @var MongoDB\Client $client */
            global $client, $db;

            $manager = $client->getManager();
            $command = new Command([
                'explain' => [
                    'find'   => 'transportOrders',
                    'filter' => ['status' => 'Completed'],
                ],
            ]);

            try {
                $cursor  = $manager->executeCommand($db->getDatabaseName(), $command);
                $explain = $cursor->toArray();
                echo json_encode($explain, JSON_PRETTY_PRINT);
            } catch (MongoDriverException $e) {
                http_response_code(500);
                echo json_encode(['error' => 'Explain failed', 'details' => $e->getMessage()]);
            }
            break;
        }

        default:
            http_response_code(400);
            echo json_encode(['error' => 'Unknown action']);
    }
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}

