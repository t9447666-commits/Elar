<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
/** @var array $arParams */
/** @var array $arResult */
/** @global CMain $APPLICATION */
/** @global CUser $USER */
/** @global CDatabase $DB */
/** @var CBitrixComponentTemplate $this */
/** @var string $templateName */
/** @var string $templateFile */
/** @var string $templateFolder */
/** @var string $componentPath */
/** @var CBitrixComponent $component */
$this->setFrameMode(true);
?>

<?

?>

 <div class="type__deivery">
<?foreach($arResult["ITEMS"] as $arItem):?>
	<?
	$this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
	$this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
	?>


	<div style="position: relative;" class="type__deivery__block">
					<?if($arItem["PROPERTIES"]["FREE"]["VALUE"] == "Да"):?>
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Frame 18.svg" alt="" class="delivery__free">
					<?endif;?>
					<?if($arItem["PROPERTIES"]["FREE1"]["VALUE"] == "YES"):?>
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Frame 19.svg" alt="" class="delivery__free">
					<?endif;?>
					<img src=<?=CFile::GetPath($arItem["PROPERTIES"]["IMG"]["VALUE"])?> alt="" class="type__deivery__block__img">
                    <div class="type__deivery__block__title"><?=$arItem["NAME"]?></div>
                    <div class="type__deivery__block__sub"><?=$arItem["PREVIEW_TEXT"]?></div>
                </div>
<?endforeach;?>

</div>
