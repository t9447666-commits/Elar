<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetPageProperty("HIDETITLE", "Y");
$APPLICATION->SetTitle("О компании");
?><?$APPLICATION->IncludeComponent(
	"bitrix:news.detail", 
	"ditail_company", 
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
		"CACHE_NOTES" => "",
		"CACHE_TIME" => "36000000",
		"CACHE_TYPE" => "A",
		"CHECK_DATES" => "Y",
		"COMPOSITE_FRAME_MODE" => "A",
		"COMPOSITE_FRAME_TYPE" => "AUTO",
		"DETAIL_URL" => "",
		"DISPLAY_BOTTOM_PAGER" => "N",
		"DISPLAY_DATE" => "N",
		"DISPLAY_NAME" => "N",
		"DISPLAY_PICTURE" => "N",
		"DISPLAY_PREVIEW_TEXT" => "N",
		"DISPLAY_TOP_PAGER" => "N",
		"ELEMENT_CODE" => "",
		"ELEMENT_ID" => "67674",
		"FIELD_CODE" => array(
			0 => "NAME",
			1 => "PREVIEW_TEXT",
			2 => "PREVIEW_PICTURE",
			3 => "DETAIL_TEXT",
			4 => "DETAIL_PICTURE",
			5 => "",
		),
		"IBLOCK_ID" => "424",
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
			0 => "TITLE_ELAR",
			1 => "DESCRIPRION_ELAR",
			2 => "ADV_ELAR_COMPANY",
			3 => "TITLE_ADV",
			4 => "DESRIPTION_ADV",
			5 => "TEXT_COMPANY",
			6 => "TEXT_COMPANY_TWO",
			7 => "TEXT_COMPANY_THREE",
			8 => "TEXT_COMPANY_FOUR",
			9 => "TITLE_VALUES",
			10 => "TEXT",
			11 => "TEXT_TWO",
			12 => "TEXT_THREE",
			13 => "TEXT_FOUR",
			14 => "TEXT_FIVE",
			15 => "TEXT_SIX",
			16 => "TEXT_SEVEN",
			17 => "TEXT_EIGHT",
			18 => "",
		),
		"SET_BROWSER_TITLE" => "N",
		"SET_CANONICAL_URL" => "N",
		"SET_LAST_MODIFIED" => "N",
		"SET_META_DESCRIPTION" => "N",
		"SET_META_KEYWORDS" => "N",
		"SET_STATUS_404" => "N",
		"SET_TITLE" => "N",
		"SHOW_404" => "N",
		"STRICT_SECTION_CHECK" => "N",
		"USE_PERMISSIONS" => "N",
		"USE_SHARE" => "N",
		"COMPONENT_TEMPLATE" => "ditail_company"
	),
	false
);?>
<style>
	.company-content{
		padding-bottom: 0px;
}

	.text-item-company{
font-size: 16px;
font-weight: 300;
line-height: 120%;
font-family: "Open Sans";
}

	.company-content .text-company-description{
font-size: 24px;
font-weight: 400;
line-height: 33px;
}
	.container{
		max-width: 1160px;
}
	.top-block-wrapper{
		display:none;
}
	.topic{
		display:none;
}
	.description-elar{
		padding-top: 0;
		max-width: 100%;
}
.flex-title{
		margin-top:50px;
}
	.container .maxwidth-theme{
		padding-left:0;
		padding-right: 0px;
}
	.maxwidth-theme.logo-row.main-title{
		padding-bottom: 0px;
}
	.maxwidth-theme.logo-row.main-title h1{
		margin-bottom:0;
}
	.advanted-company-elar{
		padding :0;
}
	.advanted-list{
		height: 217px;
		justify-content: normal;
}
	.advanted-list-item{
		margin: 0px;
}
	.list-advanted{
		grid-gap:48px;
		margin-top: 20px;
}
	.company-content .text-company-description{
		padding-top: 0px;
}
	.cslad-content{
		padding-top:0px;
}
	.adres-sclad p{
		font-weight: 400;
}
	.adres-sclad{
		padding-top:40px;
}
	.cslad-content{
		padding: 0;
		padding-top: 20px;
}
	ul>li{
		margin: 0;
		margin-left: 21px;
}

	@media(max-width:1024px){
		.maxwidth-theme.logo-row.main-title{
			padding-top: 20px;
}
		.sclad-content .advanten-company-item:last-child{
height: 64px;
}

		.list-advanted{
			grid-gap: 20px;
}
		.company-content .advanten-company-item{
			height: 120px;
}
		.sclad-content .text-item-company{
			padding-left: 0;
}
		.sclad-content .advanten-company-item{
			gap:0 13px;
}
		.sclad-content .advanten-company-item{
			height: 42px;
}
		.text-item-company{
font-size: 16px;
font-weight: 300;
line-height: 120%;




		}.adres-sclad p{
			max-width: 100%;
}
		.sclad-map{
			height:100%;
}
		.sclad-map-border{
    height: 462px;
}
		.img-sclad-container{
			height: 462px;
}
		.sclad-content .company-flex{
    gap: 0px 20px;
}
		.flex-title{
			margin-top: 35px;
}
		.description-elar{
font-size: 20px;
font-weight: 600;
line-height: 27px;
}
		.advanted-list{
    padding: 30px 0px 0px 60px;
}
		.list-advanted{
			margin-top:10px;
}
		.company-content .picutre-company{
			display:none;
}
		.advanted-elar-title{
font-size: 25px;
font-weight: 600;
line-height: 34px;
}
		.advanted-item{
font-size: 18px;
font-weight: 600;
line-height: 25px;
}
		.company-content .text-company-description{
font-size: 20px;
font-weight: 400;
line-height: 27px;
}
		.list-advanted .advanted-list-item:nth-child(3){
			max-width: 267px;
}
		.company-content .company-advanted{
			width:100%;
}
		.flex-title{
			padding-bottom:25px;
}
		.sclad-content .company-advanted{
			max-width:539px;
			width:100%;
}
		.sclad-content{
			padding-bottom:0;
}
		.middle>.container{
		padding: 0 30px!important;
}


}
	@media(max-width:768px){
.wraps>.wrapper_inner{
			padding-bottom: 0px;
}
		.sclad-content .picutre-company{
			width: 43%;
}
.maxwidth-theme.logo-row.main-title h1{
font-size: 36px;
font-weight: 700;
line-height: 49px;
}
.sclad-map-border {
        height: 233px;
    }
    .sclad-content .advanten-company-item:last-child {
        height: 77px;
    }
.img-sclad-container {
         height: auto;
    }
		.adres-sclad p{
font-size: 16px;
font-weight: 300;
line-height: 120%;
}

		.flex-title{
			margin-top:35px;
}
		.title-catalog div{
font-size: 25px;
font-weight: 700;
line-height: 34px;
}
		.description-elar{
font-size: 20px;
font-weight: 600;
line-height: 27px;
}
		.advanted-elar-title{
font-size: 16px;
font-weight: 600;
line-height: 22px;
}
		.advanted-item{
font-size: 14px;
font-weight: 600;
line-height: 19px;
}
		.advanted-list{
			min-height: 0px;
			height: 169px;
padding: 30px 0px 0px 60px;
}
		.company-content .text-company-description{
font-size: 20px;
font-weight: 400;
line-height: 27px;
			max-width: 700px;
}
		.company-content .text-item-company{
			max-width:100%;
}
		.sclad-content .picutre-company{
			display:block;
}
	.sclad-content .company-advanted{
			max-width:395px;
}
		.sclad-content .text-item-company{
			max-width:100%;
}
		.sclad-content .company-flex{
			gap: 0 25px;
}

		.sclad-content .text-item-company{
font-size: 16px;
font-weight: 300;
line-height: 120%;
}
		.sclad-content .advanten-company-item{
			padding-left: 21px;
			padding-right: 0px;
			grid-gap: 10px;
}
.adres-sclad {
			padding-top: 20px;
}
		.sclad-map-border{
			padding: 0;
}
		.cslad-content{
			padding-bottom: 0px;
}
}
	@media(max-width: 680px){
.middle>.container {
        padding: 0 15px !important;
    }
		.company-content .advanten-company-item{
			grid-gap: 8px;
}
		.advanted-list{
			height: auto;
padding: 20px 0px 24px 70px;
}
		#footer{
    margin-top: 124px;
}
		.maxwidth-theme.logo-row.main-title h1{
font-size: 24px;
font-weight: 700;
line-height: 33px;
}
		.sclad-content .text-item-company{
font-size: 15px;
font-weight: 300;
line-height: 120%;
}
		.img-sclad-container{
padding: 20px 0px 20px 20px;
}
.sclad-map-border {
        height: 184px;
    }
		.description-elar{

			padding-bottom: 18px;
}
		.sclad-content{
			padding-top:0px;
}
		.description-elar,.company-content .text-company-description{
font-size: 14px;
font-weight: 600;
line-height: 19px;
}
		.company-content .text-company-description{
			padding-bottom: 25px;
}
		.title-catalog div{
font-size: 20px;
font-weight: 600;
line-height: 27px;
}
		.company-content .advanten-company-item{
			height: auto;
}
		.flex-title{
			margin-top: 18px;
}
		.list-advanted{
			grid-gap: 15px;
}
		.advanted-list ul{
			margin: 0px;
}
		.company-content .text-company-description{
			text-align: left;
}
		.advanted-elar-title{
font-size: 17px;
font-weight: 600;
line-height: 23px;
}
		.sclad-content .picutre-company{
			display:none;
}
		.sclad-content .company-advanted{
			max-width: 100%;
}
		.sclad-map{
			height: 233px;
}
}
@media (max-width: 380px) {
    .sclad-map {
        height: 184px;
    }
		.sclad-content .advanten-company-item:last-child{
height: 88px;
font-size: 14px;
font-weight: 300;
line-height: 120%;
}
#footer{
    margin-top: 0px;
}
		.sclad-content .text-item-company{
font-size: 14px;
font-weight: 300;
line-height: 120%;
padding-right: 14px;

}
		.advanted-list{
			padding-left: 30px;
}
		.title-catalog div{
font-size: 15px;
font-weight: 600;
line-height: 20px;
}
		.flex-title{
			margin-top: 25px;
}
		.flex-title{
			padding-bottom: 18px;
}
		.maxwidth-theme.logo-row.main-title h1{
font-size: 24px;
font-weight: 700;
line-height: 33px;
}
		.description-elar{
			padding-bottom: 18px;
}
		.company-content .advanten-company-item{
			grid-gap:9px;
}
		.sclad-content .advanten-company-item{
			padding-left:20px;
}
		.adres-sclad p{
font-size: 14px;
font-weight: 300;
line-height: 120%;
}
		.footer{
			margin-top: 44px;
}
}
</style>

<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>