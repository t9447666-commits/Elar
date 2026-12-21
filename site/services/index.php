<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDETITLE", "Y");
$APPLICATION->SetPageProperty("WIDE_PAGE", "Y");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("");
?><?$APPLICATION->IncludeComponent(
	"uplab:tilda",
	".default",
	Array(
		"COMPONENT_TEMPLATE" => ".default",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "DYNAMIC_WITH_STUB_LOADING",
		"NOJQ" => "N",
		"PAGE" => "32731899",
		"PROJECT" => "6528383",
		"STOP_CACHE" => "N"
	)
);?><br><?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>