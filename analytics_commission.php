<?php

// api/analytics_commission.php

require_once __DIR__ . '/bootstrap.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $pipeline = [
            [
                '$group' => [
                    '_id' => null,
                    'totalCommission' => ['$sum' => '$commissionAmount'],
                ],
            ],
        ];

        $cursor = $mongoDb->assignments->aggregate($pipeline);
        $result = iterator_to_array($cursor, false);
        $total = 0;
        if (!empty($result)) {
            $total = $result[0]['totalCommission'] ?? 0;
        }

        echo json_encode(['totalCommission' => $total]);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Aggregation failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

<?php

// api/analytics_commission.php

require_once __DIR__ . '/bootstrap.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $pipeline = [
            [
                '$group' => [
                    '_id' => null,
                    'totalCommission' => ['$sum' => '$commissionAmount'],
                ],
            ],
        ];

        $cursor = $mongoDb->assignments->aggregate($pipeline);
        $result = iterator_to_array($cursor, false);
        $total = 0;
        if (!empty($result)) {
            $total = $result[0]['totalCommission'] ?? 0;
        }

        echo json_encode(['totalCommission' => $total]);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Aggregation failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

<?php

// api/analytics_commission.php

require_once __DIR__ . '/auth.php';

/** @var \MongoDB\Database $mongoDb */
global $mongoDb;

require_firebase_user(); // only check auth; no role restriction here

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $pipeline = [
            [
                '$group' => [
                    '_id' => null,
                    'totalCommission' => ['$sum' => '$commissionAmount'],
                ],
            ],
        ];

        $cursor = $mongoDb->assignments->aggregate($pipeline);
        $result = iterator_to_array($cursor, false);
        $total = 0;
        if (!empty($result)) {
            $total = $result[0]['totalCommission'] ?? 0;
        }

        echo json_encode(['totalCommission' => $total]);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Aggregation failed', 'details' => $e->getMessage()]);
    }
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);

*** End Patch```} -->
{"path":"c:\\xampp\\htdocs\\FleetRTD\\api\\analytics_commission.php","offset":1,"limit":200}*** End Patch
