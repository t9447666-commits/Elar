<?if(!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true)
{
	define("STATISTIC_SKIP_ACTIVITY_CHECK", "true");
	require($_SERVER["DOCUMENT_ROOT"]."/bitrix/modules/main/include/prolog_before.php");
}?>
<?$APPLICATION->IncludeComponent("aspro:wrapper.block.max", "front_sections_only3", Array(
	"SHAPE_PICTURES" => "FROM_THEME",	// Формат картинок
		"SLIDER_ELEMENTS_COUNT" => "FROM_THEME",	// В строке
		"LAST_LINK_IN_SLIDER" => "FROM_THEME",	// Ссылка на каталог в конце слайдера
		"IBLOCK_TYPE" => "aspro_max_catalog",	// Тип инфоблока
		"IBLOCK_ID" => "128",	// Инфоблок
		"FILTER_NAME" => "arrPopularSections",	// Имя массива со значениями фильтра для фильтрации элементов
		"COMPONENT_TEMPLATE" => "front_sections_only2",
		"SECTION_ID" => "",	// ID раздела
		"SECTION_CODE" => "",	// Код раздела
		"CACHE_TYPE" => "A",	// Тип кеширования
		"CACHE_TIME" => "36000000",	// Время кеширования (сек.)
		"CACHE_FILTER" => "Y",	// Кешировать при установленном фильтре
		"CACHE_GROUPS" => "Y",	// Учитывать права доступа
		"TITLE_BLOCK" => "",	// Заголовок блока
		"TITLE_BLOCK_ALL" => "",	// Заголовок на все элементы
		"ALL_URL" => "catalog/",	// Ссылка на все элементы
		"VIEW_MODE" => "",
		"VIEW_TYPE" => "type3",
		"SHOW_ICONS" => "Y",	// Отображать иконку раздела
		"NO_MARGIN" => "N",
		"FILLED" => "N",
		"COMPOSITE_FRAME_MODE" => "A",	// Голосование шаблона компонента по умолчанию
		"COMPOSITE_FRAME_TYPE" => "AUTO",	// Содержимое компонента
	),
	false
);?>