<?
	require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
	$APPLICATION->SetTitle("Сменить пароль");
	if(!$USER->isAuthorized()){LocalRedirect(SITE_DIR.'auth');} else {
?>
<?$APPLICATION->IncludeComponent("bitrix:main.profile", "change_password", array(
	"AJAX_MODE" => "Y",
	"AJAX_OPTION_JUMP" => "Y",
	"AJAX_OPTION_STYLE" => "Y",
	"AJAX_OPTION_HISTORY" => "Y",
	"SET_TITLE" => "Y",
	"USER_PROPERTY" => array(
	),
	"SEND_INFO" => "Y",
	"CHECK_RIGHTS" => "Y",
	"USER_PROPERTY_NAME" => "Y",
	"AJAX_OPTION_ADDITIONAL" => "Y"
	),
	false
);?>
<?}?>
<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>