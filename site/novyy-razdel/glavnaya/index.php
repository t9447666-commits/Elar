<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("Главная");
?>
<section class="banner">
           <div class="second__container">
                <h1 class="banner__title">ИНТЕРНЕТ-МАГАЗИН ЭЛАР</h1>
                <h3 class="banner__subtitle">Метизы и крепеж по низким ценам</h3>
                <a href="https://elar.group/catalog/" class="orange__button">В каталог</a>
           </div>
        </section>
<section class="advantages">
             <div class="second__container _flex">
                <div class="advantage__block">
					<img src="<?=SITE_TEMPLATE_PATH?>/images/Union.svg" alt="advanteg" class="advantage__block_img">
                    <h3 class="advantage__block__info">Быстрая доставка</h3>
                </div>
                <div class="advantage__block">
                    <img src="<?=SITE_TEMPLATE_PATH?>/images/Union (1).svg" alt="advanteg" class="advantage__block_img">
                    <h3 class="advantage__block__info">Низкие цены</h3>
                </div>
                <div class="advantage__block">
                    <img src="<?=SITE_TEMPLATE_PATH?>/images/Union (2).svg" alt="advanteg" class="advantage__block_img">
                    <h3 class="advantage__block__info">Широкий ассортимент</h3>
                </div>
                <div class="advantage__block">
                    <img src="<?=SITE_TEMPLATE_PATH?>/images/Union (3).svg" alt="advanteg" class="advantage__block_img">
                    <h3 class="advantage__block__info">Бонусы и подарки</h3>
                </div>
             </div>  
        </section>
<style>
/*ADVANTAGES*/
._flex{
    display:flex;
    justify-content: space-between;
}
.advantages{
    margin-top: -70px;
}

.advantage__block{
    max-width: 275px;
    width: 100%;
    height: 140px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border: 1px solid rgb(254, 111, 0);
    border-radius: 20px;
    background: rgb(255, 255, 255);
    text-align: center;
}

.advantage__block_img{
    
    margin-bottom: 20px;
}

.advantage__block__info{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 600;
    line-height: 27px;
    letter-spacing: 2%;
    text-align: center;
	margin: 0px;
}
/*ADVANTAGES*/
/*BANNER*/
.second__container{
    max-width: 1190px;
    width: 100%;
    margin: 0 auto;

}

.main__sub{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 600;
    line-height: 27px;
    letter-spacing: 2%;
    text-align: left;
    margin-top: 43px;
}

.main__title{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 32px;
    font-weight: 700;
    line-height: 44px;
    letter-spacing: 2%;
    text-align: left;
    margin-bottom: 20px;
}

.main__line{
    width:100%;
    height: 1px;
    background: rgb(254, 111, 0);
    color: rgb(254, 111, 0);
    border: none;
}

.orange__button{
    color: rgb(255, 255, 255);
    font-family: "Open Sans";
    font-size: 18px;
    font-weight: 600;
    line-height: 25px;
    letter-spacing: 2%;
    text-align: left;
    border-radius: 30px;
    background: rgb(254, 111, 0);
    max-width: 220px;
    height: 60px;
    width: 100%;
    line-height: 55px;
    border: none;
    text-align: center;
	display:block;
}
.banner{
    width: 100%;
    height: 100%;
    padding: 91px 0 161px 0;
    background: url(<?=SITE_TEMPLATE_PATH?>/images/Bg.jpeg);
    background-position: center;
    background-repeat: no-repeat;
    background-size: cover;
	border-radius: 20px;
	margin-top: 40px;
}

.banner__title{
    color: rgb(255, 255, 255);
    font-family: "Open Sans";
    font-size: 49px;
    font-weight: 700;
    line-height: 67px;
    letter-spacing: 2%;
    text-align: left;
    margin-bottom: 33px;
	margin-top: 0px;
}
.banner__subtitle{
    color: rgb(255, 255, 255);
    font-family: "Open Sans";
    font-size: 30px;
    font-weight: 600;
    line-height: 41px;
    letter-spacing: 2%;
    text-align: left;
    margin-bottom: 47px;
	margin-top: 0px;
}
/*BANNER*/
.catalog__from{
    margin-top: 64px;
    width: 100%;
    height: 100px;
    border-radius: 20px;
    background: rgb(249, 249, 249);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 36px 32px;
}

