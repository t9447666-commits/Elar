<?

if(!empty($_POST['vName']) || !empty($_POST['vComment'])) die();

define("STOP_STATISTICS", TRUE);
define("NO_KEEP_STATISTIC", TRUE);
define("NO_AGENT_STATISTIC", TRUE);

require($_SERVER["DOCUMENT_ROOT"] . '/bitrix/modules/main/include/prolog_before.php');

use Bitrix\Main\Loader;
use Bitrix\Main\Mail\Event;

Event::send([
    "EVENT_NAME" => "SUBMIT_APPLICATION",
//    'MESSAGE_ID' => 258,
    "LID"        => 33,
    "C_FIELDS"   => [
        "CODE"      => time(),
        "DATE_TIME" => date('d-m-Y H:i'),
        "NAME"      => $_POST['name'],
        "PHONE"     => $_POST['phone'],
        "COMMENT"   => $_POST['comment'],
    ],
    "FILE" => [],
]);

echo json_encode([
    'result' => true
], JSON_UNESCAPED_UNICODE);