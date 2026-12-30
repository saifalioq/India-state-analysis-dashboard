<?php
/**
 * REST endpoint returning State-level & National analytics from MySQL.
 *
 * Supported query modes:
 *   GET /api/get_state.php                    (all 36 states + national summary)
 *   GET /api/get_state.php?state=Uttar+Pradesh
 *   GET /api/get_state.php?code=IN-UP
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed. Use GET.']);
    exit;
}

require_once __DIR__ . '/db.php';

function respondJson(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_NUMERIC_CHECK);
    exit;
}

try {
    $pdo = getDbConnection();
} catch (Throwable $e) {
    error_log('Database connection failed: ' . $e->getMessage());
    respondJson([
        'error' => 'Database connection unavailable. Check MySQL credentials in api/db.php and import sql/schema_and_sample.sql.',
    ], 503);
}

try {
    $stateName = isset($_GET['state']) ? trim((string) $_GET['state']) : '';
    $stateCode = isset($_GET['code']) ? trim((string) $_GET['code']) : '';

    // Single state lookup with 5-year trend
    if ($stateName !== '' || $stateCode !== '') {
        if ($stateCode !== '') {
            $stmt = $pdo->prepare('SELECT * FROM states WHERE UPPER(state_code) = UPPER(:code) LIMIT 1');
            $stmt->execute([':code' => $stateCode]);
        } else {
            $stmt = $pdo->prepare('SELECT * FROM states WHERE LOWER(state_name) = LOWER(:name) LIMIT 1');
            $stmt->execute([':name' => $stateName]);
        }

        $state = $stmt->fetch();
        if (!$state) {
            respondJson(['found' => false, 'error' => 'State not found in database.'], 404);
        }

        $trendStmt = $pdo->prepare(
            'SELECT metric_year AS year, total_population, literacy_rate, crime_rate_per_1L
             FROM state_yearly_metrics
             WHERE state_id = :id
             ORDER BY metric_year ASC'
        );
        $trendStmt->execute([':id' => $state['id']]);
        $trend = $trendStmt->fetchAll();

        respondJson([
            'source' => 'mysql',
            'found'  => true,
            'state'  => $state,
            'trend'  => $trend,
        ]);
    }

    // All states + national summary KPIs
    $summary = $pdo->query('SELECT * FROM national_summary LIMIT 1')->fetch() ?: null;
    $states = $pdo->query('SELECT * FROM states ORDER BY state_name ASC')->fetchAll();

    respondJson([
        'source'           => 'mysql',
        'national_summary' => $summary,
        'count'            => count($states),
        'states'           => $states,
    ]);
} catch (Throwable $e) {
    error_log('State API query failed: ' . $e->getMessage());
    respondJson(['error' => 'Failed to retrieve state analytics.'], 500);
}
