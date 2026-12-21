<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/modules/main/include/prolog_before.php");
CModule::IncludeModule("iblock");
Bitrix\Main\Loader::includeModule("sale");
Bitrix\Main\Loader::includeModule("catalog");
global $USER;

use \Bitrix\Main, \Bitrix\Main\Localization\Loc as Loc, Bitrix\Main\Loader, Bitrix\Main\Config\Option, Bitrix\Sale\Delivery, Bitrix\Sale\PaySystem, Bitrix\Sale, Bitrix\Sale\Order, Bitrix\Sale\DiscountCouponsManager, Bitrix\Main\Context;




$name = $_POST["name"];
$nameCompany = $_POST["nameCompany"];
$phone = $_POST["phone"];
$email = $_POST['email'];
$comment = $_POST["comment"];
$check = $_POST["check"];
if($check == "on")
{
    $check = "Даю согласие";
}
else
{
    $check = "Не даю согласие";
}
$files = [];

for($i = 0; $i <= count($_FILES["userfile"]["name"]); $i++)
{
    $arr_file = [
        "name"      => $_FILES["userfile"]["name"][$i],
        "size"      => $_FILES["userfile"]["size"][$i],
        "tmp_name"  => $_FILES["userfile"]["tmp_name"][$i],
        "type"      => $_FILES["userfile"]["type"][$i],
        "old_file"  => "",
        "del"       => "Y",
        "MODULE_ID" => "",
    ];
    $fid = CFile::SaveFile($arr_file, "/mailatt/");
    $link = "https://elar.group/" . CFile::GetPath($fid);
    $files[$i] = $link;
}


/*$arEventFields = array(
	"NAME" => $name,
	
);

CEvent::Send("FEEDBACK5", "33", $arEventFields);*/


$text = "Телефон: " . $phone . "<br/> Email: " . $email . "<br/>ФИО: " . $name . "<br/>Название компании: " . $nameCompany . "<br/>Комментарий: " . $comment . "<br/> Пользовательское соглашение: " . $check;

foreach($files as $file)
{
    $text .= " Ссылка на картинку: " . $file . "<br/>";
}
$headers = "MIME-Version: 1.0" . "\r\n" . "Content-type: text/html; charset=UTF-8";
//mail("dienelesida@yandex.ru", "Заказ оптом", $text, $headers);
mail("sale@elar.group", "Заказ оптом", $text, $headers);


echo json_encode([
    'result' => TRUE,
]);

exit;
