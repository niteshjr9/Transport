<?php

// api/auth.php

require_once __DIR__ . '/bootstrap.php';

/**
 * Verifies Firebase ID token from Authorization: Bearer <token>
 * Returns decoded token array, or exits with 401 JSON error.
 */
function require_firebase_user(): array
{
    global $firebaseAuth;

    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (stripos($authHeader, 'Bearer ') !== 0) {
        http_response_code(401);
        echo json_encode(['error' => 'Missing Authorization Bearer token']);
        exit;
    }

    $token = trim(substr($authHeader, 7));
    if ($token === '') {
        http_response_code(401);
        echo json_encode(['error' => 'Empty token']);
        exit;
    }

    try {
        $verified = $firebaseAuth->verifyIdToken($token);
        /** @var \Lcobucci\JWT\Token\Plain $jwt */
        $jwt = $verified->asToken();
        $claims = $jwt->claims()->all();
        // include uid top-level for convenience
        $claims['uid'] = $claims['sub'] ?? null;
        return $claims;
    } catch (Throwable $e) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid token', 'details' => $e->getMessage()]);
        exit;
    }
}

