<?if(!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();?>
<?$APPLICATION->IncludeComponent(
	"aspro:com.banners.max", 
	"float_banners2", 
	array(
		"IBLOCK_TYPE" => "content",
		"IBLOCK_ID" => "378",
		"TYPE_BANNERS_IBLOCK_ID" => "",
		"SET_BANNER_TYPE_FROM_THEME" => "N",
		"NEWS_COUNT" => "6",
		"SORT_BY1" => "SORT",
		"SORT_ORDER1" => "ASC",
		"SORT_BY2" => "ID",
		"SORT_ORDER2" => "ASC",
		"PROPERTY_CODE" => array(
			0 => "URL",
			1 => "TOP_TEXT",
		),
		"CHECK_DATES" => "Y",
		"USE_TYPE_BLOCK" => "N",
		"TYPE_BLOCK" => "type2",
		"BG_POSITION" => "top center",
		"SECTION_ITEM_CODE" => "float_banners_type_1",
		"CACHE_GROUPS" => "N",
		"CACHE_TYPE" => "A",
		"CACHE_TIME" => "36000000",
		"BANNER_TYPE_THEME" => "BANNER_IMG_WIDE",
		"COMPONENT_TEMPLATE" => "float_banners2",
		"FILTER_NAME" => "arRegionLink",
		"SIZE_IN_ROW" => "4",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "AUTO",
		"SHOW_MEASURE" => "Y",
		"BG_BLOCK_POSITION" => "top"
	),
	false
);?>