.catalog__from-text{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 600;
    line-height: 27px;
    letter-spacing: 2%;
    text-align: left;
}

.catalog__from-button{
    max-width: 221px;
    width: 100%;
    height: 60px;
    border-radius: 20px;
    background: rgb(254, 111, 0);
    color: rgb(255, 255, 255);
    font-family: "Open Sans";
    font-size: 18px;
    font-weight: 600;
    line-height: 25px;
    letter-spacing: 2%;
    text-align: left;
    text-align: center;
    border: none;
    cursor: pointer;
}


</style>
<script>

</script>
<?$APPLICATION->IncludeComponent(
	"bitrix:catalog.section.list", 
	"sections_compact_main", 
	array(
		"ADDITIONAL_COUNT_ELEMENTS_FILTER" => "additionalCountFilter",
		"ADD_SECTIONS_CHAIN" => "Y",
		"CACHE_FILTER" => "N",
		"CACHE_GROUPS" => "Y",
		"CACHE_TIME" => "36000000",
		"CACHE_TYPE" => "A",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "AUTO",
		"COUNT_ELEMENTS" => "N",
		"COUNT_ELEMENTS_FILTER" => "CNT_ACTIVE",
		"FILTER_NAME" => "sectionsFilter",
		"HIDE_SECTIONS_WITH_ZERO_COUNT_ELEMENTS" => "N",
		"IBLOCK_ID" => "128",
		"IBLOCK_TYPE" => "aspro_max_catalog",
		"SECTION_CODE" => "",
		"SECTION_FIELDS" => array(
			0 => "NAME",
			1 => "PICTURE",
			2 => "",
		),
		"SECTION_ID" => $_REQUEST["SECTION_ID"],
		"SECTION_URL" => "",
		"SECTION_USER_FIELDS" => array(
			0 => "UF_COLOR",
			1 => "",
		),
		"SHOW_PARENT_NAME" => "Y",
		"TOP_DEPTH" => "2",
		"VIEW_MODE" => "LINE",
		"COMPONENT_TEMPLATE" => "sections_compact_main",
		"SORT" => "SORT",
		"SORT_ORDER" => "ASC",
		"SORT_2" => "ID",
		"SORT_ORDER_2" => "ASC",
		"TITLE_BLOCK_SHOW" => "Y",
		"TITLE_BLOCK" => "Истории",
		"TITLE_BLOCK_ALL" => "Все истории",
		"ALL_URL" => ""
	),
	false
);?>
<?$APPLICATION->IncludeComponent("bitrix:news.detail", "template-company", Array(
	"ACTIVE_DATE_FORMAT" => "d.m.Y",	// Формат показа даты
		"ADD_ELEMENT_CHAIN" => "N",	// Включать название элемента в цепочку навигации
		"ADD_SECTIONS_CHAIN" => "N",	// Включать раздел в цепочку навигации
		"AJAX_MODE" => "N",	// Включить режим AJAX
		"AJAX_OPTION_ADDITIONAL" => "",	// Дополнительный идентификатор
		"AJAX_OPTION_HISTORY" => "N",	// Включить эмуляцию навигации браузера
		"AJAX_OPTION_JUMP" => "N",	// Включить прокрутку к началу компонента
		"AJAX_OPTION_STYLE" => "Y",	// Включить подгрузку стилей
		"BROWSER_TITLE" => "-",	// Установить заголовок окна браузера из свойства
		"CACHE_GROUPS" => "Y",	// Учитывать права доступа
		"CACHE_TIME" => "36000000",	// Время кеширования (сек.)
		"CACHE_TYPE" => "A",	// Тип кеширования
		"CHECK_DATES" => "Y",	// Показывать только активные на данный момент элементы
		"COMPOSITE_FRAME_MODE" => "A",	// Голосование шаблона компонента по умолчанию
		"COMPOSITE_FRAME_TYPE" => "AUTO",	// Содержимое компонента
		"DETAIL_URL" => "",	// URL страницы детального просмотра (по умолчанию - из настроек инфоблока)
		"DISPLAY_BOTTOM_PAGER" => "N",	// Выводить под списком
		"DISPLAY_DATE" => "Y",	// Выводить дату элемента
		"DISPLAY_NAME" => "Y",	// Выводить название элемента
		"DISPLAY_PICTURE" => "Y",	// Выводить детальное изображение
		"DISPLAY_PREVIEW_TEXT" => "Y",	// Выводить текст анонса
		"DISPLAY_TOP_PAGER" => "N",	// Выводить над списком
		"ELEMENT_CODE" => "",	// Код новости
		"ELEMENT_ID" => "67670",	// ID новости
		"FIELD_CODE" => array(	// Поля
			0 => "NAME",
			1 => "PREVIEW_TEXT",
			2 => "PREVIEW_PICTURE",
			3 => "",
		),
		"IBLOCK_ID" => "423",	// Код информационного блока
		"IBLOCK_TYPE" => "aspro_max_content",	// Тип информационного блока (используется только для проверки)
		"IBLOCK_URL" => "",	// URL страницы просмотра списка элементов (по умолчанию - из настроек инфоблока)
		"INCLUDE_IBLOCK_INTO_CHAIN" => "N",	// Включать инфоблок в цепочку навигации
		"MESSAGE_404" => "",	// Сообщение для показа (по умолчанию из компонента)
		"META_DESCRIPTION" => "-",	// Установить описание страницы из свойства
		"META_KEYWORDS" => "-",	// Установить ключевые слова страницы из свойства
		"PAGER_BASE_LINK_ENABLE" => "N",	// Включить обработку ссылок
		"PAGER_SHOW_ALL" => "N",	// Показывать ссылку "Все"
		"PAGER_TEMPLATE" => ".default",	// Шаблон постраничной навигации
		"PAGER_TITLE" => "Страница",	// Название категорий
		"PROPERTY_CODE" => array(	// Свойства
			0 => "TEXT_COMPANY",
			1 => "TEXT_COMPANY_TWO",
			2 => "TEXT_COMPANY_THREE",
			3 => "TEXT_COMPANY_FOUR",
			4 => "TEXT_COMPANY_FIVE",
			5 => "TEXT_COMPANY_SIX",
			6 => "COMPANY_PICTURE",
			7 => "COMPANY_PICTURE_TWO",
			8 => "COMPANY_PICTURE_THREE",
			9 => "COMPANY_PICTURE_FOUR",
			10 => "COMPANY_PICTURE_FIVE",
			11 => "COMPANY_PICTURE_SIX",
			12 => "",
		),
		"REGION" => $arRegion,
		"REVERCE_IMG_BLOCK" => "N",
		"SET_BROWSER_TITLE" => "N",	// Устанавливать заголовок окна браузера
		"SET_CANONICAL_URL" => "N",	// Устанавливать канонический URL
		"SET_LAST_MODIFIED" => "N",	// Устанавливать в заголовках ответа время модификации страницы
		"SET_META_DESCRIPTION" => "N",	// Устанавливать описание страницы
		"SET_META_KEYWORDS" => "N",	// Устанавливать ключевые слова страницы
		"SET_STATUS_404" => "N",	// Устанавливать статус 404
		"SET_TITLE" => "N",	// Устанавливать заголовок страницы
		"SHOW_404" => "N",	// Показ специальной страницы
		"STRICT_SECTION_CHECK" => "N",	// Строгая проверка раздела для показа элемента
		"TYPE_BLOCK" => "type1",
		"TYPE_IMG" => "lg",
		"USE_PERMISSIONS" => "N",	// Использовать дополнительное ограничение доступа
		"USE_SHARE" => "N",	// Отображать панель соц. закладок
		"COMPONENT_TEMPLATE" => ".default"
	),
	false
);?>
<?$APPLICATION->IncludeComponent(
	"bitrix:news.detail", 
	"template-sclad", 
	array(
		"ACTIVE_DATE_FORMAT" => "d.m.Y",
		"ADD_ELEMENT_CHAIN" => "N",
		"ADD_SECTIONS_CHAIN" => "N",
		"AJAX_MODE" => "N",
		"AJAX_OPTION_ADDITIONAL" => "",
		"AJAX_OPTION_HISTORY" => "N",
		"AJAX_OPTION_JUMP" => "N",
		"AJAX_OPTION_STYLE" => "Y",
		"BROWSER_TITLE" => "-",
		"CACHE_GROUPS" => "Y",
		"CACHE_TIME" => "36000000",
		"CACHE_TYPE" => "A",
		"CHECK_DATES" => "Y",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "AUTO",
		"DETAIL_URL" => "",
		"DISPLAY_BOTTOM_PAGER" => "N",
		"DISPLAY_DATE" => "Y",
		"DISPLAY_NAME" => "Y",
		"DISPLAY_PICTURE" => "Y",
		"DISPLAY_PREVIEW_TEXT" => "Y",
		"DISPLAY_TOP_PAGER" => "N",
		"ELEMENT_CODE" => "",
		"ELEMENT_ID" => "67671",
		"FIELD_CODE" => array(
			0 => "NAME",
			1 => "PREVIEW_TEXT",
			2 => "PREVIEW_PICTURE",
			3 => "",
		),
		"IBLOCK_ID" => "423",
		"IBLOCK_TYPE" => "aspro_max_content",
		"IBLOCK_URL" => "",
		"INCLUDE_IBLOCK_INTO_CHAIN" => "N",
		"MESSAGE_404" => "",
		"META_DESCRIPTION" => "-",
		"META_KEYWORDS" => "-",
		"PAGER_BASE_LINK_ENABLE" => "N",
		"PAGER_SHOW_ALL" => "N",
		"PAGER_TEMPLATE" => ".default",
		"PAGER_TITLE" => "Страница",
		"PROPERTY_CODE" => array(
			0 => "TEXT_COMPANY",
			1 => "TEXT_COMPANY_TWO",
			2 => "TEXT_COMPANY_THREE",
			3 => "TEXT_COMPANY_FOUR",
			4 => "TEXT_COMPANY_FIVE",
			5 => "TEXT_COMPANY_SIX",
			6 => "COMPANY_PICTURE",
			7 => "COMPANY_PICTURE_TWO",
			8 => "COMPANY_PICTURE_THREE",
			9 => "COMPANY_PICTURE_FOUR",
			10 => "COMPANY_PICTURE_FIVE",
			11 => "COMPANY_PICTURE_SIX",
			12 => "",
		),
		"REGION" => $arRegion,
		"REVERCE_IMG_BLOCK" => "N",
		"SET_BROWSER_TITLE" => "N",
		"SET_CANONICAL_URL" => "N",
		"SET_LAST_MODIFIED" => "N",
		"SET_META_DESCRIPTION" => "N",
		"SET_META_KEYWORDS" => "N",
		"SET_STATUS_404" => "N",
		"SET_TITLE" => "N",
		"SHOW_404" => "N",
		"STRICT_SECTION_CHECK" => "N",
		"TYPE_BLOCK" => "type1",
		"TYPE_IMG" => "lg",
		"USE_PERMISSIONS" => "N",
		"USE_SHARE" => "N",
		"COMPONENT_TEMPLATE" => "template-sclad"
	),
	false
);?>

<style>
	.text-company-description b{

color: rgb(0, 0, 0);
font-family: 'Open Sans';
font-size: 20px;
font-weight: 600;
line-height: 27px;
}
	.catalog-elar .section-compact-list__link{
display: inline-block;
color: rgb(0, 0, 0);
font-family: 'Open Sans';
font-size: 24px;
font-weight: 700;
line-height: 33px;
		height: 33px;
		padding-left: 10px;
border-radius: 6px 0px 0px 6px;
		padding-right: 20px;
}
	.catalog-elar .section-compact-list__info{
		padding: 0px;
		padding-top: 20px;
}
	.company-content{
		padding-bottom: 0px;
}
	.container{
		max-width: 1160px;
}
	.catalog-elar .row.flexbox{
		padding: 0px;
}
	.flex-title{
		margin-top:64px;
}
	.catalog-elar .section-compact-list__info{
		max-width:210px;
		width: 100%;
}
	.catalog-elar .color-padding{
		padding-right:0px;
}
	.wraps>.wrapper_inner{
		padding-bottom: 0px;
}
	.sclad-content .text-company-description{
		padding-top:0px;
}
	.sclad-content{
		padding-top:0px;
}
	.catalog-elar{
		padding-top:0px;
		margin-top: 48px;
}
	.company-content .picutre-company{
		background-size: cover;
}
	.sclad-content .advanten-company-item{
		min-height: 60px;
}
	.company-content .text-company-description{
		padding-top:0px;
}
	.sclad-content .picutre-company{
		background-size: cover;
}
.container	.maxwidth-theme{
		padding-left: 0px;
		padding-right: 0px;
}
	.catalog__button__orange{
		margin: 0 auto;
		display:block;
		max-width: 153px;
		width: 100%;
		height: 31px;
		margin-top: 29px;
box-sizing: border-box;
border: 1px solid rgb(254, 111, 0);
border-radius: 100px;
color: rgb(254, 111, 0);
font-family: Open Sans;
font-size: 16px;
font-weight: 600;
line-height: 22px;
letter-spacing: 2%;
		background: #FFF;
		cursor: pointer;
		display:none;

}
	.catalog__link__watch__all{
		display:none
}
	.catalog-elar .row.flexbox{
		margin: 0;
}
	.catalog-elar{
		margin-top: 15px;
}
	.top-block-wrapper{
		display:none;
}
	.sclad-content .text-company-description{
font-size: 16px;
font-weight: 300;
line-height: 120%;
}
	.text-item-company{
color: rgb(0, 0, 0);
font-family: Open Sans;
font-size: 16px;
font-weight: 300;
line-height: 120%;
	}.catalog-elar .section-compact-list__link{
color: rgb(0, 0, 0)!important;
		padding-left:7px;
}
	.catalog-elar .section-compact-list__link:hover span{
		color: rgb(0, 0, 0)!important;
}
	.catalog-elar{
		margin-top: 45px;
}
@media(max-width: 1024px){
	.banner{
		padding: 0 48px;
		padding-top: 91px;
		height: 500px;
	}

	.advantage__block{
		max-width: 207px;
		height: 148px;
		padding: 0 58px;
	}
	.advantage__block__info{
		font-size: 16px;
		font-weight: 600;
		line-height: 22px;
	}
	._flex{
		justify-content: center;
    	grid-gap: 20px;
	}
	.catalog__from-text{
		max-width: 441px;
	}
}
@media(max-width: 768px){




	.banner{
		padding: 0 48px;
		padding-top: 67px;
		height: 358px;
	}
	.banner__title{
		font-size: 36px;
		font-weight: 700;
		line-height: 49px;
		margin-bottom: 20px;
	}
	.banner__subtitle{
		font-size: 20px;
		font-weight: 600;
		line-height: 27px;
		margin-bottom: 32px;
	}
	.banner	.orange__button{
		max-width: 180px;
		height: 50px;
		font-size: 16px;
		font-weight: 600;
		line-height: 50px;
	}
	.advantage__block{
		max-width: 150.5px;
		height: 130px;
		padding:0 35px;
	}
	.advantage__block__info{
		font-size: 14px;
		font-weight: 600;
		line-height: 19px;
	}
	._flex{
		grid-gap: 10px;
	}
	.advantage__block_img{
		width: 50px;
        height: 40px;
	}
	.flex-title{
		margin-top: 48px;
	}
	.catalog__from-button{
		max-width: 179px;
		height: 50px;
		font-size: 16px;
		font-weight: 600;
		line-height: 22px;
	}
}





	@media(max-width:1024px){
		.catalog-elar .row.flexbox .item{

    width: 100%;
    overflow: hidden;
    height: 221px;
    align-items: flex-end;
border-radius: 20px;
}

		.catalog-elar .row.flexbox{
			gap: 60px 0;
			margin: 0px;
}
		.catalog-elar .section-compact-list__link{
			padding-right: 10px;
font-size: 20px;
font-weight: 700;
line-height: 27px;
			height: 28px;
}
		.catalog-elar .item-picture-catalog{
    right: -9px;
    background-size: contain;
    width: 100%;
    height: 100%;
    max-width: 221px;
    max-height: 221px;
}
		.catalog-elar{
			margin-top: 0px;
}
		.catalog-elar .section-compact-list__info span{
			font-size: 20px;
font-weight: 700;
line-height: 27px;
}
		.catalog-elar .section-compact-list__info{
			max-width: 170px;
        height: 170px;
        width: 100%;
}
		.company-content .company-advanted{
			max-width: 570px;
			width:100%;
}
.sclad-content .adv-sclad{
			margin-bottom:20px;
}
		.sclad-content .company-advanted{
    max-width: 570px;
    width: 100%;
}
		.sclad-content .picutre-company{
			max-width: 354px;
			width: 100%;
}
		.middle>.container{
			padding: 0 15px!important;
}
}
	@media(max-width:769px){
		.catalog-elar .section-compact-list__link{
			height: 26px;
}
		.catalog__from{
			margin-top: 44px;
}
		.flex-title{
			padding-bottom: 32px;
}
		.catalog-elar .row.flexbox{
font-size: 25px;
font-weight: 700;
line-height: 34px;
}
		.company-content .text-item-company{
			max-width: 408px;
			width: 100%;
}
		.company-content .company-advanted{
			max-width: 100%;
}
		.middle>.container{
			padding: 0px!important;
}
		.company-content .text-company-description{
			font-size:18px;
}
		.sclad-content .text-company-description{
			font-size: 16px;
font-weight: 300;
line-height: 120%;
}
.company-content .text-company-description br{
			display:none;
}

		.company-content .text-company-description{
font-size: 20px;
font-weight: 600;
line-height: 27px;
}
		.sclad-content .adv-sclad{
			margin-bottom: 10px;
}
		.company-content .text-item-company{
font-family: 'Open Sans';
font-size: 16px;
font-weight: 300;
line-height: 120%;
}
		.sclad-content .text-company-description b {
			font-size:20px;
}
		.sclad-content .company-advanted{
			max-width: 100%;
}
		.sclad-content .adv-sclad{
			padding-left: 0px;
}
		.sclad-content .text-item-company{
			max-width: 100%;
}
		.catalog-elar .row.flexbox{
			gap: 30px 0;
}
		.title-catalog div{
font-size: 25px;

line-height: 34px;
}
}
	@media(max-width:600px){
		.catalog-elar .row.flexbox .item{
			width: 100%;
			max-width: 100%;

}
		.catalog-elar .section-compact-list__link{
			padding: 0;
			position: static;
			padding-left: 20px;
			width: auto;
}
		.catalog-elar .section-compact-list__info{
max-width: 100%;
        display: flex;
align-items: flex-start;
        flex-direction: column;
}
		.title-catalog{
    display: flex;
    align-items: center;
}
		.center{
			justify-content: center;
}

	.catalog__link__watch__all	{
color: rgb(254, 111, 0);
font-family: Open Sans;
font-size: 14px;
font-weight: 700;
line-height: 19px;
}
		.catalog-elar .section-compact-list__info{

			max-width: 100%;
}
		.advantage__block__info{
font-size: 12px;
font-weight: 600;
line-height: 16px;
}

    .catalog-elar .row.flexbox {
        gap: 10px 0;
    }
		.sclad-content .text-company-description{
font-size: 14px;
font-weight: 300;
line-height: 120%;
			padding-bottom: 32px;
}
		.sclad-content .text-company-description b{
font-size: 14px;
font-weight: 700;
line-height: 19px;
}
		.company-content .text-company-description{
font-size: 14px;
font-weight: 600;
line-height: 19px;
}
		.title-catalog div{
line-height: 33px;
}
		.flex-title{
			padding-bottom: 20px;
}
		.catalog__button__orange{
			display: block;
}
		.unactive__catalog__item{
			display:none;
}


		.banner{
		padding: 0 20px;
        padding-top: 48px;
        height: 240px;
margin: 0 -20px;
    width: 480px;
    border-radius: 0px;
}
		.banner__title{
font-size: 24px;
font-weight: 700;
line-height: 33px;
}
		.banner__subtitle{
font-size: 14px;
font-weight: 600;
line-height: 19px;
}
		.banner .orange__button{
width: 150px;
height: 40px;
font-size: 14px;
font-weight: 600;
			line-height:40px;

}
		.advantages{
margin-top:20px;
}
	.advantage__block{
		width: 101px;
		height: 124px;

		padding: 0 5px;
	}
		.catalog__from{
			margin-top: 28px;
width: 440px;
height: 138px;
			flex-direction: column;
			padding-top: 20px;
			padding-bottom: 0px;
justify-content: normal;
}
		.catalog__from-text{
			max-width: 309px;
font-size: 14px;
font-weight: 600;
line-height: 19px;
			text-align: center;
			margin-bottom: 20px;
}
		.catalog__from-button{
max-width: 162px;
height: 40px;
font-size: 14px;
font-weight: 600;
line-height: 19px;
}
		.company-content .text-item-company{
font-size: 14px;
font-weight: 300;
line-height: 120%;
}
		.company-content .text-company-description{
			padding-bottom: 20px;
}
		.sclad-content .text-item-company{

font-size: 14px;
font-weight: 300;
line-height: 120%;
}
}
	@media(max-width:340px){
		.catalog__from{
			max-width: 280px;
			width: 100%;
			height: 157px;
}
	.banner{
		padding: 0 20px;
        padding-top: 42px;
        height: 240px;
margin: 0 -20px;
    width: 320px;
    border-radius: 0px;
}
		.banner__title{
font-size: 24px;
font-weight: 700;
line-height: 33px;
			text-align: center;
			margin-bottom: 12px;
}
		._flex{
			flex-direction: column;
}
		.advantage__block{
			width: 100%;
			max-width: 100%;
height: 70px;
			flex-direction: row;
			align-items:center;
			grid-gap: 20px;
justify-content: flex-start;
padding: 0 20px;
}
		.banner__subtitle{
font-size: 14px;
font-weight: 600;
line-height: 19px;
			align-items:center;
			margin-bottom: 20px;

}
		.advantage__block_img{
			margin: 0px;
}
		.banner .orange__button{
    display: block;
    margin: 0 auto;
}
		.center{
			
}
		.title-catalog div{
font-size: 16px;
font-weight: 700;
line-height: 22px;
}
		.company-content .text-company-description{
			padding-bottom: 12px;
}
		.company-content img{
width: 30px;

}
		.flex-title{
			margin-top: 20px;
}
		.company-content .advanten-company-item{
			padding: 20px 20px;
}
		.sclad-content .text-item-company{
font-size: 14px;
font-weight: 300;
line-height: 120%;
}
		.footer{
			margin-top: 48px!important;
}
		.catalog-elar .section-compact-list__link{
border-radius: 0px 6px 6px 0px;
margin-bottom: 1px;
			padding-right: 5px;
}
		.company-content .text-item-company{
font-size: 14px;
font-weight: 300;
line-height: 120%;
}
		.advanten-company-item{
			gap: 0 10px;
}
		.sclad-content .advanten-company-item{
			min-height: 50px;
		}
.sclad-content .adv-sclad {
        margin-bottom: 10px;
    }
		.company-content .text-company-description{
max-width: 267px;
}
		.flex-title{
			padding-bottom: 12px;
}

}
</style>
<script>
document.querySelector("#middle").prepend(document.querySelector(".advantages"))
document.querySelector("#middle").prepend(document.querySelector(".banner"))
	document.querySelector(".catalog__button__orange").addEventListener("click",()=>{
		console.log(213)
		let allItems = document.querySelectorAll(".unactive__catalog__item")
		allItems.forEach( (e) =>{

			e.style.display = "block"
			document.querySelector(".catalog__button__orange").style.display = "none"


		})

	})
</script>
<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>
